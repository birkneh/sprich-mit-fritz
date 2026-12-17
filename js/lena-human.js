/*
 * Lena v4.2: a realistic 3D woman on a video call, who looks at you and reacts as you speak.
 *
 *  Model: avatars/lena.glb, the MPFB/MakeHuman avatar from the TalkingHead project (CC0),
 *         slimmed for phones by tools/slim_avatar.py.
 *  Animation: TalkingHead by Mika Suominen (MIT, https://github.com/met4citizen/TalkingHead):
 *         breathing, blinking, eye contact, posture, facial expressions, hand gestures, lip-sync.
 *
 * Her voice is still the recorded clips played by js/speech.js (so it works with an iPhone's
 * silent switch). When a clip starts, speech.js sends 'fritz:speak'; here we work out when each
 * word is said and let TalkingHead move her lips to German visemes in time with the sound. The
 * caption words light up too. With audio-lena/align.js (ElevenLabs forced alignment: when each
 * letter is said), every mouth shape lands on its own sound; without it, word times are estimated
 * from the clip's loudness track (audio-lena/mouth.js).
 *
 * New in v4.2:
 *  - Eye contact: her eyes are aimed at the camera (that is, at you) every frame, so they stay on
 *    you while her head moves, with the tiny shifts real eyes make and the odd natural glance away.
 *  - She listens like a person: while you talk she nods along, tilts her head and raises her brows.
 *  - Tap her while she's talking to cut in: she stops at once and listens (in hands-free mode).
 *  - Smoother: 60 frames a second (30 if a phone can't keep up), slower, calmer head and body motion.
 */
import * as THREE from 'three';
import { TalkingHead } from 'talkinghead';

const BASE = window.FRITZ_BASE || '';
const stage = document.querySelector('.call-stage');
const node = stage.querySelector('.call-video');
const pct = stage.querySelector('.call-pct');
const phone = Math.min(screen.width, screen.height) < 600;
const dpr = window.devicePixelRatio || 1;

const failed = msg => {
  stage.classList.add('no-video');
  stage.querySelector('.call-loading b').textContent = msg;
  console.warn('[Lena]', msg);
};

let head = null;
try {
  if (!window.LENA_VIDEO) head = new TalkingHead(node, { // v4.3 video test: no 3D at all
    lipsyncModules: ['de'],
    lipsyncLang: 'de',
    cameraView: 'upper',
    cameraRotateEnable: false,
    modelPixelRatio: Math.min(phone ? 1.6 : 2, dpr) / dpr, // sharp, but light enough for phones
    modelFPS: 70, // every frame of a 60 Hz screen (60 would skip some); see smooth() for slow phones
    // Warm, soft living-room light (the scene's reflections are turned down in tune() below).
    lightAmbientColor: 0xfff0e4,
    lightAmbientIntensity: 1.3,
    lightDirectColor: 0xffd9bf,
    lightDirectIntensity: 16,
    lightDirectPhi: 1.0,
    lightDirectTheta: 2.1,
    lightSpotIntensity: 0,
  });
} catch (e) {
  failed('Video needs WebGL — the lesson works without it.');
}
// TalkingHead's random "talking with hands" sometimes throws both arms up; she uses chosen gestures instead.
if (head) head.speakWithHands = () => {};

// Calmer moods for a face-to-face call: eyes level with yours (not looking down), a small even
// smile, no random lip twitches (they read as a smirk), and the head turned away less.
// Smoother (v4.2): her head moved to a new random spot every 0–1 s while talking, which looked
// twitchy; now it drifts slowly. She shifts her weight now and then, but no big pose changes.
// Her eyes are run by gaze() below, so TalkingHead's own eye animation is switched off.
const POSE = { name: 'pose', alt: [{ p: 0.6, delay: [15000, 45000], vs: { pose: ['side'] } }, { delay: [15000, 45000], vs: { pose: ['straight'] } }] };
if (head) {
  for (const mood of Object.values(head.animMoods)) {
    mood.baseline = { ...mood.baseline, eyesLookDown: 0 };
    mood.anims = mood.anims.filter(a => a.name !== 'mouth' && a.name !== 'eyes').map(a => (a.name === 'pose' ? POSE : a));
    for (const a of mood.anims) {
      if (a.name === 'head') {
        a.idle = { dt: [[1500, 4000]], vs: { bodyRotateX: [[-0.03, 0.06]], bodyRotateY: [[-0.1, 0.1]], bodyRotateZ: [[-0.05, 0.05]] } };
        a.speaking = { dt: [[700, 1700]], vs: { bodyRotateX: [[-0.03, 0.08]], bodyRotateY: [[-0.08, 0.08]], bodyRotateZ: [[-0.06, 0.06]] } };
        delete a.delay;
      }
      if (a.name === 'misc') a.dt = [[400, 900], [1500, 5000, 2]];
    }
  }
  head.animMoods.happy.baseline.mouthSmile = 0.14;
}

