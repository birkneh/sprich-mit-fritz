/*
 * "Fritz erzählt": listen to a short story, then talk about it with Fritz.
 *   #            the bookshelf          #<id>        a story          #<id>-reden   the talk about it
 *   #<id>-test   understanding and new words                         #woerter      practice of all words met so far
 * The talk works in two ways:
 *   built in  Fritz's own questions, forgiving checks and prepared answers (js/stories.js). Free, no account.
 *   live      an AI answers as Fritz: Claude's page capability inside Claude, or the learner's own Anthropic key.
 */
const $ = s => document.querySelector(s);
const app = $('#app'), sheet = $('#sheet');
/** h('p.en', {onclick}, 'text', node…): everything that isn't a node goes in as plain text. */
function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (k === 'svg') el.innerHTML = v; // only for the drawings in this app
    else if (k in el && k !== 'list') el[k] = v; else el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}
const ico = d => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  play: ico('M7 4l13 8-13 8z'), pause: ico('M6 4h4v16H6zM14 4h4v16h-4z'), back: ico('M15 4l2 2-6 6 6 6-2 2-8-8z'),
  mic: ico('M12 2a3.5 3.5 0 0 1 3.5 3.5v6a3.5 3.5 0 0 1-7 0v-6A3.5 3.5 0 0 1 12 2zM5 11h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.9V22h-2v-4.1A7 7 0 0 1 5 11z'),
  send: ico('M3 20l18-8L3 4v6l11 2-11 2z'),
  gear: ico('M4 6h9v2H4zM17 6h3v2h-3zM13 4h3v6h-3zM4 16h3v2H4zM11 16h9v2h-9zM7 14h3v6H7z'),
};

// ---------- what is remembered on this device ----------
const KEY = 'fritz-erzaehlt';
const st = { done: {}, words: {}, test: {}, box: {}, dict: {}, own: [], slow: false, en: false, key: '' };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* private mode */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode */ } };
const all = () => [...STORIES, ...st.own];
const LEVELS = { A0: ['Ganz am Anfang', 'Tiny stories with three to six words a sentence. They get a little harder one by one'], A1: ['Erste Geschichten', 'Short sentences, the present tense'], A2: ['Es war einmal gestern', 'Stories in the spoken past tense'], B1: ['Lange Abende', 'Longer sentences and the written past tense'] };

// ---------- voice ----------
let tts = null, sample = null;
const inClaude = !!(window.claude && window.claude.use);
if (inClaude) {
  window.claude.use('tts').then(t => { tts = t; }).catch(() => {});
  window.claude.use('sample').then(s => { sample = s; if (s && !location.hash.slice(1)) home(); }).catch(() => {});
}
const live = () => !!(sample || st.key);
let turn = 0; // goes up whenever something new should be said, which silences what came before
function hush() { turn++; Speech.stopAll(); if (tts) { try { tts.stop(); } catch (e) { /* not speaking */ } } Buddy.el.classList.remove('talking'); }
/** Light up the words one by one while a line is spoken. Recordings have exact times (audio-stories/times.js). */
function follow(text, els, my) {
  const known = typeof TIMES !== 'undefined' && Speech.hasRecording(text) && TIMES[Speech.hash(text)];
  const len = els.map(e => e.textContent.length + 1), total = len.reduce((a, b) => a + b, 0) * 72 / (st.slow ? 0.75 : 1);
  let sum = 0;
  const at = known ? known.split(' ').map(Number) : len.map(n => { const t = sum; sum += n * 72 / (st.slow ? 0.75 : 1); return t; });
  let t0 = 0, last = -1, off = false;
  const begin = () => { t0 = t0 || performance.now(); };
  addEventListener('fritz:speak', begin, { once: true });
  if (tts && !known) begin();
  const tick = () => {
    if (off || my !== turn) return done();
    const ms = known ? Speech.clock() : t0 ? Math.min(total, performance.now() - t0) : null;
    if (ms !== null) { const i = at.filter(t => t <= ms + 40).length - 1; if (i !== last && i >= 0) { if (els[last]) els[last].classList.remove('now'); if (els[i]) els[i].classList.add('now'); last = i; } }
    requestAnimationFrame(tick);
  };
  const done = () => { off = true; removeEventListener('fritz:speak', begin); els.forEach(e => e.classList.remove('now')); };
  requestAnimationFrame(tick);
  return done;
}
async function voice(text, my, els) {
  if (window.FRITZ_READY) { await window.FRITZ_READY; if (my !== turn) return; } // recordings in packs (js/packs.js)
  Speech.configure({ rate: 0.95, levelMul: st.slow ? 0.78 : 1 });
  Buddy.el.classList.add('talking');
  const quiet = els && follow(text, els, my);
  try {
    if (tts && !Speech.hasRecording(text)) {
      try { await tts.speak(text, { language: 'de', rate: st.slow ? 0.72 : 0.9 }); } catch (e) { if (my === turn && e.code !== 'viewer_stopped') await Speech.speak(text); }
    } else await Speech.speak(text);
  } finally { if (quiet) quiet(); if (my === turn) Buddy.el.classList.remove('talking'); }
}
/** Say lines one after the other. Resolves true if nothing interrupted them. */
async function say(...lines) {
  hush();
  const my = turn;
  for (const t of lines) { if (my !== turn) return false; await voice(t, my); }
  return my === turn;
}
addEventListener('pointerdown', () => Speech.unlock(), { capture: true });

