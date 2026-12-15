/*
 * Lena v4.0: Lena, a young German teacher drawn live with three.js, standing in a cosy living room.
 *
 * She follows the same moods as Fritz (Buddy adds idle / happy / sad / listening / thinking and
 * `talking` classes): she cheers and claps when you're right, looks sorry when you're not, leans in
 * while listening and puts a hand to her chin while thinking. Her mouth follows her recorded voice
 * (Speech.mouth()), she gestures while she talks, blinks, breathes, her ponytail swings, and she waves
 * when you tap her. If WebGL isn't available, the panel shows a simple picture instead.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function start() {
  const stage = document.querySelector('.lena-stage');
  if (!stage) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'lena3d';
  canvas.setAttribute('aria-hidden', 'true');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'default' });
  } catch (e) {
    return; // no WebGL: the panel keeps its simple picture
  }
  stage.prepend(canvas);
  stage.classList.add('webgl');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping || THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#E9D7BF');
  scene.fog = new THREE.Fog('#E9D7BF', 9, 22);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = 0.4;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  // ---------- light: soft daylight from the window, a warm lamp, a gentle key light on Lena ----------
  scene.add(new THREE.HemisphereLight('#FFF6EA', '#B98A62', 1.15));
  const key = new THREE.DirectionalLight('#FFF4E8', 1.7);
  key.position.set(-2.5, 4.5, 5);
  scene.add(key);
  const windowLight = new THREE.DirectionalLight('#DCEBFF', 1.2);
  windowLight.position.set(-3, 3.5, -4);
  scene.add(windowLight);
  const fill = new THREE.DirectionalLight('#FFE2C4', 0.5);
  fill.position.set(4, 2, 3);
  scene.add(fill);

  // ---------- helpers ----------
  const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, ...o });
  const fabric = (color, o = {}) => mat(color, { roughness: 0.88, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.4), ...o });
  const basic = color => new THREE.MeshBasicMaterial({ color });
  const SPHERE = new THREE.SphereGeometry(1, 40, 28);
  const SPHERE_LO = new THREE.SphereGeometry(1, 20, 14);
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const part = (parent, geo, material, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(...pos);
    m.scale.set(...scale);
    m.rotation.set(...rot);
    parent.add(m);
    return m;
  };
  const group = (parent, pos = [0, 0, 0], rot = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...pos); g.rotation.set(...rot); parent.add(g); return g; };
  const tex = (w, h, draw, repeat) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  };
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); // same room every time

  // =====================================================================
  //  THE ROOM
  // =====================================================================
  const room = group(scene);
  const WALL_Z = -3.2;

  // wooden floor
  const floorTex = tex(512, 512, (g, w, h) => {
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -(r % 3) * 90;
      while (x < w) {
        const len = 190 + rand() * 140;
        g.fillStyle = `hsl(${26 + rand() * 6}, ${40 + rand() * 12}%, ${50 + rand() * 9}%)`;
        g.fillRect(x, r * rh, len, rh);
        g.strokeStyle = 'rgba(95, 52, 22, .13)';
        for (let k = 0; k < 6; k++) {
          const yy = r * rh + 4 + rand() * (rh - 8);
          g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + len / 3, yy + 3, x + 2 * len / 3, yy - 3, x + len, yy); g.stroke();
        }
        g.fillStyle = 'rgba(70, 36, 14, .45)'; g.fillRect(x + len - 2, r * rh, 2, rh);
        x += len;
      }
      g.fillStyle = 'rgba(70, 36, 14, .4)'; g.fillRect(0, (r + 1) * rh - 2, w, 2);
    }
  }, [4, 3]);
  part(room, new THREE.PlaneGeometry(18, 12), mat('#ffffff', { map: floorTex, roughness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.4 }), [0, 0, 1.5], [1, 1, 1], [-Math.PI / 2, 0, 0]);

  // walls: warm cream with soft stripes above, sage panelling below
  const wallTex = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#F3E4CE'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(255, 255, 255, .28)'; g.fillRect(x, 0, 12, h); }
    for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(190, 140, 100, .07)'; g.fillRect(rand() * w, rand() * h, 2, 2); }
  }, [7, 3]);
  part(room, new THREE.PlaneGeometry(18, 7), mat('#ffffff', { map: wallTex, roughness: 0.95 }), [0, 3.5, WALL_Z]);
  part(room, BOX, mat('#A9BFA6', { roughness: 0.8 }), [0, 0.55, WALL_Z + 0.03], [18, 1.1, 0.06]);
  part(room, BOX, mat('#FFFDF8', { roughness: 0.5 }), [0, 1.12, WALL_Z + 0.07], [18, 0.06, 0.08]); // chair rail
  part(room, BOX, mat('#FFFDF8', { roughness: 0.5 }), [0, 0.06, WALL_Z + 0.07], [18, 0.12, 0.08]); // skirting
  for (let x = -8.5; x < 9; x += 0.9) part(room, BOX, mat('#9CB399', { roughness: 0.8 }), [x, 0.6, WALL_Z + 0.065], [0.03, 0.8, 0.02]);

  // window with a sunny view, curtains and fairy lights
  const WX = -1.45, WY = 2.2, WW = 1.15, WH = 1.55;
  const sky = tex(256, 320, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#8EC3EE'); gr.addColorStop(0.65, '#CFE8FA'); gr.addColorStop(1, '#E8F3E2');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255, 255, 255, .92)';
    [[60, 80, 24], [88, 70, 30], [118, 82, 22], [185, 140, 18], [207, 132, 24], [228, 142, 16]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    g.fillStyle = '#C28A64'; g.fillRect(130, h - 118, 74, 90);            // a house across the street
    g.fillStyle = '#B4533C'; g.beginPath(); g.moveTo(120, h - 118); g.lineTo(167, h - 158); g.lineTo(214, h - 118); g.fill();
    g.fillStyle = '#F7EBD3'; g.fillRect(146, h - 100, 16, 18); g.fillRect(174, h - 100, 16, 18);
    g.fillStyle = '#7FB07A'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(i * 32 + 6, h - 26 - (i % 2) * 8, 30, 0, 7); g.fill(); }
    g.fillStyle = '#6E9E6B'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(i * 32 + 22, h - 10, 24, 0, 7); g.fill(); }
  });
  part(room, new THREE.PlaneGeometry(WW, WH), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }), [WX, WY, WALL_Z + 0.01]);
  const white = mat('#FFFDF8', { roughness: 0.4 });
  part(room, BOX, white, [WX, WY + WH / 2 + 0.04, WALL_Z + 0.05], [WW + 0.16, 0.08, 0.1]);
  part(room, BOX, white, [WX, WY - WH / 2 - 0.04, WALL_Z + 0.08], [WW + 0.3, 0.08, 0.2]); // sill
  part(room, BOX, white, [WX - WW / 2 - 0.04, WY, WALL_Z + 0.05], [0.08, WH + 0.16, 0.1]);
  part(room, BOX, white, [WX + WW / 2 + 0.04, WY, WALL_Z + 0.05], [0.08, WH + 0.16, 0.1]);
  part(room, BOX, white, [WX, WY, WALL_Z + 0.04], [0.045, WH, 0.05]);
  part(room, BOX, white, [WX, WY + 0.2, WALL_Z + 0.04], [WW, 0.045, 0.05]);
  part(room, new THREE.CylinderGeometry(0.018, 0.018, WW + 1.1, 10), mat('#7A5A3A', { roughness: 0.4, metalness: 0.3 }), [WX, WY + WH / 2 + 0.28, WALL_Z + 0.16], [1, 1, 1], [0, 0, Math.PI / 2]);
  const curtain = fabric('#D9A49C');
  [-1, 1].forEach(side => {
    for (let k = 0; k < 4; k++) {
      part(room, new THREE.CylinderGeometry(0.075, 0.085, 2.6, 14), curtain,
        [WX + side * (WW / 2 + 0.1 + k * 0.11), WY - 0.05, WALL_Z + 0.16 + (k % 2) * 0.03]);
    }
  });
  // a little plant on the sill
  part(room, new THREE.CylinderGeometry(0.1, 0.075, 0.16, 18), mat('#C8734B', { roughness: 0.7 }), [WX + 0.32, WY - WH / 2 + 0.08, WALL_Z + 0.12]);
  const leafMat = mat('#5E9B5A', { roughness: 0.55, clearcoat: 0.3 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    part(room, SPHERE_LO, leafMat, [WX + 0.32 + Math.cos(a) * 0.08, WY - WH / 2 + 0.26 + (i % 3) * 0.05, WALL_Z + 0.12 + Math.sin(a) * 0.05], [0.05, 0.1, 0.025], [0.3, a, Math.cos(a) * 0.5]);
  }
  // fairy lights over the window
  const bulbs = [];
  const bulbBase = ['#FFD27A', '#FFB86B', '#FFE7A8'].map(c => new THREE.Color(c));
  const bulbColors = ['#FFD27A', '#FFB86B', '#FFE7A8'];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const x = WX - WW / 2 - 0.35 + u * (WW + 0.7);
    const y = WY + WH / 2 + 0.38 - Math.sin(u * Math.PI) * 0.16;
    const m = part(room, SPHERE_LO, new THREE.MeshBasicMaterial({ color: bulbColors[i % 3], toneMapped: false }), [x, y, WALL_Z + 0.2], [0.025, 0.032, 0.025]);
    bulbs.push(m);
  }

  // sofa with cushions and a throw
  const SX = 1.35, SZ = WALL_Z + 0.6;
  const sofa = mat('#86A98F', { roughness: 0.9, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color('#CFE3D2') });
  part(room, new RoundedBoxGeometry(1.9, 0.42, 0.85, 4, 0.08), sofa, [SX, 0.33, SZ]);
  part(room, new RoundedBoxGeometry(1.9, 0.62, 0.24, 4, 0.1), sofa, [SX, 0.82, SZ - 0.32]);
  part(room, new RoundedBoxGeometry(0.22, 0.58, 0.85, 4, 0.09), sofa, [SX - 1.0, 0.5, SZ]);
  part(room, new RoundedBoxGeometry(0.22, 0.58, 0.85, 4, 0.09), sofa, [SX + 1.0, 0.5, SZ]);
  part(room, new RoundedBoxGeometry(0.86, 0.14, 0.62, 4, 0.06), sofa, [SX - 0.44, 0.6, SZ + 0.08]);
  part(room, new RoundedBoxGeometry(0.86, 0.14, 0.62, 4, 0.06), sofa, [SX + 0.44, 0.6, SZ + 0.08]);
  part(room, new RoundedBoxGeometry(0.42, 0.4, 0.14, 4, 0.06), fabric('#E9B44C'), [SX - 0.6, 0.86, SZ - 0.13], [1, 1, 1], [-0.2, 0.15, 0.12]);
  part(room, new RoundedBoxGeometry(0.38, 0.36, 0.13, 4, 0.06), fabric('#E07A62'), [SX + 0.62, 0.85, SZ - 0.13], [1, 1, 1], [-0.2, -0.2, -0.1]);
  part(room, new RoundedBoxGeometry(0.5, 0.02, 0.7, 2, 0.01), fabric('#F2EBDD'), [SX + 0.2, 0.69, SZ + 0.05], [1, 1, 1], [0, 0.3, 0]);
  for (const dx of [-0.85, 0.85]) part(room, new THREE.CylinderGeometry(0.025, 0.02, 0.12, 8), mat('#5A3A24'), [SX + dx, 0.06, SZ + 0.3]);

  // a letter board above the sofa: "Hallo!" — and a clock that tells the real time
  const board = tex(512, 340, (g, w, h) => {
    g.fillStyle = '#2C2A2E'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255, 255, 255, .05)';
    for (let y = 8; y < h; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = '#FBF7EE'; g.textAlign = 'center';
    g.font = '900 104px Nunito, Arial Rounded MT Bold, Arial, sans-serif'; g.fillText('HALLO!', w / 2, 150);
    g.font = '800 52px Nunito, Arial Rounded MT Bold, Arial, sans-serif'; g.fillText("WIE GEHT'S?", w / 2, 230);
    g.fillStyle = '#F2B544'; g.font = '800 40px Nunito, Arial, sans-serif'; g.fillText('★ DEUTSCH MACHT SPASS ★', w / 2, 300);
  });
  part(room, BOX, mat('#B98A5E', { roughness: 0.5 }), [SX, 2.3, WALL_Z + 0.03], [1.08, 0.74, 0.05]);
  part(room, new THREE.PlaneGeometry(0.98, 0.65), mat('#ffffff', { map: board, roughness: 0.9 }), [SX, 2.3, WALL_Z + 0.06]);

  const clockFace = tex(256, 256, (g, w) => {
    g.fillStyle = '#FFFDF8'; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 4, 0, 7); g.fill();
    g.fillStyle = '#3B3340';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath(); g.arc(w / 2 + Math.sin(a) * 100, w / 2 - Math.cos(a) * 100, i % 3 ? 5 : 9, 0, 7); g.fill();
    }
  });
  const CX = 0.55, CY = 3.45;
  part(room, new THREE.CylinderGeometry(0.25, 0.25, 0.05, 40), mat('#3B3340', { roughness: 0.35, metalness: 0.2 }), [CX, CY, WALL_Z + 0.03], [1, 1, 1], [Math.PI / 2, 0, 0]);
  part(room, new THREE.CircleGeometry(0.22, 40), mat('#ffffff', { map: clockFace, roughness: 0.5 }), [CX, CY, WALL_Z + 0.06]);
  const handMat = mat('#3B3340');
  const hourHand = group(room, [CX, CY, WALL_Z + 0.07]);
  part(hourHand, BOX, handMat, [0, 0.055, 0], [0.018, 0.11, 0.006]);
  const minHand = group(room, [CX, CY, WALL_Z + 0.075]);
  part(minHand, BOX, handMat, [0, 0.08, 0], [0.012, 0.16, 0.006]);

  // floor lamp with a warm glow
  const LX = 2.55, LZ = WALL_Z + 0.55;
  const brass = mat('#B08D57', { roughness: 0.3, metalness: 0.8 });
  part(room, new THREE.CylinderGeometry(0.16, 0.18, 0.04, 24), brass, [LX, 0.02, LZ]);
  part(room, new THREE.CylinderGeometry(0.014, 0.014, 1.6, 10), brass, [LX, 0.82, LZ]);
  part(room, new THREE.CylinderGeometry(0.16, 0.26, 0.32, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#FFE7C2', emissive: '#FFC777', emissiveIntensity: 0.8, side: THREE.DoubleSide, roughness: 1 }), [LX, 1.72, LZ]);
  const lampLight = new THREE.PointLight('#FFC98A', 3.2, 6, 1.6);
  lampLight.position.set(LX, 1.6, LZ + 0.1);
  room.add(lampLight);

  // bookshelf
  const BX = -2.85, BZ = WALL_Z + 0.2;
  const wood = mat('#B98A5E', { roughness: 0.55 });
  part(room, BOX, wood, [BX, 1.05, BZ - 0.13], [1.0, 2.1, 0.03]);
  part(room, BOX, wood, [BX - 0.49, 1.05, BZ], [0.04, 2.1, 0.3]);
  part(room, BOX, wood, [BX + 0.49, 1.05, BZ], [0.04, 2.1, 0.3]);
  const bookColors = ['#C8553D', '#2E86AB', '#F2B544', '#5B8E7D', '#8E6C8A', '#E07A62', '#3D5A80', '#F4D6A0'];
  for (let s = 0; s < 5; s++) {
    const y = 0.06 + s * 0.48;
    part(room, BOX, wood, [BX, y, BZ], [0.98, 0.04, 0.3]);
    if (s === 4) break;
    let x = BX - 0.44;
    while (x < BX + 0.38) {
      const bw = 0.045 + rand() * 0.05, bh = 0.26 + rand() * 0.14;
      if (rand() < 0.12) { x += 0.08; continue; }
      const tilt = rand() < 0.1 ? 0.25 : 0;
      part(room, BOX, mat(bookColors[Math.floor(rand() * bookColors.length)], { roughness: 0.7 }), [x + bw / 2 + tilt * 0.1, y + 0.02 + bh / 2, BZ + (rand() - 0.5) * 0.04], [bw, bh, 0.2], [0, 0, -tilt]);
      x += bw + 0.006 + tilt * 0.15;
    }
  }

  // big plant in a pot beside Lena
  const PX = -0.95, PZ = WALL_Z + 0.75;
  part(room, new THREE.CylinderGeometry(0.22, 0.17, 0.42, 24), mat('#E9E1D3', { roughness: 0.4, clearcoat: 0.5 }), [PX, 0.21, PZ]);
  const bigLeaf = mat('#4F8A4E', { roughness: 0.5, clearcoat: 0.35 });
  const bigLeaf2 = mat('#6AA864', { roughness: 0.5, clearcoat: 0.35 });
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, hgt = 0.6 + (i / 14) * 1.0;
    part(room, new THREE.CylinderGeometry(0.008, 0.01, hgt, 6), mat('#5B7B44'), [PX + Math.cos(a) * 0.05, 0.42 + hgt / 2, PZ + Math.sin(a) * 0.05], [1, 1, 1], [Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12]);
    part(room, SPHERE_LO, i % 2 ? bigLeaf : bigLeaf2,
      [PX + Math.cos(a) * (0.12 + hgt * 0.12), 0.42 + hgt, PZ + Math.sin(a) * (0.12 + hgt * 0.1)],
      [0.16, 0.2, 0.03], [0.5 * Math.sin(a), a, 0.6 * Math.cos(a)]);
  }

  // =====================================================================
  //  LENA
  // =====================================================================
  const skin = mat('#F6CBB1', { roughness: 0.55, clearcoat: 0.08, emissive: '#6A2A14', emissiveIntensity: 0.06 });
  const skinShade = mat('#EDB497', { roughness: 0.6 });
  const hair = mat('#5B3826', { roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color('#A06A45') });
  const hairBackMat = hair.clone();
  hairBackMat.side = THREE.DoubleSide;
  const sweater = fabric('#E46C59');
  const cuffWhite = fabric('#FBF5EC');
  const skirt = fabric('#33406A', { flatShading: true, side: THREE.DoubleSide });
  const tights = mat('#4A3F55', { roughness: 0.75 });
  const shoes = mat('#7D2E3C', { roughness: 0.35, clearcoat: 0.7 });

  const lena = group(scene);
  // legs and shoes
  [-1, 1].forEach(side => {
    part(lena, new THREE.CapsuleGeometry(0.072, 0.8, 6, 16), tights, [side * 0.12, 0.55, 0]);
    part(lena, SPHERE, shoes, [side * 0.12, 0.06, 0.05], [0.085, 0.065, 0.14]);
  });
  // pleated skirt
  part(lena, new THREE.CylinderGeometry(0.262, 0.47, 0.62, 20, 1, true), skirt, [0, 1.25, 0], [1, 1, 0.82]);
  part(lena, new THREE.TorusGeometry(0.262, 0.03, 10, 40), skirt, [0, 1.555, 0], [1, 0.82, 1], [Math.PI / 2, 0, 0]);

  // upper body pivots at the waist so she can lean and sway
  const spine = group(lena, [0, 1.52, 0]);
  const torsoProfile = [[0.001, 0], [0.25, 0], [0.27, 0.1], [0.262, 0.25], [0.29, 0.42], [0.295, 0.52], [0.27, 0.61], [0.2, 0.67], [0.11, 0.71], [0.001, 0.72]].map(([r, y]) => new THREE.Vector2(r, y));
  const torso = part(spine, new THREE.LatheGeometry(torsoProfile, 40), sweater, [0, 0, 0], [1, 1, 0.74]);
  part(spine, new THREE.TorusGeometry(0.088, 0.03, 10, 30), cuffWhite, [0, 0.7, 0.01], [1, 0.85, 1], [Math.PI / 2 + 0.15, 0, 0]);
  part(spine, new THREE.CylinderGeometry(0.058, 0.064, 0.2, 20), skin, [0, 0.78, 0]);

  // head
  const neck = group(spine, [0, 0.8, 0]);
  const head = group(neck, [0, 0.37, 0.015]);
  head.scale.setScalar(1.14); // a slightly bigger head reads friendlier, like a doll
  part(head, SPHERE, skin, [0, 0, 0], [0.33, 0.37, 0.335]);
  [-1, 1].forEach(side => part(head, SPHERE, skin, [side * 0.322, -0.03, -0.02], [0.05, 0.07, 0.035]));

  // eyes: big, friendly, brown
  const eyes = [-1, 1].map(side => {
    const g = group(head, [side * 0.125, -0.035, 0.298], [0, side * 0.39, 0]);
    part(g, SPHERE, basic('#FDFBF7'), [0, 0, 0], [0.072, 0.08, 0.022]);
    const iris = group(g, [0, -0.004, 0.012]);
    part(iris, SPHERE, mat('#7A4A2A', { roughness: 0.25, clearcoat: 1 }), [0, 0, 0], [0.054, 0.064, 0.016]);
    part(iris, SPHERE, basic('#24160F'), [0, 0, 0.008], [0.029, 0.035, 0.012]);
    const shine = [part(iris, SPHERE_LO, basic('#FFFFFF'), [0.018, 0.026, 0.02], [0.016, 0.018, 0.008]),
                   part(iris, SPHERE_LO, basic('#FFFFFF'), [-0.016, -0.018, 0.02], [0.008, 0.008, 0.006])];
    part(g, new THREE.TorusGeometry(0.074, 0.011, 6, 28, Math.PI), basic('#2A1B16'), [0, 0.004, 0.014], [1, 1.12, 1]);
    part(g, new THREE.CapsuleGeometry(0.008, 0.03, 4, 8), basic('#2A1B16'), [side * 0.078, 0.036, 0.012], [1, 1, 1], [0, 0, side * -0.9]);
    return { g, iris, shine, side };
  });
  const brows = [-1, 1].map(side => {
    const b = group(head, [side * 0.125, 0.075, 0.318], [0, side * 0.39, 0]);
    part(b, new THREE.CapsuleGeometry(0.011, 0.075, 4, 10), mat('#4A2D1E'), [0, 0, 0], [1, 1, 0.6], [0, 0, Math.PI / 2]);
    return { b, side };
  });
  part(head, SPHERE, skinShade, [0, -0.095, 0.33], [0.024, 0.02, 0.022]); // nose
  [-1, 1].forEach(side => part(head, SPHERE, new THREE.MeshStandardMaterial({ color: '#FF8E9E', roughness: 1, transparent: true, opacity: 0.4, depthWrite: false }),
    [side * 0.185, -0.11, 0.27], [0.055, 0.03, 0.012], [0, side * 0.6, 0]));

  // mouth: a smile when quiet, opens in time with her voice
  const mouth = group(head, [0, -0.19, 0.318], [-0.12, 0, 0]);
  const lipMat = mat('#C75266', { roughness: 0.4, clearcoat: 0.4 });
  const smile = part(mouth, new THREE.TorusGeometry(0.045, 0.009, 8, 24, Math.PI), lipMat, [0, 0.012, 0], [1, 1, 1], [0, 0, Math.PI]);
  const mouthOpen = group(mouth);
  const mouthHole = part(mouthOpen, SPHERE, mat('#6E2433', { roughness: 0.7 }), [0, 0, 0], [0.04, 0.02, 0.018]);
  const teeth = part(mouthOpen, SPHERE, basic('#FFFDF9'), [0, 0.012, 0.008], [0.03, 0.008, 0.01]);
  const tongue = part(mouthOpen, SPHERE, mat('#F07C8B', { roughness: 0.5 }), [0, -0.012, 0.008], [0.026, 0.01, 0.01]);

  // hair: cap, back, side locks, swept fringe and a swinging ponytail with a red scrunchie
  part(head, new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.47), hair, [0, 0.035, -0.012], [0.352, 0.39, 0.358]);
  part(head, new THREE.SphereGeometry(1, 48, 24, Math.PI * 0.78, Math.PI * 1.44, 0, Math.PI * 0.66), hairBackMat, [0, 0.02, -0.02], [0.368, 0.405, 0.372]);
  for (let i = -2; i <= 2; i++) { // a soft fringe swept to one side
    const a = i * 0.27;
    part(head, SPHERE, hair, [Math.sin(a) * 0.3, 0.182 - Math.abs(i) * 0.012 + (i < 0 ? 0.012 : 0), Math.cos(a) * 0.285 - 0.01],
      [0.12, 0.062, 0.05], [-0.4, a, 0.42 + i * 0.04]);
  }
  [-1, 1].forEach(side => {
    part(head, new THREE.CapsuleGeometry(0.042, 0.2, 6, 14), hair, [side * 0.282, -0.07, 0.1], [1, 1, 0.75], [0.12, 0, side * 0.12]);
    part(head, SPHERE, hair, [side * 0.29, 0.08, 0.13], [0.07, 0.1, 0.07]);
  });
  part(head, new THREE.TorusGeometry(0.05, 0.022, 10, 24), fabric('#D6463D'), [0, 0.2, -0.335], [1, 1, 1], [1.0, 0, 0]);
  const tail = group(head, [0, 0.19, -0.35]);
  const tailBits = [[0, -0.06, -0.05, 0.075, 0.1], [0, -0.17, -0.1, 0.088, 0.12], [0, -0.29, -0.12, 0.08, 0.11], [0, -0.39, -0.11, 0.06, 0.08], [0, -0.46, -0.09, 0.035, 0.05]];
  tailBits.forEach(([x, y, z, r, h]) => part(tail, SPHERE, hair, [x, y, z], [r, h, r * 0.95]));
  part(head, SPHERE, mat('#F2B544', { roughness: 0.35, clearcoat: 0.6 }), [0.2, 0.235, 0.2], [0.032, 0.02, 0.012], [0.3, 0.6, -0.5]); // hair clip
  part(head, SPHERE, mat('#F2B544', { roughness: 0.35, clearcoat: 0.6 }), [0.235, 0.205, 0.17], [0.032, 0.02, 0.012], [0.3, 0.7, -0.5]);

  // arms: shoulder → elbow → hand, posed by mood
  const arms = [-1, 1].map(side => {
    const sh = group(spine, [side * 0.27, 0.62, 0]);
    sh.rotation.order = 'XZY';
    part(sh, SPHERE, sweater, [0, 0, 0], [0.08, 0.08, 0.08]);
    part(sh, new THREE.CapsuleGeometry(0.066, 0.34, 6, 16), sweater, [0, -0.2, 0]);
    const el = group(sh, [0, -0.42, 0]);
    part(el, new THREE.CapsuleGeometry(0.058, 0.28, 6, 16), sweater, [0, -0.17, 0]);
    part(el, new THREE.TorusGeometry(0.052, 0.018, 8, 20), cuffWhite, [0, -0.335, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    const hand = group(el, [0, -0.4, 0]);
    part(hand, SPHERE, skin, [0, 0, 0], [0.05, 0.066, 0.032]);
    part(hand, SPHERE, skin, [side * -0.035, 0.012, 0.022], [0.016, 0.032, 0.016], [0.4, 0, side * 0.5]);
    return { sh, el, hand, side };
  });

  // soft shadow under her feet
  const shadowTex = tex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(70, 40, 20, .4)'); gr.addColorStop(1, 'rgba(70, 40, 20, 0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  const shadow = part(scene, new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }), [0, 0.01, 0.02], [1, 1, 1], [-Math.PI / 2, 0, 0]);

  // =====================================================================
  //  MOODS AND POSES
  // =====================================================================
  // arm pose: [forward, out, twist, elbow bend]
  const POSES = {
    idle:      { R: [0.06, 0.13, -0.3, 0.3], L: [0.06, 0.13, -0.3, 0.3] },
    explain:   { R: [0.62, 0.12, -0.5, 1.35], L: [0.1, 0.12, -0.3, 0.45] },
    clasp:     { R: [0.26, 0.02, -0.85, 1.3], L: [0.26, 0.02, -0.85, 1.3] },
    cheer:     { R: [0.1, 2.55, 0, 0.35], L: [0.1, 2.55, 0, 0.35] },
    clap:      { R: [0.75, 0.05, -1.0, 1.35], L: [0.75, 0.05, -1.0, 1.35] },
    sad:       { R: [0.14, -0.02, -0.8, 0.75], L: [0.14, -0.02, -0.8, 0.75] },
    attentive: { R: [0.42, 0.0, -0.95, 1.75], L: [0.42, 0.0, -0.95, 1.75] },
    think:     { R: [0.95, -0.3, -0.75, 2.25], L: [0.42, 0.0, -1.0, 1.55] },
    wave:      { R: [0.05, 1.3, Math.PI / 2, 1.85] },
  };
  const MOODS = {
    idle:      { smile: 0.85, open: 0,    eyeSmile: 0, eye: 1,    brow: 0,    browSad: 0, browUp: 0, tilt: 0.04,  pitch: 0,     lean: 0,    lookUp: 0 },
    happy:     { smile: 1.25, open: 0.3,  eyeSmile: 0.38, eye: 1.04,    brow: 0.01, browSad: 0, browUp: 0, tilt: 0.08,  pitch: -0.04, lean: 0,    lookUp: 0 },
    sad:       { smile: -0.8, open: 0,    eyeSmile: 0, eye: 0.85, brow: 0,    browSad: 1, browUp: 0, tilt: -0.06, pitch: 0.16,  lean: 0.03, lookUp: -0.2 },
    listening: { smile: 0.6,  open: 0,    eyeSmile: 0, eye: 1.08, brow: 0,    browSad: 0, browUp: 0.4, tilt: 0.16, pitch: 0.02,  lean: 0.07, lookUp: 0 },
    thinking:  { smile: 0.3,  open: 0,    eyeSmile: 0, eye: 1,    brow: 0,    browSad: 0, browUp: 1, tilt: -0.12, pitch: -0.1,  lean: 0,    lookUp: 1 },
  };
  const cur = { ...MOODS.idle, mouth: 0, talk: 0 };
  const armCur = { R: [...POSES.idle.R], L: [...POSES.idle.L] };
  let mood = 'idle', moodSince = 0;
  let waveUntil = 2.4; // she waves hello when the page opens
  let lookX = 0, lookY = 0, tLookX = 0, tLookY = 0, lastPointer = -1e9, nextGlance = 3;
  let blinkAt = 1.5, blinkStart = -1, doubleBlink = false;
  const tailSwing = { a: 0, v: 0 };
  let lastYaw = 0;

  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    tLookX = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 500));
    tLookY = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.3)) / 500));
    lastPointer = clock.elapsedTime;
  }, { passive: true });
  stage.addEventListener('click', () => { waveUntil = clock.elapsedTime + 1.6; });

  // ---------- framing: a bigger, closer shot on a short panel ----------
  let visible = true;
  function frameShot() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    // tall panel (computer): knees up; wide panel (phone): waist up
    const k = Math.max(0, Math.min(1, (aspect - 0.6) / 0.9));
    const lo = 1.05 + k * 0.6, hi = 3.52;
    const span = hi - lo;
    const half = THREE.MathUtils.degToRad(camera.fov / 2);
    let dist = (span / 2) / Math.tan(half);
    dist = Math.max(dist, 0.62 / (Math.tan(half) * aspect)); // keep her hands in the shot
    shot.center = (lo + hi) / 2 - 0.04;
    shot.dist = dist;
    camera.updateProjectionMatrix();
  }
  const shot = { center: 2.2, dist: 5 };
  new ResizeObserver(frameShot).observe(canvas);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; loop(); }).observe(canvas);
  document.addEventListener('visibilitychange', loop);
  function loop() { renderer.setAnimationLoop(visible && !document.hidden ? frame : null); }

  // ---------- animation ----------
  const clock = new THREE.Clock();
  const ease = (a, b, dt, speed) => a + (b - a) * (1 - Math.exp(-dt * speed));
  const easeArr = (a, b, dt, speed) => { for (let i = 0; i < a.length; i++) a[i] = ease(a[i], b[i], dt, speed); };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const cls = Buddy.el.classList;
    const m = ['happy', 'sad', 'listening', 'thinking'].find(c => cls.contains(c)) || 'idle';
    if (m !== mood) { mood = m; moodSince = t; }
    const since = t - moodSince;
    const target = MOODS[mood];
    for (const k in target) cur[k] = ease(cur[k], target[k], dt, 7);

    const talking = cls.contains('talking');
    cur.mouth = ease(cur.mouth, talking ? Speech.mouth() : 0, dt, 30);
    cur.talk = ease(cur.talk, talking ? 1 : 0, dt, 3);

    // camera: framed on Lena, with a tiny hand-held drift so it feels like a video call
    camera.position.set(Math.sin(t * 0.23) * 0.04, shot.center + 0.12 + Math.sin(t * 0.31) * 0.015, shot.dist);
    camera.lookAt(0, shot.center, 0);

    // gaze: at you, at your pointer, or a glance now and then
    if (t - lastPointer > 4 && t > nextGlance) {
      const away = Math.random() < 0.35;
      tLookX = away ? (Math.random() - 0.5) * 1.2 : 0;
      tLookY = away ? (Math.random() - 0.5) * 0.5 : 0;
      nextGlance = t + (away ? 0.9 : 2.5 + Math.random() * 3);
    }
    let gx = tLookX, gy = tLookY;
    if (talking || mood === 'listening') { gx *= 0.25; gy *= 0.25; }
    if (mood === 'thinking') { gx = 0.55; gy = -0.6; }
    lookX = ease(lookX, gx, dt, 6);
    lookY = ease(lookY, gy, dt, 6);

    // body: breathing, weight shift, a hop when you get it right
    const hop = mood === 'happy' && since < 0.9 ? 0.12 * Math.abs(Math.sin((since / 0.45) * Math.PI)) * (1 - since / 0.9) : 0;
    lena.position.y = hop;
    lena.rotation.y = Math.sin(t * 0.37) * 0.05 + lookX * 0.06;
    spine.rotation.z = Math.sin(t * 0.6) * 0.018;
    spine.rotation.x = cur.lean + Math.sin(t * 2.2) * 0.006;
    torso.scale.y = 1 + Math.sin(t * 2.2) * 0.008;
    shadow.material.opacity = 1 - hop * 3;

    // head: tilt and nod with the mood and while she talks
    const nod = cur.talk * (Math.sin(t * 5.3) * 0.035 + cur.mouth * 0.05);
    neck.rotation.z = cur.tilt + Math.sin(t * 0.8) * 0.025;
    neck.rotation.x = cur.pitch + lookY * 0.12 + nod;
    neck.rotation.y = lookX * 0.3 + cur.talk * Math.sin(t * 1.7) * 0.06;

    // eyes: blink (sometimes twice), happy crescents, wider when listening
    if (t > blinkAt && blinkStart < 0) blinkStart = t;
    let lid = 1;
    if (blinkStart >= 0) {
      const b = (t - blinkStart) / 0.13;
      lid = b < 1 ? Math.abs(1 - 2 * b) : 1;
      if (b >= 1) {
        blinkStart = -1;
        if (!doubleBlink && Math.random() < 0.2) { doubleBlink = true; blinkAt = t + 0.12; }
        else { doubleBlink = false; blinkAt = t + 2 + Math.random() * 3.5; }
      }
    }
    eyes.forEach(({ g, iris, shine }) => {
      const open = Math.max(0.08, lid * (1 - 0.72 * cur.eyeSmile)) * cur.eye;
      g.scale.set(cur.eye, open, 1);
      g.position.y = -0.035 + cur.eyeSmile * 0.012;
      iris.position.x = lookX * 0.014;
      iris.position.y = -0.004 - lookY * 0.012 + cur.lookUp * 0.012;
      shine.forEach(s => { s.visible = lid > 0.5; });
    });
    brows.forEach(({ b, side }) => {
      b.position.y = 0.075 + cur.browUp * (side > 0 ? 0.03 : 0.012) + cur.eyeSmile * 0.008 + cur.talk * cur.mouth * 0.006;
      b.rotation.z = side * (0.12 * cur.browUp * (side > 0 ? 1 : -0.3)) - side * 0.38 * cur.browSad;
    });

    // mouth: lip-sync while she talks, a happy open smile, or a small frown
    const open = Math.max(cur.mouth, cur.open);
    const isOpen = open > 0.05;
    smile.visible = !isOpen;
    smile.scale.set(1 + Math.max(0, cur.smile - 1) * 0.4, Math.max(-1, Math.min(1.2, cur.smile)), 1);
    mouthOpen.visible = isOpen;
    // a happy mouth is a wide, flat "D"; a talking mouth is rounder
    const wide = 1 + cur.open * 1.9, tall = 1 - cur.open * 1.2;
    mouthHole.scale.set(0.034 * wide + 0.008 * open, (0.008 + 0.045 * open) * tall, 0.018);
    mouthHole.position.y = -cur.open * 0.006;
    teeth.position.y = 0.005 + 0.03 * open;
    teeth.scale.x = 0.026 * wide;
    tongue.position.y = -0.006 - 0.03 * open;

    // arms
    let pose = { idle: POSES.idle, happy: since < 1.1 ? POSES.cheer : POSES.clap, sad: POSES.sad, listening: POSES.attentive, thinking: POSES.think }[mood];
    let R = [...pose.R], L = [...pose.L];
    if (mood === 'idle' || mood === 'listening') { // hands come alive while she talks
      const gest = [...POSES.explain.R];
      gest[3] += Math.sin(t * 3.1) * 0.25; gest[1] += Math.sin(t * 1.9) * 0.08;
      R = mix(R, gest, cur.talk * 0.85);
      L = mix(L, POSES.explain.L, cur.talk * 0.5);
    }
    if (mood === 'happy' && since >= 1.1 && since < 2.6) { // a little clap
      const c = Math.sin(t * 16) * 0.12;
      R[1] += c; L[1] += c;
    }
    if (t < waveUntil && mood !== 'happy') {
      R = [...POSES.wave.R];
      R[3] += Math.sin(t * 11) * 0.35;
    }
    easeArr(armCur.R, R, dt, 9);
    easeArr(armCur.L, L, dt, 9);
    arms.forEach(({ sh, el, side }) => {
      const [fwd, out, twist, bend] = side > 0 ? armCur.R : armCur.L;
      sh.rotation.set(-fwd, side * twist, side * out);
      el.rotation.x = -bend;
    });

    // ponytail swings after her head moves
    const yaw = neck.rotation.y + lena.rotation.y;
    const force = -(yaw - lastYaw) / Math.max(dt, 1e-3) * 0.08 + Math.sin(t * 1.3) * 0.02 + (hop > 0 ? 0.08 : 0);
    lastYaw = yaw;
    tailSwing.v += (force - tailSwing.a * 18 - tailSwing.v * 4) * dt;
    tailSwing.a += tailSwing.v * dt;
    tail.rotation.z = tailSwing.a;
    tail.rotation.x = -0.15 + Math.abs(tailSwing.a) * 0.3 + hop * 0.8;

    // the room: twinkling fairy lights and a clock that tells the real time
    bulbs.forEach((b, i) => b.material.color.copy(bulbBase[i % 3]).multiplyScalar(0.75 + 0.25 * Math.sin(t * 2 + i * 1.7)));
    const now = new Date();
    minHand.rotation.z = -((now.getMinutes() + now.getSeconds() / 60) / 60) * Math.PI * 2;
    hourHand.rotation.z = -(((now.getHours() % 12) + now.getMinutes() / 60) / 12) * Math.PI * 2;

    renderer.render(scene, camera);
  }

  frameShot();
  loop();
  window.Lena3D = { renderer, scene, camera, lena, ready: true };
}

// Buddy and Speech are globals from the app's classic scripts (not window properties).
if (typeof Buddy !== 'undefined' && typeof Speech !== 'undefined') start();