// Web Audio drives her lip timing; browsers only start it after a tap.
const wake = () => { if (head && head.audioCtx && head.audioCtx.state !== 'running') head.audioCtx.resume().catch(() => {}); };
['pointerdown', 'keydown', 'touchend'].forEach(ev => document.addEventListener(ev, wake, { capture: true }));

// ---------- facial expressions and gestures ----------
const HANDS = new Set(['👋', '👍', '👌', '✋']);
function face(em) {
  if (!head || !head.armature) return;
  if (HANDS.has(em) && head.gesture) em = '😊'; // one gesture at a time, never two hands at once
  let e = head.animEmojis[em];
  if (e && e.link) e = head.animEmojis[e.link];
  if (e) head.animQueue.push(head.animFactory(e));
}
const pick = a => a[Math.floor(Math.random() * a.length)];

let lastMood = '';
function onMood() {
  if (!head || !head.armature) return;
  const c = Buddy.el.classList;
  const mood = ['happy', 'sad', 'listening', 'thinking'].find(m => c.contains(m)) || 'idle';
  if (mood === lastMood) return;
  lastMood = mood;
  if (mood === 'happy') face(pick(['😊', '😀', '🙂', '😊', '👍'])); // a thumbs-up now and then, mostly smiles
  else if (mood === 'sad') face(pick(['🤔', '🙂']));
  else if (mood === 'listening') face('🙂'); // all ears (see listening() below)
  else if (mood === 'thinking') head.lookAtCamera(1500);
}
new MutationObserver(onMood).observe(Buddy.el, { attributes: true, attributeFilter: ['class'] });

// Tap her: she waves (Buddy also says one of her friendly lines).
stage.querySelector('.buddy-figure').addEventListener('click', () => { if (!Buddy.el.classList.contains('listening')) face('👋'); });

// Tap her while she's talking to cut in, as on a real call: she stops mid-sentence, nods, and
// (in hands-free mode) the microphone opens if it's your turn. Runs before the wave above.
stage.addEventListener('click', e => {
  if (!Buddy.el.classList.contains('talking') || e.target.closest('.call-top')) return;
  e.stopPropagation();
  e.preventDefault();
  Speech.stopSpeaking();
  if (head && head.armature) nod();
}, true);

// ---------- lip-sync ----------
const WORD = /[\p{L}\p{N}]/u;
const norm = t => String(t).replace(/\s+/g, ' ').trim();

/** Loud stretches of a clip, in ms, from its loudness track (20 values a second, 0–9). */
function voicedSpans(hash, ms) {
  const lv = hash && typeof MOUTH !== 'undefined' && MOUTH[hash];
  if (!lv) return [[0, ms]];
  const step = 1000 / (typeof MOUTH_FPS !== 'undefined' ? MOUTH_FPS : 20);
  const spans = [];
  for (let i = 0; i < lv.length; i++) {
    if (+lv[i] < 2) continue;
    const a = i * step, b = (i + 1) * step;
    const last = spans[spans.length - 1];
    if (last && a - last[1] <= 3 * step) last[1] = b; // a gap under 150 ms is inside a word
    else spans.push([a, b]);
  }
  return spans.length ? spans : [[0, ms]];
}

/** When each word starts and how long it lasts (ms, at normal speed). */
function wordTimes(words, spans) {
  const weight = w => {
    try {
      const v = head.lipsyncWordsToVisemes(head.lipsyncPreProcessText(w, 'de'), 'de');
      return Math.max(1, (v && v.visemes && v.visemes.length) || w.length);
    } catch (e) { return Math.max(1, w.length); }
  };
  // Split into phrases at punctuation; if there are as many pauses in the sound as phrases,
  // each phrase gets its own loud stretch. Otherwise spread all words over the voiced time.
  const split = re => {
    const ph = [[]];
    words.forEach((w, i) => { ph[ph.length - 1].push(i); if (re.test(w) && i < words.length - 1) ph.push([]); });
    return ph;
  };
  // Try pauses at every comma first, then only at full stops; else spread everything evenly.
  const phrases = [split(/[,.!?;:…–]$/), split(/[.!?…]$/)].find(ph => ph.length === spans.length);
  const groups = phrases ? phrases.map((p, k) => [p, [spans[k]]]) : [[words.map((_, i) => i), spans]];
  const times = [], durs = [];
  for (const [idx, sp] of groups) {
    const ws = idx.map(i => weight(words[i]));
    const W = ws.reduce((a, b) => a + b, 0);
    const V = sp.reduce((a, s) => a + s[1] - s[0], 0);
    const at = v => { // voiced time → clip time
      for (const [a, b] of sp) { if (v <= b - a) return a + v; v -= b - a; }
      return sp[sp.length - 1][1];
    };
    let c = 0;
    idx.forEach((i, k) => {
      const v0 = (c / W) * V; c += ws[k];
      const v1 = (c / W) * V - 1;
      times[i] = at(v0);
      durs[i] = Math.max(60, at(v1) - times[i]);
    });
  }
  return { times, durs };
}