// ---------- the live conversation ----------
async function ask(messages, signal) {
  let text;
  if (sample) text = (await sample(messages, { cache: false, signal })).text;
  else {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal,
      headers: { 'content-type': 'application/json', 'x-api-key': st.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: 'claude-sonnet-5-6', max_tokens: 4000, messages }),
    });
    if (!r.ok) throw { code: r.status === 401 ? 'key' : r.status === 429 ? 'rate_limited' : 'http' };
    text = (await r.json()).content.filter(c => c.type === 'text').map(c => c.text).join('');
  }
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
}
const WHY = {
  key: "Your Anthropic key wasn't accepted. Check it in Settings.", rate_limited: 'The live conversation needs a short break. Fritz goes on with his own questions.',
  not_granted: 'The live conversation is off. Fritz goes on with his own questions.',
};
const why = e => WHY[e && e.code] || "The live conversation didn't answer. Fritz goes on with his own questions.";
const HOW = { A0: 'The learner is an absolute beginner. Use only the most basic 300 words, the present tense and main clauses of 3 to 6 words. Repeat words often.', A1: 'Use only very common words, the present tense and main clauses of at most 9 words.', A2: 'Use common words and short sentences of at most 13 words; the Perfekt is fine.', B1: 'Use clear everyday German; subordinate clauses are fine, at most 18 words a sentence.' };
const brief = s => `You are Fritz, a warm, funny cartoon fox who tells German stories to an adult learner at CEFR level ${s.level}. You have just told the story below, and now you talk about it together.
${HOW[s.level]}
- One or two short sentences per reply, then exactly ONE question, so the learner keeps talking. React to what they said first.
- If they ask you something, about the story, a word, grammar or anything else suitable, answer it first. You may invent small details that fit the story.
- If they write in English, help them say it in German.
- If their German has a real mistake, give their sentence corrected; ignore punctuation, capital letters and spelling, since they may be using speech recognition. Never invent a mistake.
- Useful questions, in this order, but follow the conversation: ${s.q.map(q => q.de).join(' / ')}
- After about six exchanges, set "done" to true but keep answering.
Answer ONLY with JSON: {"reply":"German","reply_en":"English translation","fixed":"their corrected German sentence, or empty","fixed_en":"one short English reason, or empty","done":false}

THE STORY: ${s.title}
${s.s.map(x => x.de).join(' ')}`;

// ---------- screens ----------
function show(...nodes) { hush(); closeBubble(); app.replaceChildren(...nodes); app.className = ''; document.body.classList.toggle('show-en', st.en); scrollTo(0, 0); }
const go = to => { if (location.hash.slice(1) === to) route(); else location.hash = to; };
const bar = (title, back, ...right) => h('header.bar', {}, h('.wrap', {},
  back != null && h('button', { svg: I.back, 'aria-label': 'Back', onclick: () => go(back) }), h('b', {}, title), ...right,
  h('button', { svg: I.gear, 'aria-label': 'Settings', onclick: settings })));
const enBtn = cls => { const b = h(cls || 'button.tgl', { onclick: () => { st.en = !st.en; save(); document.body.classList.toggle('show-en', st.en); b.setAttribute('aria-pressed', st.en); } }, 'English'); b.setAttribute('aria-pressed', st.en); return b; };
const slowBtn = () => { const b = h('button.tgl', { onclick: () => { st.slow = !st.slow; save(); b.setAttribute('aria-pressed', st.slow); } }, 'Langsam'); b.setAttribute('aria-pressed', st.slow); return b; };
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const fox = () => { const f = h('.fox-box'); Buddy.set('idle'); Buddy.mount(f); return f; };

function home() {
  const next = STORIES.find(s => !st.done[s.id]) || STORIES[Math.floor(Math.random() * STORIES.length)];
  const book = s => h('button.book', { onclick: () => go(s.id) }, h('.pic', { svg: SCENES(s.id) }), h('.txt', {}, h('h3', { lang: 'de' }, s.title), h('p.en', {}, s.en), (st.done[s.id] || st.test[s.id]) && h('p.marks', {}, st.done[s.id] && h('span.stars', { 'aria-label': `${st.done[s.id]} of 3 stars` }, stars(st.done[s.id])), st.test[s.id] && h('span', {}, `Test ${st.test[s.id]} %`))));
  const shelf = (id, de, en, list) => h('section.lvl', { id: 's-' + id }, h('h2', { lang: 'de' }, de), h('p', {}, `${en}. ${list.filter(s => st.done[s.id] || st.test[s.id]).length} of ${list.length} done.`), h('.grid', {}, list.map(book)));
  show(bar('Fritz erzählt', null),
    h('section.hero', {}, h('.wrap', {},
      h('.hello', {}, fox(), h('h1', { lang: 'de' }, 'Hör zu. Dann reden wir.')),
      h('button.next', { onclick: () => go(next.id) }, h('.pic', { svg: SCENES(next.id) }),
        h('.txt', {}, h('p', {}, `Deine nächste Geschichte · ${next.level}`), h('h2', { lang: 'de' }, next.title), h('p.en', {}, next.en), h('span.go', {}, 'Geschichte öffnen'))))),
    h('.wrap', {},
      due().length > 0 && h('section.due', {}, h('div', {}, h('h2', { lang: 'de' }, 'Wörter üben'), h('p', {}, `${due().length} ${due().length === 1 ? 'word is' : 'words are'} ready to practise`)), h('button.btn', { onclick: () => go('woerter') }, 'Los!')),
      st.own.length > 0 && h('section.lvl', {}, h('h2', {}, 'Deine Geschichten'), h('p', {}, 'Made for you'), h('.grid', {}, st.own.map(book))),
      h('nav.jump', { 'aria-label': 'Jump to' }, ['Gespräche', ...Object.keys(LEVELS)].map(l => h('button.tgl', { onclick: () => $('#s-' + l.slice(0, 2)).scrollIntoView({ behavior: 'smooth' }) }, l))),
      shelf('Ge', 'Gespräche', "Everyday conversations for beginners, in Lena's voice", STORIES.filter(s => s.talk)),
      ...Object.entries(LEVELS).map(([l, [de, en]]) => shelf(l, `${l} · ${de}`, en, STORIES.filter(s => s.level === l && !s.talk))),
      maker(),
      !inClaude && h('footer', {}, 'The earlier lesson apps are still here: ', h('a', { href: 'lena/' }, 'Lena'), ' · ', h('a', { href: 'fritz/' }, 'Fritz'), ' · ', h('a', { href: '3d/' }, 'Fritz 3D'))));
}

