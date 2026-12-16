/*
 * Sprich mit Fritz v2 — app logic.
 *
 * Every unit has three short lessons, as in mainstream language apps:
 *   📚 Words   – vocabulary with articles (der/die/das), pictures, listening and speaking
 *   💬 Phrases – useful sentences: translate, build, dictation, match and speak
 *   🗣️ Talk    – Fritz asks you personal questions, then a role-play conversation
 * Plus 🔁 Practice (spaced repetition) and 🗣️ Daily talk (free conversation practice).
 * Study sessions: lessons add up to a session of about 15 minutes (Settings); when one is done you can
 * stop (everything is saved) or keep going with the next. 📝 Level tests (A0–C1): 12 mixed questions,
 * 70% to pass; they set your level, and passing one lets you skip ahead to the next level.
 * Difficulty ramps by level: slower voice and more forgiving checks in the early levels.
 */
(() => {
  'use strict';

  // ---------- small helpers ----------
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const DAY = 864e5;
  const dayKey = (t = Date.now()) => new Date(t).toDateString();
  const short = en => en.replace(/\s*\(.*?\)\s*/g, ' ').trim();

  // Difficulty ramp: pronunciation pass mark, answer-match threshold and voice speed per level.
  const LEVELS = {
    A0: { pass: 55, resp: 0.72, rate: 0.85 },
    A1: { pass: 60, resp: 0.75, rate: 0.9 },
    A2: { pass: 65, resp: 0.78, rate: 0.95 },
    B1: { pass: 70, resp: 0.8, rate: 1 },
    B2: { pass: 72, resp: 0.8, rate: 1 },
    C1: { pass: 72, resp: 0.8, rate: 1 },
  };
  const cfg = lvl => LEVELS[lvl] || LEVELS.B1;
  const PARTS = [
    { id: 'words', icon: '📚', name: 'Words' },
    { id: 'phrases', icon: '💬', name: 'Phrases' },
    { id: 'talk', icon: '🗣️', name: 'Talk' },
  ];
  const partOf = id => PARTS.find(p => p.id === id);

  // ---------- course data ----------
  const ART = /^(der|die|das) (.+)$/;
  const UNITS = [];
  const CARDS = [];
  COURSE.forEach(L => L.units.forEach(u => {
    const unit = { ...u, level: L.level };
    unit.wordCards = (u.words || []).map((w, i) => {
      const c = { ...w, kind: 'w', key: `${u.id}#w${i}`, unitId: u.id, level: L.level };
      const m = w.de.match(ART);
      if (m) { c.g = /\(pl\.\)/.test(w.en) ? 'pl' : m[1]; if (c.g !== 'pl') { c.article = m[1]; c.noun = m[2]; } }
      return c;
    });
    unit.phraseCards = u.phrases.map((p, i) => ({ ...p, kind: 'p', key: `${u.id}#${i}`, unitId: u.id, level: L.level }));
    CARDS.push(...unit.wordCards, ...unit.phraseCards);
    UNITS.push(unit);
  }));
  const card = key => CARDS.find(c => c.key === key);
  const unitById = id => UNITS.find(u => u.id === id);

  /** German text with the article coloured by gender (der = blue, die = red, das = green). */
  function deHTML(c) {
    if (c.g) { const m = c.de.match(ART); return `<span class="art art-${c.g}">${esc(m[1])}</span> ${esc(m[2])}`; }
    return esc(c.de);
  }

  // ---------- saved state ----------
  const load = (k, d) => { try { return Object.assign(d, JSON.parse(localStorage.getItem(k)) || {}); } catch (e) { return d; } };
  const freshProgress = () => ({ units: {}, cards: {}, levels: {}, xp: 0, streak: 0, lastDay: null, today: { day: null, xp: 0 }, goalHitDay: null });
  let P = load('fritz-progress', freshProgress());
  const SET = load('fritz-settings', { showEnglish: true, rate: 0.95, voiceURI: null, unlockAll: false, dailyGoal: 30, sfx: true, handsFree: true, sessionMin: 15 });
  const save = () => { try { localStorage.setItem('fritz-progress', JSON.stringify(P)); localStorage.setItem('fritz-settings', JSON.stringify(SET)); } catch (e) { /* private mode */ } };

  // v1 stored one result per unit; v2 stores one per lesson part. Keep old progress.
  Object.entries(P.units).forEach(([id, v]) => {
    if (v && !v.parts) P.units[id] = { parts: Object.fromEntries(PARTS.map(pt => [pt.id, { stars: v.stars || 1, best: v.best || 0 }])) };
  });
  save();

  if (SET.recorded === undefined) SET.recorded = true;
  Speech.configure({ rate: SET.rate, voiceURI: SET.voiceURI, recordings: SET.recorded });
  document.body.classList.toggle('no-en', !SET.showEnglish);

  const unitIndex = u => UNITS.findIndex(x => x.id === u.id);
  const partResult = (u, part) => P.units[u.id] && P.units[u.id].parts[part];
  const unitDone = u => PARTS.every(pt => partResult(u, pt.id));
  const unitStars = u => (unitDone(u) ? Math.round(avg(PARTS.map(pt => partResult(u, pt.id).stars))) : 0);
  const isUnlocked = u => {
    const i = unitIndex(u), prev = UNITS[i - 1];
    return SET.unlockAll || i === 0 || unitDone(prev) || cleared(u.level) || (prev.level !== u.level && cleared(prev.level));
  };
  const nextStep = () => {
    const u = UNITS.find(x => isUnlocked(x) && !unitDone(x) && !cleared(x.level)) || UNITS.find(x => isUnlocked(x) && !unitDone(x));
    return u ? { unit: u, part: PARTS.find(pt => !partResult(u, pt.id)) } : null;
  };
  const streakNow = () => (P.lastDay === dayKey() || P.lastDay === dayKey(Date.now() - DAY) ? P.streak : 0);
  const todayXP = () => (P.today.day === dayKey() ? P.today.xp : 0);
  const wordsLearned = () => Object.keys(P.cards).filter(k => k.includes('#w')).length;

  // ---------- levels and level tests ----------
  // A passed test means you have that level; passing a higher one counts for the ones below too.
  const LEVEL_ORDER = COURSE.map(L => L.level);
  const levelInfo = lvl => COURSE.find(L => L.level === lvl);
  const TEST_PASS = 0.7;
  P.levels = P.levels || {};
  const myLevel = () => LEVEL_ORDER.filter(l => P.levels[l]).pop() || null;
  const cleared = lvl => { const m = myLevel(); return !!m && LEVEL_ORDER.indexOf(lvl) <= LEVEL_ORDER.indexOf(m); };
  const levelDone = lvl => UNITS.filter(u => u.level === lvl).every(unitDone);
  const dueTest = () => LEVEL_ORDER.find(l => !cleared(l) && levelDone(l)) || null; // finished the lessons, not tested yet
  const nextTest = () => LEVEL_ORDER.find(l => !cleared(l)) || null;

  // ---------- study sessions (about 15 minutes each) ----------
  // Time counts while you do exercises (long pauses don't count). After 30 minutes away, a new session starts.
  const sessionMs = () => (SET.sessionMin || 15) * 60e3;
  function study() {
    const st = P.study;
    if (st && !st.closed && Date.now() - st.last < 30 * 60e3) return st;
    P.sessionsN = (P.sessionsN || 0) + 1;
    P.study = { n: P.sessionsN, start: Date.now(), last: Date.now(), ms: 0, lessons: 0, xp: 0 };
    return P.study;
  }
  const studyOpen = () => !!(P.study && !P.study.closed && Date.now() - P.study.last < 30 * 60e3);
  function tickStudy() {
    if (!S) return study();
    const now = Date.now(), st = study();
    st.ms += Math.min(now - (S.tick || now), 3 * 60e3);
    st.last = now;
    S.tick = now;
    save();
    return st;
  }
  const closeStudy = () => { if (P.study) P.study.closed = true; save(); };

  // ---------- spaced repetition (Leitner boxes) ----------
  const INTERVAL_DAYS = [0, 1, 2, 4, 8, 16, 32];
  function srs(key, ok) {
    const c = P.cards[key] || { box: 0, due: 0 };
    if (ok) { c.box = Math.min(c.box + 1, 6); c.due = Date.now() + INTERVAL_DAYS[c.box] * DAY; }
    else { c.box = 1; c.due = Date.now() + 10 * 60e3; }
    P.cards[key] = c;
  }
  const dueCards = () => CARDS.filter(c => P.cards[c.key] && P.cards[c.key].due <= Date.now());

  // ---------- XP, streak, daily goal ----------
  function addXP(n) {
    const t = dayKey();
    if (P.today.day !== t) P.today = { day: t, xp: 0 };
    P.today.xp += n;
    P.xp += n;
    if (P.lastDay !== t) { P.streak = P.lastDay === dayKey(Date.now() - DAY) ? P.streak + 1 : 1; P.lastDay = t; }
    if (P.today.xp >= SET.dailyGoal && P.goalHitDay !== t) {
      P.goalHitDay = t;
      toast(`🎯 Daily goal reached: ${P.today.xp} XP today! Tagesziel erreicht!`);
      sfx('win');
    }
    save();
    updateHeader();
  }

  function updateHeader() {
    $('#streak').textContent = streakNow();
    $('#xp').textContent = P.xp;
    const frac = Math.min(1, todayXP() / SET.dailyGoal);
    $('#goal-ring').style.strokeDashoffset = String(100 - frac * 100);
    $('#goal-text').textContent = `${todayXP()}/${SET.dailyGoal}`;
    $('#goal').title = `Daily goal: ${todayXP()} of ${SET.dailyGoal} XP today`;
    const lv = myLevel(), chip = $('#lvl-chip');
    if (chip) {
      $('#lvl').textContent = lv || 'A0';
      chip.title = lv ? `Your level: ${lv} · ${levelInfo(lv).name} (passed the ${lv} test)` : 'Your level: not tested yet. Take a level test from the home page.';
      chip.classList.toggle('untested', !lv);
    }
  }

  // ---------- sound effects & celebrations ----------
  let actx = null;
  // Short vibrations on Android phones (browsers only allow this after you've tapped the page).
  const buzz = p => { try { if (p && SET.sfx && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (e) { /* no vibration */ } };

  function sfx(kind) {
    if (!SET.sfx) return;
    buzz({ good: 18, bad: [35, 50, 35], win: [20, 40, 20, 40, 60] }[kind] || 0);
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime;
      const notes = { good: [[660, 0], [880, 0.09]], tick: [[740, 0]], win: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32]], bad: [[220, 0], [175, 0.11]] }[kind] || [];
      notes.forEach(([f, d]) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = kind === 'bad' ? 'triangle' : 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + d);
        g.gain.exponentialRampToValueAtTime(0.12, t + d + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.2);
        o.connect(g).connect(actx.destination);
        o.start(t + d); o.stop(t + d + 0.22);
      });
    } catch (e) { /* audio not available */ }
  }
  // The tutor's name: Fritz, or Lena in v4.0 (js/tutor-lena.js).
  const TN = typeof TUTOR !== 'undefined' ? TUTOR.name : 'Fritz';
  const T_HE = typeof TUTOR !== 'undefined' ? TUTOR.he : 'he';
  // Timing, in ms (v4.1). The aim is a natural conversation: you're never cut off while
  // you're still talking, and you never sit waiting for the app after you've finished.
  const TIMING = {
    repeatGrace: 300,     // a drill: every word heard → wait this long so the last word can finish
    repeatSilence: 1000,  // a drill: otherwise check after this much quiet
    answerGrace: 600,     // your own answer is already good → room to finish the sentence
    answerSilence: 1400,  // your own answer, not good yet → you may pause to think
    afterChime: 260,      // the chime, then the tutor reacts (a natural turn-taking gap)
    nextTurn: 350,        // in a conversation: praise, a short breath, then the next line
  };
  const AFTER_SFX = TIMING.afterChime;

  function toast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('out'), 2800);
    setTimeout(() => el.remove(), 3300);
  }

  function confetti() {
    const box = document.createElement('div');
    box.className = 'confetti';
    const colors = ['#F28C28', '#2F6FEB', '#22A06B', '#F6C324', '#D62828', '#D946EF'];
    for (let i = 0; i < 70; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + 'vw';
      s.style.background = pick(colors);
      s.style.animationDelay = Math.random() * 0.6 + 's';
      s.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      s.style.setProperty('--x', (Math.random() * 160 - 80) + 'px');
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 3500);
  }

  // ---------- Fritz's lines ----------
  const PRAISE = [['Super!', 'Great!'], ['Sehr gut!', 'Very good!'], ['Toll gemacht!', 'Well done!'], ['Prima!', 'Excellent!'], ['Genau!', 'Exactly!'], ['Wunderbar!', 'Wonderful!'], ['Klasse!', 'Brilliant!']];
  const GOOD_TITLES = ['Richtig!', 'Sehr gut!', 'Genau!', 'Perfekt!', 'Super!'];
  const MIC_ERRORS = {
    'no-speech': 'I didn\'t hear anything. Tap 🎤, wait for “Speak now”, then talk.',
    'not-allowed': 'Microphone access is blocked. Allow the microphone in your browser (icon in the address bar), then try again.',
    'service-not-allowed': Speech.isIOS
      ? 'Speech recognition is off. On iPhone, turn on Settings → General → Keyboard → Enable Dictation, then try again in Safari.'
      : 'Speech recognition is blocked in this browser. Try Chrome or Edge, or type your answer.',
    'audio-capture': 'No microphone found. Plug one in, or type your answer.',
    network: 'Speech recognition needs an internet connection. Check you\'re online, or type your answer.',
    aborted: 'Stopped listening.',
    unsupported: 'This browser can\'t listen. Use Chrome, Edge or Safari, or type your answer.',
    'ios-home-screen': 'On iPhone, Apple only lets websites use the microphone for speech inside Safari, not from a Home Screen icon. Tap “Open in Safari” on the home page, or type your answer.',
    'start-failed': 'The microphone couldn\'t start. Wait a second and tap 🎤 again.',
  };

  let interacted = false;
  const unlockAudio = () => {
    interacted = true;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      Speech.unlock();
    } catch (e) { /* audio not available */ }
  };
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, unlockAudio, { capture: true, once: true }));

  // ---------- microphone helper ----------
  let autoStart = false;
  const micState = st => { document.body.classList.toggle('mic-starting', st === 'starting'); document.body.classList.toggle('mic-rec', st === 'starting' || st === 'rec'); };

  async function listenInto(btn, fb, accept) {
    const auto = autoStart;
    autoStart = false;
    if (Speech.isListening()) { Speech.finishListening(); return null; } // tapping again = "check now"
    micState('starting');
    buzz(10);
    Buddy.quiet();
    Buddy.set('thinking');
    Buddy.bubble('Moment …', 'Starting the microphone…');
    btn.classList.add('rec', 'starting');
    fb.innerHTML = '<div class="interim">⏳ Starting microphone…</div>';
    try {
      return await Speech.listen({
        accept,
        silenceMs: (accept && accept.silence) || TIMING.answerSilence,
        // A ring on the mic fills up until the answer is checked; more words restart it.
        onPending: ms => {
          const b = document.body;
          b.style.setProperty('--check-ms', `${ms}ms`);
          b.classList.remove('mic-checking'); void b.offsetWidth; b.classList.add('mic-checking');
        },
        onReady: () => {
          btn.classList.remove('starting');
          micState('rec');
          Buddy.set('listening');
          Buddy.bubble('Ich höre zu …', 'I\'m listening, speak now!');
          fb.innerHTML = '<div class="interim ready">🎙️ Speak now!</div>';
        },
        onInterim: t => { fb.innerHTML = `<div class="interim">🎧 „${esc(t)}…“</div>`; },
      });
    } catch (err) {
      const code = err && err.code;
      fb.innerHTML = auto && code !== 'not-allowed' && code !== 'network'
        ? '<div class="hint">🎤 Tap the microphone when you\'re ready to answer.</div>'
        : `<div class="hint">${MIC_ERRORS[code] || 'Something went wrong with the microphone. Please try again.'}</div>`;
      Buddy.set('thinking');
      return null;
    } finally {
      btn.classList.remove('rec', 'starting');
      document.body.classList.remove('mic-checking');
      micState(null);
      if (Buddy.el.classList.contains('listening')) Buddy.set('idle');
    }
  }

  // Checks run on every partial transcript. Once what you've said is good, a short grace
  // (TIMING) lets you finish your sentence; then it's checked without waiting for long silence.
  const withSilence = (fn, ms) => Object.assign(fn, { silence: ms });
  const allWordsHeard = target => withSilence(alts => (Match.pronunciation(target, alts).words.every(w => w.ok) ? TIMING.repeatGrace : false), TIMING.repeatSilence);
  const goodAnswer = (expect, thr) => withSilence(alts => (Match.response(alts, expect).score >= thr ? TIMING.answerGrace : false), TIMING.answerSilence);

  function pronHTML(r, pass) {
    const cls = r.score >= pass ? 'good' : r.score >= pass - 25 ? 'ok' : 'bad';
    return `<div class="score ${cls}"><div class="meter"><span style="width:${r.score}%"></span></div><b>${r.score}%</b></div>
      <div class="heard">${TN} heard: „${esc(r.heard)}“</div>
      <div class="words">${r.words.map(w => `<span class="${w.ok ? 'ok' : 'miss'}">${esc(w.w)}</span>`).join(' ')}</div>
      ${r.score < pass ? `<div class="hint">Words in red were unclear. Listen again and copy ${TN}'s rhythm.</div>` : ''}`;
  }

  // ---------- exercise generators ----------
  const tilesOf = de => de.split(/\s+/).map(w => w.replace(/^[„"“«(¿¡]+|[.,!?;:"“”»)…–]+$/g, '')).filter(Boolean);

  function distractors(p, n) {
    const target = new Set(tilesOf(p.de).map(Match.norm));
    const pool = shuffle(CARDS.filter(x => x.kind === 'p' && x.level === p.level && x.key !== p.key).flatMap(x => tilesOf(x.de)));
    const out = [];
    for (const w of pool) {
      const k = Match.norm(w);
      if (!target.has(k) && !out.some(o => Match.norm(o) === k)) out.push(w);
      if (out.length >= n) break;
    }
    return out;
  }

  function optionsFor(p, field) {
    const same = CARDS.filter(x => x.kind === p.kind && x.key !== p.key);
    const pool = [...shuffle(same.filter(x => x.unitId === p.unitId)), ...shuffle(same.filter(x => x.level === p.level && x.unitId !== p.unitId)), ...shuffle(same)];
    const opts = [];
    for (const x of pool) {
      if (short(x[field]) !== short(p[field]) && !opts.some(o => short(o[field]) === short(x[field]))) opts.push(x);
      if (opts.length >= 3) break;
    }
    return shuffle([p, ...opts]);
  }

  function quiz(p, type) {
    if (type === 'choice' || type === 'choice-de' || type === 'listen-pick') return { type, p, options: optionsFor(p, type === 'choice' ? 'en' : 'de') };
    if (type === 'build' || type === 'listen') {
      const n = tilesOf(p.de).length;
      return { type, p, tiles: shuffle([...tilesOf(p.de), ...distractors(p, Math.min(5, 2 + Math.floor(n / 3)))]) };
    }
    return { type, p }; // speak, article
  }

  function wordQuiz(w) {
    const types = ['choice', 'choice-de', 'listen-pick'];
    if (w.article) types.push('article', 'article');
    return quiz(w, pick(types));
  }

  const phraseQuiz = p => quiz(p, pick(['choice', 'build', 'listen', 'choice-de']));

  function buildWords(unit) {
    const ws = unit.wordCards;
    const items = [];
    for (let s = 0; s < ws.length; s += 3) {
      const chunk = ws.slice(s, s + 3);
      chunk.forEach(w => items.push({ type: 'learn', p: w }));
      shuffle(chunk).slice(0, Math.min(2, chunk.length)).forEach(w => items.push(wordQuiz(w)));
    }
    items.push({ type: 'match', pairs: shuffle(ws).slice(0, 5) });
    shuffle(ws).slice(0, 2).forEach(w => items.push({ type: 'speak', p: w }));
    return items;
  }

  function buildPhrases(unit) {
    const ps = unit.phraseCards;
    const items = [];
    ps.forEach((p, i) => {
      items.push({ type: 'learn', p });
      if (i >= 1) items.push(quiz(ps[i - 1], i % 2 ? 'choice' : 'build'));
    });
    items.push(quiz(ps[ps.length - 1], 'choice'));
    items.push({ type: 'match', pairs: shuffle(ps).slice(0, 5) });
    items.push(quiz(pick(ps), 'listen'));
    shuffle(ps).slice(0, 2).forEach(p => items.push({ type: 'speak', p }));
    return items;
  }

  const askItem = (q, unit) => ({ type: 'ask', q, lvl: unit.level, from: unit });

  function buildTalk(unit) {
    return [
      { type: 'speak', p: pick(unit.phraseCards) },
      ...unit.questions.map(q => askItem(q, unit)),
      { type: 'dialogue', unit },
    ];
  }

  function buildReview() {
    const known = CARDS.filter(c => P.cards[c.key]);
    const due = known.filter(c => P.cards[c.key].due <= Date.now()).sort((a, b) => P.cards[a.key].due - P.cards[b.key].due);
    const weak = known.filter(c => !due.includes(c)).sort((a, b) => P.cards[a.key].box - P.cards[b.key].box);
    const cs = [...due, ...weak].slice(0, 10);
    const items = shuffle(cs).map(c => (c.kind === 'w' ? (Math.random() < 0.2 ? { type: 'speak', p: c } : wordQuiz(c)) : (Math.random() < 0.25 ? { type: 'speak', p: c } : phraseQuiz(c))));
    if (cs.length >= 4) items.splice(Math.floor(items.length / 2), 0, { type: 'match', pairs: shuffle(cs).slice(0, 5) });
    return items;
  }

  /** Daily talk: a mixed conversation drawn from every unit you've started. */
  function buildDaily() {
    let pool = UNITS.filter(u => P.units[u.id]);
    if (!pool.length) pool = UNITS.filter(isUnlocked).slice(0, 2);
    const recent = pool.slice(-4);
    const qs = shuffle([...recent, ...pool].flatMap(u => u.questions.map(q => askItem(q, u))));
    const seen = new Set();
    const asks = qs.filter(it => (seen.has(it.q.de) ? false : seen.add(it.q.de))).slice(0, 6);
    return [...asks, { type: 'dialogue', unit: pick(pool) }];
  }

  /** 📝 Level test: 12 questions from the whole level (understand, listen, build, then speak and answer). No hints come back. */
  function buildTest(lvl) {
    const units = UNITS.filter(u => u.level === lvl);
    const ws = shuffle(units.flatMap(u => u.wordCards)), ps = shuffle(units.flatMap(u => u.phraseCards));
    const first = [
      ...ws.slice(0, 3).map(w => quiz(w, pick(w.article ? ['choice', 'choice-de', 'article'] : ['choice', 'choice-de', 'listen-pick']))),
      quiz(ps[0], 'choice'), quiz(ps[1], 'choice-de'), quiz(ps[2], 'build'), quiz(ps[3], 'listen'),
    ];
    const asks = shuffle(units.flatMap(u => u.questions.map(q => askItem(q, u)))).slice(0, 3);
    return [...shuffle(first), { type: 'speak', p: ps[4] }, { type: 'speak', p: ws[3] || ps[5] }, ...asks];
  }

  // ---------- session engine ----------
  const app = $('#app');
  let S = null;
  let navId = 0;

  const textsOf = it => [
    it.p && it.p.de, it.q && it.q.de, it.q && it.q.model,
    ...(it.pairs || []).map(p => p.de), ...(it.options || []).map(o => o.de),
    ...(it.unit && it.type === 'dialogue' ? it.unit.dialogue.turns.flatMap(t => [t.de, t.model]).concat(it.unit.dialogue.outro[0]) : []),
  ].filter(Boolean);

  let wakeLock = null;
  const keepAwake = async on => {
    try {
      if (on && !wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
      if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { /* not supported or not allowed */ }
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S) keepAwake(true); });

  function startSession(kind, unit, part) {
    navId++;
    keepAwake(true);
    Speech.stopAll();
    const items = kind === 'lesson' ? { words: buildWords, phrases: buildPhrases, talk: buildTalk }[part](unit)
      : kind === 'test' ? buildTest(part) : kind === 'review' ? buildReview() : buildDaily();
    Speech.preload(items.flatMap(textsOf).concat(PRAISE.map(x => x[0])));
    S = { kind, unit, part, items, i: 0, graded: 0, correct: 0, combo: 0, bestCombo: 0, xp: 0, pron: {}, dlg: [], talkOK: [], requeued: new Set(), t0: Date.now(), tick: Date.now(), tok: 0 };
    study();
    document.body.classList.add('in-session');
    const pt = part && partOf(part);
    const title = kind === 'lesson'
      ? `<span class="badge lvl-${unit.level}">${unit.level}</span> ${unit.icon} ${esc(unit.title)} <small>· ${pt.icon} ${pt.name}</small>`
      : kind === 'test' ? `<span class="badge lvl-${part}">${part}</span> 📝 Level test <small>· ${esc(levelInfo(part).name)}: 12 questions, ${TEST_PASS * 100}% to pass</small>`
      : kind === 'review' ? '🔁 Practice <small>· spaced review of words and phrases you\'ve learned</small>'
      : `🗣️ Daily talk <small>· a conversation with ${TN} about everything you've learned</small>`;
    app.innerHTML = `
      <div class="session ${kind === 'test' ? 'is-test' : ''}">
        <div class="session-top">
          <button class="icon-btn" id="quit" aria-label="Quit lesson" title="Quit">✕</button>
          <div class="pbar" role="progressbar" aria-label="Lesson progress"><span id="pfill"></span></div>
          <span class="combo" id="combo"></span>
        </div>
        <div class="session-title">${title}</div>
        <div class="session-body"><div class="stage" id="stage"></div><div class="ex" id="ex"></div></div>
      </div>
      <div class="footer" id="footer"></div>`;
    Buddy.mount($('#stage'));
    $('#quit').onclick = () => {
      if (S && S.i > 0 && !S.finished && !confirm(S.kind === 'test' ? 'Stop this test? It won\'t count, but you can take it again any time.' : 'Quit this lesson? XP you\'ve earned is kept, but the lesson won\'t count as complete.')) return;
      location.hash = '#/';
    };
    renderItem();
  }

  function aliveToken() {
    const nav = navId, t = ++S.tok, s = S;
    return () => S === s && navId === nav && s.tok === t;
  }

  function updateBar() {
    $('#pfill').style.width = `${(S.i / S.items.length) * 100}%`;
    const c = $('#combo');
    c.textContent = S.combo >= 2 ? `⚡ ${S.combo} in a row` : '';
    c.classList.toggle('hot', S.combo >= 5);
  }

  const gain = n => { S.xp += n; study().xp += n; addXP(n); };

  const F = {
    handlers: {},
    set(html, cls = '') {
      const el = $('#footer');
      el.className = `footer ${cls}`;
      el.innerHTML = `<div class="footer-in">${html}</div>`;
      document.body.classList.toggle('has-foot-mic', !!$('[data-f=mic]', el));
    },
    check(onCheck, { skipLabel = 'Skip', onSkip, mic } = {}) {
      const right = onCheck ? '<button class="btn primary" data-f="check" disabled>Check</button>' : mic ? footMic(mic) : '<span></span>';
      this.set(`<button class="btn ghost" data-f="skip">${skipLabel}</button>${right}`);
      this.handlers = { check: onCheck, skip: onSkip, mic: pressMic };
    },
    enable(on = true) { const b = $('[data-f=check]'); if (b) b.disabled = !on; },
    cont(label = 'Continue', fn = next, left = '') {
      this.set(`${left || '<span></span>'}<button class="btn primary" data-f="cont">${label}</button>`);
      this.handlers = { cont: fn };
    },
    result(ok, title, detail) {
      this.set(`<div class="verdict"><span class="v-icon">${ok ? '✓' : '✕'}</span><div><b>${title}</b>${detail ? `<div class="v-detail">${detail}</div>` : ''}</div></div>
        <button class="btn ${ok ? 'good' : 'bad'}" data-f="cont">Continue</button>`, ok ? 'is-good' : 'is-bad');
      this.handlers = { cont: next };
    },
    none(html = '') { this.set(html || '<span></span>'); this.handlers = {}; },
  };

  // On phones the microphone button also sits in the bottom bar, where your thumb is.
  const footMic = label => (Speech.canListen ? `<button class="btn foot-mic" data-f="mic"><span class="mic-ico">🎤</span><span class="mic-lbl">${label}</span></button>` : '<span></span>');
  const pressMic = () => { const m = $('#ex [data-a=mic]'); if (m && !m.disabled) m.click(); };

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-f]');
    if (!b || b.disabled) return;
    const fn = F.handlers[b.dataset.f];
    if (fn) fn();
  });

  document.addEventListener('keydown', e => {
    if (!S || $('#settings').open) return;
    const typing = e.target.matches('input, textarea, select');
    if (e.key === 'Enter' && !typing) {
      const b = $('[data-f=cont]') || $('[data-f=check]:not([disabled])');
      if (b) { e.preventDefault(); b.click(); }
    } else if (/^[1-9]$/.test(e.key) && !typing) {
      const opt = $$('#ex .option:not([disabled])')[+e.key - 1];
      if (opt) opt.click();
    }
  });

  const itemLevel = it => it.lvl || (it.p && it.p.level) || (it.unit && it.unit.level) || (it.pairs && it.pairs[0].level) || 'B1';

  function grade(it, ok, { title, detail, xp = 2, say } = {}) {
    S.graded++;
    if (ok) { S.correct++; S.combo++; S.bestCombo = Math.max(S.bestCombo, S.combo); gain(xp); } else S.combo = 0;
    (it.pairs || (it.p ? [it.p] : [])).forEach(p => srs(p.key, ok));
    if (it.type === 'ask') S.talkOK.push(ok ? 1 : 0);
    save();
    // Mistakes come back once at the end of the lesson (before the conversation).
    if (!ok && !S.requeued.has(it) && it.type !== 'match' && S.kind !== 'test') {
      const again = { ...it, retry: true, tiles: it.tiles && shuffle(it.tiles), options: it.options && shuffle(it.options) };
      S.requeued.add(it); S.requeued.add(again);
      const last = S.items[S.items.length - 1];
      S.items.splice(last.type === 'dialogue' ? S.items.length - 1 : S.items.length, 0, again);
    }
    sfx(ok ? 'good' : 'bad');
    updateBar();
    const delay = AFTER_SFX;
    if (ok) {
      if ([3, 5, 10, 15].includes(S.combo)) Buddy.say(`${S.combo} richtig hintereinander!`, `${S.combo} correct in a row!`, { mood: 'happy', delay });
      else if (say) Buddy.say(say.de, say.en, { mood: 'happy', delay });
      else Buddy.say(...pick(PRAISE), { mood: 'happy', delay });
    } else if (it.p) Buddy.say(it.p.de, it.p.en, { mood: 'sad', delay });
    else if (it.q) Buddy.say(it.q.model, 'You could say this.', { mood: 'sad', delay, slow: true });
    else Buddy.set('sad');
    F.result(ok, title || (ok ? pick(GOOD_TITLES) : 'Correct answer:'), detail ?? (ok ? '' : it.p ? `<b lang="de">${esc(it.p.de)}</b> = ${esc(it.p.en)}` : ''));
  }

  function next() {
    if (!S) return;
    tickStudy();
    S.i++;
    if (S.i >= S.items.length) finishSession();
    else renderItem();
  }

  const LABELS = {
    learn: '✨ New', choice: '❓ What does this mean?', 'choice-de': '🇩🇪 How do you say this in German?',
    'listen-pick': '🎧 Which word do you hear?', article: '🎯 der, die or das?',
    build: '🧩 Translate into German', listen: '🎧 Tap what you hear', match: '🔗 Tap the matching pairs',
    speak: '🗣️ Say this out loud', type: '⌨️ Type what you hear', ask: `🗣️ Answer ${TN}`, dialogue: '💬 Conversation',
  };

  function renderItem() {
    const it = S.items[S.i];
    updateBar();
    Speech.configure({ levelMul: cfg(itemLevel(it)).rate });
    const ex = $('#ex');
    ex.onclick = null;
    ex.className = `ex ex-${it.type}`;
    const type = it.type === 'speak' && !Speech.canListen ? 'type' : it.type;
    $('.session-body').dataset.type = type;
    window.scrollTo(0, 0);
    if ($('#app').scrollTop) $('#app').scrollTop = 0; // Lena v4.1: the lesson panel scrolls by itself
    let label = LABELS[type];
    if (type === 'learn') label = it.p.kind === 'w' ? '✨ New word' : '✨ New phrase';
    const head = `<div class="ex-label">${label}${it.retry ? ' <span class="pill warn">Let\'s try that again</span>' : ''}</div>`;
    ({ learn: rLearn, choice: rChoice, 'choice-de': rChoice, 'listen-pick': rChoice, article: rArticle, build: rTiles, listen: rTiles, match: rMatch, speak: rSpeak, type: rType, ask: rAsk, dialogue: rDialogue })[type](it, ex, head, aliveToken());
    ex.classList.remove('enter'); void ex.offsetWidth; ex.classList.add('enter');
  }

  /** In hands-free mode, start listening by itself once Fritz has finished asking. */
  function autoListen(btn, alive) {
    if (SET.handsFree && Speech.canListen && Speech.micReady() && btn && !btn.disabled && alive() && !Speech.isListening() && !document.body.classList.contains('typing')) { autoStart = true; btn.click(); }
  }

  // --- New word or phrase: listen, slow down, say it ---
  function rLearn(it, ex, head, alive) {
    const p = it.p;
    const pass = cfg(p.level).pass;
    ex.innerHTML = `${head}
      <div class="phrase-card ${p.kind === 'w' ? 'word-card' : ''}">
        ${p.e ? `<div class="emoji" aria-hidden="true">${p.e}</div>` : ''}
        <div class="de" lang="de">${deHTML(p)}</div>
        <div class="en">${esc(p.en)}</div>
        ${p.g ? `<div class="gender g-${p.g}">${{ der: 'der · masculine', die: 'die · feminine', das: 'das · neuter', pl: 'die · plural' }[p.g]}</div>` : ''}
        ${p.tip ? `<div class="tip">💡 ${esc(p.tip)}</div>` : ''}
      </div>
      <div class="controls">
        <button class="btn" data-a="listen">🔊 Listen</button>
        <button class="btn" data-a="slow">🐢 Slowly</button>
        ${Speech.canListen ? '<button class="btn mic" data-a="speak">🎤 Say it</button>' : ''}
      </div>
      <div class="feedback" aria-live="polite"></div>`;
    const fb = $('.feedback', ex);
    ex.onclick = async e => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      if (b.dataset.a === 'listen') Buddy.say(p.de, p.en);
      if (b.dataset.a === 'slow') Buddy.say(p.de, p.en, { slow: true });
      if (b.dataset.a === 'speak') {
        const alts = await listenInto(b, fb, allWordsHeard(p.de));
        if (!alts || !alive()) return;
        const r = Match.pronunciation(p.de, alts);
        const first = S.pron[p.key] === undefined;
        S.pron[p.key] = Math.max(S.pron[p.key] || 0, r.score);
        fb.innerHTML = pronHTML(r, pass);
        if (r.score >= pass) { sfx('good'); if (first) gain(1); Buddy.say(...pick(PRAISE), { mood: 'happy', delay: AFTER_SFX }).then(() => alive() && Buddy.set('idle')); }
        else { sfx('bad'); Buddy.say('Fast! Hör noch einmal zu.', 'Almost! Listen once more.', { mood: 'sad', delay: AFTER_SFX }).then(() => alive() && Buddy.say(p.de, p.en, { slow: true })); }
      }
    };
    F.cont('Continue', next, Speech.canListen ? '<span class="footer-tip">Say it out loud before moving on 🎤</span>' : '');
    Buddy.say(p.de, p.en);
  }

  // --- Multiple choice: German → English, English → German, or audio → German ---
  function rChoice(it, ex, head) {
    const p = it.p;
    const mode = it.type;
    const optLabel = o => (mode === 'choice' ? `${o.kind === 'w' && o.e ? `<span class="o-emoji">${o.e}</span>` : ''}${esc(o.kind === 'w' ? short(o.en) : o.en)}` : `<span lang="de">${deHTML(o)}</span>`);
    const prompt = mode === 'choice'
      ? `<button class="speaker" data-say aria-label="Play audio">🔊</button><div class="prompt-de" lang="de">${deHTML(p)}</div>`
      : mode === 'choice-de'
        ? `${p.e && p.kind === 'w' ? `<span class="prompt-emoji">${p.e}</span>` : ''}<div class="prompt-en">„${esc(p.kind === 'w' ? short(p.en) : p.en)}“</div>`
        : '<button class="speaker big" data-say aria-label="Play audio">🔊</button><button class="speaker" data-slow aria-label="Play slowly">🐢</button>';
    ex.innerHTML = `${head}
      <div class="prompt">${prompt}</div>
      <div class="options">${it.options.map((o, i) => `<button class="option" data-k="${o.key}"><kbd>${i + 1}</kbd><span>${optLabel(o)}</span></button>`).join('')}</div>`;
    let sel = null;
    const hear = slow => Buddy.say(p.de, '', { slow, display: mode === 'listen-pick' ? '🎧 Hör gut zu!' : undefined });
    ex.onclick = e => {
      if (e.target.closest('[data-say]')) { if (mode === 'choice') Buddy.say(p.de, '…?'); else hear(false); return; }
      if (e.target.closest('[data-slow]')) { hear(true); return; }
      const o = e.target.closest('.option');
      if (!o || o.disabled) return;
      $$('.option', ex).forEach(b => b.classList.remove('sel'));
      o.classList.add('sel');
      sel = o.dataset.k;
      F.enable();
      if (mode === 'choice-de') Speech.speak(card(sel).de);
    };
    F.check(() => {
      const ok = sel === p.key;
      $$('.option', ex).forEach(b => { b.disabled = true; if (b.dataset.k === p.key) b.classList.add('right'); else if (b.dataset.k === sel) b.classList.add('wrong'); });
      grade(it, ok, { say: mode !== 'choice' ? { de: p.de, en: p.en } : null });
    }, { skipLabel: mode === 'listen-pick' ? 'Can\'t listen now' : 'Skip', onSkip: () => grade(it, false) });
    if (mode === 'choice-de') Buddy.say('Wie sagt man das auf Deutsch?', 'How do you say this in German?', { mood: 'thinking' });
    else if (mode === 'listen-pick') hear(false);
    else Buddy.say(p.de, '…?');
  }

  // --- der / die / das ---
  function rArticle(it, ex, head) {
    const p = it.p;
    ex.innerHTML = `${head}
      <div class="prompt">${p.e ? `<span class="prompt-emoji">${p.e}</span>` : ''}<div class="prompt-de" lang="de">___ ${esc(p.noun)}</div></div>
      <p class="muted">${esc(short(p.en))}</p>
      <div class="options articles">${['der', 'die', 'das'].map((a, i) => `<button class="option art-btn art-${a}" data-k="${a}"><kbd>${i + 1}</kbd><span lang="de">${a}</span></button>`).join('')}</div>
      <p class="small muted">Tip: learn every noun together with its article, and colours help: <span class="art art-der">der</span> <span class="art art-die">die</span> <span class="art art-das">das</span>.</p>`;
    let sel = null;
    ex.onclick = e => {
      const o = e.target.closest('.option');
      if (!o || o.disabled) return;
      $$('.option', ex).forEach(b => b.classList.remove('sel'));
      o.classList.add('sel');
      sel = o.dataset.k;
      F.enable();
    };
    F.check(() => {
      const ok = sel === p.article;
      $$('.option', ex).forEach(b => { b.disabled = true; if (b.dataset.k === p.article) b.classList.add('right'); else if (b.dataset.k === sel) b.classList.add('wrong'); });
      grade(it, ok, { say: { de: p.de, en: p.en }, detail: `<span lang="de">${deHTML(p)}</span>` });
    }, { onSkip: () => grade(it, false) });
    Buddy.say('Der, die oder das?', 'Masculine, feminine or neuter?', { mood: 'thinking' });
  }

  // --- Word tiles: translate (build) or dictation (listen) ---
  function rTiles(it, ex, head) {
    const p = it.p;
    const listen = it.type === 'listen';
    ex.innerHTML = `${head}
      <div class="prompt">${listen
        ? '<button class="speaker big" data-say aria-label="Play audio">🔊</button><button class="speaker" data-slow aria-label="Play slowly">🐢</button>'
        : `<div class="prompt-en">„${esc(p.en)}“</div>`}</div>
      <div class="answer-line" aria-label="Your answer"></div>
      <div class="bank">${it.tiles.map((w, i) => `<button class="tile" data-i="${i}" lang="de">${esc(w)}</button>`).join('')}</div>`;
    const line = $('.answer-line', ex);
    const chosen = [];
    const refresh = () => {
      line.innerHTML = chosen.map(i => `<button class="tile in" data-j="${i}" lang="de">${esc(it.tiles[i])}</button>`).join('');
      $$('.bank .tile', ex).forEach(t => t.classList.toggle('used', chosen.includes(+t.dataset.i)));
      F.enable(chosen.length > 0);
    };
    const play = slow => Buddy.say(p.de, '', { slow, display: '🎧 Hör gut zu!' });
    ex.onclick = e => {
      if (e.target.closest('[data-say]')) return play(false);
      if (e.target.closest('[data-slow]')) return play(true);
      const t = e.target.closest('.tile');
      if (!t || t.disabled) return;
      if (t.dataset.j !== undefined) chosen.splice(chosen.indexOf(+t.dataset.j), 1);
      else if (!chosen.includes(+t.dataset.i)) { chosen.push(+t.dataset.i); sfx('tick'); }
      refresh();
    };
    F.check(() => {
      const ans = chosen.map(i => it.tiles[i]).join(' ');
      const ok = Match.norm(ans) === Match.norm(tilesOf(p.de).join(' '));
      $$('.tile', ex).forEach(t => { t.disabled = true; });
      line.classList.add(ok ? 'right' : 'wrong');
      grade(it, ok, { say: { de: p.de, en: p.en }, detail: ok ? `<span lang="de">${esc(p.de)}</span> = ${esc(p.en)}` : undefined });
    }, { skipLabel: listen ? 'Can\'t listen now' : 'Skip', onSkip: () => grade(it, false) });
    if (listen) play(false);
    else Buddy.say('Wie sagt man das?', 'How do you say that?', { mood: 'thinking' });
  }

  // --- Match pairs ---
  function rMatch(it, ex, head) {
    const left = shuffle(it.pairs), right = shuffle(it.pairs);
    ex.innerHTML = `${head}
      <div class="match">
        <div class="col">${left.map(p => `<button class="mtile" data-side="de" data-k="${p.key}" lang="de">${deHTML(p)}</button>`).join('')}</div>
        <div class="col">${right.map(p => `<button class="mtile" data-side="en" data-k="${p.key}">${p.e && p.kind === 'w' ? `${p.e} ` : ''}${esc(short(p.en))}</button>`).join('')}</div>
      </div>`;
    let selDe = null, selEn = null, misses = 0, done = 0;
    ex.onclick = e => {
      const b = e.target.closest('.mtile');
      if (!b || b.disabled) return;
      const side = b.dataset.side;
      $$(`.mtile[data-side=${side}]`, ex).forEach(x => x.classList.remove('sel'));
      b.classList.add('sel');
      if (side === 'de') { selDe = b; Speech.speak(card(b.dataset.k).de); } else selEn = b;
      if (!selDe || !selEn) return;
      if (selDe.dataset.k === selEn.dataset.k) {
        [selDe, selEn].forEach(x => { x.classList.remove('sel'); x.classList.add('right'); x.disabled = true; });
        done++;
        sfx('tick');
      } else {
        misses++;
        sfx('bad');
        [selDe, selEn].forEach(x => { x.classList.remove('sel'); x.classList.add('shake'); setTimeout(() => x.classList.remove('shake'), 450); });
      }
      selDe = selEn = null;
      if (done === it.pairs.length) grade(it, misses <= 1, { title: misses ? `All matched, ${misses} slip${misses > 1 ? 's' : ''}` : 'Perfect match!', detail: '', xp: 3 });
    };
    F.check(null, { onSkip: () => grade(it, false, { detail: 'These come back in your Practice sessions.' }) });
    Buddy.say('Finde die Paare!', 'Find the pairs!');
  }

  // --- Speaking drill ---
  function rSpeak(it, ex, head, alive) {
    const p = it.p;
    const pass = cfg(p.level).pass;
    let tries = 0;
    ex.innerHTML = `${head}
      <div class="phrase-card ${p.kind === 'w' ? 'word-card' : ''}">
        ${p.e && p.kind === 'w' ? `<div class="emoji" aria-hidden="true">${p.e}</div>` : ''}
        <div class="de" lang="de">${deHTML(p)}</div>
        <div class="en">${esc(p.en)}</div>
      </div>
      <div class="controls center">
        <button class="btn small" data-a="listen">🔊 Listen</button>
        <button class="btn small" data-a="slow">🐢 Slowly</button>
      </div>
      <button class="mic-big" data-a="mic"><span class="mic-ico">🎤</span><span class="mic-lbl">Tap and speak</span></button>
      <div class="feedback" aria-live="polite"></div>`;
    const fb = $('.feedback', ex);
    ex.onclick = async e => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      if (b.dataset.a === 'listen') return Buddy.say(p.de, p.en);
      if (b.dataset.a === 'slow') return Buddy.say(p.de, p.en, { slow: true });
      const alts = await listenInto(b, fb, allWordsHeard(p.de));
      if (!alts || !alive()) return;
      const r = Match.pronunciation(p.de, alts);
      S.pron[p.key] = Math.max(S.pron[p.key] || 0, r.score);
      fb.innerHTML = pronHTML(r, pass);
      if (r.score >= pass) {
        b.disabled = true;
        grade(it, true, { title: `${r.score}%: ${pick(['Sehr gut!', 'Klasse!', 'Wunderbar!', 'Sauber!'])}`, detail: 'Great pronunciation.', xp: r.score >= 90 ? 3 : 2 });
      } else if (++tries >= 2) {
        b.disabled = true;
        grade(it, false, { title: 'Keep practising this one', detail: `<b lang="de">${esc(p.de)}</b>. It'll come back in Practice.` });
      } else {
        sfx('bad');
        Buddy.say('Fast! Hör noch einmal zu.', 'Almost! Listen once more.', { mood: 'sad', delay: AFTER_SFX })
          .then(() => alive() && Buddy.say(p.de, p.en, { slow: true }))
          .then(() => alive() && Buddy.set('idle'));
      }
    };
    F.check(null, { skipLabel: 'Can\'t speak now', onSkip: next, mic: 'Speak' });
    Buddy.say(p.de, p.en);
  }

  // --- Typing fallback for browsers without speech recognition ---
  function rType(it, ex, head) {
    const p = it.p;
    ex.innerHTML = `${head}
      <div class="prompt"><button class="speaker big" data-say aria-label="Play audio">🔊</button><button class="speaker" data-slow aria-label="Play slowly">🐢</button></div>
      <form class="typebox"><input lang="de" autocomplete="off" spellcheck="false" placeholder="Type in German…" aria-label="Your answer"></form>`;
    const input = $('input', ex);
    const play = slow => Buddy.say(p.de, '', { slow, display: '🎧 Hör gut zu!' });
    ex.onclick = e => { if (e.target.closest('[data-say]')) play(false); if (e.target.closest('[data-slow]')) play(true); };
    input.oninput = () => F.enable(input.value.trim().length > 0);
    const check = () => {
      const res = Match.sameSentence(input.value, p.de);
      input.disabled = true;
      grade(it, !!res, { title: res === 'typo' ? 'Correct, but mind the spelling' : undefined, detail: res ? `<span lang="de">${esc(p.de)}</span>` : undefined, say: { de: p.de, en: p.en } });
    };
    $('form', ex).onsubmit = e => { e.preventDefault(); if (input.value.trim() && !input.disabled) check(); };
    F.check(check, { onSkip: () => grade(it, false) });
    play(false);
    setTimeout(() => input.focus(), 100);
  }

  // Shared answer controls for questions and conversations
  const answerControls = () => `
    <div class="turn-controls">
      ${Speech.canListen ? '<button class="mic-big small" data-a="mic"><span class="mic-ico">🎤</span><span class="mic-lbl">Answer</span></button>' : ''}
      <div class="row">
        <button class="btn small" data-a="repeat">🔁 Repeat</button>
        <button class="btn small" data-a="slow">🐢 Slowly</button>
        <button class="btn small" data-a="hint">💡 Hint</button>
      </div>
    </div>
    <form class="typebox"><input lang="de" autocomplete="off" spellcheck="false" placeholder="${Speech.canListen ? '…or type your answer' : 'Type your answer in German'}" aria-label="Your answer"><button class="btn small">Send</button></form>
    <div class="feedback" aria-live="polite"></div>`;

  // --- Fritz asks you a personal question ---
  function rAsk(it, ex, head, alive) {
    const q = it.q;
    const thr = cfg(it.lvl).resp;
    let tries = 0, hinted = false, busy = false;
    ex.innerHTML = `${head}
      ${S.kind === 'daily' ? `<div class="ask-from">${it.from.icon} ${esc(it.from.sub)} · ${it.from.level}</div>` : ''}
      <div class="ask-card"><div class="q-de" lang="de">${esc(q.de)}</div><div class="en">${esc(q.en)}</div></div>
      ${answerControls()}`;
    const fb = $('.feedback', ex), input = $('input', ex), mic = $('[data-a=mic]', ex);
    const ask = () => Buddy.say(q.de, q.en).then(() => autoListen(mic, alive));

    async function answer(alts) {
      if (busy) return;
      busy = true;
      const r = Match.response(alts, q.expect);
      if (r.score >= thr) {
        $$('button, input', ex).forEach(b => { b.disabled = true; });
        const alt = Match.norm(r.heard) !== Match.norm(q.model) ? `<br>💡 Also natural: <b lang="de">„${esc(q.model)}“</b>` : '';
        grade(it, true, { title: pick(['Gute Antwort!', 'Super gesagt!', 'Klingt natürlich!', 'Genau so!']), detail: `You said: „${esc(r.heard)}“${alt}`, xp: hinted ? 2 : 3 });
        return;
      }
      tries++;
      if (tries >= 2) {
        $$('button, input', ex).forEach(b => { b.disabled = true; });
        grade(it, false, { title: 'Here\'s one way to answer:', detail: `<b lang="de">„${esc(q.model)}“</b> Say it out loud to practise!` });
        return;
      }
      sfx('bad');
      fb.innerHTML = `<div class="heard">${TN} heard: „${esc(r.heard)}“</div><div class="hint">That doesn't quite answer the question. Try again, or tap 💡 Hint.</div>`;
      busy = false; // you can answer again straight away, even while Fritz is still talking
      await Buddy.say('Hmm, noch einmal, bitte!', 'Hmm, once more, please!', { mood: 'sad', delay: AFTER_SFX });
      if (alive() && !Speech.isListening()) { Buddy.set('idle'); autoListen(mic, alive); }
    }

    ex.onclick = async e => {
      const b = e.target.closest('[data-a]');
      if (!b || b.disabled) return;
      const a = b.dataset.a;
      if (a === 'repeat') ask();
      if (a === 'slow') Buddy.say(q.de, q.en, { slow: true });
      if (a === 'hint') {
        hinted = true;
        fb.innerHTML = `<div class="hint">💡 You could say: <b lang="de">„${esc(q.model)}“</b>. Change the details to make it about you!</div>`;
        Buddy.say(q.model, 'You could say this…', { slow: true, mood: 'thinking' });
      }
      if (a === 'mic' && !busy) {
        const alts = await listenInto(b, fb, goodAnswer(q.expect, thr));
        if (alts && alive()) answer(alts);
      }
    };
    $('form', ex).onsubmit = e => { e.preventDefault(); const v = input.value.trim(); if (!v || busy) return; input.value = ''; answer([v]); };
    F.check(null, { mic: 'Answer', skipLabel: 'Skip question', onSkip: () => grade(it, false, { title: 'Skipped. One way to answer:', detail: `<b lang="de">„${esc(q.model)}“</b>` }) });
    ask();
  }

  // --- Role-play conversation ---
  function rDialogue(it, ex, head, alive) {
    const d = it.unit.dialogue;
    const thr = cfg(it.unit.level).resp;
    let ti = 0, tries = 0, hinted = false, busy = false;
    ex.innerHTML = `${head}
      ${S.kind === 'daily' ? `<div class="ask-from">${it.unit.icon} ${esc(it.unit.sub)} · ${it.unit.level}</div>` : ''}
      <p class="scene">🎬 ${esc(d.scene)}</p>
      <div class="chat" aria-live="polite"></div>
      ${answerControls()}`;
    const chat = $('.chat', ex), fb = $('.feedback', ex), input = $('input', ex), mic = $('[data-a=mic]', ex);
    const add = (who, text, en, ok) => {
      chat.insertAdjacentHTML('beforeend', `<div class="msg ${who} ${ok === true ? 'ok' : ok === false ? 'no' : ''}"><div lang="de">${esc(text)}</div>${en ? `<small class="en">${esc(en)}</small>` : ''}</div>`);
      chat.scrollTop = chat.scrollHeight;
    };
    const turn = () => d.turns[ti];
    const status = () => { F.none(`<span class="turn-count">Turn ${Math.min(ti + 1, d.turns.length)} of ${d.turns.length}</span>${footMic('Answer')}`); F.handlers = { mic: pressMic }; };

    async function botTurn() {
      tries = 0; hinted = false;
      add('bot', turn().de, turn().en);
      status();
      const myTurn = ti;
      await Buddy.say(turn().de, turn().en);
      if (ti === myTurn && !busy) autoListen(mic, alive);
    }

    async function answer(alts) {
      if (busy || ti >= d.turns.length) return;
      busy = true;
      const t = turn();
      const r = Match.response(alts, t.expect);
      const ok = r.score >= thr;
      add('me', r.heard, null, ok);
      if (ok) {
        S.dlg[ti] = tries === 0 && !hinted ? 1 : 0.6;
        gain(3);
        sfx('good');
        fb.innerHTML = '';
        await Buddy.say(...pick(PRAISE), { mood: 'happy', delay: AFTER_SFX });
        await new Promise(r => setTimeout(r, TIMING.nextTurn));
        if (!alive()) return;
        ti++;
        busy = false;
        if (ti < d.turns.length) botTurn(); else finish();
      } else {
        tries++;
        sfx('bad');
        fb.innerHTML = `<div class="hint">${TN} didn't expect that answer. ${tries >= 2 ? `Try something like: <b lang="de">„${esc(t.model)}“</b>` : 'Try again, or tap 💡 Hint.'}</div>`;
        if (tries >= 2) {
          F.set(`<button class="btn ghost" data-f="skipturn">Skip turn →</button>${footMic('Try again')}`);
          F.handlers = { mic: pressMic, skipturn: () => { S.dlg[ti] = 0; ti++; fb.innerHTML = ''; busy = false; if (ti < d.turns.length) botTurn(); else finish(); } };
        }
        busy = false; // you can answer again straight away, even while Fritz is still talking
        const turnNow = ti;
        await Buddy.say('Hmm, das habe ich nicht ganz verstanden. Noch einmal, bitte!', 'Hmm, I didn\'t quite get that. Once more, please!', { mood: 'sad', delay: AFTER_SFX });
        if (alive() && ti === turnNow && !Speech.isListening()) { Buddy.set('idle'); autoListen(mic, alive); }
      }
    }

    async function finish() {
      const [de, en] = d.outro;
      add('bot', de, en);
      F.none();
      $('.turn-controls', ex).classList.add('hidden');
      $('form', ex).classList.add('hidden');
      await Buddy.say(de, en, { mood: 'happy' });
      if (alive()) F.cont('Finish 🎉');
    }

    ex.onclick = async e => {
      const b = e.target.closest('[data-a]');
      if (!b || ti >= d.turns.length) return;
      const a = b.dataset.a;
      if (a === 'repeat') Buddy.say(turn().de, turn().en);
      if (a === 'slow') Buddy.say(turn().de, turn().en, { slow: true });
      if (a === 'hint') {
        hinted = true;
        fb.innerHTML = `<div class="hint">💡 You could say: <b lang="de">„${esc(turn().model)}“</b></div>`;
        Buddy.say(turn().model, 'You could say this…', { slow: true, mood: 'thinking' });
      }
      if (a === 'mic' && !busy) {
        const alts = await listenInto(b, fb, goodAnswer(turn().expect, thr));
        if (alts && alive()) answer(alts);
      }
    };
    $('form', ex).onsubmit = e => { e.preventDefault(); const v = input.value.trim(); if (!v) return; input.value = ''; answer([v]); };

    F.none();
    Buddy.say('Jetzt sprechen wir zusammen!', 'Now let\'s have a conversation!').then(() => alive() && botTurn());
  }

  // ---------- results ----------
  /** The study-session part of a results screen: time so far, or (once it's long enough) stop or keep going. */
  function studyHTML(st) {
    const mins = Math.max(1, Math.round(st.ms / 60000));
    if (st.ms < sessionMs()) return `<p class="study-left">⏱ ${mins} of ${SET.sessionMin || 15} min · session ${st.n}</p>`;
    return `<div class="study-done">
        <div class="sd-top"><span class="sd-ico" aria-hidden="true">⏱</span><div><b>Session ${st.n} done · ${mins} min</b>
          <small>${st.lessons} ${st.lessons === 1 ? 'lesson' : 'lessons'} · +${st.xp} XP · your progress is saved</small></div></div>
        <p>Stop here and come back any time, or keep going with the next session.</p>
        <div class="sd-actions"><button class="btn" data-f="finish">✓ Finish for now</button><button class="btn primary" data-f="keepgoing">Keep going →</button></div>
      </div>`;
  }
  /** Go to a page; if we're already there (say, the same lesson again), start it afresh. */
  const goHash = h => { if (location.hash === h) route(); else location.hash = h; };
  /** Footer and handlers of a results screen; "Keep going" in a finished study session starts the next one. */
  function resultsFooter(left, right, handlers, primary) {
    F.set(left + right);
    F.handlers = {
      ...handlers,
      finish: () => { closeStudy(); location.hash = '#/'; setTimeout(() => toast('✓ Progress saved. Bis bald!'), 300); },
      keepgoing: () => { closeStudy(); primary(); },
    };
  }

  function finishTest(st) {
    const lvl = S.part, L = levelInfo(lvl);
    const score = S.graded ? S.correct / S.graded : 0;
    const ok = score >= TEST_PASS;
    const units = UNITS.filter(u => u.level === lvl);
    const learned = levelDone(lvl);
    const prev = P.levels[lvl];
    if (ok) P.levels[lvl] = { score: Math.max(Math.round(score * 100), prev ? prev.score : 0), at: Date.now() };
    gain(ok ? 20 : 5);
    save();
    updateHeader();
    const nl = LEVEL_ORDER[LEVEL_ORDER.indexOf(lvl) + 1];
    const ns = nextStep();
    const prons = Object.values(S.pron);
    const pct = v => `${Math.round(v * 100)}%`;
    const mins = Math.max(1, Math.round((Date.now() - S.t0) / 60000));
    $('#pfill').style.width = '100%';
    $('.session-body').dataset.type = 'results';
    document.body.classList.remove('typing', 'has-foot-mic');
    $('#ex').className = 'ex';
    $('#ex').innerHTML = `
      <div class="results test-results ${ok ? 'passed' : ''}">
        <div class="lvl-big"><span class="badge lvl-${lvl}">${lvl}</span>${ok ? '<i>✓</i>' : ''}</div>
        <h2>${ok ? `Niveau ${lvl} geschafft! 🎉` : 'Noch nicht ganz.'}</h2>
        <p class="muted">${ok ? `You passed the ${lvl} · ${esc(L.name)} test with ${pct(score)}. Your level: <b>${myLevel()}</b>.${learned ? '' : ` The ${lvl} lessons are now open to skip, and the next level is unlocked.`}`
          : `${pct(score)} this time: ${TEST_PASS * 100}% passes ${lvl}. Practise the ${esc(L.name)} lessons, then try again.`}</p>
        <div class="result-grid">
          <div class="rtile xp"><small>Score</small><b>${pct(score)}</b></div>
          <div class="rtile"><small>Correct</small><b>${S.correct} / ${S.graded}</b></div>
          ${prons.length ? `<div class="rtile"><small>Pronunciation</small><b>${Math.round(avg(prons))}%</b></div>` : ''}
          ${S.talkOK.length ? `<div class="rtile"><small>Answers</small><b>${pct(avg(S.talkOK))}</b></div>` : ''}
          <div class="rtile"><small>Time</small><b>${mins} min</b></div>
        </div>
        ${studyHTML(st)}
      </div>`;
    // Passed without doing the lessons (finding your level): the next level's test comes next.
    // Passed after the lessons: on to the next level's lessons. Not passed: practise this level.
    const goTest = l => () => goHash(`#/test/${l}`);
    const goNext = () => goHash(ns ? `#/lesson/${ns.unit.id}/${ns.part.id}` : '#/');
    let left, right, primary;
    if (ok && !learned && nl) {
      primary = goTest(nl);
      left = `<button class="btn ghost" data-f="nextstep">Start learning here</button>`;
      right = `<button class="btn primary" data-f="nexttest">📝 Try the ${nl} test →</button>`;
    } else if (ok) {
      primary = goNext;
      left = nl && !cleared(nl) ? `<button class="btn ghost" data-f="nexttest">📝 ${nl} test</button>` : '<span></span>';
      right = ns ? `<button class="btn primary" data-f="nextstep">Next: ${esc(ns.unit.sub)} →</button>` : '<button class="btn primary" data-f="home">Continue</button>';
    } else {
      const first = units.find(u => !unitDone(u)) || units[0];
      primary = () => goHash(isUnlocked(first) ? `#/lesson/${first.id}/${(PARTS.find(pt => !partResult(first, pt.id)) || PARTS[0]).id}` : '#/');
      left = '<button class="btn ghost" data-f="again">↻ Try again</button>';
      right = `<button class="btn primary" data-f="practise">Practise ${lvl} →</button>`;
    }
    resultsFooter(left, right, { again: () => startSession('test', null, lvl), nexttest: nl ? goTest(nl) : null, nextstep: goNext, home: () => { location.hash = '#/'; }, practise: primary }, primary);
    sfx(ok ? 'win' : 'bad');
    if (ok) confetti();
    Buddy.say(...(ok ? ['Ausgezeichnet! Du sprichst super Deutsch!', 'Excellent! Your German sounds great!'] : ['Geschafft! Übung macht den Meister.', 'Done! Practice makes perfect.']), { mood: ok ? 'happy' : 'neutral', delay: 400 });
  }

  function finishSession() {
    S.finished = true;
    S.tok++;
    const st = tickStudy();
    st.lessons++;
    save();
    if (S.kind === 'test') return finishTest(st);
    const acc = S.graded ? S.correct / S.graded : 1;
    const prons = Object.values(S.pron);
    const pron = prons.length ? avg(prons) / 100 : null;
    const dlgItem = S.items.find(x => x.type === 'dialogue');
    const dlg = dlgItem ? avg(dlgItem.unit.dialogue.turns.map((_, i) => S.dlg[i] || 0)) : null;
    const parts = [[acc, 0.4], [pron, 0.3], [dlg, 0.3]].filter(([v]) => v !== null);
    const overall = parts.reduce((s, [v, w]) => s + v * w, 0) / parts.reduce((s, [, w]) => s + w, 0);
    const stars = overall >= 0.85 ? 3 : overall >= 0.6 ? 2 : 1;
    let unitFinished = false;

    if (S.kind === 'lesson') {
      const u = S.unit;
      const was = unitDone(u);
      P.units[u.id] = P.units[u.id] || { parts: {} };
      const prev = P.units[u.id].parts[S.part];
      P.units[u.id].parts[S.part] = { stars: Math.max(stars, prev ? prev.stars : 0), best: Math.max(Math.round(overall * 100), prev ? prev.best : 0), done: Date.now() };
      const cardsOf = S.part === 'words' ? u.wordCards : S.part === 'phrases' ? u.phraseCards : [];
      cardsOf.forEach(c => { if (!P.cards[c.key]) P.cards[c.key] = { box: 1, due: Date.now() + DAY }; });
      gain(prev ? 10 : 15);
      unitFinished = !was && unitDone(u);
      if (unitFinished) gain(10);
    } else gain(5);
    save();

    const ns = nextStep();
    const mins = Math.max(1, Math.round((Date.now() - S.t0) / 60000));
    const pct = v => (v === null ? '—' : `${Math.round(v * 100)}%`);
    const reviewList = S.kind === 'lesson' && S.part !== 'talk' ? (S.part === 'words' ? S.unit.wordCards : S.unit.phraseCards) : [];
    const talkPct = S.talkOK.length ? avg(S.talkOK) : null;
    $('#pfill').style.width = '100%';
    $('.session-body').dataset.type = 'results';
    document.body.classList.remove('typing', 'has-foot-mic');
    $('#ex').className = 'ex';
    $('#ex').innerHTML = `
      <div class="results">
        <div class="big-stars">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}" style="animation-delay:${0.15 + i * 0.2}s">★</span>`).join('')}</div>
        <h2>${unitFinished ? 'Einheit geschafft! 🎉' : stars === 3 ? 'Ausgezeichnet!' : stars === 2 ? 'Gut gemacht!' : 'Weiter so!'}</h2>
        <p class="muted">${S.kind === 'lesson' ? `${partOf(S.part).icon} ${partOf(S.part).name} complete: ${esc(S.unit.sub)}${unitFinished ? '. The whole unit is done and the next one is unlocked!' : ''}` : S.kind === 'review' ? 'Practice complete' : 'Daily talk complete'}</p>
        <div class="result-grid">
          <div class="rtile xp"><small>Total XP</small><b>+${S.xp}</b></div>
          <div class="rtile"><small>Accuracy</small><b>${pct(acc)}</b></div>
          <div class="rtile"><small>Pronunciation</small><b>${pct(pron)}</b></div>
          ${talkPct !== null ? `<div class="rtile"><small>Answers</small><b>${pct(talkPct)}</b></div>` : ''}
          ${dlg !== null ? `<div class="rtile"><small>Conversation</small><b>${pct(dlg)}</b></div>` : ''}
          <div class="rtile"><small>Best combo</small><b>⚡ ${S.bestCombo}</b></div>
          <div class="rtile"><small>Time</small><b>${mins} min</b></div>
        </div>
        ${studyHTML(st)}
        ${reviewList.length ? `<details class="review"><summary>${S.part === 'words' ? 'Words' : 'Phrases'} from this lesson</summary>
          <ul>${reviewList.map(p => `<li><button class="speaker sm" data-say="${p.key}" aria-label="Play">🔊</button><span lang="de">${p.e && p.kind === 'w' ? `${p.e} ` : ''}${deHTML(p)}</span><small>${esc(p.en)}</small></li>`).join('')}</ul></details>` : ''}
      </div>`;
    $('#ex').onclick = e => { const b = e.target.closest('[data-say]'); if (b) { const p = card(b.dataset.say); Buddy.say(p.de, p.en); } };
    const again = S.kind === 'lesson' ? (u => () => startSession('lesson', u, S.part))(S.unit) : S.kind === 'review' ? () => startSession('review') : () => startSession('daily');
    // Just finished every lesson of a level: its test comes next.
    const testNow = S.kind === 'lesson' && unitFinished && levelDone(S.unit.level) && !cleared(S.unit.level) ? S.unit.level : null;
    const go = () => goHash(testNow ? `#/test/${testNow}` : ns ? `#/lesson/${ns.unit.id}/${ns.part.id}` : '#/');
    resultsFooter('<button class="btn ghost" data-f="again">↻ Again</button>',
      testNow ? `<button class="btn primary" data-f="go">📝 Take the ${testNow} level test →</button>`
        : ns ? `<button class="btn primary" data-f="go">Next: ${esc(ns.unit.sub)} · ${ns.part.icon} ${ns.part.name} →</button>` : '<button class="btn primary" data-f="go">Continue</button>',
      { again, go }, go);
    sfx('win');
    confetti();
    const line = unitFinished ? ['Einheit geschafft! Du bist super!', 'Unit complete! You\'re amazing!']
      : stars === 3 ? ['Ausgezeichnet! Du sprichst super Deutsch!', 'Excellent! Your German sounds great!']
      : stars === 2 ? ['Gut gemacht! Weiter so!', 'Well done! Keep it up!'] : ['Geschafft! Übung macht den Meister.', 'Done! Practice makes perfect.'];
    Buddy.say(...line, { mood: 'happy', delay: 400 });
  }

  // ---------- home / course map ----------
  const starsHTML = n => [1, 2, 3].map(i => `<span class="${i <= n ? 'on' : ''}">★</span>`).join('');

  function unitCard(u, ns) {
    if (!isUnlocked(u)) {
      return `<div class="unit locked" title="Finish the previous unit to unlock">
        <div class="u-head"><span class="u-icon">🔒</span><div><span class="u-title" lang="de">${esc(u.title)}</span><span class="u-sub">${esc(u.sub)}</span></div></div>
        <div class="u-meta">${u.words.length} words · ${u.phrases.length} phrases · ${u.questions.length + u.dialogue.turns.length} speaking turns</div></div>`;
    }
    const isNextUnit = ns && ns.unit === u;
    return `<div class="unit ${unitDone(u) ? 'done' : ''} ${isNextUnit ? 'next' : ''}">
      ${isNextUnit ? '<span class="u-flag">Up next</span>' : ''}
      <div class="u-head"><span class="u-icon">${u.icon}</span><div><span class="u-title" lang="de">${esc(u.title)}</span><span class="u-sub">${esc(u.sub)}</span></div></div>
      <div class="parts">${PARTS.map(pt => {
        const r = partResult(u, pt.id);
        const nx = isNextUnit && ns.part === pt;
        return `<a class="part ${r ? 'done' : ''} ${nx ? 'next' : ''}" href="#/lesson/${u.id}/${pt.id}" title="${pt.name}${r ? `: ${r.stars}★` : ''}"><span>${pt.icon}</span>${pt.name}${r ? '<i>✓</i>' : ''}</a>`;
      }).join('')}</div>
      <span class="stars">${starsHTML(unitStars(u))}</span></div>`;
  }

  /** Your level, and the test to take next. */
  function levelCard() {
    const lv = myLevel(), t = nextTest();
    const r = lv && P.levels[lv];
    return `<div class="level-card">
      <span class="badge lvl-${lv || 'A0'}">${lv || '?'}</span>
      <div><b>${lv ? `Your level: ${lv} · ${esc(levelInfo(lv).name)}` : 'Your level: not tested'}</b>
        <small>${lv ? `Passed ${new Date(r.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} with ${r.score}%` : '12 questions, about 4 minutes. Pass one to skip ahead.'}</small></div>
      ${t ? `<a class="btn small" href="#/test/${t}">📝 ${lv ? `${t} test` : 'Find my level'}</a>` : '<span class="pill">🏆 All levels</span>'}
    </div>`;
  }

  // ---------- the tutor's welcome video (Lena v4.2) ----------
  const WV_SEEN = 'fritz-welcome-seen';
  function welcomeCard() {
    const v = window.WELCOME_VIDEO;
    if (!v) return '';
    const seen = localStorage.getItem(WV_SEEN);
    return `<div class="welcome-card${seen ? ' seen' : ''}">
      <button class="wv-play" aria-label="Play ${esc(TN)}'s welcome video">
        <img src="${v.poster}" alt="" loading="lazy"><span class="wv-btn">▶</span>
      </button>
      <div class="wv-text"><b>👋 Meet ${esc(TN)}</b><small>${seen ? 'Watch her welcome again' : `A ${v.secs}-second hello from your teacher`}</small></div>
    </div>`;
  }
  function playWelcome(card) {
    const v = window.WELCOME_VIDEO;
    Speech.stopAll();
    card.classList.remove('seen');
    card.classList.add('playing');
    card.innerHTML = `<video src="${v.src}" poster="${v.poster}" playsinline controls autoplay></video>
      <div class="wv-text"><b lang="de">${esc(v.de)}</b><small>${esc(v.en)}</small></div>`;
    const el = card.querySelector('video');
    el.play().catch(() => {});
    el.addEventListener('ended', () => localStorage.setItem(WV_SEEN, '1'));
    // v4.2.9: on a phone the card sits low on the page, so the video opened half below the screen.
    // Bring it into view; and rest her 3D video meanwhile (an iPhone has little memory for both).
    requestAnimationFrame(() => card.scrollIntoView({ block: 'center', behavior: 'smooth' }));
    const head = window.Lena && window.Lena.head;
    if (head && head.isRunning) {
      head.stop();
      const wake = () => { if (!document.hidden) head.start(); };
      ['pause', 'ended', 'error'].forEach(ev => el.addEventListener(ev, wake));
      window.addEventListener('hashchange', wake, { once: true }); // left the home screen mid-video
    }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.wv-play');
    if (b) playWelcome(b.closest('.welcome-card'));
  });

  function renderHome() {
    navId++;
    if (S && !S.finished) tickStudy(); // a lesson left half-way still counts towards the study session
    S = null;
    keepAwake(false);
    micState(null);
    Speech.stopAll();
    Speech.configure({ levelMul: 1 });
    document.body.classList.remove('in-session');
    const ns = nextStep();
    const doneUnits = UNITS.filter(unitDone).length;
    const started = UNITS.some(u => P.units[u.id]);
    const due = dueCards().length;
    const hasCards = Object.keys(P.cards).length > 0;
    const goalPct = Math.min(100, (todayXP() / SET.dailyGoal) * 100);
    const totalWords = UNITS.reduce((s, u) => s + u.words.length, 0);
    app.innerHTML = `
      <section class="hero">
        <div class="hero-stage" id="stage"></div>
        <div class="hero-text">
          <span class="version">${window.FRITZ_EDITION || 'Fritz v2.2'}</span>
          <h1>Learn to <em>speak</em> German.</h1>
          <p>${TN} talks, you answer out loud, and ${T_HE} listens. ${UNITS.length} units (${UNITS.length * 3} short lessons, ${totalWords} words) take you from your first <b lang="de">„Hallo!“</b> to nuanced debates.</p>
          <div class="hero-actions">
            ${dueTest() ? `<a class="btn primary big" href="#/test/${dueTest()}">📝 Take the ${dueTest()} level test</a>` : ''}
            ${ns ? `<a class="btn ${dueTest() ? '' : 'primary'} big" href="#/lesson/${ns.unit.id}/${ns.part.id}">▶ ${started ? 'Continue' : 'Start'}: ${esc(ns.unit.sub)} · ${ns.part.icon} ${ns.part.name}</a>` : '<span class="btn big good">🏆 Course complete!</span>'}
            <a class="btn big talk-btn" href="#/talk">🗣️ Daily talk</a>
            ${hasCards ? `<a class="btn big" href="#/review">🔁 Practice${due ? ` <span class="pill">${due} due</span>` : ''}</a>` : ''}
          </div>
          ${welcomeCard()}
          <div class="goal-card">
            <div class="goal-top"><b>🎯 Daily goal</b><span>${todayXP()} / ${SET.dailyGoal} XP</span></div>
            <div class="bar"><span style="width:${goalPct}%"></span></div>
            <div class="goal-meta"><span>🔥 ${streakNow()}-day streak</span><span>📚 ${wordsLearned()} words</span><span>${doneUnits} / ${UNITS.length} units</span></div>
            ${studyOpen() ? `<div class="goal-meta"><span>⏱ Session ${P.study.n}: ${Math.round(P.study.ms / 60000)} of ${SET.sessionMin || 15} min</span></div>` : ''}
          </div>
          ${levelCard()}
          ${Speech.iosHomeScreen ? `<div class="notice ios-note"><b>🎤 To speak with ${TN} on iPhone, use Safari.</b> Apple doesn't let Home Screen web apps use speech recognition.
              <a class="btn small primary" href="x-safari-${esc(location.href.split('#')[0])}">Open in Safari</a>
              <small>Then, to fix your icon: delete this one, and in Safari tap Share → Add to Home Screen again. The new icon opens in Safari.</small></div>`
            : Speech.canListen ? '' : '<p class="notice">🎤 Voice input isn\'t available in this browser. Use Chrome, Edge or Safari to speak; for now you can type your answers.</p>'}
        </div>
      </section>
      ${COURSE.map(L => {
        const units = UNITS.filter(u => u.level === L.level);
        const fin = units.filter(unitDone).length;
        return `<section class="level">
          <div class="level-head"><span class="badge lvl-${L.level}">${L.level}</span><div><h2>${esc(L.name)} <small>${fin}/${units.length}</small></h2><p>${esc(L.desc)}</p>
            ${P.levels[L.level] ? `<a class="lvl-test passed" href="#/test/${L.level}" title="Passed with ${P.levels[L.level].score}%. Take it again">✓ ${L.level} passed</a>`
              : cleared(L.level) ? `<span class="lvl-test passed" title="You passed a higher level">✓ ${L.level}</span>`
              : `<a class="lvl-test ${levelDone(L.level) ? 'due' : ''}" href="#/test/${L.level}" title="12 questions, about 4 minutes. Pass to reach ${L.level}${fin < units.length ? ' and skip ahead' : ''}">📝 ${L.level} test${fin < units.length ? ' · skip ahead' : ''}</a>`}</div></div>
          <div class="units">${units.map(u => unitCard(u, ns)).join('')}</div>
        </section>`;
      }).join('')}
      ${SET.unlockAll ? '' : '<p class="muted center small">Already know some German? Turn on <b>Unlock all lessons</b> in ⚙️ Settings.</p>'}`;
    Buddy.mount($('#stage'));
    const greet = !started ? ['Hallo! Ich bin Fritz. Lass uns Deutsch sprechen!', 'Hi! I\'m Fritz. Let\'s speak German!']
      : due ? ['Willkommen zurück! Deine Wiederholungen warten auf dich.', `Welcome back! ${due} words and phrases are ready for review.`]
      : ['Willkommen zurück! Wollen wir ein bisschen plaudern?', 'Welcome back! Shall we have a little chat?'];
    Buddy.say(...greet, { silent: !interacted });
  }

  // ---------- settings ----------
  function setupSettings() {
    const dlg = $('#settings');
    const voiceSel = $('#voice-select');
    Speech.onVoices((list, current) => {
      voiceSel.innerHTML = list.length
        ? list.map(v => `<option value="${esc(v.voiceURI)}" ${current && v.voiceURI === current.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')
        : '<option value="">Default voice</option>';
      $('#voice-note').textContent = list.length ? 'Tip: voices marked “Natural”, “Online”, “Premium” or “Enhanced” sound the most human. Press 🔊 Test voice to compare.'
        : `No German voice found on this device. ${TN} will still speak, but may sound English. Add a German voice in your system's speech settings.`;
    });
    $('#settings-btn').onclick = () => {
      $('#rate').value = SET.rate;
      $('#rate-val').textContent = `${SET.rate}×`;
      $('#show-en').checked = SET.showEnglish;
      $('#unlock-all').checked = SET.unlockAll;
      $('#sfx').checked = SET.sfx;
      $('#hands-free').checked = SET.handsFree;
      $('#recorded').checked = SET.recorded;
      voiceSel.closest('label').classList.toggle('dim', SET.recorded);
      $('#daily-goal').value = String(SET.dailyGoal);
      $('#session-min').value = String(SET.sessionMin || 15);
      dlg.showModal();
    };
    voiceSel.onchange = () => {
      SET.voiceURI = voiceSel.value || null;
      SET.recorded = false;
      $('#recorded').checked = false;
      voiceSel.closest('label').classList.remove('dim');
      Speech.configure({ voiceURI: SET.voiceURI, recordings: false });
      save();
      Speech.speak('Hallo! Ich bin Fritz. Wie klinge ich?');
    };
    $('#rate').oninput = e => { SET.rate = +e.target.value; $('#rate-val').textContent = `${SET.rate}×`; Speech.configure({ rate: SET.rate }); save(); };
    $('#show-en').onchange = e => { SET.showEnglish = e.target.checked; document.body.classList.toggle('no-en', !SET.showEnglish); save(); };
    $('#unlock-all').onchange = e => { SET.unlockAll = e.target.checked; save(); };
    $('#sfx').onchange = e => { SET.sfx = e.target.checked; save(); };
    $('#hands-free').onchange = e => { SET.handsFree = e.target.checked; save(); };
    $('#recorded').onchange = e => {
      SET.recorded = e.target.checked;
      Speech.configure({ recordings: SET.recorded });
      voiceSel.closest('label').classList.toggle('dim', SET.recorded);
      save();
      Speech.speak('Hallo! Ich bin Fritz. Wie klinge ich?');
    };
    $('#daily-goal').onchange = e => { SET.dailyGoal = +e.target.value; save(); updateHeader(); };
    $('#session-min').onchange = e => { SET.sessionMin = +e.target.value; save(); };
    $('#test-voice').onclick = () => Speech.speak('Hallo! Ich bin Fritz. Wie klinge ich?');
    $('#reset').onclick = () => {
      if (!confirm('Reset all progress (XP, streak, stars and practice history)? This cannot be undone.')) return;
      P = freshProgress();
      save();
      updateHeader();
      dlg.close();
      route();
    };
    dlg.addEventListener('close', () => { if (!S) renderHome(); });
  }

  // ---------- routing ----------
  function route() {
    const h = location.hash;
    const m = h.match(/^#\/lesson\/([^/]+)(?:\/(words|phrases|talk))?$/);
    if (m) {
      const u = unitById(m[1]);
      if (u && isUnlocked(u)) return startSession('lesson', u, m[2] || 'words');
      location.hash = '#/';
      return;
    }
    if (h === '#/review') {
      if (Object.keys(P.cards).length) return startSession('review');
      location.hash = '#/';
      return;
    }
    if (h === '#/talk') return startSession('daily');
    const t = h.match(/^#\/test\/(A0|A1|A2|B1|B2|C1)$/);
    if (t && levelInfo(t[1])) return startSession('test', null, t[1]);
    renderHome();
  }

  const touch = matchMedia('(pointer: coarse)');
  document.addEventListener('focusin', e => {
    if (!touch.matches || !e.target.matches('#ex input')) return;
    document.body.classList.add('typing');
    setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
  });
  document.addEventListener('focusout', e => { if (e.target.matches('#ex input')) setTimeout(() => { if (!document.activeElement.matches('#ex input')) document.body.classList.remove('typing'); }, 100); });

  // Installable app + offline use (only over https or on localhost).
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => navigator.serviceWorker.register((window.FRITZ_BASE || '') + 'sw.js').catch(() => {}));
  }

  window.addEventListener('hashchange', route);
  setupSettings();
  updateHeader();
  route();
})();