/** Exact timing from audio-lena/align.js: per word { s, e, c: [start of each letter] } in ms, or null. */
function aligned(hash, n) {
  const code = hash && typeof ALIGN !== 'undefined' && ALIGN[hash];
  if (!code) return null;
  const ws = code.split(';').map(w => { const a = w.split(',').map(x => +x * 10); return { s: a[0], e: a[1], c: a.slice(2) }; });
  return ws.length === n && ws.every(w => w.e > w.s && w.c.length) ? ws : null;
}

/** Visemes for each word, each placed on the letters it comes from (ms, clip time). */
function alignedVisemes(words, al) {
  const visemes = [], vtimes = [], vdurations = [];
  words.forEach((w, i) => {
    const a = al[i];
    let v = null;
    try { v = head.lipsyncWordsToVisemes(head.lipsyncPreProcessText(w, 'de'), 'de'); } catch (e) { /* no visemes */ }
    if (!v || !v.visemes || !v.visemes.length) return;
    const last = v.visemes.length - 1;
    const units = v.times[last] + v.durations[last];
    const n = a.c.length;
    const at = u => { // position in the word's visemes → time, through the letters' own times
      const f = Math.min(n, Math.max(0, (u / units) * n)), k = Math.min(n - 1, Math.floor(f));
      const t0 = a.c[k], t1 = k + 1 < n ? a.c[k + 1] : a.e;
      return t0 + (t1 - t0) * (f - k);
    };
    v.visemes.forEach((vis, j) => {
      const t = at(v.times[j]), t2 = at(v.times[j] + v.durations[j]);
      visemes.push(vis); vtimes.push(t); vdurations.push(Math.min(260, Math.max(45, t2 - t)));
    });
  });
  return { visemes, vtimes, vdurations };
}

// The words of the caption light up as she says them.
let karaokeTimers = [];
function karaoke(text, times, scale) {
  karaokeTimers.forEach(clearTimeout); karaokeTimers = [];
  const el = stage.querySelector('.bubble-de');
  if (!el || norm(el.textContent) !== norm(text)) return; // e.g. listening exercises hide the words
  el.innerHTML = el.textContent.split(/(\s+)/).map(t => (WORD.test(t) ? `<span class="kw">${t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span>` : t)).join('');
  el.classList.add('karaoke');
  const spans = el.querySelectorAll('.kw');
  spans.forEach((s, i) => { karaokeTimers.push(setTimeout(() => s.classList.add('on'), Math.max(0, (times[i] || 0) * scale - 40))); });
}
function karaokeDone() {
  karaokeTimers.forEach(clearTimeout); karaokeTimers = [];
  stage.querySelectorAll('.bubble-de .kw').forEach(s => s.classList.add('on'));
}