/** Ask for a brand-new story about a topic of your own. */
function maker() {
  const box = h('section.own', {}, h('h2', { lang: 'de' }, 'Eine neue Geschichte'));
  if (!live()) { box.append(h('p', {}, 'With the live conversation on, Fritz writes new stories about anything you like and answers every question you ask.'), h('.row', {}, h('button.btn', { onclick: settings }, 'Turn it on'))); return box; }
  const topic = h('input', { id: 'topic', placeholder: 'e.g. a doctor on a night train', 'aria-label': 'What should it be about?', maxLength: 200 });
  const lvl = h('select', { id: 'level', 'aria-label': 'Level' }, Object.keys(LEVELS).map(l => h('option', { value: l }, l)));
  const note = h('p.en', { role: 'status' }, 'Tell Fritz what it should be about. He writes it in German.');
  const btn = h('button.btn', {
    async onclick() {
      btn.disabled = true; note.textContent = 'Fritz is thinking of a story…';
      try {
        const o = await ask([{ role: 'user', content: `Write an original, charming short story in German for an adult learner at CEFR level ${lvl.value}. It must have a small surprise at the end. Topic: ${topic.value.trim() || 'your choice, from everyday life'}.
${HOW[lvl.value]} Correct, natural German. ${lvl.value === 'A0' ? '8 to 10' : '11 to 14'} sentences.
Answer ONLY with JSON: {"title":"German title, at most 5 words","en":"English title","sentences":[["German sentence","English"]],"questions":[["German question about the story","English","right answer words in lower case separated by /, any one is enough","model answer in German","its English",number of the sentence with the answer]],"words":{"every noun, verb and adjective exactly as it appears in the story, lower case":"short English meaning"}}
Give 5 questions; the last one is a personal question to the learner with * as its right answer words and 0 as its number.
Add to the same JSON: "new":[["one word exactly as in the story","its dictionary form, nouns with der/die/das","English"]] with the 8 most useful new words, "choose":[["German question","right answer","wrong answer","wrong answer","English of the question"]] with 3 questions, and "truefalse":[["German statement about the story",true or false,"English"]] with 2 statements.` }]);
        const s = {
          id: 'eigene' + Date.now().toString(36), level: lvl.value, title: String(o.title), en: String(o.en || ''), ask: [], w: o.words || {},
          s: o.sentences.map(([de, en]) => ({ de: String(de), en: String(en) })), q: o.questions.map(q => ({ de: String(q[0]), en: String(q[1]), ok: String(q[2]), a: String(q[3]), aEn: String(q[4]), at: +q[5] || 0 })),
          neu: (o.new || []).map(x => ({ form: String(x[0]), de: String(x[1]), en: String(x[2]) })), rf: (o.truefalse || []).map(x => ({ de: String(x[0]), ok: x[1] === true || x[1] === 'true', en: String(x[2] || '') })),
          mc: (o.choose || []).map(x => ({ de: String(x[0]), ok: String(x[1]), no: [String(x[2]), String(x[3])], en: String(x[4] || '') })),
        };
        if (!s.s.length || !s.q.length) throw {};
        st.own.unshift(s); st.own.length = Math.min(st.own.length, 12); save();
        if (box.isConnected) go(s.id);
      } catch (e) { note.textContent = e && WHY[e.code] ? WHY[e.code].split('. ')[0] + '.' : "That didn't work. Please try again."; btn.disabled = false; }
    },
  }, 'Schreib sie!');
  box.append(note, h('.row', {}, topic, lvl, btn));
  return box;
}

