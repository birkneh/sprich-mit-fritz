/*
 * Forgiving comparison of what the learner said (or typed) with what was expected.
 * Speech recognisers make small mistakes, so everything here is fuzzy on purpose.
 */
const Match = (() => {
  const NUM = {
    0: 'null', 1: 'eins', 2: 'zwei', 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs', 7: 'sieben', 8: 'acht',
    9: 'neun', 10: 'zehn', 11: 'elf', 12: 'zwölf', 13: 'dreizehn', 14: 'vierzehn', 15: 'fünfzehn',
    16: 'sechzehn', 17: 'siebzehn', 18: 'achtzehn', 19: 'neunzehn', 20: 'zwanzig', 30: 'dreißig',
    40: 'vierzig', 50: 'fünfzig', 60: 'sechzig', 70: 'siebzig', 80: 'achtzig', 90: 'neunzig', 100: 'hundert',
  };

  /** Lower-case, spell out small numbers, fold umlauts/ß, drop punctuation. Keeps `*` for patterns. */
  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/€/g, ' euro ')
      .replace(/(\d+):00/g, '$1')
      .replace(/\d+/g, d => (NUM[+d] !== undefined ? ` ${NUM[+d]} ` : ` ${d} `))
      .replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
      .replace(/['’`´]/g, '')
      .replace(/[^\p{L}\p{N}\s*]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function lev(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }

  /** 0..1 similarity of two already-normalised strings. */
  function sim(a, b) {
    if (!a && !b) return 1;
    return 1 - lev(a, b) / Math.max(a.length, b.length);
  }

  const words = s => norm(s).split(' ').filter(Boolean);

  /**
   * Pronunciation score for "listen and repeat".
   * Returns { score 0-100, heard, words:[{w, ok}] } for the best recognition alternative.
   */
  function pronunciation(target, alts) {
    const shown = target.split(/\s+/);
    const tNorm = norm(target);
    let best = null;
    for (const alt of alts) {
      const a = norm(alt);
      const aw = a.split(' ').filter(Boolean);
      const marked = shown.map(w => {
        const n = norm(w);
        // A shown word can normalise to several (e.g. "U-Bahn" → "u bahn"): all parts must be heard.
        return { w, real: !!n, ok: !n || n.split(' ').every(part => aw.some(x => sim(x, part) >= 0.72)) };
      });
      const real = marked.filter(m => m.real);
      const frac = real.filter(m => m.ok).length / Math.max(1, real.length);
      const score = Math.round(100 * (0.5 * frac + 0.5 * sim(a, tNorm)));
      if (!best || score > best.score) best = { score, heard: alt, words: marked };
    }
    return best;
  }

  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function scorePattern(a, p) {
    if (!p.includes('*')) return sim(a, p);
    const toks = p.split(' ').filter(Boolean);
    const re = new RegExp('^' + toks.map(t => (t === '*' ? '(?: \\S+)*' : ' ' + escRe(t))).join('') + ' $');
    if (re.test(' ' + a + ' ')) return 1;
    // Fuzzy fallback: are (nearly) all the fixed words there?
    const fixed = toks.filter(t => t !== '*');
    const aw = a.split(' ').filter(Boolean);
    if (!aw.length || !fixed.length) return 0;
    const found = fixed.filter(w => aw.some(x => sim(x, w) >= 0.75)).length;
    return 0.95 * found / fixed.length;
  }

  /** Does a free answer fit any of the expected patterns? Returns { score 0..1, heard }. */
  function response(alts, patterns) {
    let best = { score: 0, heard: alts[0] || '' };
    for (const alt of alts) {
      const a = norm(alt);
      if (!a) continue;
      for (const p of patterns) {
        const s = scorePattern(a, norm(p));
        if (s > best.score) best = { score: s, heard: alt };
      }
    }
    return best;
  }

  /** Typed translation check: tolerant of punctuation, case, umlaut spelling and one small typo. */
  function sameSentence(input, target) {
    const a = norm(input), b = norm(target);
    if (a === b) return 'exact';
    if (sim(a, b) >= 0.9) return 'typo';
    return false;
  }

  return { norm, sim, words, pronunciation, response, sameSentence };
})();