window.addEventListener('fritz:speak', e => {
  const { text, hash, rate = 1, ms = 0, at = 0, synth } = e.detail || {};
  const words = norm(text).split(' ').filter(w => WORD.test(w));
  if (!words.length || !ms) return;
  const al = !synth && aligned(hash, words.length);
  const { times, durs } = al ? { times: al.map(a => a.s), durs: al.map(a => a.e - a.s) } : wordTimes(words, synth ? [[0, ms * rate]] : voicedSpans(hash, ms));
  const scale = 1 / (rate || 1);
  const shift = at; // the clip may already have played a few ms
  karaoke(text, times.map(t => t - shift), scale); // the captions light up even without her 3D video (v4.3 video test)
  if (!head || !head.armature) return;
  if (gaze) gaze.speaking(words.length);
  // Now and then, on a longer sentence, the teacher's raised index finger.
  if (words.length >= 7 && !head.gesture && Math.random() < 0.3) setTimeout(() => { if (!head.gesture) head.playGesture('index', 1.8, Math.random() < 0.5); }, 350);
  const wtimes = times.map(t => Math.max(0, (t - shift) * scale));
  const wdurations = durs.map(d => d * scale);
  try {
    const ctx = head.audioCtx;
    if (ctx.state !== 'running') return; // no tap yet: she still talks, the captions still run
    const total = Math.max(...wtimes.map((t, i) => t + wdurations[i])) + 200;
    const audio = ctx.createBuffer(1, Math.max(1, Math.ceil((ctx.sampleRate * total) / 1000)), ctx.sampleRate); // silence: the sound is the <audio> clip
    head.stopSpeaking();
    let vis = {};
    if (al) {
      const v = alignedVisemes(words, al);
      vis = { visemes: v.visemes, vtimes: v.vtimes.map(t => Math.max(0, (t - shift) * scale)), vdurations: v.vdurations.map(d => d * scale) };
    }
    head.speakAudio({ audio, words, wtimes, wdurations, ...vis }, { lipsyncLang: 'de' });
    softenVisemes(al ? 1.3 : 1); // exact visemes come in at 0.6: a little more, as with the estimated ones
  } catch (err) { console.warn('[Lena] lip-sync', err); }
});
// TalkingHead opens the mouth wide and pushes the tongue out for d/n/t sounds, which looked odd on
// this model. Speak with a more natural, smaller mouth; keep closing the lips firmly for b/p/m/f.
// v4.2.8: the vowels open the lips less, because the jaw now does part of the opening (naturalMouth()).
const VISEME_SCALE = { PP: 0.9, FF: 0.85, aa: 0.46, O: 0.55, U: 0.62, E: 0.42, I: 0.44, DD: 0.45, nn: 0.45, TH: 0.4, kk: 0.55, SS: 0.6, CH: 0.6, RR: 0.6 };
function softenVisemes(boost = 1) {
  for (const x of head.animQueue) {
    if (!x.template || x.template.name !== 'viseme' || x._soft) continue;
    x._soft = true;
    for (const [k, vals] of Object.entries(x.vs)) {
      const f = Math.min(1, (VISEME_SCALE[k.replace('viseme_', '')] ?? 0.7) * boost);
      x.vs[k] = vals.map(v => (typeof v === 'number' ? v * f : v));
    }
  }
}

window.addEventListener('fritz:hush', () => {
  karaokeDone();
  if (gaze && !attending) gaze.set('idle');
  if (head && head.armature && head.isSpeaking) head.stopSpeaking();
});

// The model's materials are lit too brightly by default (pale, flat skin): soften and warm them,
// give the eyes a wet shine (a catchlight makes eye contact feel real) and colour the lips.
function tune() {
  head.armature.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    m.envMapIntensity = 0.45;
    if (o.name === 'Human') { m.roughness = 0.62; m.color.setHex(0xf2d6c6); tintLips(o); }
    if (o.name === 'Humanhigh-poly') { m.roughness = 0.08; m.envMapIntensity = 1.1; } // the eyes
    if (o.name === 'Humanponytail01') m.color.setHex(0xc8a080);
    // The model's mouth is crude: its big tongue sits forward and fills the opening, and the gums
    // and palate are lit like the outside of the face. Tuck the tongue down and back, and shade
    // the mouth by depth so it's dark inside with light front teeth, as in a real mouth.
    if (o.name === 'Humantongue01') { o.geometry.translate(0, -0.006, -0.008); m.color.setHex(0x9a5a58); m.envMapIntensity = 0.15; depthShade(o, 0.05, 0.2); }
    // v4.2.8: the teeth were glossy and caught the room's cool light, so they looked grey-blue, like
    // false teeth. Matte and warm, with a little light of their own (they sit in the mouth's shadow).
    if (o.name === 'Humanteeth_base') {
      m.color.setHex(0xffead4); m.roughness = 0.8; m.envMapIntensity = 0;
      m.emissiveMap = m.map; m.emissive.setHex(0x5e554b);
      depthShade(o, 0.05, 0.28);
    }
    m.needsUpdate = true;
  });
}

/** v4.2.8, a more natural mouth. When we talk, the jaw drops for open sounds and the upper lip
 *  lifts a little to show the top teeth; her model only parted the lips, so the chin stayed still
 *  and the mouth opened as a dark slot. Here each mouth shape also moves the jaw and upper lip. */