function story(s) {
  let at = 0, playing = false;
  const spans = [];
  const text = h('.text', { lang: 'de' });
  let p;
  s.s.forEach((x, i) => {
    if (!p || x.p || (!STORIES.includes(s) && i % 4 === 0)) text.append(p = h('p'));
    const span = h('span.sent', {}, tappable(x.de, s, x, () => { stop(); at = i; mark(); }));
    spans.push(span); p.append(span, h('span.en', { lang: 'en' }, x.en), ' ');
  });
  const mark = () => spans.forEach((e, i) => e.classList.toggle('on', i === at));
  const play = h('button.play', { svg: I.play, 'aria-label': 'Play', onclick: () => (playing ? stop() : run()) });
  const face = () => { play.innerHTML = playing ? I.pause : I.play; play.setAttribute('aria-label', playing ? 'Pause' : 'Play'); };
  function stop() { if (playing) { playing = false; hush(); face(); } }
  async function run() {
    if (at >= s.s.length) at = 0;
    playing = true; face(); hush();
    const my = turn;
    while (at < s.s.length) {
      mark();
      const r = spans[at].getBoundingClientRect();
      if (r.top < innerHeight * .2 || r.bottom > innerHeight * .62) spans[at].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      if (s.s[at + 1]) Speech.preload([s.s[at + 1].de]);
      await voice(s.s[at].de, my, [...spans[at].querySelectorAll('.w')]);
      if (my !== turn) return;
      await new Promise(r => setTimeout(r, st.slow ? 700 : 350));
      if (my !== turn) return;
      at++;
    }
    playing = false; at = 0; face(); spans.forEach(e => e.classList.remove('on'));
  }
  Speech.preload([s.s[0].de]);
  show(bar(s.title, ''), h('article.read', {}, h('.pic', { svg: SCENES(s.id) }),
    h('.wrap', {}, h('h1', { lang: 'de' }, s.title), h('p.tip', {}, `${s.en} · ${s.level} · `, h('b', {}, 'Bold'), ' words are new. Tap any word for its meaning in English.'), text)),
    h('.dock', {}, h('.wrap', {}, h('.ctl', {}, play, slowBtn(), enBtn(), fox()), h('.two', {}, hasTest(s) && h('button.btn', { onclick: () => go(s.id + '-test') }, 'Fragen & Wörter'), h('button.btn' + (hasTest(s) ? '.alt' : ''), { onclick: () => go(s.id + '-reden') }, 'Reden wir!')))));
}

const clean = w => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const isNew = (s, w) => (s.neu || []).some(n => clean(n.form) === clean(w));
const hasTest = s => (s.neu || []).length > 3 && (s.mc || []).length > 0;
const lookUp = (s, w) => (s.w && typeof s.w[w] === 'string' && { en: s.w[w], base: '' }) || (Object.hasOwn(DICT, w) ? DICT[w] : null);
/** German text whose words show their English meaning when tapped. `x` is the sentence they're in ({de, en}). */
const tappable = (text, s, x, before) => text.split(' ').flatMap((w, k) => [k ? ' ' : '',
  /\p{L}/u.test(w) ? h('span.w' + (s && isNew(s, w) ? '.new' : ''), { onclick: e => { e.stopPropagation(); if (before) before(); word(e.currentTarget, s, w, x); } }, w) : w]);

let bubble = null;
const closeBubble = () => { if (bubble) { bubble.for.classList.remove('sel'); bubble.remove(); bubble = null; } };
addEventListener('pointerdown', e => { if (bubble && !bubble.contains(e.target)) closeBubble(); }, true);
addEventListener('scroll', closeBubble, true);
addEventListener('keydown', e => { if (e.key === 'Escape') closeBubble(); });

/** The small English bubble above a tapped word. Words that aren't in the list are looked up live, once. */
function word(el, s, raw, x) {
  closeBubble();
  const w = clean(raw), shown = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''), noun = b => /^(der|die|das) \p{Lu}/u.test(b);
  const de = h('b', { lang: 'de' }), mean = h('span.mean', { role: 'status' });
  const b = bubble = h('.tipbox', {}, h('div', {}, de, mean), h('button', { svg: SPEAKER, 'aria-label': 'Hear the word', onclick: () => say(shown) }));
  b.for = el; el.classList.add('sel');
  const fill = d => { de.textContent = d.base && (noun(d.base) || clean(d.base) !== w) ? (noun(d.base) && d.base.slice(4) === shown ? d.base : `${shown} (${d.base})`) : shown; mean.textContent = d.en; place(); };
  const place = () => {
    if (!b.isConnected) return;
    const r = el.getClientRects()[0], n = b.getBoundingClientRect();
    b.style.left = Math.max(10, Math.min(innerWidth - n.width - 10, r.left + r.width / 2 - n.width / 2)) + 'px';
    b.style.top = (r.top - n.height - 10 > 60 ? r.top - n.height - 10 : r.bottom + 10) + 'px';
  };
  document.body.append(b);
  const d = (s && lookUp(s, w)) || (Object.hasOwn(DICT, w) && DICT[w]) || st.dict[w];
  if (d) {
    if (s) { const l = st.words[s.id] = st.words[s.id] || []; if (lookUp(s, w) && !l.includes(w)) { l.push(w); save(); } }
    return fill(d);
  }
  if (NAMES.has(w)) return fill({ en: 'a name' });
  if (!live()) return fill({ en: x && x.en ? `In the sentence: ${x.en}` : 'not in the word list yet' });
  fill({ en: '…' });
  ask([{ role: 'user', content: `What does the German word "${shown}" mean in this sentence? "${x ? x.de : shown}"\nAnswer ONLY with JSON: {"en":"English meaning, at most 5 words","base":"dictionary form; nouns with der/die/das"}` }])
    .then(o => { const d = { en: String(o.en), base: String(o.base || '') }; st.dict[w] = d; save(); if (b.isConnected) fill(d); })
    .catch(() => { if (b.isConnected) fill({ en: x && x.en ? `In the sentence: ${x.en}` : 'not found' }); });
}
const NAMES = new Set('anna bruno paul rosa mia tim lisa jonas emma leila hanna ruth fritz hamburg freiburg tannbach m sam hilde max thomas lukas maria peter lina mimi ben nina weber tom leo mila ella daniel sara karl braun paula jan eva felix lang moritz samira fischer roth amir berlin england kanada münchen köln seoul klein'.split(' '));
const SPEAKER = ico('M4 9h4l6-5v16l-6-5H4zM16 8.5q3 3.5 0 7l1.5 1.5q4.5-5 0-10z');

