/*
 * Lena v4.1: a realistic 3D woman on a video call.
 *
 *  Model: avatars/lena.glb, the MPFB/MakeHuman avatar from the TalkingHead project (CC0),
 *         slimmed for phones by tools/slim_avatar.py.
 *  Animation: TalkingHead by Mika Suominen (MIT, https://github.com/met4citizen/TalkingHead):
 *         breathing, blinking, eye contact, posture, facial expressions, hand gestures, lip-sync.
 *
 * Her voice is still the recorded clips played by js/speech.js (so it works with an iPhone's
 * silent switch). When a clip starts, speech.js sends 'fritz:speak'; here we work out when each
 * word is said (from the clip's loudness track in audio-lena/mouth.js) and let TalkingHead move
 * her lips to German visemes, word by word, in time with the sound. The caption words light up too.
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
  head = new TalkingHead(node, {
    lipsyncModules: ['de'],
    lipsyncLang: 'de',
    cameraView: 'upper',
    cameraRotateEnable: false,
    modelPixelRatio: Math.min(phone ? 1.6 : 2, dpr) / dpr, // sharp, but light enough for phones
    modelFPS: phone ? 30 : 45,
    // Warm, soft living-room light (the scene's reflections are turned down in tune() below).
    lightAmbientColor: 0xfff0e4,
    lightAmbientIntensity: 1.3,
    lightDirectColor: 0xffd9bf,
    lightDirectIntensity: 16,
    lightDirectPhi: 1.0,
    lightDirectTheta: 2.1,
    lightSpotIntensity: 0,
    avatarIdleEyeContact: 0.85,   // she mostly looks at you, with natural glances away
    avatarIdleHeadMove: 0.3,
    avatarSpeakingEyeContact: 0.95,
    avatarSpeakingHeadMove: 0.45,
  });
} catch (e) {
  failed('Video needs WebGL — the lesson works without it.');
}
// TalkingHead's random "talking with hands" sometimes throws both arms up; she uses chosen gestures instead.
if (head) head.speakWithHands = () => {};

// Calmer moods for a face-to-face call: eyes level with yours (not looking down), a small even
// smile, no random lip twitches (they read as a smirk), and the head turned away less.
if (head) {
  for (const mood of Object.values(head.animMoods)) {
    mood.baseline = { ...mood.baseline, eyesLookDown: 0 };
    mood.anims = mood.anims.filter(a => a.name !== 'mouth');
    for (const a of mood.anims) {
      if (a.name !== 'head') continue;
      for (const k of ['idle', 'speaking']) {
        const vs = a[k] && a[k].vs;
        if (vs && vs.bodyRotateY) vs.bodyRotateY = [[-0.12, 0.12]];
      }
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
  else if (mood === 'listening') { head.makeEyeContact(8000); face('🙂'); } // all ears, looking at you
  else if (mood === 'thinking') head.lookAtCamera(1500);
}
new MutationObserver(onMood).observe(Buddy.el, { attributes: true, attributeFilter: ['class'] });

// Tap her: she waves (Buddy also says one of her friendly lines).
stage.querySelector('.buddy-figure').addEventListener('click', () => { if (!Buddy.el.classList.contains('listening')) face('👋'); });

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
  if (!head || !head.armature) return;
  const { text, hash, rate = 1, ms = 0, at = 0, synth } = e.detail || {};
  const words = norm(text).split(' ').filter(w => WORD.test(w));
  if (!words.length || !ms) return;
  const spans = synth ? [[0, ms * rate]] : voicedSpans(hash, ms);
  const { times, durs } = wordTimes(words, spans);
  // Now and then, on a longer sentence, the teacher's raised index finger.
  if (words.length >= 7 && !head.gesture && Math.random() < 0.3) setTimeout(() => { if (!head.gesture) head.playGesture('index', 1.8, Math.random() < 0.5); }, 350);
  const scale = 1 / (rate || 1);
  const shift = at; // the clip may already have played a few ms
  const wtimes = times.map(t => Math.max(0, (t - shift) * scale));
  const wdurations = durs.map(d => d * scale);
  karaoke(text, times.map(t => t - shift), scale);
  try {
    const ctx = head.audioCtx;
    if (ctx.state !== 'running') return; // no tap yet: she still talks, the captions still run
    const total = Math.max(...wtimes.map((t, i) => t + wdurations[i])) + 200;
    const audio = ctx.createBuffer(1, Math.max(1, Math.ceil((ctx.sampleRate * total) / 1000)), ctx.sampleRate); // silence: the sound is the <audio> clip
    head.stopSpeaking();
    head.speakAudio({ audio, words, wtimes, wdurations }, { lipsyncLang: 'de' });
    softenVisemes();
  } catch (err) { console.warn('[Lena] lip-sync', err); }
});
// TalkingHead opens the mouth wide and pushes the tongue out for d/n/t sounds, which looked odd on
// this model. Speak with a more natural, smaller mouth; keep closing the lips firmly for b/p/m/f.
const VISEME_SCALE = { PP: 0.9, FF: 0.85, aa: 0.72, O: 0.75, U: 0.75, E: 0.68, I: 0.68, DD: 0.45, nn: 0.45, TH: 0.4, kk: 0.55, SS: 0.6, CH: 0.6, RR: 0.6 };
function softenVisemes() {
  for (const x of head.animQueue) {
    if (!x.template || x.template.name !== 'viseme' || x._soft) continue;
    x._soft = true;
    for (const [k, vals] of Object.entries(x.vs)) {
      const f = VISEME_SCALE[k.replace('viseme_', '')] ?? 0.7;
      x.vs[k] = vals.map(v => (typeof v === 'number' ? v * f : v));
    }
  }
}

window.addEventListener('fritz:hush', () => {
  karaokeDone();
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
    if (o.name === 'Humanteeth_base') { m.envMapIntensity = 0.3; depthShade(o, 0.05, 0.22); }
    m.needsUpdate = true;
  });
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
// are what you need to see); on a computer show her from the waist up.
function frame() {
  const small = matchMedia('(max-width: 820px)').matches;
  head.setView('upper', small ? { cameraDistance: -1.5, cameraY: -0.45 } : { cameraDistance: -0.4, cameraY: -0.12 });
}

// ---------- go ----------
if (head) {
  head.showAvatar(
    {
      url: `${BASE}avatars/lena.glb?v=4.1.1-2`, body: 'F', avatarMood: 'happy', lipsyncLang: 'de',
      baseline: { eyesLookDown: 0, eyeWideLeft: 0.22, eyeWideRight: 0.22, mouthSmile: 0.12, browInnerUp: 0.08 }, // awake, friendly
    },
    ev => { if (ev && ev.lengthComputable) pct.textContent = `${Math.round((ev.loaded / ev.total) * 100)}%`; },
  ).then(() => {
    tune();
    frame();
    matchMedia('(max-width: 820px)').addEventListener('change', frame);
    stage.classList.add('ready');
    head.lookAtCamera(2500);
    setTimeout(() => face('👋'), 500);
    window.Lena = { head, face };
  }).catch(err => {
    console.warn('[Lena] avatar', err);
    failed('Lena\'s video couldn\'t load. The lesson works without it.');
  });
  // Save power when the page is hidden.
  document.addEventListener('visibilitychange', () => { if (document.hidden) head.stop(); else head.start(); });
}