const JAW = { aa: 0.55, O: 0.32, E: 0.42, I: 0.2, U: 0.12, kk: 0.14, RR: 0.12, DD: 0.1, nn: 0.1, TH: 0.1, CH: 0.08, SS: 0.06 };
const LIFT = { E: 0.3, aa: 0.22, I: 0.25, CH: 0.15, SS: 0.12 };
function naturalMouth() {
  const mt = head.mtAvatar;
  const link = (target, mix) => {
    const t = mt[target];
    if (!t) return;
    t.limit = v => Math.min(1, v + Object.entries(mix).reduce((s, [k, f]) => s + f * (mt['viseme_' + k] ? mt['viseme_' + k].applied : 0), 0));
    t.needsUpdate = true;
  };
  link('jawOpen', JAW);
  link('mouthUpperUpLeft', LIFT);
  link('mouthUpperUpRight', LIFT);
  for (const k of Object.keys(JAW)) {
    const v = mt['viseme_' + k];
    if (v) v.onchange = () => { for (const t of ['jawOpen', 'mouthUpperUpLeft', 'mouthUpperUpRight']) if (mt[t]) mt[t].needsUpdate = true; };
  }

  // Her smiles: TalkingHead's stock faces pulled this model's mouth into a grimace (😀 rolled the
  // lower lip in and pressed the corners; 😊 wrinkled the nose hard; 🤔 was a deep frown). Softer,
  // warmer ones: the corners up, the cheeks lifting and the eyes narrowing a little, as in a real smile.
  const smile = (s, more = {}) => ({
    mouthSmileLeft: [s], mouthSmileRight: [s], cheekSquintLeft: [s * 0.9], cheekSquintRight: [s * 0.9],
    eyeSquintLeft: [s * 0.55], eyeSquintRight: [s * 0.55], ...more,
  });
  const FACES = {
    '🙂': smile(0.3),
    '😊': smile(0.45, { browInnerUp: [0.15] }),
    '😀': smile(0.65, { jawOpen: [0.16], mouthUpperUpLeft: [0.16], mouthUpperUpRight: [0.16], browInnerUp: [0.2] }), // a glimpse of teeth
    '👋': smile(0.4), '👍': smile(0.4), '👌': smile(0.4), '✋': smile(0.4),
    '🤔': { browInnerUp: [0.3], browDownLeft: [0.3], eyeSquintLeft: [0.2], mouthRight: [0.15], mouthPressLeft: [0.2], mouthPressRight: [0.1] }, // a gentle "hmm"
  };
  for (const [em, vs] of Object.entries(FACES)) {
    let e = head.animEmojis[em];
    if (e && e.link) e = head.animEmojis[e.link];
    if (!e) continue;
    const keep = Object.fromEntries(Object.entries(e.vs).filter(([k]) => /^(hand|gesture|pose)/.test(k))); // her hands stay as they were
    e.vs = { ...keep, ...vs };
  }
}

/** Darker the further back into the mouth (z = front to back), like shadow inside a real mouth. */
function depthShade(mesh, depth, floor) {
  const pos = mesh.geometry.attributes.position;
  let front = -Infinity;
  for (let i = 0; i < pos.count; i++) front = Math.max(front, pos.getZ(i));
  const ao = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getZ(i) - (front - depth)) / depth));
    ao[i] = floor + (1 - floor) * Math.pow(t, 1.5);
  }
  mesh.geometry.setAttribute('mouthAO', new THREE.BufferAttribute(ao, 1));
  mesh.material.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float mouthAO;\nvarying float vAO;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vAO = mouthAO;');
    sh.fragmentShader = 'varying float vAO;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb *= vAO;');
  };
  mesh.material.customProgramCacheKey = () => `lena-mouth-${mesh.name}`;
}

/** The lips barely differ from the skin, so the mouth looked like a thin line. The lip-roll face
 *  shapes move only the lips: how far each point moves in them tells us where the lips are. */
