/*
 * Sprich mit Fritz — app logic.
 * Lesson flow follows the pattern common to mainstream language apps:
 * bite-sized mixed exercises → progress bar → instant right/wrong feedback → mistakes come back,
 * plus XP, a daily goal, a streak and spaced-repetition review. Speaking runs through everything.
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

  // ---------- course data ----------
  const UNITS = [];
  const PHRASES = [];
  COURSE.forEach(L => L.units.forEach(u => {
    const unit = { ...u, level: L.level };
    unit.items = u.phrases.map((p, i) => ({ ...p, key: `${u.id}#${i}`, unitId: u.id, level: L.level }));
    PHRASES.push(...unit.items);
    UNITS.push(unit);
  }));
  const phrase = key => PHRASES.find(p => p.key === key);

  // ---------- saved state ----------
  const load = (k, d) => { try { return Object.assign(d, JSON.parse(localStorage.getItem(k)) || {}); } catch (e) { return d; } };
  const freshProgress = () => ({ units: {}, cards: {}, xp: 0, streak: 0, lastDay: null, today: { day: null, xp: 0 }, goalHitDay: null });
  let P = load('fritz-progress', freshProgress());
  const SET = load('fritz-settings', { showEnglish: true, rate: 0.95, voiceURI: null, unlockAll: false, dailyGoal: 30, sfx: true });
  const save = () => { try { localStorage.setItem('fritz-progress', JSON.stringify(P)); localStorage.setItem('fritz-settings', JSON.stringify(SET)); } catch (e) { /* private mode */ } };
  Speech.configure({ rate: SET.rate, voiceURI: SET.voiceURI });
  document.body.classList.toggle('no-en', !SET.showEnglish);

  const unitIndex = u => UNITS.findIndex(x => x.id === u.id);
  const isUnlocked = u => SET.unlockAll || unitIndex(u) === 0 || !!P.units[UNITS[unitIndex(u) - 1].id];
  const streakNow = () => (P.lastDay === dayKey() || P.lastDay === dayKey(Date.now() - DAY) ? P.streak : 0);
  const todayXP = () => (P.today.day === dayKey() ? P.today.xp : 0);

  // ---------- spaced repetition (Leitner boxes) ----------
  const INTERVAL_DAYS = [0, 1, 2, 4, 8, 16, 32];
  function srs(key, ok) {
    const c = P.cards[key] || { box: 0, due: 0 };
    if (ok) { c.box = Math.min(c.box + 1, 6); c.due = Date.now() + INTERVAL_DAYS[c.box] * DAY; }
    else { c.box = 1; c.due = Date.now() + 10 * 60e3; }
    P.cards[key] = c;
  }
  const dueCards = () => PHRASES.filter(p => P.cards[p.key] && P.cards[p.key].due <= Date.now());

  // ---------- XP, streak, daily goal ----------
  function addXP(n) {
    const t = dayKey();
    if (P.today.day !== t) P.today = { day: t, xp: 0 };
    P.today.xp += n;
    P.xp += n;
    if (P.lastDay !== t) { P.streak = P.lastDay === dayKey(Date.now() - DAY) ? P.streak + 1 : 1; P.lastDay = t; }
    if (P.today.xp >= SET.dailyGoal && P.goalHitDay !== t) {
      P.goalHitDay = t;
      toast(`🎯 Daily goal reached — ${P.today.xp} XP today! Tagesziel erreicht!`);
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
  }

  // ---------- sound effects & celebrations ----------
  let actx = null;
  function sfx(kind) {
    if (!SET.sfx) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime;
      const notes = { good: [[660, 0], [880, 0.09]], tick: [[740, 0]], win: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32]], bad: [[220, 0], [175, 0.11]] }[kind] || [];
      notes.forEach(([f, d]) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = kind === 'bad' ? 'triangle' : 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + d);
        g.gain.exponentialRampToValueAtTime(0.14, t + d + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.2);
        o.connect(g).connect(actx.destination);
        o.start(t + d); o.stop(t + d + 0.22);
      });
    } catch (e) { /* audio not available */ }
  }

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
    'no-speech': 'I didn\'t hear anything — tap 🎤 and speak a little louder.',
    'not-allowed': 'Microphone access is blocked. Allow the microphone in your browser (icon in the address bar), then try again.',
    'service-not-allowed': 'Speech recognition is blocked in this browser. Try Chrome or Edge, or type your answer.',
    'audio-capture': 'No microphone found. Plug one in, or type your answer.',
    network: 'Speech recognition needs an internet connection. Check you\'re online, or type your answer.',
    aborted: 'Stopped listening.',
    unsupported: 'This browser can\'t listen. Use Chrome, Edge or Safari — or type your answer.',
  };

  let interacted = false;
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { interacted = true; }, { capture: true, once: true }));

  // ---------- microphone helper ----------
  async function listenInto(btn, fb) {
    if (Speech.isListening()) { Speech.stopListening(); return null; }
    Buddy.quiet();
    Buddy.set('listening');
    Buddy.bubble('Ich höre zu …', 'I\'m listening…');
    btn.classList.add('rec');
    fb.innerHTML = '<div class="interim">🎧 Listening… speak now</div>';
    try {
      return await Speech.listen({ onInterim: t => { fb.innerHTML = `<div class="interim">🎧 „${esc(t)}…"</div>`; } });
    } catch (err) {
      fb.innerHTML = `<div class="hint">${MIC_ERRORS[err && err.code] || 'Something went wrong with the microphone. Please try again.'}</div>`;
      Buddy.set('thinking');
      return null;
    } finally {
      btn.classList.remove('rec');
      if (Buddy.el.classList.contains('listening')) Buddy.set('idle');
    }
  }

  function pronHTML(r) {
    const cls = r.score >= 70 ? 'good' : r.score >= 45 ? 'ok' : 'bad';
    return `<div class="score ${cls}"><div class="meter"><span style="width:${r.score}%"></span></div><b>${r.score}%</b></div>
      <div class="heard">Fritz heard: „${esc(r.heard)}"</div>
      <div class="words">${r.words.map(w => `<span class="${w.ok ? 'ok' : 'miss'}">${esc(w.w)}</span>`).join(' ')}</div>
      ${r.score < 70 ? '<div class="hint">Words in red were unclear — listen again and copy Fritz\'s rhythm.</div>' : ''}`;
  }

  // ---------- exercise generators ----------
  const tilesOf = de => de.split(/\s+/).map(w => w.replace(/^[„"“«(¿¡]+|[.,!?;:"“”»)…]+$/g, '')).filter(Boolean);

  function distractors(p, n) {
    const target = new Set(tilesOf(p.de).map(Match.norm));
    const pool = shuffle(PHRASES.filter(x => x.level === p.level && x.key !== p.key).flatMap(x => tilesOf(x.de)));
    const out = [];
    for (const w of pool) {
      const k = Match.norm(w);
      if (!target.has(k) && !out.some(o => Match.norm(o) === k)) out.push(w);
      if (out.length >= n) break;
    }
    return out;
  }

  function optionsFor(p, field) {
    const pool = [...shuffle(PHRASES.filter(x => x.unitId === p.unitId && x.key !== p.key)),
      ...shuffle(PHRASES.filter(x => x.level === p.level && x.unitId !== p.unitId))];
    const opts = [];
    for (const x of pool) {
      if (x[field] !== p[field] && !opts.some(o => o[field] === x[field])) opts.push(x);
      if (opts.length >= 3) break;
    }
    return shuffle([p, ...opts]);
  }

  function quiz(p, type) {
    if (type === 'choice' || type === 'choice-de') return { type, p, options: optionsFor(p, type === 'choice' ? 'en' : 'de') };
    if (type === 'build' || type === 'listen') {
      const n = tilesOf(p.de).length;
      return { type, p, tiles: shuffle([...tilesOf(p.de), ...distractors(p, Math.min(5, 2 + Math.floor(n / 3)))]) };
    }
    return { type, p }; // speak
  }

  function buildUnitSession(unit) {
    const ps = unit.items;
    const items = [];
    ps.forEach((p, i) => {
      items.push({ type: 'learn', p });
      if (i >= 1) items.push(quiz(ps[i - 1], i % 2 ? 'choice' : 'build'));
    });
    items.push(quiz(ps[ps.length - 1], 'choice'));
    if (ps.length >= 3) items.push({ type: 'match', pairs: shuffle(ps).slice(0, 5) });
    items.push(quiz(pick(ps), 'listen'));
    items.push(quiz(pick(ps), 'choice-de'));
    shuffle(ps).slice(0, 2).forEach(p => items.push(quiz(p, 'speak')));
    items.push({ type: 'dialogue', unit });
    return items;
  }

  function buildReviewSession() {
    const cards = PHRASES.filter(p => P.cards[p.key]);
    const due = cards.filter(p => P.cards[p.key].due <= Date.now()).sort((a, b) => P.cards[a.key].due - P.cards[b.key].due);
    const weak = cards.filter(p => !due.includes(p)).sort((a, b) => P.cards[a.key].box - P.cards[b.key].box);
    const ps = [...due, ...weak].slice(0, 8);
    const items = shuffle(ps).map(p => quiz(p, pick(['choice', 'build', 'listen', 'choice-de', 'speak'])));
    if (ps.length >= 4) items.splice(Math.floor(items.length / 2), 0, { type: 'match', pairs: shuffle(ps).slice(0, 5) });
    return items;
  }

  // ---------- session engine ----------
  const app = $('#app');
  let S = null;
  let navId = 0;

  function startSession(kind, unit) {
    navId++;
    Speech.stopAll();
    const items = kind === 'unit' ? buildUnitSession(unit) : buildReviewSession();
    S = { kind, unit, items, i: 0, graded: 0, correct: 0, combo: 0, bestCombo: 0, xp: 0, pron: {}, dlg: [], requeued: new Set(), t0: Date.now(), nav: navId, tok: 0 };
    document.body.classList.add('in-session');
    app.innerHTML = `
      <div class="session">
        <div class="session-top">
          <button class="icon-btn" id="quit" aria-label="Quit lesson" title="Quit">✕</button>
          <div class="pbar" role="progressbar" aria-label="Lesson progress"><span id="pfill"></span></div>
          <span class="combo" id="combo"></span>
        </div>
        <div class="session-title">${kind === 'unit'
          ? `<span class="badge lvl-${unit.level}">${unit.level}</span> ${unit.icon} ${esc(unit.title)} <small>· ${esc(unit.sub)}</small>`
          : '🔁 Practice <small>· spaced review of phrases you\'ve learned</small>'}</div>
        <div class="session-body"><div class="stage" id="stage"></div><div class="ex" id="ex"></div></div>
      </div>
      <div class="footer" id="footer"></div>`;
    Buddy.mount($('#stage'));
    $('#quit').onclick = () => {
      if (S && S.i > 0 && !S.finished && !confirm('Quit this lesson? XP you\'ve earned is kept, but the lesson won\'t count as complete.')) return;
      location.hash = '#/';
    };
    renderItem();
  }

  /** Returns a function that says whether the current exercise is still on screen. */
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

  const gain = n => { S.xp += n; addXP(n); };

  // Footer (the check / feedback bar at the bottom, as in most language apps)
  const F = {
    handlers: {},
    set(html, cls = '') {
      const el = $('#footer');
      el.className = `footer ${cls}`;
      el.innerHTML = `<div class="footer-in">${html}</div>`;
    },
    check(onCheck, { skipLabel = 'Skip', onSkip } = {}) {
      this.set(`<button class="btn ghost" data-f="skip">${skipLabel}</button><button class="btn primary" data-f="check" disabled>Check</button>`);
      this.handlers = { check: onCheck, skip: onSkip };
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
      setTimeout(() => { const b = $('[data-f=cont]'); if (b) b.focus({ preventScroll: true }); }, 50);
    },
    none(html = '') { this.set(html || '<span></span>'); this.handlers = {}; },
  };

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

  function grade(it, ok, { title, detail, xp = 2, say } = {}) {
    S.graded++;
    if (ok) { S.correct++; S.combo++; S.bestCombo = Math.max(S.bestCombo, S.combo); gain(xp); } else S.combo = 0;
    (it.pairs || (it.p ? [it.p] : [])).forEach(p => srs(p.key, ok));
    save();
    // Mistakes come back once at the end of the lesson (before the conversation).
    if (!ok && !S.requeued.has(it) && it.type !== 'match') {
      S.requeued.add(it);
      const again = { ...it, retry: true, tiles: it.tiles && shuffle(it.tiles), options: it.options && shuffle(it.options) };
      S.requeued.add(again);
      const last = S.items[S.items.length - 1];
      S.items.splice(last.type === 'dialogue' ? S.items.length - 1 : S.items.length, 0, again);
    }
    sfx(ok ? 'good' : 'bad');
    updateBar();
    if (ok) {
      const milestone = [3, 5, 10, 15].includes(S.combo);
      if (milestone) Buddy.say(`${S.combo} richtig hintereinander!`, `${S.combo} correct in a row!`, { mood: 'happy' });
      else if (say) Buddy.say(say.de, say.en, { mood: 'happy' });
      else Buddy.say(...pick(PRAISE), { mood: 'happy' });
    } else if (it.p) {
      Buddy.say(it.p.de, it.p.en, { mood: 'sad' }); // hear the right answer
    } else Buddy.set('sad');
    F.result(ok, title || (ok ? pick(GOOD_TITLES) : 'Correct answer:'), detail ?? (ok ? '' : it.p ? `<b lang="de">${esc(it.p.de)}</b> — ${esc(it.p.en)}` : ''));
  }

  function next() {
    if (!S) return;
    S.i++;
    if (S.i >= S.items.length) finishSession();
    else renderItem();
  }

  const LABELS = {
    learn: '✨ New phrase', choice: '❓ What does this mean?', 'choice-de': '🇩🇪 How do you say this in German?',
    build: '🧩 Translate into German', listen: '🎧 Tap what you hear', match: '🔗 Tap the matching pairs',
    speak: '🗣️ Say this out loud', type: '⌨️ Type what you hear', dialogue: '💬 Conversation',
  };

  function renderItem() {
    const it = S.items[S.i];
    updateBar();
    const ex = $('#ex');
    ex.onclick = null;
    ex.className = `ex ex-${it.type}`;
    const type = it.type === 'speak' && !Speech.canListen ? 'type' : it.type;
    const head = `<div class="ex-label">${LABELS[type]}${it.retry ? ' <span class="pill warn">Let\'s try that again</span>' : ''}</div>`;
    ({ learn: rLearn, choice: rChoice, 'choice-de': rChoice, build: rTiles, listen: rTiles, match: rMatch, speak: rSpeak, type: rType, dialogue: rDialogue })[type](it, ex, head, aliveToken());
    ex.classList.remove('enter'); void ex.offsetWidth; ex.classList.add('enter');
  }

  // --- New phrase: listen, slow down, say it ---
  function rLearn(it, ex, head, alive) {
    const p = it.p;
    ex.innerHTML = `${head}
      <div class="phrase-card">
        <div class="de" lang="de">${esc(p.de)}</div>
        <div class="en">${esc(p.en)}</div>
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
        const alts = await listenInto(b, fb);
        if (!alts || !alive()) return;
        const r = Match.pronunciation(p.de, alts);
        const first = S.pron[p.key] === undefined;
        S.pron[p.key] = Math.max(S.pron[p.key] || 0, r.score);
        fb.innerHTML = pronHTML(r);
        if (r.score >= 70) { sfx('good'); if (first) gain(1); Buddy.say(...pick(PRAISE), { mood: 'happy' }).then(() => alive() && Buddy.set('idle')); }
        else { sfx('bad'); Buddy.say('Fast! Hör noch einmal zu.', 'Almost! Listen once more.', { mood: 'sad' }).then(() => alive() && Buddy.say(p.de, p.en, { slow: true })); }
      }
    };
    F.cont('Continue', next, Speech.canListen ? '<span class="footer-tip">Say it out loud before moving on 🎤</span>' : '');
    Buddy.say(p.de, p.en);
  }

  // --- Multiple choice (German → English, or English → German) ---
  function rChoice(it, ex, head) {
    const p = it.p;
    const toDe = it.type === 'choice-de';
    ex.innerHTML = `${head}
      <div class="prompt">${toDe
        ? `<div class="prompt-en">„${esc(p.en)}"</div>`
        : `<button class="speaker" data-say aria-label="Play audio">🔊</button><div class="prompt-de" lang="de">${esc(p.de)}</div>`}</div>
      <div class="options">${it.options.map((o, i) => `<button class="option" data-k="${o.key}"><kbd>${i + 1}</kbd><span ${toDe ? 'lang="de"' : ''}>${esc(toDe ? o.de : o.en)}</span></button>`).join('')}</div>`;
    let sel = null;
    ex.onclick = e => {
      if (e.target.closest('[data-say]')) { Buddy.say(p.de, '…?'); return; }
      const o = e.target.closest('.option');
      if (!o || o.disabled) return;
      $$('.option', ex).forEach(b => b.classList.remove('sel'));
      o.classList.add('sel');
      sel = o.dataset.k;
      F.enable();
      if (toDe) Speech.speak(phrase(sel).de);
    };
    F.check(() => {
      const ok = sel === p.key;
      $$('.option', ex).forEach(b => { b.disabled = true; if (b.dataset.k === p.key) b.classList.add('right'); else if (b.dataset.k === sel) b.classList.add('wrong'); });
      grade(it, ok, { say: toDe ? { de: p.de, en: p.en } : null });
    }, { onSkip: () => grade(it, false) });
    if (toDe) Buddy.say('Wie sagt man das auf Deutsch?', 'How do you say this in German?', { mood: 'thinking' });
    else Buddy.say(p.de, '…?');
  }

  // --- Word tiles: translate (build) or dictation (listen) ---
  function rTiles(it, ex, head) {
    const p = it.p;
    const listen = it.type === 'listen';
    ex.innerHTML = `${head}
      <div class="prompt">${listen
        ? '<button class="speaker big" data-say aria-label="Play audio">🔊</button><button class="speaker" data-slow aria-label="Play slowly">🐢</button>'
        : `<div class="prompt-en">„${esc(p.en)}"</div>`}</div>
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
      grade(it, ok, { say: { de: p.de, en: p.en }, detail: ok ? `<span lang="de">${esc(p.de)}</span> — ${esc(p.en)}` : undefined });
    }, { skipLabel: listen ? 'Can\'t listen now' : 'Skip', onSkip: () => grade(it, false) });
    if (listen) play(false);
    else Buddy.say('Wie sagt man das?', 'How do you say that?', { mood: 'thinking' });
  }

  // --- Match pairs ---
  function rMatch(it, ex, head) {
    const left = shuffle(it.pairs), right = shuffle(it.pairs);
    ex.innerHTML = `${head}
      <div class="match">
        <div class="col">${left.map(p => `<button class="mtile" data-side="de" data-k="${p.key}" lang="de">${esc(p.de)}</button>`).join('')}</div>
        <div class="col">${right.map(p => `<button class="mtile" data-side="en" data-k="${p.key}">${esc(short(p.en))}</button>`).join('')}</div>
      </div>`;
    let selDe = null, selEn = null, misses = 0, done = 0;
    ex.onclick = e => {
      const b = e.target.closest('.mtile');
      if (!b || b.disabled) return;
      const side = b.dataset.side;
      $$(`.mtile[data-side=${side}]`, ex).forEach(x => x.classList.remove('sel'));
      b.classList.add('sel');
      if (side === 'de') { selDe = b; Speech.speak(phrase(b.dataset.k).de); } else selEn = b;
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
      if (done === it.pairs.length) {
        grade(it, misses <= 1, { title: misses ? `All matched — ${misses} slip${misses > 1 ? 's' : ''}` : 'Perfect match!', detail: '', xp: 3 });
      }
    };
    F.check(null, { onSkip: () => grade(it, false, { detail: 'Pairs come back in your practice sessions.' }) });
    Buddy.say('Finde die Paare!', 'Find the pairs!');
  }

  // --- Speaking exercise ---
  function rSpeak(it, ex, head, alive) {
    const p = it.p;
    let tries = 0;
    ex.innerHTML = `${head}
      <div class="phrase-card">
        <div class="de" lang="de">${esc(p.de)}</div>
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
      const alts = await listenInto(b, fb);
      if (!alts || !alive()) return;
      const r = Match.pronunciation(p.de, alts);
      S.pron[p.key] = Math.max(S.pron[p.key] || 0, r.score);
      fb.innerHTML = pronHTML(r);
      if (r.score >= 70) {
        b.disabled = true;
        grade(it, true, { title: `${r.score}% — ${pick(['Sehr gut!', 'Klasse!', 'Wunderbar!', 'Sauber!'])}`, detail: 'Great pronunciation.', xp: r.score >= 90 ? 3 : 2 });
      } else if (++tries >= 2) {
        b.disabled = true;
        grade(it, false, { title: 'Keep practising this one', detail: `<b lang="de">${esc(p.de)}</b> — it'll come back in Practice.` });
      } else {
        sfx('bad');
        Buddy.say('Fast! Hör noch einmal zu.', 'Almost! Listen once more.', { mood: 'sad' })
          .then(() => alive() && Buddy.say(p.de, p.en, { slow: true }))
          .then(() => alive() && Buddy.set('idle'));
      }
    };
    F.check(null, { skipLabel: 'Can\'t speak now', onSkip: next });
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
      grade(it, !!res, { title: res === 'typo' ? 'Correct — mind the spelling' : undefined, detail: res ? `<span lang="de">${esc(p.de)}</span>` : undefined, say: { de: p.de, en: p.en } });
    };
    $('form', ex).onsubmit = e => { e.preventDefault(); if (input.value.trim() && !input.disabled) check(); };
    F.check(check, { onSkip: () => grade(it, false) });
    play(false);
    setTimeout(() => input.focus(), 100);
  }

  // --- Role-play conversation ---
  function rDialogue(it, ex, head, alive) {
    const d = it.unit.dialogue;
    let ti = 0, tries = 0, hinted = false, busy = false;
    ex.innerHTML = `${head}
      <p class="scene">🎬 ${esc(d.scene)}</p>
      <div class="chat" aria-live="polite"></div>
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
    const chat = $('.chat', ex), fb = $('.feedback', ex), input = $('input', ex);
    const add = (who, text, en, ok) => {
      chat.insertAdjacentHTML('beforeend', `<div class="msg ${who} ${ok === true ? 'ok' : ok === false ? 'no' : ''}"><div lang="de">${esc(text)}</div>${en ? `<small class="en">${esc(en)}</small>` : ''}</div>`);
      chat.scrollTop = chat.scrollHeight;
    };
    const turn = () => d.turns[ti];
    const status = () => F.none(`<span class="turn-count">Turn ${Math.min(ti + 1, d.turns.length)} of ${d.turns.length}</span>`);

    async function botTurn() {
      tries = 0; hinted = false;
      add('bot', turn().de, turn().en);
      status();
      await Buddy.say(turn().de, turn().en);
    }

    async function answer(alts) {
      if (busy || ti >= d.turns.length) return;
      busy = true;
      const t = turn();
      const r = Match.response(alts, t.expect);
      const ok = r.score >= 0.8;
      add('me', r.heard, null, ok);
      if (ok) {
        S.dlg[ti] = tries === 0 && !hinted ? 1 : 0.6;
        gain(3);
        sfx('good');
        fb.innerHTML = '';
        await Buddy.say(...pick(PRAISE), { mood: 'happy' });
        if (!alive()) return;
        ti++;
        busy = false;
        if (ti < d.turns.length) botTurn(); else finish();
      } else {
        tries++;
        sfx('bad');
        fb.innerHTML = `<div class="hint">Fritz didn't expect that answer. ${tries >= 2 ? `Try something like: <b lang="de">„${esc(t.model)}"</b>` : 'Try again, or tap 💡 Hint.'}</div>`;
        if (tries >= 2) F.cont('Skip this turn →', () => { S.dlg[ti] = 0; ti++; fb.innerHTML = ''; if (ti < d.turns.length) botTurn(); else finish(); }, `<span class="turn-count">Turn ${ti + 1} of ${d.turns.length}</span>`);
        await Buddy.say('Hmm, das habe ich nicht ganz verstanden. Noch einmal, bitte!', 'Hmm, I didn\'t quite get that. Once more, please!', { mood: 'sad' });
        if (alive()) Buddy.set('idle');
        busy = false;
      }
    }

    async function finish() {
      const [de, en] = d.outro;
      add('bot', de, en);
      F.none();
      $('.turn-controls', ex).classList.add('hidden');
      $('form', ex).classList.add('hidden');
      await Buddy.say(de, en, { mood: 'happy' });
      if (alive()) F.cont('Finish lesson 🎉');
    }

    ex.onclick = async e => {
      const b = e.target.closest('[data-a]');
      if (!b || ti >= d.turns.length) return;
      const a = b.dataset.a;
      if (a === 'repeat') Buddy.say(turn().de, turn().en);
      if (a === 'slow') Buddy.say(turn().de, turn().en, { slow: true });
      if (a === 'hint') {
        hinted = true;
        fb.innerHTML = `<div class="hint">💡 You could say: <b lang="de">„${esc(turn().model)}"</b></div>`;
        Buddy.say(turn().model, 'You could say this…', { slow: true, mood: 'thinking' });
      }
      if (a === 'mic' && !busy) {
        const alts = await listenInto(b, fb);
        if (alts && alive()) answer(alts);
      }
    };
    $('form', ex).onsubmit = e => {
      e.preventDefault();
      const v = input.value.trim();
      if (!v) return;
      input.value = '';
      answer([v]);
    };

    F.none();
    Buddy.say('Jetzt sprechen wir zusammen!', 'Now let\'s have a conversation!').then(() => alive() && botTurn());
  }

  // ---------- results ----------
  function finishSession() {
    S.finished = true;
    S.tok++;
    const acc = S.graded ? S.correct / S.graded : 1;
    const prons = Object.values(S.pron);
    const pron = prons.length ? avg(prons) / 100 : null;
    const dlg = S.kind === 'unit' ? avg(S.unit.dialogue.turns.map((_, i) => S.dlg[i] || 0)) : null;
    const parts = [[acc, 0.4], [pron, 0.3], [dlg, 0.3]].filter(([v]) => v !== null);
    const overall = parts.reduce((s, [v, w]) => s + v * w, 0) / parts.reduce((s, [, w]) => s + w, 0);
    const stars = overall >= 0.85 ? 3 : overall >= 0.6 ? 2 : 1;
    let nextUnit = null;

    if (S.kind === 'unit') {
      const id = S.unit.id;
      const prev = P.units[id];
      P.units[id] = { stars: Math.max(stars, prev ? prev.stars : 0), best: Math.max(Math.round(overall * 100), prev ? prev.best : 0), done: Date.now() };
      S.unit.items.forEach(p => { if (!P.cards[p.key]) P.cards[p.key] = { box: 1, due: Date.now() + DAY }; });
      gain(prev ? 10 : 20);
      nextUnit = UNITS[unitIndex(S.unit) + 1] || null;
    } else gain(5);
    save();

    const mins = Math.max(1, Math.round((Date.now() - S.t0) / 60000));
    const pct = v => (v === null ? '—' : `${Math.round(v * 100)}%`);
    const reviewList = S.kind === 'unit' ? S.unit.items : [];
    $('#pfill').style.width = '100%';
    $('#ex').className = 'ex';
    $('#ex').innerHTML = `
      <div class="results">
        <div class="big-stars">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}" style="animation-delay:${0.15 + i * 0.2}s">★</span>`).join('')}</div>
        <h2>${stars === 3 ? 'Ausgezeichnet!' : stars === 2 ? 'Gut gemacht!' : 'Weiter so!'}</h2>
        <p class="muted">${S.kind === 'unit' ? `Lesson complete: ${esc(S.unit.sub)}` : 'Practice complete'}</p>
        <div class="result-grid">
          <div class="rtile xp"><small>Total XP</small><b>+${S.xp}</b></div>
          <div class="rtile"><small>Accuracy</small><b>${pct(acc)}</b></div>
          <div class="rtile"><small>Pronunciation</small><b>${pct(pron)}</b></div>
          ${dlg !== null ? `<div class="rtile"><small>Conversation</small><b>${pct(dlg)}</b></div>` : ''}
          <div class="rtile"><small>Best combo</small><b>⚡ ${S.bestCombo}</b></div>
          <div class="rtile"><small>Time</small><b>${mins} min</b></div>
        </div>
        ${reviewList.length ? `<details class="review"><summary>Phrases from this lesson</summary>
          <ul>${reviewList.map(p => `<li><button class="speaker sm" data-say="${p.key}" aria-label="Play">🔊</button><span lang="de">${esc(p.de)}</span><small>${esc(p.en)}</small></li>`).join('')}</ul></details>` : ''}
      </div>`;
    $('#ex').onclick = e => { const b = e.target.closest('[data-say]'); if (b) { const p = phrase(b.dataset.say); Buddy.say(p.de, p.en); } };
    const again = S.kind === 'unit' ? () => startSession('unit', S.unit) : () => startSession('review');
    F.set(`<button class="btn ghost" data-f="again">↻ Practise again</button>
      ${nextUnit && isUnlocked(nextUnit) ? `<button class="btn primary" data-f="nextunit">Next: ${esc(nextUnit.title)} →</button>` : '<button class="btn primary" data-f="home">Continue</button>'}`);
    F.handlers = { again, home: () => { location.hash = '#/'; }, nextunit: () => { location.hash = `#/lesson/${nextUnit.id}`; } };
    sfx('win');
    confetti();
    const line = stars === 3 ? ['Ausgezeichnet! Du sprichst super Deutsch!', 'Excellent! Your German sounds great!']
      : stars === 2 ? ['Gut gemacht! Weiter so!', 'Well done! Keep it up!'] : ['Geschafft! Übung macht den Meister.', 'Done! Practice makes perfect.'];
    Buddy.say(...line, { mood: 'happy' });
  }

  // ---------- home / course map ----------
  function stars(n) { return [1, 2, 3].map(i => `<span class="${i <= n ? 'on' : ''}">★</span>`).join(''); }

  function unitCard(u) {
    const p = P.units[u.id];
    if (!isUnlocked(u)) {
      return `<div class="unit locked" title="Finish the previous lesson to unlock"><span class="u-icon">🔒</span><span class="u-title" lang="de">${esc(u.title)}</span><span class="u-sub">${esc(u.sub)}</span></div>`;
    }
    const isNext = !p && UNITS.find(x => isUnlocked(x) && !P.units[x.id]) === u;
    return `<a class="unit ${p ? 'done' : ''} ${isNext ? 'next' : ''}" href="#/lesson/${u.id}">
      ${isNext ? '<span class="u-flag">Start</span>' : ''}
      <span class="u-icon">${u.icon}</span><span class="u-title" lang="de">${esc(u.title)}</span><span class="u-sub">${esc(u.sub)}</span>
      <span class="stars">${stars(p ? p.stars : 0)}</span></a>`;
  }

  function renderHome() {
    navId++;
    S = null;
    Speech.stopAll();
    document.body.classList.remove('in-session');
    const nextUnit = UNITS.find(u => isUnlocked(u) && !P.units[u.id]);
    const done = UNITS.filter(u => P.units[u.id]).length;
    const due = dueCards().length;
    const hasCards = Object.keys(P.cards).length > 0;
    const goalPct = Math.min(100, (todayXP() / SET.dailyGoal) * 100);
    app.innerHTML = `
      <section class="hero">
        <div class="hero-stage" id="stage"></div>
        <div class="hero-text">
          <h1>Learn to <em>speak</em> German.</h1>
          <p>Fritz talks, you answer out loud, and he listens. ${UNITS.length} bite-sized lessons take you from your first <b lang="de">„Hallo!"</b> (A1) to nuanced debates (C1).</p>
          <div class="hero-actions">
            ${nextUnit ? `<a class="btn primary big" href="#/lesson/${nextUnit.id}">▶ ${done ? 'Continue' : 'Start'}: ${esc(nextUnit.sub)}</a>` : '<span class="btn big good">🏆 Course complete!</span>'}
            ${hasCards ? `<a class="btn big" href="#/review">🔁 Practice${due ? ` <span class="pill">${due} due</span>` : ''}</a>` : '<span class="btn big disabled" title="Finish a lesson first">🔁 Practice</span>'}
          </div>
          <div class="goal-card">
            <div class="goal-top"><b>🎯 Daily goal</b><span>${todayXP()} / ${SET.dailyGoal} XP</span></div>
            <div class="bar"><span style="width:${goalPct}%"></span></div>
            <div class="goal-meta"><span>🔥 ${streakNow()}-day streak</span><span>${done} / ${UNITS.length} lessons</span></div>
          </div>
          ${Speech.canListen ? '' : '<p class="notice">🎤 Voice input isn\'t available in this browser. Use Chrome, Edge or Safari to speak; for now you can type your answers.</p>'}
        </div>
      </section>
      ${COURSE.map(L => {
        const units = UNITS.filter(u => u.level === L.level);
        const fin = units.filter(u => P.units[u.id]).length;
        return `<section class="level">
          <div class="level-head"><span class="badge lvl-${L.level}">${L.level}</span><div><h2>${esc(L.name)} <small>${fin}/${units.length}</small></h2><p>${esc(L.desc)}</p></div></div>
          <div class="units">${units.map(unitCard).join('')}</div>
        </section>`;
      }).join('')}
      ${SET.unlockAll ? '' : '<p class="muted center small">Already know some German? Turn on <b>Unlock all lessons</b> in ⚙️ Settings.</p>'}`;
    Buddy.mount($('#stage'));
    const greet = !done ? ['Hallo! Ich bin Fritz. Lass uns Deutsch sprechen!', 'Hi! I\'m Fritz. Let\'s speak German!']
      : due ? [`Willkommen zurück! ${due} Sätze warten auf dich.`, `Welcome back! ${due} phrases are ready for review.`]
      : ['Willkommen zurück! Bereit für die nächste Lektion?', 'Welcome back! Ready for the next lesson?'];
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
      $('#voice-note').textContent = list.length ? ''
        : 'No German voice found on this device. Fritz will still speak, but may sound English. Add a German voice in your system\'s speech settings for the best experience.';
    });
    $('#settings-btn').onclick = () => {
      $('#rate').value = SET.rate;
      $('#rate-val').textContent = `${SET.rate}×`;
      $('#show-en').checked = SET.showEnglish;
      $('#unlock-all').checked = SET.unlockAll;
      $('#sfx').checked = SET.sfx;
      $('#daily-goal').value = String(SET.dailyGoal);
      dlg.showModal();
    };
    voiceSel.onchange = () => { SET.voiceURI = voiceSel.value || null; Speech.configure({ voiceURI: SET.voiceURI }); save(); };
    $('#rate').oninput = e => { SET.rate = +e.target.value; $('#rate-val').textContent = `${SET.rate}×`; Speech.configure({ rate: SET.rate }); save(); };
    $('#show-en').onchange = e => { SET.showEnglish = e.target.checked; document.body.classList.toggle('no-en', !SET.showEnglish); save(); };
    $('#unlock-all').onchange = e => { SET.unlockAll = e.target.checked; save(); };
    $('#sfx').onchange = e => { SET.sfx = e.target.checked; save(); };
    $('#daily-goal').onchange = e => { SET.dailyGoal = +e.target.value; save(); updateHeader(); };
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
    const m = h.match(/^#\/lesson\/(.+)$/);
    if (m) {
      const u = UNITS.find(x => x.id === m[1]);
      if (u && isUnlocked(u)) return startSession('unit', u);
      location.hash = '#/';
      return;
    }
    if (h === '#/review') {
      if (Object.keys(P.cards).length) return startSession('review');
      location.hash = '#/';
      return;
    }
    renderHome();
  }

  window.addEventListener('hashchange', route);
  setupSettings();
  updateHeader();
  route();
})();
