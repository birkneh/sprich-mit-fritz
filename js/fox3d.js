/*
 * 3D Fritz: a toy-like fox drawn live with three.js, replacing the flat drawing in the 3D version.
 *
 * He follows the same moods as the 2D Fritz (Buddy adds idle / happy / sad / listening / thinking
 * and `talking` classes), moves his mouth in sync with his recorded voice (Speech.mouth()),
 * breathes, blinks, wags his tail and looks towards your pointer. If WebGL isn't available,
 * nothing changes and the 2D Fritz stays.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function start() {
  const figure = Buddy.el.querySelector('.buddy-figure');
  const canvas = document.createElement('canvas');
  canvas.className = 'fox3d';
  canvas.setAttribute('aria-hidden', 'true');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (e) {
    return; // no WebGL: keep the 2D Fritz
  }
  figure.appendChild(canvas);
  Buddy.el.classList.add('is-3d');

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping || THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  camera.position.set(0, 0.25, 10.2);
  camera.lookAt(0, 0.12, 0);

  scene.add(new THREE.HemisphereLight(0xfff4e6, 0xf3a65a, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.0);
  key.position.set(-3, 4.5, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb9d2ff, 1.6);
  rim.position.set(3.5, 2.5, -4);
  scene.add(rim);

  // ---------- materials ----------
  const toy = (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35, ...extra });
  const M = {
    fur: toy('#F28C28'),
    furDark: toy('#E07818'),
    cream: toy('#FFF3E3', { roughness: 0.62, clearcoat: 0.15 }),
    dark: toy('#3B2418', { roughness: 0.45 }),
    eye: toy('#1E1F2E', { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }),
    shine: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    nose: toy('#26283A', { roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 }),
    blush: new THREE.MeshStandardMaterial({ color: '#FF8FA0', roughness: 1, transparent: true, opacity: 0.55, depthWrite: false }),
    mouth: toy('#5B1F2A', { roughness: 0.6, clearcoat: 0 }),
    tongue: toy('#FF7A8A', { roughness: 0.5 }),
    line: toy('#2B2D42', { roughness: 0.4 }),
    brow: toy('#7A3E12', { roughness: 0.5 }),
    scarfBlack: toy('#232323', { roughness: 0.85, clearcoat: 0 }),
    scarfRed: toy('#D62828', { roughness: 0.85, clearcoat: 0 }),
    scarfGold: toy('#F6C324', { roughness: 0.85, clearcoat: 0 }),
  };

  // ---------- geometry helpers ----------
  const SPHERE = new THREE.SphereGeometry(1, 48, 32);
  const part = (parent, geo, mat, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.scale.set(...scale);
    m.rotation.set(...rot);
    parent.add(m);
    return m;
  };
  const group = (parent, pos = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...pos); parent.add(g); return g; };

  // ---------- build Fritz ----------
  const fox = group(scene);
  const bodyG = group(fox);

  const body = part(bodyG, SPHERE, M.fur, [0, -0.66, 0], [0.72, 0.78, 0.66]);
  part(bodyG, SPHERE, M.cream, [0, -0.72, 0.34], [0.5, 0.6, 0.36]);
  // feet
  part(bodyG, SPHERE, M.dark, [-0.3, -1.38, 0.2], [0.22, 0.16, 0.29]);
  part(bodyG, SPHERE, M.dark, [0.3, -1.38, 0.2], [0.22, 0.16, 0.29]);
  // arms (pivot at the shoulder)
  const CAPSULE = new THREE.CapsuleGeometry(0.13, 0.34, 8, 20);
  const arms = [-1, 1].map(side => {
    const pivot = group(bodyG, [side * 0.56, -0.38, 0.12]);
    part(pivot, CAPSULE, M.fur, [0, -0.26, 0]);
    part(pivot, SPHERE, M.dark, [0, -0.5, 0.02], [0.15, 0.15, 0.15]);
    return { pivot, side };
  });

  // tail: a fluffy curve of spheres, white tip
  const tail = group(bodyG, [0.05, -1.05, -0.48]);
  const N = 9;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const r = 0.17 + 0.2 * Math.sin(Math.PI * Math.min(1, u * 1.05));
    part(tail, SPHERE, u > 0.78 ? M.cream : M.fur,
      [0.62 * u + 0.3 * u * u, 1.05 * u - 0.05 * u * u, -0.3 * u],
      [r, r, r]);
  }

  // German-flag scarf
  // three stacked rings that hug the top of the body, plus a hanging end
  const scarf = group(bodyG, [0, 0, 0.02]);
  [[M.scarfBlack, -0.05, 0.5], [M.scarfRed, -0.16, 0.58], [M.scarfGold, -0.27, 0.645]].forEach(([mat, y, r]) =>
    part(scarf, new THREE.TorusGeometry(r, 0.068, 16, 72), mat, [0, y, 0], [1, 0.93, 1], [Math.PI / 2 + 0.1, 0, 0]));
  const flap = group(scarf, [0.3, -0.3, 0.5]);
  flap.rotation.set(0.25, 0.35, -0.22);
  const BOX = new THREE.BoxGeometry(0.2, 0.1, 0.06);
  [M.scarfBlack, M.scarfRed, M.scarfGold].forEach((mat, i) => part(flap, BOX, mat, [0, -0.1 * i, 0]));

  // head (pivot at the neck so tilts look natural)
  const neck = group(fox, [0, 0.0, 0.04]);
  const head = group(neck, [0, 0.62, 0]);
  part(head, SPHERE, M.fur, [0, 0, 0], [0.95, 0.82, 0.85]);
  part(head, SPHERE, M.cream, [0, -0.25, 0.24], [0.94, 0.4, 0.68]); // cheek fluff
  part(head, SPHERE, M.cream, [0, -0.2, 0.72], [0.36, 0.27, 0.36]); // muzzle
  part(head, SPHERE, M.nose, [0, -0.1, 1.05], [0.11, 0.08, 0.08]);
  part(head, SPHERE, M.shine, [-0.03, -0.075, 1.12], [0.025, 0.016, 0.01]);

  const eyes = [-1, 1].map(side => {
    const g = group(head, [side * 0.32, 0.1, 0.76]);
    g.rotation.y = side * 0.38;
    const ball = part(g, SPHERE, M.eye, [0, 0, 0], [0.105, 0.135, 0.07]);
    const shine = part(g, SPHERE, M.shine, [0.035, 0.05, 0.06], [0.034, 0.034, 0.02]);
    return { g, ball, shine, side };
  });
  const BROW = new THREE.CapsuleGeometry(0.024, 0.13, 6, 12);
  const brows = [-1, 1].map(side => {
    const b = part(head, BROW, M.brow, [side * 0.32, 0.31, 0.74], [1, 1, 1], [0, side * 0.35, Math.PI / 2]);
    return { b, side };
  });
  [-1, 1].forEach(side => part(head, SPHERE, M.blush, [side * 0.56, -0.13, 0.64], [0.12, 0.07, 0.04], [0, side * 0.62, 0]));

  const smile = part(head, new THREE.TorusGeometry(0.085, 0.017, 10, 28, Math.PI), M.line, [0, -0.255, 1.035], [1, 1, 1], [-0.25, 0, Math.PI]);
  const mouthG = group(head, [0, -0.33, 1.0]);
  mouthG.rotation.x = -0.35;
  const mouthHole = part(mouthG, SPHERE, M.mouth, [0, 0, 0], [0.1, 0.02, 0.045]);
  const tongue = part(mouthG, SPHERE, M.tongue, [0, -0.02, 0.012], [0.06, 0.02, 0.03]);

  // ears (pivot at the base)
  const CONE = new THREE.ConeGeometry(0.3, 0.76, 40);
  const INNER = new THREE.ConeGeometry(0.19, 0.5, 32);
  const TIP = new THREE.ConeGeometry(0.115, 0.25, 32);
  const ears = [-1, 1].map(side => {
    const pivot = group(head, [side * 0.47, 0.58, -0.06]);
    part(pivot, CONE, M.fur, [0, 0.33, 0], [1, 1, 0.46]);
    part(pivot, INNER, M.cream, [0, 0.27, 0.075], [1, 1, 0.3]);
    part(pivot, TIP, M.dark, [0, 0.6, 0], [1, 1, 0.5]);
    return { pivot, side };
  });

  // soft contact shadow
  const shadowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, 'rgba(120,60,10,0.35)');
    grad.addColorStop(1, 'rgba(120,60,10,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const shadow = part(scene, new THREE.PlaneGeometry(2.4, 1.1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }), [0, -1.52, 0.1], [1, 1, 1], [-Math.PI / 2, 0, 0]);

  // ---------- moods ----------
  const MOODS = {
    idle:      { tilt: 0,     pitch: 0,     droop: 0,   perk: 0,   squint: 0, eye: 1,    brow: 0, browSad: 0, browUp: 0, smile: 1,    arm: 0,   chin: 0, lean: 0,    wag: 3,  wagAmp: 0.22, lookUp: 0 },
    happy:     { tilt: 0.06,  pitch: -0.05, droop: 0,   perk: 0.1, squint: 1, eye: 1,    brow: 0, browSad: 0, browUp: 0, smile: 1.25, arm: 1,   chin: 0, lean: 0,    wag: 11, wagAmp: 0.45, lookUp: 0 },
    sad:       { tilt: -0.05, pitch: 0.26,  droop: 1,   perk: 0,   squint: 0, eye: 0.95, brow: 1, browSad: 1, browUp: 0, smile: -1,   arm: 0,   chin: 0, lean: 0,    wag: 1.2, wagAmp: 0.08, lookUp: -0.02 },
    listening: { tilt: 0.2,   pitch: 0.02,  droop: 0,   perk: 1,   squint: 0, eye: 1.15, brow: 0, browSad: 0, browUp: 0, smile: 0.8,  arm: 0,   chin: 0, lean: 0.12, wag: 4,  wagAmp: 0.25, lookUp: 0 },
    thinking:  { tilt: -0.16, pitch: -0.12, droop: 0.1, perk: 0,   squint: 0, eye: 1,    brow: 1, browSad: 0, browUp: 1, smile: 0.6,  arm: 0,   chin: 1, lean: 0,    wag: 2,  wagAmp: 0.15, lookUp: 0.035 },
  };
  const cur = { ...MOODS.idle, mouth: 0 };
  let mood = 'idle', moodSince = 0;
  let lookX = 0, lookY = 0, tLookX = 0, tLookY = 0, lastPointer = -1e9, nextGlance = 0;
  let blinkAt = 2, blinkStart = -1;
  let tapAt = -10;

  window.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    tLookX = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 420));
    tLookY = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 420));
    lastPointer = clock.elapsedTime;
  }, { passive: true });
  figure.addEventListener('click', () => { tapAt = clock.elapsedTime; });

  // ---------- size & visibility ----------
  let visible = true;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; loop(); }).observe(canvas);
  document.addEventListener('visibilitychange', loop);
  function loop() { renderer.setAnimationLoop(visible && !document.hidden ? frame : null); }

  // ---------- animation ----------
  const clock = new THREE.Clock();
  const ease = (a, b, dt, speed) => a + (b - a) * (1 - Math.exp(-dt * speed));

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const cls = Buddy.el.classList;
    const m = ['happy', 'sad', 'listening', 'thinking'].find(k => cls.contains(k)) || 'idle';
    if (m !== mood) { mood = m; moodSince = t; }
    const target = MOODS[mood];
    for (const k in target) cur[k] = ease(cur[k], target[k], dt, 7);

    // mouth: lip-sync with the voice
    const open = cls.contains('talking') ? Speech.mouth() : 0;
    cur.mouth = ease(cur.mouth, open, dt, 28);

    // gaze: follow the pointer, otherwise glance around now and then
    if (t - lastPointer > 4 && t > nextGlance) {
      tLookX = (Math.random() - 0.5) * 0.7;
      tLookY = (Math.random() - 0.5) * 0.4;
      nextGlance = t + 2 + Math.random() * 3;
    }
    if (mood === 'listening' || cls.contains('talking')) { tLookX *= 0.9; tLookY *= 0.9; }
    lookX = ease(lookX, tLookX, dt, 4);
    lookY = ease(lookY, tLookY, dt, 4);

    // whole body: bob, hop when happy, wiggle when tapped
    const since = t - moodSince;
    const hop = mood === 'happy' && since < 0.95 ? 0.32 * Math.abs(Math.sin((since / 0.47) * Math.PI)) * (1 - since / 0.95) : 0;
    const tap = t - tapAt < 0.7 ? Math.sin((t - tapAt) * 22) * 0.22 * (1 - (t - tapAt) / 0.7) : 0;
    fox.position.y = 0.05 * Math.sin(t * 1.7) + hop;
    fox.rotation.y = 0.14 * Math.sin(t * 0.45) + lookX * 0.22 + tap;
    fox.rotation.x = cur.lean;
    shadow.scale.setScalar(1 - hop * 0.9);
    shadow.material.opacity = 1 - hop * 1.6;

    body.scale.y = 0.78 * (1 + 0.022 * Math.sin(t * 2.3));

    // head
    neck.rotation.z = cur.tilt + 0.05 * Math.sin(t * 0.9);
    neck.rotation.x = cur.pitch + lookY * 0.18 + cur.mouth * 0.05;
    neck.rotation.y = lookX * 0.32;

    // ears
    ears.forEach(({ pivot, side }) => {
      const flick = Math.max(0, Math.sin(t * 0.7 + side) - 0.97) * 4;
      pivot.rotation.z = -side * (0.3 + cur.droop * 0.75 - cur.perk * 0.22) - side * flick * 0.15;
      pivot.rotation.x = -cur.droop * 0.35 + cur.perk * 0.12;
      pivot.scale.y = 1 + cur.perk * 0.08;
    });

    // eyes: blink, squint when happy, bigger when listening, look up when thinking
    if (t > blinkAt && blinkStart < 0) blinkStart = t;
    let blink = 1;
    if (blinkStart >= 0) {
      const b = (t - blinkStart) / 0.14;
      blink = b < 1 ? Math.abs(1 - 2 * b) : 1;
      if (b >= 1) { blinkStart = -1; blinkAt = t + 2 + Math.random() * 3.5; }
    }
    eyes.forEach(({ g, ball, shine }) => {
      const sy = 0.135 * cur.eye * Math.max(0.08, blink * (1 - 0.8 * cur.squint));
      ball.scale.set(0.105 * cur.eye, sy, 0.07);
      shine.visible = cur.squint < 0.5 && blink > 0.5;
      g.position.y = 0.1 + cur.squint * 0.025 + cur.lookUp;
      g.position.x = Math.sign(g.position.x) * 0.32 + lookX * 0.02;
    });

    // brows: worried when sad, one raised when thinking
    brows.forEach(({ b, side }) => {
      b.scale.setScalar(Math.max(0.001, cur.brow));
      b.rotation.z = Math.PI / 2 - side * 0.42 * cur.browSad; // inner ends up = worried
      b.position.y = 0.31 + (side > 0 ? 0.07 * cur.browUp : 0);
    });

    // mouth: smile / frown when closed, open in time with the voice
    const talking = cur.mouth > 0.04;
    smile.visible = !talking;
    smile.scale.set(1, cur.smile, 1);
    mouthHole.visible = tongue.visible = talking;
    mouthHole.scale.set(0.1 + 0.02 * cur.mouth, 0.02 + 0.115 * cur.mouth, 0.05);
    tongue.position.y = -0.012 - 0.07 * cur.mouth;

    // arms: up when happy, paw to chin when thinking
    arms.forEach(({ pivot, side }) => {
      const wave = cur.arm * (0.9 + 0.25 * Math.sin(t * 12 + side));
      const chin = side > 0 ? cur.chin : 0;
      pivot.rotation.z = side * (0.32 * (1 - chin) + wave * 1.6 - chin * 0.5); // chin: paw comes inwards…
      pivot.rotation.x = -chin * 2.4;                                          // …and up under his chin
    });

    // tail
    tail.rotation.z = 0.12 + cur.wagAmp * Math.sin(t * cur.wag) - (mood === 'sad' ? 0.35 : 0);
    tail.rotation.y = cur.wagAmp * 0.6 * Math.sin(t * cur.wag + 1.1);

    renderer.render(scene, camera);
  }

  resize();
  loop();
  window.Fox3D = { renderer, scene, camera, fox, ready: true };
}

// Buddy and Speech are globals from the app's classic scripts (not window properties).
if (typeof Buddy !== 'undefined' && typeof Speech !== 'undefined') start();