function tintLips(mesh) {
  const geo = mesh.geometry, dict = mesh.morphTargetDictionary || {}, morphs = geo.morphAttributes.position || [];
  const n = geo.attributes.position.count, mask = new Float32Array(n);
  for (const name of ['mouthRollUpper', 'mouthRollLower']) {
    const a = morphs[dict[name]];
    if (!a) continue;
    for (let i = 0; i < n; i++) mask[i] = Math.max(mask[i], Math.hypot(a.getX(i), a.getY(i), a.getZ(i)));
  }
  let max = 0; for (let i = 0; i < n; i++) max = Math.max(max, mask[i]);
  if (!max) return;
  for (let i = 0; i < n; i++) { const t = Math.min(1, Math.max(0, (mask[i] / max - 0.12) / 0.4)); mask[i] = t * t * (3 - 2 * t); }
  geo.setAttribute('lipMask', new THREE.BufferAttribute(mask, 1));
  mesh.material.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float lipMask;\nvarying float vLip;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vLip = lipMask;');
    sh.fragmentShader = 'varying float vLip;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.9, 0.52, 0.52), vLip * 0.85);')
      // Through an open mouth you see the inside of the head: make it the dark of a mouth.
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  if (!gl_FrontFacing) gl_FragColor.rgb = vec3(0.06, 0.025, 0.025);');
  };
  mesh.material.customProgramCacheKey = () => 'lena-lips';
}

// Framing: on a phone the video is small, so come in to head and shoulders (her eyes and mouth
// are what you need to see), high in the picture so the lesson sheet never covers it;
// on a computer show her from the waist up.
function frame() {
  const small = matchMedia('(max-width: 820px)').matches;
  head.setView('upper', small ? { cameraDistance: -1.5, cameraY: -0.3 } : { cameraDistance: -0.4, cameraY: -0.12 });
}

// ---------- v4.2: eye contact ----------
// TalkingHead's eye contact is a rough guess from the head's angle. Here each eyeball is aimed at
// the camera itself (the camera is you) every frame, just before drawing: when her head moves,
// her eyes stay on you, as real eyes do. On top of that, what real eyes do in a conversation:
// tiny shifts every second or so (now towards one of your eyes, now the other), a glance away
// now and then while she talks or waits (never while you're speaking), and blinks with big moves.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
let gaze = null;
function makeGaze() {
  const eyes = ['LeftEye', 'RightEye'].map(n => head.armature.getObjectByName(n));
  if (eyes.some(b => !b || !b.parent)) return null;
  const hb = eyes[0].parent; // the head bone
  const q0 = eyes.map(b => b.quaternion.clone());
  const rest = q0.map(q => new THREE.Vector3(0, 1, 0).applyQuaternion(q)); // where each eye looks, in the head's frame
  // The eyeballs are turned by their bones; the lids, lashes and brows follow by face shapes.
  const balls = [], lids = [];
  head.armature.traverse(o => { if (o.isMesh && o.morphTargetDictionary && 'eyeLookUpLeft' in o.morphTargetDictionary) (o.name === 'Humanhigh-poly' || o.name === 'Eye_Mesh' ? balls : lids).push(o); });
  const LOOK = ['eyeLookUpLeft', 'eyeLookUpRight', 'eyeLookDownLeft', 'eyeLookDownRight', 'eyeLookInLeft', 'eyeLookInRight', 'eyeLookOutLeft', 'eyeLookOutRight', 'eyesLookUp', 'eyesLookDown'];
  const setM = (o, k, v) => { const i = o.morphTargetDictionary[k]; if (i !== undefined) o.morphTargetInfluences[i] = v; };
  const P = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), R = new THREE.Vector3(), U = new THREE.Vector3();
  const Qh = new THREE.Quaternion(), Qd = new THREE.Quaternion(), Qp = new THREE.Quaternion();
  const MAX = 0.42; // radians; beyond this the eyes stop turning
  let mode = 'idle', tx = 0, ty = 0, cx = 0, cy = 0, away = 0, nextShift = 0, side = 1, last = performance.now();

  const blink = () => head.animQueue.push(head.animFactory({ name: 'blink1', dt: [50, 90, 110], vs: { eyeBlinkLeft: [1, 1, 0], eyeBlinkRight: [1, 1, 0] } }));
  const look = (x, y) => { if (Math.hypot(x - tx, y - ty) > 0.08 && Math.random() < 0.6) blink(); tx = x; ty = y; };
  const glance = (ms, up) => { // a natural look away: to the side, and up when she's thinking
    if (mode === 'listen') return;
    side = Math.random() < 0.5 ? -1 : 1;
    look(side * (0.14 + Math.random() * 0.12), up ? 0.07 + Math.random() * 0.06 : -0.04 + Math.random() * 0.08);
    away = performance.now() + ms;
  };

  function update() {
    const now = performance.now(), dt = Math.min(100, now - last);
    last = now;
    if (away && now > away) { away = 0; look(0, 0); }
    if (!away && now > nextShift) {
      side = -side;
      tx = side * 0.009 + (Math.random() - 0.5) * 0.006; // one of your eyes, then the other
      ty = (Math.random() - 0.5) * 0.006;
      nextShift = now + 600 + Math.random() * 1400;
      if (mode === 'idle' && Math.random() < 0.06) glance(500 + Math.random() * 700, false); // about every 20 s
    }
    const k = 1 - Math.exp(-dt / 30); // eyes jump quickly (a saccade takes about 30 ms)
    cx += (tx - cx) * k; cy += (ty - cy) * k;

    hb.updateWorldMatrix(true, false);
    hb.getWorldQuaternion(Qh).invert();
    head.camera.getWorldPosition(C);
    R.set(1, 0, 0).applyQuaternion(head.camera.quaternion);
    U.set(0, 1, 0).applyQuaternion(head.camera.quaternion);
    let pitch = 0;
    eyes.forEach((b, i) => {
      P.copy(b.position).applyMatrix4(hb.matrixWorld);
      const dist = P.distanceTo(C);
      D.copy(C).addScaledVector(R, cx * dist).addScaledVector(U, cy * dist).sub(P).normalize().applyQuaternion(Qh);
      Qd.setFromUnitVectors(rest[i], D);
      const ang = rest[i].angleTo(D);
      if (ang > MAX) Qd.copy(Qp.identity().slerp(Qd, MAX / ang));
      b.quaternion.copy(Qd).multiply(q0[i]);
      D.copy(rest[i]).applyQuaternion(Qd);
      pitch += (Math.asin(clamp(D.y, -1, 1)) - Math.asin(clamp(rest[i].y, -1, 1))) / 2;
    });
    const up = clamp(pitch / 0.4, 0, 1), down = clamp(-pitch / 0.4, 0, 1);
    for (const o of balls) for (const m of LOOK) setM(o, m, 0);
    for (const o of lids) {
      for (const m of LOOK) setM(o, m, 0);
      setM(o, 'eyeLookUpLeft', up * 0.7); setM(o, 'eyeLookUpRight', up * 0.7);
      setM(o, 'eyeLookDownLeft', down * 0.8); setM(o, 'eyeLookDownRight', down * 0.8);
    }
  }

  return {
    update,
    set(m) { mode = m; if (m === 'listen' && away) { away = 0; look(0, 0); } },
    // Speakers often look away briefly as they start a longer sentence, then back at you.
    speaking(n) { mode = 'speak'; if (n >= 6 && Math.random() < 0.3) setTimeout(() => glance(450 + Math.random() * 350, true), 120); },
  };
}