// ---------- the test: understanding, then new words ----------
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DAY = 864e5, WAIT = [0, 1, 3, 7, 16, 35]; // days until a word comes back, by how often it was right
/** Every word from a story he has tested on, by its German form: { b: how often right in a row, d: when it's due }. */
const due = () => all().flatMap(s => (s.neu || []).map(w => ({ ...w, s }))).filter((w, i, l) => st.box[w.de] && st.box[w.de].d <= Date.now() && l.findIndex(x => x.de === w.de) === i);
const learned = (w, ok) => { const b = ok ? Math.min(5, ((st.box[w.de] || {}).b || 0) + 1) : 0; st.box[w.de] = { b, d: ok ? new Date().setHours(4, 0, 0, 0) + WAIT[b] * DAY : Date.now() }; save(); };
const others = (w, pool, f) => shuffle([...new Set(pool.filter(x => x.de !== w.de && x.en !== w.en).map(x => x[f]))].filter(x => x !== w[f])).slice(0, 3);

const ask1 = {
  choose: q => ({ de: q.de, en: q.en, say: q.de, opts: shuffle([q.ok, ...q.no]), ok: q.ok, lang: 'de' }),
  truth: q => ({ kind: 'Richtig oder falsch?', de: q.de, en: q.en, say: q.de, opts: ['Richtig', 'Falsch'], ok: q.ok ? 'Richtig' : 'Falsch', lang: 'de' }),
  mean: (w, pool) => ({ w, kind: 'Was bedeutet das?', de: w.de, say: w.de, big: true, opts: shuffle([w.en, ...others(w, pool, 'en')]), ok: w.en }),
  hear: (w, pool) => ({ w, kind: 'Hör zu. Welches Wort ist das?', say: w.de, listen: true, opts: shuffle([w.en, ...others(w, pool, 'en')]), ok: w.en, after: w.de }),
  german: (w, pool) => ({ w, kind: 'Wie heißt das auf Deutsch?', de: w.en, big: true, opts: shuffle([w.de, ...others(w, pool, 'de')]), ok: w.de, lang: 'de', sayAfter: w.de }),
  gap(w, pool) {
    const x = w.s.s.find(l => l.de.split(' ').some(t => clean(t) === clean(w.form)));
    if (!x) return ask1.german(w, pool);
    let hit = false;
    const de = x.de.split(' ').map(t => { if (hit || clean(t) !== clean(w.form)) return t; hit = true; return t.replace(/[\p{L}\p{N}]+/u, '_____'); }).join(' ');
    const low = t => (/^(der|die|das) /.test(t.de) ? t.form[0].toUpperCase() + t.form.slice(1) : t.form.toLowerCase());
    return { w, kind: 'Welches Wort fehlt?', de, en: x.en, opts: shuffle([low(w), ...shuffle(w.s.neu.filter(n => n.de !== w.de)).slice(0, 3).map(low)]), ok: low(w), lang: 'de', sayAfter: x.de };
  },
};

/** First the new words to look at and hear, then the questions. */
function test(s) {
  const words = s.neu.map(w => ({ ...w, s })), kinds = shuffle(['mean', 'mean', 'hear', 'hear', 'german', 'german', 'gap', 'gap']);
  const start = () => quiz(s.title, s.id, [...s.mc.map(ask1.choose), ...s.rf.map(ask1.truth), ...shuffle(words).map((w, i) => ask1[kinds[i % 8]](w, words))], pct => { st.test[s.id] = Math.max(pct, st.test[s.id] || 0); save(); }, s);
  show(bar(s.title, s.id), h('.wrap.learn', {}, h('h1', { lang: 'de' }, 'Neue Wörter'), h('p.en', {}, 'Tap a word to hear it. Then test yourself.'),
    h('.cards', {}, words.map(w => h('button.card', { onclick: () => say(w.de) }, h('b', { lang: 'de' }, w.de), h('span', {}, w.en)))),
    h('button.btn', { onclick: start }, 'Test starten')));
  Speech.preload([...s.mc, ...s.rf, ...s.neu].map(x => x.de));
}
function practise() {
  const pool = all().flatMap(s => (s.neu || []).map(w => ({ ...w, s })));
  const list = shuffle(due()).slice(0, 12);
  if (!list.length) return go('');
  if (window.FRITZ_LOAD) window.FRITZ_LOAD(...new Set(list.map(w => w.s.id)));
  quiz('Wörter üben', '', list.map((w, i) => ask1[['mean', 'hear', 'german', 'gap'][(i + (st.box[w.de].b || 0)) % 4]](w, pool)), () => {}, null);
}