// ---------- v4.2: listening like a person ----------
const nod = (deep = false) => head.animQueue.push(head.animFactory(deep
  ? { name: 'nod', dt: [260, 230, 260, 420], vs: { headRotateX: [0.08, 0.02, 0.06, 0] } }
  : { name: 'nod', dt: [300, 420], vs: { headRotateX: [0.055, 0] } }));
let heardWords = 0, lastNod = 0, nodGap = 2000, attending = false;
function listening(on) {
  if (on === attending || !head || !head.armature) return;
  attending = on;
  if (gaze) gaze.set(on ? 'listen' : 'idle');
  head.animQueue = head.animQueue.filter(a => a.template.name !== 'attend');
  // While you talk she tilts her head a little towards you; it comes back when you're done.
  head.animQueue.push(head.animFactory(on
    ? { name: 'attend', dt: [700, 600000], vs: { headRotateZ: [0.045, 0.045] } }
    : { name: 'attend', dt: [600], vs: { headRotateZ: [0] } }));
  heardWords = 0;
}
new MutationObserver(() => {
  const c = document.body.classList;
  listening(c.contains('mic-rec') && !c.contains('mic-starting'));
}).observe(document.body, { attributes: true, attributeFilter: ['class'] });
window.addEventListener('fritz:heard', e => {
  if (!head || !head.armature || !attending) return;
  const n = norm(e.detail && e.detail.text).split(' ').filter(Boolean).length, now = performance.now();
  if (!heardWords && n) { // you've started: brows up a touch, "I'm with you"
    head.animQueue.push(head.animFactory({ name: 'ah', dt: [250, 900, 600], vs: { browInnerUp: [0.22, 0.22, 0] } }));
    lastNod = now;
  } else if (n >= heardWords + 2 && now - lastNod > nodGap) { // more words: a nod, now and then a smile ("mhm")
    lastNod = now;
    nodGap = 1700 + Math.random() * 1300; // not like clockwork
    nod(Math.random() < 0.25);
    if (Math.random() < 0.35) head.animQueue.push(head.animFactory({ name: 'mhm', dt: [300, 700, 500], vs: { mouthSmile: [0.14, 0.14, 0] } }));
  } else return;
  heardWords = n;
});

// ---------- v4.2: smooth motion ----------
// Draw every frame of the screen (60 a second); if a phone can't keep up for a few seconds,
// draw every other frame (30 a second): steady looks smoother than stuttering.
function smooth() {
  let frames = 0, slow = 0;
  const draw = head.render.bind(head);
  head.render = () => {
    frames++;
    if (gaze) { try { gaze.update(); } catch (e) { gaze = null; console.warn('[Lena] gaze', e); } }
    draw();
  };
  setInterval(() => {
    const fps = frames;
    frames = 0;
    if (document.hidden || !head.isRunning || head.animFrameDur > 20) return;
    slow = fps < 42 ? slow + 1 : 0;
    if (slow >= 4) head.animFrameDur = 1000 / 34;
  }, 1000);
}

// ---------- go ----------
// Her model: 'mpfb' is the CC0 MakeHuman woman (avatars/lena.glb); 'avaturn' is a face designed in
// ElevenLabs and built in 3D by Avaturn (avatars/lena-face.glb, Avaturn "Type 2": ARKit face shapes
// and visemes). Try another with ?model=… in the address.
const MODELS = {
  mpfb: {
    url: `${BASE}avatars/lena.glb?v=4.1.1-2`,
    baseline: { eyesLookDown: 0, eyeWideLeft: 0.22, eyeWideRight: 0.22, mouthSmile: 0.12, browInnerUp: 0.08 }, // awake, friendly
  },
  avaturn: {
    url: `${BASE}avatars/lena-face.glb?v=1`,
    // Avaturn's skeleton stands a little differently from TalkingHead's: settings from TalkingHead's own example.
    retarget: {
      Hips: { y: 0.03 }, Spine: { y: 0.02 }, Spine1: { y: 0.02, z: 0.01 }, Spine2: { y: 0.02, z: 0.01 },
      Neck: { z: 0.02, y: 0.01 }, Head: { z: 0.02 }, LeftShoulder: { rx: -0.5 }, RightShoulder: { rx: -0.5 }, scaleToHipsLevel: 1.0,
    },
    baseline: { headRotateX: -0.05, eyeBlinkLeft: 0.12, eyeBlinkRight: 0.12, mouthSmile: 0.1, browInnerUp: 0.05 },
  },
};
const MODEL_NAME = new URLSearchParams(location.search).get('model') || 'mpfb';
const MODEL = MODELS[MODEL_NAME] || MODELS.mpfb;
if (head) {
  // If her download stops (a dropped connection, a phone short of memory), don't leave "53%" on
  // screen for ever: after 20 s without progress, offer to try again.
  let lastProgress = Date.now();
  const watchdog = setInterval(() => {
    if (stage.classList.contains('ready') || stage.classList.contains('no-video')) return clearInterval(watchdog);
    if (Date.now() - lastProgress < 20000) return;
    clearInterval(watchdog);
    stage.querySelector('.call-loading b').textContent = 'Lena\'s video stopped loading. Tap here to try again.';
    stage.querySelector('.call-spin').style.display = 'none';
    const box = stage.querySelector('.call-loading');
    box.style.pointerEvents = 'auto';
    box.style.cursor = 'pointer';
    box.addEventListener('click', () => location.reload(), { once: true });
  }, 2000);
  head.showAvatar(
    { body: 'F', avatarMood: 'happy', lipsyncLang: 'de', ...MODEL },
    ev => {
      lastProgress = Date.now();
      if (!ev || !ev.lengthComputable) return;
      pct.textContent = `${Math.round((ev.loaded / ev.total) * 100)}%`;
      if (ev.loaded >= ev.total) clearInterval(watchdog); // all here: building her on a slow phone can take a while
    },
  ).then(() => {
    tune();
    if (MODEL === MODELS.mpfb) naturalMouth(); // shaped for her model's mouth
    gaze = makeGaze();
    smooth();
    frame();
    matchMedia('(max-width: 820px)').addEventListener('change', frame);
    stage.classList.add('ready');
    head.lookAtCamera(2500);
    setTimeout(() => face('👋'), 500);
    window.Lena = { head, face, nod, get gaze() { return gaze; } };
  }).catch(err => {
    console.warn('[Lena] avatar', err);
    failed('Lena\'s video couldn\'t load. The lesson works without it.');
  });
  // Save power when the page is hidden.
  document.addEventListener('visibilitychange', () => { if (document.hidden) head.stop(); else head.start(); });
}