function quiz(title, back, qs, onEnd, s) {
  const total = qs.length, missed = [];
  let i = 0, good = 0;
  const step = () => {
    const q = qs[i], first = i < total;
    if (!q) return finish();
    const feedback = h('.fb', { role: 'status' }), f = fox();
    const next = h('button.btn', { onclick: () => { i++; step(); } }, 'Weiter');
    const opts = q.opts.map(o => h('button.opt', { lang: q.lang || 'en', onclick: () => {
      const right = o === q.ok;
      opts.forEach(b => { b.disabled = true; if (b.textContent === q.ok) b.classList.add('right'); });
      if (!right) opts.find(b => b.textContent === o).classList.add('wrong');
      if (first) { if (right) good++; else qs.push({ ...q, opts: shuffle(q.opts) }); if (!right) missed.push(q); if (q.w) learned(q.w, right); }
      const cheer = LINES.right[i % 3][0];
      feedback.append(h('p', {}, h('b', { lang: 'de' }, right ? cheer : 'Nicht ganz.'), ' ', !right && h('span', { lang: q.lang || 'en' }, `Richtig ist: ${q.ok}`), q.after && h('span', { lang: 'de' }, ` (${q.after})`)), next);
      if (q.en && !q.big) card.classList.add('open');
      say(...[right && cheer, q.sayAfter || (q.w && !right && q.say)].filter(Boolean));
      Buddy.set(right ? 'happy' : 'sad'); next.focus({ preventScroll: true }); feedback.scrollIntoView({ block: 'nearest' });
    } }, o));
    const card = h('.ask', {}, q.kind && h('p.kind', { lang: 'de' }, q.kind),
      q.listen ? h('button.play', { svg: SPEAKER, 'aria-label': 'Listen again', onclick: () => say(q.say) })
        : h('p.line' + (q.big ? '.big' : ''), { lang: q.lang === 'de' && q.big ? 'en' : 'de' }, q.big ? q.de : tappable(q.de, (q.w && q.w.s) || s, { de: q.de, en: q.en }),
          q.say && h('button.hear', { svg: SPEAKER, 'aria-label': 'Listen again', onclick: () => say(q.say) })),
      q.en && h('p.en', {}, q.en));
    show(bar(title, back, enBtn('button')), h('.wrap.quiz', {}, h('.prog', { role: 'img', 'aria-label': `Question ${i + 1} of ${qs.length}` }, h('i', { style: `width:${100 * i / qs.length}%` })),
      !first && h('p.kind', { lang: 'de' }, 'Noch einmal:'), h('.pair', {}, f, card), h('.opts', {}, opts), feedback));
    if (q.say) say(q.say);
  };
  const finish = () => {
    const pct = Math.round(100 * good / total); onEnd(pct);
    show(bar(title, back), h('.wrap.end', {}, h('.hello', {}, fox(), h('h1', { lang: 'de' }, pct >= 60 ? 'Gut gemacht!' : 'Weiter so!')),
      h('p.score', {}, `${good} von ${total}`), h('p', {}, good === total ? 'Everything right the first time.' : 'You then practised the ones you missed.'),
      missed.some(q => q.w) && h('section', {}, h('h2', { lang: 'de' }, 'Diese Wörter noch üben'), h('ul', {}, missed.filter(q => q.w).map(q => h('li', {}, h('b', { lang: 'de' }, q.w.de), h('span', {}, q.w.en))))),
      h('p.en', {}, 'Fritz brings the words back on the start page when it is time to practise them again.'),
      h('.row', {}, s && h('button.btn', { onclick: () => go(s.id + '-reden') }, 'Jetzt reden wir!'), s && h('button.btn.alt', { onclick: () => go(s.id) }, 'Noch einmal hören'), h('button.btn' + (s ? '.alt' : ''), { onclick: () => go('') }, 'Alle Geschichten'))));
    Buddy.set('happy');
  };
  step();
}
function open(node) { sheet.replaceChildren(node); if (!sheet.open) sheet.showModal(); }
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
sheet.addEventListener('close', () => { if (!$('.play[aria-label=Pause]')) hush(); });

function settings() {
  const key = h('input', { id: 'api-key', type: 'password', autocomplete: 'off', placeholder: st.key ? 'Saved on this device' : 'sk-ant-…' });
  const at = location.hash;
  open(h('div', {}, h('h2', {}, 'Settings'),
    inClaude
      ? h('p', {}, sample ? 'The live conversation is on. It uses your own Claude account.' : 'The live conversation is not available here. Fritz uses his own questions and answers.')
      : [h('p', {}, h('strong', {}, 'Live conversation (optional). '), 'Fritz can answer anything you ask and write new stories. This needs your own Anthropic API key, and Anthropic bills you for its use. The key stays in this browser and is sent only to Anthropic.'),
        h('label', {}, 'Anthropic API key', key)],
    h('.row', {},
      !inClaude && h('button.btn', { onclick: () => { if (key.value.trim()) { st.key = key.value.trim(); save(); } sheet.close(); if (location.hash === at && !at.slice(1)) home(); else if (/-reden$/.test(at)) route(); } }, 'Save'),
      !inClaude && st.key && h('button.btn.alt', { onclick: () => { st.key = ''; save(); sheet.close(); route(); } }, 'Remove key'),
      h('button.btn.alt', { onclick: () => sheet.close() }, 'Close')),
    h('p.en', {}, 'Speaking needs Safari or Chrome. In the Claude app, use the microphone on your keyboard instead, with a German keyboard added.')));
}

// ---------- understanding the learner without AI ----------
const QW = /^(wer|wen|wem|was|wo|wohin|woher|wann|warum|wieso|wie|welche[rsn]?|worüber|what|who|where|when|why|how|does|is|did)\b/i;
const SMALL = new Set('der die das den dem ein eine einen und ist sind hat haben war in im am an zu von mit sie er es'.split(' '));
function preparedAnswer(s, said, min) {
  let best = null, top = 0;
  const a = Match.words(said).filter(w => !SMALL.has(w));
  for (const q of s.ask) for (const form of [q.de, q.en]) {
    const b = Match.words(form).filter(w => !SMALL.has(w));
    const hit = b.filter(w => a.some(x => Match.sim(x, w) >= 0.78)).length;
    const score = 2 * hit / (a.length + b.length || 1);
    if (score > top) { top = score; best = q; }
  }
  return top >= min ? best : null;
}
function meaning(s, said) {
  const m = said.match(/(?:was (?:bedeutet|heißt|ist)|what does|what is|what's|meaning of)\s+(?:das wort |the word |der |die |das |the )?[„"“']?([\p{L}]+)[“"”']?\s*(?:mean|auf englisch|in english)?\s*\??$/iu);
  const w = m && clean(m[1]), d = w && lookUp(s, w);
  return d ? { w: m[1], d } : null;
}
function isRight(q, said) {
  if (q.ok.trim() === '*') return Match.words(said).length > 0;
  const a = Match.words(said);
  return q.ok.split('/').some(alt => alt.split('+').every(part => { const p = Match.norm(part); return p && a.some(x => Match.sim(x, p) >= 0.8 || (p.length > 4 && x.includes(p))); }));
}

function talk(s) {
  let qi = 0, tries = 0, good = 0, turns = 0, busy = false, over = false, offline = !live(), asked = new Set(), picks = 0;
  const chat = [];
  const box = h('.wrap', { role: 'log' }), log = h('.log', {}, box);
  const add = el => { box.append(el); log.scrollTop = log.scrollHeight; return el; };
  const fritz = (de, en, cls = '') => {
    const m = h('div.msg' + cls, {}, h('span', { lang: 'de' }, en ? tappable(de, s, { de, en }) : de), en && h('p.en', { lang: 'en' }, en),
      en && h('.acts', {}, h('button', { svg: SPEAKER, 'aria-label': 'Hear it again', onclick: () => say(de) }), h('button', { onclick: () => m.classList.toggle('open') }, 'English')));
    return add(m);
  };
  const note = t => add(h('p.note', {}, t));
  const line = ([de, en]) => { fritz(de, en); return de; };
  const pick = l => l[picks++ % l.length];
  const mood = m => Buddy.set(m);

  // Every "say" in the talk ends with Fritz listening, unless something new started meanwhile.
  const speak = async (...l) => { if (await say(...l)) mood('listening'); };
  const question = () => { const q = s.q[qi]; fritz(q.de, q.en, '.q'); return q.de; };
  function next(...before) {
    qi++; tries = 0; chips();
    if (qi < s.q.length) return speak(...before, question());
    over = true; chips();
    return speak(...before, line(LINES.yours));
  }
  const giveUp = () => { const q = s.q[qi]; mood('happy'); const t = line(LINES.tell); fritz(q.a, q.aEn); next(t, q.a); };

  function builtIn(text) {
    const m = meaning(s, text);
    if (m) { mood('happy'); fritz(`${m.d.base || m.w}: ${m.d.en}`); return; }
    const isQ = /\?\s*$/.test(text) || QW.test(text), a = preparedAnswer(s, text, isQ ? 0.55 : 0.8);
    if (a) { asked.add(a); chips(); mood('happy'); fritz(a.a, a.aEn); return over ? speak(a.a) : speak(a.a, question()); }
    if (isQ || over) { mood('sad'); const t = line(LINES.noidea); if (!live()) note('Fritz only knows the answers to the questions below. In Settings you can turn on the live conversation, and then he can answer anything.'); return speak(t); }
    const q = s.q[qi];
    if (isRight(q, text)) {
      if (!tries) good++;
      mood('happy');
      if (q.ok.trim() === '*') return next(line(pick(LINES.open)));
      const t = line(pick(LINES.right)); fritz(q.a, q.aEn); return next(t, q.a);
    }
    if (tries++) return giveUp();
    mood('sad');
    const t = line(LINES.again), x = s.s[q.at - 1];
    if (x) fritz(x.de, x.en);
    speak(t, ...(x ? [x.de] : []), question());
  }

  async function withAI(text) {
    const wait = add(h('p.wait', { role: 'status' }, 'Fritz überlegt…')); mood('thinking'); busy = true;
    chat.push({ role: 'user', content: text });
    try {
      const r = await ask([{ role: 'user', content: brief(s) }, ...chat]);
      if (!r.reply) throw {};
      wait.remove(); if (!box.isConnected) return;
      chat.push({ role: 'assistant', content: JSON.stringify(r) });
      const same = !r.fixed || Match.norm(r.fixed) === Match.norm(text);
      if (!same) add(h('div.msg.fix', {}, h('small', {}, 'Besser so'), h('span', { lang: 'de' }, String(r.fixed)), r.fixed_en && h('p.en', {}, String(r.fixed_en))));
      else good++;
      mood('happy'); fritz(String(r.reply), String(r.reply_en || ''), '.q');
      over = over || r.done === true || turns >= 6; chips();
      speak(String(r.reply));
    } catch (e) {
      wait.remove(); if (!box.isConnected) return;
      chat.length = 0; offline = true; note(why(e)); builtIn(text);
    } finally { busy = false; }
  }

  function heard(text) {
    text = text.trim(); if (!text || busy) return;
    hush(); turns++; input.value = '';
    add(h('p.msg.me', { lang: 'de' }, text));
    if (offline) builtIn(text); else withAI(text);
  }

  const row = h('.chips');
  function chips() {
    row.replaceChildren(...[
      (over || turns > 3) && h('button.tgl', { onclick: finish }, 'Fertig'),
      !over && h('button.tgl', { onclick: () => { if (busy) return; if (offline) { hush(); turns++; giveUp(); } else heard('Ich weiß es nicht.'); } }, 'Ich weiß es nicht'),
      ...s.ask.filter(q => !asked.has(q)).map(q => h('button.tgl', { lang: 'de', title: q.en, onclick: () => { if (!busy) { asked.add(q); heard(q.de); chips(); } } }, q.de)),
    ].filter(Boolean));
  }

  const input = h('input', { id: 'say', lang: 'de', placeholder: 'Antworte oder frag etwas …', 'aria-label': 'Your answer or question in German', autocomplete: 'off', enterKeyHint: 'send' });
  const form = h('form.in', { onsubmit: e => { e.preventDefault(); heard(input.value); } });
  const mic = h('button.mic', {
    type: 'button', svg: I.mic, 'aria-label': 'Speak',
    async onclick() {
      if (Speech.isListening()) return Speech.finishListening();
      if (busy) return;
      hush(); mood('listening'); mic.classList.add('on'); input.placeholder = 'Sprich jetzt …';
      try { const alts = await Speech.listen({ onInterim: t => { input.value = t; }, silenceMs: 1900, waitMs: 9000, maxMs: 45000 }); if (mic.isConnected) heard(alts[0]); } catch (e) {
        if (e.code === 'no-speech') note("I didn't hear anything. Tap the microphone and try again.");
        else if (e.code !== 'aborted') { mic.remove(); note(inClaude ? "The page can't use the microphone here. Tap the text field and use the microphone on your keyboard, set to German." : e.code === 'ios-home-screen' ? 'Open the page in Safari to speak, or use the microphone on your keyboard.' : 'The microphone is not available. Allow it for this page, or type your answer.'); }
      }
      mic.classList.remove('on'); input.placeholder = 'Antworte oder frag etwas …';
    },
  });
  form.append(...[Speech.canListen && mic, input, h('button.send', { svg: I.send, 'aria-label': 'Send' })].filter(Boolean));

  function finish() {
    const n = offline ? (good >= s.q.length - 1 ? 3 : good >= 2 ? 2 : 1) : Math.min(3, Math.max(1, Math.ceil(turns / 2)));
    st.done[s.id] = Math.max(n, st.done[s.id] || 0); save();
    const words = (st.words[s.id] || []).map(w => [w, lookUp(s, w)]).filter(x => x[1]);
    const i = STORIES.indexOf(s), nx = STORIES[i + 1] || STORIES[0];
    show(bar(s.title, s.id), h('.wrap.end', {}, h('.hello', {}, fox(), h('h1', { lang: 'de' }, 'Toll gemacht!')),
      h('p.stars.big', { 'aria-label': `${n} of 3 stars` }, stars(n)), h('p', {}, `You spoke or wrote ${turns} ${turns === 1 ? 'time' : 'times'} about “${s.title}”.`),
      words.length > 0 && h('section', {}, h('h2', { lang: 'de' }, 'Deine Wörter'), h('ul', {}, words.map(([w, d]) => h('li', {}, h('b', { lang: 'de' }, d.base || w), h('span', {}, d.en))))),
      h('.row', {}, h('button.btn', { onclick: () => go(nx.id) }, `Weiter: ${nx.title}`), h('button.btn.alt', { onclick: () => go(s.id) }, 'Noch einmal hören'), h('button.btn.alt', { onclick: () => go('') }, 'Alle Geschichten'))));
    Buddy.set('happy'); say(LINES.end[0]);
  }

  chips();
  show(h('.talk', {}, h('div', {}, bar('Reden wir!', s.id, enBtn('button')), h('.stage', {}, h('.wrap', {}, fox(), h('p', {}, offline ? 'Answer Fritz in German, or ask him a question. Tap any word for its meaning.' : 'Live: answer Fritz, or ask him anything. Tap any word for its meaning.')))),
    log, h('.say', {}, h('.wrap', {}, row, form))));
  const hi = line(LINES.start), q = question();
  if (!offline) chat.push({ role: 'assistant', content: JSON.stringify({ reply: `${hi} ${q}`, reply_en: '', fixed: '', fixed_en: '', done: false }) });
  Speech.preload(s.q.flatMap(x => [x.de, x.a]));
  speak(hi, q);
}

function route() {
  if (sheet.open) sheet.close();
  if (location.hash === '#woerter') return practise();
  const [, id, t] = location.hash.slice(1).match(/^([a-z0-9]*)(-reden|-test)?/) || [];
  const s = all().find(x => x.id === id);
  if (s && window.FRITZ_LOAD) window.FRITZ_LOAD(s.id);
  if (!s) home(); else if (t === '-test' && hasTest(s)) test(s); else if (t === '-reden') talk(s); else story(s);
}
addEventListener('hashchange', route);
route();
if (!inClaude && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
