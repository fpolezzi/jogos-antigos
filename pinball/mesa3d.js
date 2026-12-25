/* Pinball Espacial — a mesa em 3D (Three.js, licença MIT). Só desenha: regras e física ficam no engine.js.
 * Medidas: as mesmas do motor (x 0..560, y 0..1000) e z = altura. Toda a arte é desenhada aqui, nada baixado. */
import * as THREE from './three/three.module.js';

const TAU = Math.PI * 2, MIR = 525;
const V = (x, y, z) => new THREE.Vector3(x - 280, z || 0, y - 500);
const hsl = (h, s, l) => new THREE.Color().setHSL((((h % 360) + 360) % 360) / 360, s, l);
function rnd(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const FONT = '"Trebuchet MS",system-ui,sans-serif';

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ---------- arte do chão da mesa ---------- */
function paintField(c, H0, HC) {
  const R = rnd(11), HT = (H0 + 235) % 360;
  let gr = c.createLinearGradient(0, 0, 0, 1000);
  gr.addColorStop(0, `hsl(${HT},70%,12%)`); gr.addColorStop(0.3, `hsl(${HT + 18},65%,17%)`); gr.addColorStop(0.5, `hsl(${H0 - 12},85%,24%)`);
  gr.addColorStop(0.68, `hsl(${H0},95%,34%)`); gr.addColorStop(0.8, `hsl(${H0 + 14},95%,38%)`); gr.addColorStop(1, `hsl(${HC},70%,14%)`);
  c.fillStyle = gr; c.fillRect(0, 0, 560, 1000);
  // nebulosas em camadas
  c.globalCompositeOperation = 'lighter';
  const blob = (x, y, r, h, s, l, a) => { const n = c.createRadialGradient(x, y, 0, x, y, r); n.addColorStop(0, `hsla(${h},${s}%,${l}%,${a})`); n.addColorStop(1, `hsla(${h},${s}%,${l}%,0)`); c.fillStyle = n; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
  for (let i = 0; i < 90; i++) { const t = R(), x = 560 * t, y = 90 + 250 * Math.sin(t * 3.1) + (R() - 0.5) * 170; blob(x, y, 25 + R() * 75, HT + R() * 90 - 20, 85, 45, 0.10 + R() * 0.08); }
  for (let i = 0; i < 70; i++) { const y = 420 + R() * 390, x = R() * 560; blob(x, y, 20 + R() * 80, H0 - 10 + R() * 45, 100, 42, 0.07 + R() * 0.08); }
  c.globalCompositeOperation = 'source-over';
  // fios de energia rachando o espaço
  const crack = (x, y, a, len, w, d) => {
    c.beginPath(); c.moveTo(x, y);
    for (let i = 0; i < len; i++) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 11; y += Math.sin(a) * 11; c.lineTo(x, y); if (d && R() < 0.16) { const px = x, py = y, pa = a; c.stroke(); crack(px, py, pa + (R() < 0.5 ? 1 : -1) * 0.9, len * 0.5 | 0, w * 0.6, d - 1); c.lineWidth = w; c.beginPath(); c.moveTo(px, py); } }
    c.lineWidth = w; c.stroke();
  };
  c.lineCap = 'round';
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + R() * 0.3; c.strokeStyle = `hsla(${H0 + 35},100%,75%,0.20)`; c.lineWidth = 2; crack(262 + Math.cos(a) * 95, 622 + Math.sin(a) * 95, a, 16, 1.8, 2); }
  // estrelas
  for (let i = 0; i < 700; i++) { const x = R() * 560, y = R() * 1000, s = R(); c.fillStyle = `rgba(255,255,255,${(y < 420 ? 0.35 : 0.15) + s * 0.5})`; c.beginPath(); c.arc(x, y, 0.4 + s * s * 1.3, 0, TAU); c.fill(); }
  [[60, 200], [470, 330], [345, 160], [236, 385], [440, 610], [82, 575], [300, 440]].forEach(([x, y]) => {   // estrelas com raios
    blob(x, y, 26, HC, 90, 75, 0.7); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + 14, y); c.moveTo(x, y - 14); c.lineTo(x, y + 14); c.stroke();
  });
  // galáxia em espiral atrás dos batedores
  c.save(); c.translate(262, 262); c.scale(1, 0.8);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 260; i++) { const t = i / 260, a = k * Math.PI + t * 7.5, r = 14 + t * 135; blob(Math.cos(a) * r + (R() - 0.5) * 16, Math.sin(a) * r + (R() - 0.5) * 16, 3 + R() * 9 * (1.2 - t), HC + t * 80, 90, 72, 0.25 * (1.1 - t)); }
  blob(0, 0, 60, 45, 90, 80, 0.55); c.restore();
  // cometas pintados
  [[92, 610, -0.9, HC], [436, 560, -2.2, H0 + 40]].forEach(([x, y, a, h]) => { c.save(); c.translate(x, y); c.rotate(a); const g = c.createLinearGradient(0, 0, -110, 0); g.addColorStop(0, `hsla(${h},100%,75%,0.85)`); g.addColorStop(1, `hsla(${h},100%,55%,0)`); c.fillStyle = g; c.beginPath(); c.moveTo(4, 0); c.quadraticCurveTo(-10, -11, -110, -20); c.lineTo(-86, -2); c.lineTo(-120, 14); c.quadraticCurveTo(-10, 11, 4, 0); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); c.restore(); });
  // planeta central
  c.save(); c.translate(262, 622);
  blob(0, 0, 150, H0 + 25, 100, 60, 0.6);
  for (let i = 0; i < 24; i++) { c.rotate(TAU / 24); c.fillStyle = i % 2 ? `hsla(${HT},75%,30%,0.75)` : `hsla(${HC},85%,55%,0.55)`; c.beginPath(); c.moveTo(-9, -80); c.lineTo(0, i % 2 ? -112 : -100); c.lineTo(9, -80); c.fill(); }
  c.fillStyle = '#0a1020'; c.beginPath(); c.arc(0, 0, 88, 0, TAU); c.fill(); c.strokeStyle = '#cfd8e8'; c.lineWidth = 2.5; c.stroke();
  c.strokeStyle = `hsl(${HC},80%,50%)`; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 60, 0, TAU); c.stroke();
  const pl = c.createRadialGradient(-18, -20, 4, 0, 0, 56); pl.addColorStop(0, `hsl(${HC},100%,86%)`); pl.addColorStop(0.35, `hsl(${HC},90%,55%)`); pl.addColorStop(0.8, `hsl(${HC + 15},85%,28%)`); pl.addColorStop(1, '#04070f');
  c.fillStyle = pl; c.beginPath(); c.arc(0, 0, 56, 0, TAU); c.fill(); c.clip();
  for (let i = 0; i < 26; i++) { c.strokeStyle = `hsla(${HC + R() * 50 - 25},90%,${40 + R() * 45}%,0.35)`; c.lineWidth = 1 + R() * 4; const y = -52 + i * 4.1; c.beginPath(); c.moveTo(-60, y); c.bezierCurveTo(-20, y + R() * 16 - 8, 20, y + R() * 16 - 8, 60, y); c.stroke(); }
  c.restore();
  // casco metálico na parte de baixo
  const plate = (pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); };
  c.save(); plate([[20, 1000], [20, 800], [120, 800], [262, 712], [405, 800], [505, 800], [505, 1000]]);
  gr = c.createLinearGradient(0, 710, 0, 1000); gr.addColorStop(0, `hsl(${HC},62%,46%)`); gr.addColorStop(0.45, `hsl(${HC},62%,30%)`); gr.addColorStop(1, `hsl(${HC},65%,12%)`); c.fillStyle = gr; c.fill(); c.clip();
  c.lineWidth = 1; for (let r = 0; r < 34; r++) for (let q = 0; q < 40; q++) { const x = 14 + q * 13 + (r % 2 ? 6.5 : 0), y = 706 + r * 9; c.fillStyle = `rgba(0,10,25,${0.16 + 0.08 * R()})`; c.beginPath(); c.arc(x, y, 3.1, 0, TAU); c.fill(); }
  c.strokeStyle = 'rgba(0,8,20,0.55)'; c.lineWidth = 2; [[262, 712, 262, 1000], [170, 768, 130, 1000], [355, 768, 395, 1000], [20, 900, 505, 900]].forEach(l => { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); });
  // raios roxos saindo do ralo
  for (let i = -4; i <= 4; i++) { const a = -Math.PI / 2 + i * 0.3, L = i % 2 ? 105 : 165; c.fillStyle = i % 2 ? `hsla(${HT + 20},80%,62%,0.8)` : `hsla(${HT},75%,38%,0.85)`; c.beginPath(); c.moveTo(262 + Math.cos(a - 0.14) * 30, 975 + Math.sin(a - 0.14) * 30); c.lineTo(262 + Math.cos(a) * L, 975 + Math.sin(a) * L); c.lineTo(262 + Math.cos(a + 0.14) * 30, 975 + Math.sin(a + 0.14) * 30); c.fill(); }
  c.restore();
  plate([[20, 800], [120, 800], [262, 712], [405, 800], [505, 800]]); c.strokeStyle = '#0b0f1a'; c.lineWidth = 6; c.stroke(); c.strokeStyle = `hsl(${HC},100%,78%)`; c.lineWidth = 2; c.stroke();
  // molduras pintadas dos alvos e das raias
  const box = (x, y, w, h, f, s) => { c.beginPath(); c.roundRect(x, y, w, h, 7); c.fillStyle = f; c.fill(); c.strokeStyle = s; c.lineWidth = 2; c.stroke(); };
  box(18, 378, 34, 124, 'rgba(6,10,26,0.85)', '#ffd24a'); box(473, 378, 34, 124, 'rgba(6,10,26,0.85)', '#ffd24a');
  box(182, 50, 160, 82, 'rgba(6,10,26,0.72)', `hsl(${HC},90%,68%)`);
  box(24, 806, 34, 120, 'rgba(120,10,16,0.8)', '#ff8a70'); box(467, 806, 34, 120, 'rgba(120,10,16,0.8)', '#ff8a70');
  // painéis de instrumentos impressos
  const dial = (x, y, rr, h, n) => { c.save(); c.translate(x, y); c.fillStyle = 'rgba(4,8,20,0.8)'; c.beginPath(); c.arc(0, 0, rr, 0, TAU); c.fill(); c.strokeStyle = `hsl(${h},90%,65%)`; c.lineWidth = 2; c.stroke(); c.lineWidth = 1; for (let i = 0; i < n; i++) { const a = i / n * TAU; c.beginPath(); c.moveTo(Math.cos(a) * rr * 0.72, Math.sin(a) * rr * 0.72); c.lineTo(Math.cos(a) * rr * 0.9, Math.sin(a) * rr * 0.9); c.stroke(); } c.fillStyle = `hsla(${h},100%,60%,0.35)`; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, rr * 0.7, -2.2, -1.1); c.fill(); c.beginPath(); c.arc(0, 0, rr * 0.35, 0, TAU); c.stroke(); c.restore(); };
  dial(205, 470, 20, HC, 24); dial(320, 470, 20, H0 + 30, 24); dial(176, 716, 15, HC, 16); dial(349, 716, 15, H0 + 30, 16);
  [[196, 235], [328, 235], [262, 325]].forEach(([x, y], i) => { c.save(); c.translate(x, y); for (let k = 0; k < 16; k++) { c.rotate(TAU / 16); c.fillStyle = k % 2 ? '#ffcf3a' : '#e2301c'; c.beginPath(); c.moveTo(-8, -36); c.lineTo(0, -54 + (k % 2) * 6); c.lineTo(8, -36); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 1; c.stroke(); } c.restore(); });
  c.strokeStyle = '#ffd24a'; c.lineWidth = 3; [[[70, 200], [96, 150], [150, 112], [176, 104]], [[454, 200], [428, 150], [374, 112], [348, 104]]].forEach(q => { c.beginPath(); c.moveTo(...q[0]); c.bezierCurveTo(...q[1], ...q[2], ...q[3]); c.stroke(); });
  for (let k = 0; k < 2; k++) { c.save(); if (k) { c.translate(MIR, 0); c.scale(-1, 1); } for (let i = 0; i < 4; i++) { c.fillStyle = `hsla(${H0 + i * 14},100%,${40 + i * 6}%,0.9)`; c.beginPath(); c.moveTo(166 + i * 9, 688 + i * 6); c.lineTo(206 + i * 4, 640 + i * 12); c.lineTo(196 + i * 6, 668 + i * 8); c.lineTo(172 + i * 9, 706 + i * 6); c.fill(); c.strokeStyle = '#160408'; c.lineWidth = 1.5; c.stroke(); } c.restore(); }
  // réguas de graduação nas laterais do casco
  c.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 9; i++) { c.fillRect(72 + i * 10, 826 + i * 9.4, 2, 8); c.fillRect(451 - i * 10, 826 + i * 9.4, 2, 8); }
  // palavras
  const word = (t, x, y, s, col, rot) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.font = `bold ${s}px ${FONT}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.lineWidth = s * 0.32; c.strokeText(t, 0, 0); c.fillStyle = col; c.fillText(t, 0, 0); c.restore(); };
  word('ÓRBITA', 262, 148, 15, '#ffe9a8'); word('HIPERESPAÇO', 104, 536, 13, '#ffc2ef'); word('BURACO NEGRO', 419, 536, 13, '#d9c2ff');
  word('PERIGO', 45, 868, 13, '#ffe0d0', -Math.PI / 2); word('PERIGO', 488, 868, 13, '#ffe0d0', Math.PI / 2);
 
  // sombra das bordas
  gr = c.createLinearGradient(0, 0, 560, 0); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.09, 'rgba(0,0,0,0)'); gr.addColorStop(0.86, 'rgba(0,0,0,0)'); gr.addColorStop(0.92, 'rgba(0,0,0,0.35)'); c.fillStyle = gr; c.fillRect(0, 0, 560, 1000);
  // canaleta da mola: madeira
  gr = c.createLinearGradient(505, 0, 540, 0); gr.addColorStop(0, '#3a2012'); gr.addColorStop(0.5, '#a5683a'); gr.addColorStop(1, '#3a2012'); c.fillStyle = gr; c.fillRect(505, 215, 35, 785);
  c.strokeStyle = 'rgba(40,18,8,0.35)'; c.lineWidth = 1; for (let i = 0; i < 12; i++) { const x = 507 + i * 2.8; c.beginPath(); c.moveTo(x, 215); c.bezierCurveTo(x + 3, 450, x - 3, 700, x, 1000); c.stroke(); }
  for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(255,205,70,0.85)'; const y = 380 + i * 80; c.beginPath(); c.moveTo(522.5, y); c.lineTo(533, y + 16); c.lineTo(522.5, y + 10); c.lineTo(512, y + 16); c.fill(); }
}

function paintBack(c, w, h, H0) {
  const R = rnd(5), HT = (H0 + 235) % 360; let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#050716'); g.addColorStop(1, `hsl(${HT},70%,20%)`); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 150; i++) { const x = R() * w, y = h * 0.5 + Math.sin(x / w * 6) * h * 0.2 + (R() - 0.5) * h * 0.5, r = 30 + R() * 120, k = c.createRadialGradient(x, y, 0, x, y, r), hh = HT + R() * 110 - 30; k.addColorStop(0, `hsla(${hh},90%,55%,0.14)`); k.addColorStop(1, `hsla(${hh},90%,45%,0)`); c.fillStyle = k; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 500; i++) { const s = R(); c.fillStyle = `rgba(255,255,255,${0.2 + s * 0.8})`; c.beginPath(); c.arc(R() * w, R() * h, 0.6 + s * s * 1.8, 0, TAU); c.fill(); }
  // sol nascendo atrás de um planeta
  c.save(); c.translate(w * 0.8, h * 1.05); g = c.createRadialGradient(0, 0, h * 0.4, 0, 0, h * 1.1); g.addColorStop(0, `hsla(${H0 + 25},100%,65%,0.95)`); g.addColorStop(1, `hsla(${H0},100%,50%,0)`); c.fillStyle = g; c.fillRect(-h * 1.2, -h * 1.2, h * 2.4, h * 2.4); c.fillStyle = '#070a18'; c.beginPath(); c.arc(8, 10, h * 0.62, 0, TAU); c.fill(); c.restore();
  // título
  c.textAlign = 'center'; c.lineJoin = 'round'; const title = (t, x, y, s, a, b) => { c.font = `italic 900 ${s}px ${FONT}`; c.strokeStyle = '#04050c'; c.lineWidth = s * 0.26; c.strokeText(t, x, y); c.strokeStyle = b; c.lineWidth = s * 0.1; c.strokeText(t, x, y); const q = c.createLinearGradient(0, y - s * 0.8, 0, y); q.addColorStop(0, '#fff'); q.addColorStop(0.5, a); q.addColorStop(0.52, b); q.addColorStop(1, a); c.fillStyle = q; c.fillText(t, x, y); };
  title('PINBALL', w * 0.3, h * 0.42, h * 0.3, '#8fe6ff', '#1b6fd0'); title('ESPACIAL', w * 0.34, h * 0.74, h * 0.3, '#ffb0e4', '#c22a8c');
}

export function createMesa(glCanvas, g, E) {
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#04040a');
  const T = g.T, table = new THREE.Group(); scene.add(table);

  // reflexos: uma "sala" com painéis de luz coloridos
  { const s = new THREE.Scene(); s.background = new THREE.Color('#0a0c16');
    const p = (x, y, z, w, h, d, col, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
    p(-1.6, 9, -4, 0.8, 0.2, 7, '#ffffff', 16); p(2.6, 9, -1, 0.7, 0.2, 6, '#dfeaff', 13); p(0, 9, 4.5, 7, 0.2, 0.7, '#fff0d8', 10); p(-9, 4, 0, 0.2, 3, 10, '#3f9cff', 5); p(9, 4, 0, 0.2, 3, 10, '#ff4a5a', 4.5); p(0, 3, 10, 12, 2, 0.2, '#ffb060', 3); p(0, 4, -10, 10, 3, 0.2, '#8a5aff', 4); p(0, -5, 0, 20, 0.2, 20, '#5a2010', 1);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.03).texture; scene.environmentIntensity = 0.6; pm.dispose(); }

  const sun = new THREE.DirectionalLight('#fff2e0', 1.55); sun.position.set(-260, 720, 120); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 640, bottom: -640, near: 100, far: 1500 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 1.2; sun.shadow.radius = 3; scene.add(sun);
  scene.add(new THREE.AmbientLight('#7f94d8', 0.3));
  const pt = (x, y, z, col, i, d) => { const l = new THREE.PointLight(col, i, d, 1.6); l.position.copy(V(x, y, z)); scene.add(l); return l; };
  const lampTop = pt(262, 240, 90, '#ffb070', 3600, 420), lampMid = pt(262, 620, 120, '#ffd9a0', 2600, 460);

  // materiais
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    chrome: std({ color: '#e6ebf4', metalness: 1, roughness: 0.16 }), steel: std({ color: '#aab4c6', metalness: 0.95, roughness: 0.32 }), dark: std({ color: '#15171f', metalness: 0.6, roughness: 0.45 }),
    red: std({ color: '#c01c1c', roughness: 0.35, metalness: 0.1 }), rubber: std({ color: '#d4252a', roughness: 0.7 }), black: std({ color: '#0a0b10', roughness: 0.55 }), white: std({ color: '#f6f4ee', roughness: 0.3 }),
    wood: std({ roughness: 0.55, map: canvasTex(64, 512, (c, w, h) => { const R = rnd(3); c.fillStyle = '#2a1512'; c.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(${90 + R() * 60 | 0},${35 + R() * 25 | 0},25,0.35)`; c.lineWidth = 0.5 + R() * 1.6; const x = R() * w; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 8, h * 0.3, x - 8, h * 0.6, x + 3, h); c.stroke(); } }) })
  };
  const add = (geo, mat, x, y, z, o) => { const m = new THREE.Mesh(geo, mat); m.position.copy(V(x, y, z)); m.castShadow = !(o && o.noCast); m.receiveShadow = true; ((o && o.to) || table).add(m); return m; };
  const cyl = (r1, r2, h, n) => new THREE.CylinderGeometry(r1, r2, h, n || 28);
  const screw = (x, y, z) => { add(cyl(3.2, 3.6, 2.6, 12), M.chrome, x, y, z, { noCast: 1 }); };
  // parede reta com espessura
  function wall(ax, ay, bx, by, h, th, mat, z) { const l = Math.hypot(bx - ax, by - ay), m = add(new THREE.BoxGeometry(l + th, h, th), mat, (ax + bx) / 2, (ay + by) / 2, (z || 0) + h / 2); m.rotation.y = -Math.atan2(by - ay, bx - ax); return m; }
  const tube = (pts, r, mat, seg, closed) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, !!closed, 'centripetal'), seg || pts.length * 4, r, 8, !!closed), mat); m.castShadow = true; table.add(m); return m; };
  // forma plana (coordenadas da mesa) levantada do chão
  function slab(pts, h, mat, z, bevel) {
    const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0] - 280, 500 - p[1]) : s.moveTo(p[0] - 280, 500 - p[1])); s.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: !!bevel, bevelSize: bevel || 0, bevelThickness: bevel || 0, bevelSegments: 2 }), mat); m.rotation.x = -Math.PI / 2; m.position.y = z || 0; m.castShadow = m.receiveShadow = true; table.add(m); return m;
  }

  /* chão */
  const FS = 2.4, fcv = document.createElement('canvas'); fcv.width = 560 * FS; fcv.height = 1000 * FS;
  const ftex = new THREE.CanvasTexture(fcv); ftex.colorSpace = THREE.SRGBColorSpace; ftex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const field = new THREE.Mesh(new THREE.PlaneGeometry(560, 1000), std({ map: ftex, roughness: 0.34, metalness: 0.05, emissive: '#ffffff', emissiveMap: ftex, emissiveIntensity: 0.16 })); field.rotation.x = -Math.PI / 2; field.receiveShadow = true; table.add(field);
  const bcv = document.createElement('canvas'); bcv.width = 1200; bcv.height = 330; const btex = new THREE.CanvasTexture(bcv); btex.colorSpace = THREE.SRGBColorSpace;
  let lvlDone = -1;
  function repaint(H0, HC) { const c = fcv.getContext('2d'); c.setTransform(FS, 0, 0, FS, 0, 0); paintField(c, H0, HC); ftex.needsUpdate = true; paintBack(bcv.getContext('2d'), 1200, 330, H0); btex.needsUpdate = true; }

  /* gabinete */
  const side = (x) => { const m = add(new THREE.BoxGeometry(26, 74, 1400), M.wood, x, 650, 26); add(new THREE.BoxGeometry(28, 5, 1400), M.red, x, 650, 65); add(new THREE.BoxGeometry(8, 3, 1400), M.steel, x, 650, 69); return m; };
  side(-4); side(564);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(600, 165), new THREE.MeshBasicMaterial({ map: btex, toneMapped: false })); back.position.copy(V(280, -44, 90)); back.rotation.x = -0.16; table.add(back);
  add(new THREE.BoxGeometry(610, 10, 14), M.chrome, 280, -58, 174);
  add(new THREE.BoxGeometry(560, 4, 60), M.black, 280, -22, 30);
  // cantos do arco: plástico preto com friso cromado
  const arc = (a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [280 + 262 * Math.cos(a), 280 + 262 * Math.sin(a)]; });
  slab([[10, 280], ...arc(Math.PI, 1.5 * Math.PI, 26), [280, -6], [10, -6]], 32, M.dark); slab([[550, 280], [550, -6], [280, -6], ...arc(1.5 * Math.PI, TAU, 26)], 32, M.dark);
  tube(arc(Math.PI, TAU, 40).map(p => V(p[0], p[1], 33)), 3.4, M.chrome, 90); tube(arc(Math.PI, TAU, 40).map(p => V(p[0], p[1], 16)), 2.6, M.red, 90);
  // trilhos retos
  wall(17, 280, 17, 1000, 30, 6, M.steel); wall(543, 280, 543, 1000, 30, 6, M.steel);
  wall(505, 215, 505, 1000, 28, 5, M.steel); wall(505, 215, 505, 1000, 3, 8, M.red, 28); add(cyl(6, 6, 32), M.rubber, 505, 215, 16);
  [0, 1].forEach(k => { const f = (x) => k ? MIR - x : x;
    wall(f(62), 730, f(62), 790, 22, 5, M.chrome); wall(f(62), 790, f(160), 882, 22, 5, M.chrome); wall(f(62), 732, f(62), 790, 3, 8, M.red, 22); wall(f(62), 790, f(158), 880, 3, 8, M.red, 22); add(cyl(5, 5, 26), M.rubber, f(62), 730, 13); });
  [0, 1].forEach(k => { const f = (x) => k ? MIR - x : x, P = [[f(16), 657], [f(52), 700], [f(16), 711]];       // barreirinhas dos lados
    slab(P, 20, M.white); slab(P, 4, M.red, 20, 1); tube(P.map(p => V(p[0], p[1], 11)), 3, M.rubber, 60, true); add(cyl(4, 4, 27, 16), M.chrome, f(49), 699, 13.5); });
  const gate = add(new THREE.BoxGeometry(2.5, 20, 62), std({ color: '#ffb347', metalness: 0.7, roughness: 0.3, emissive: '#ff8a00', emissiveIntensity: 0.4 }), 505, 183, 16); add(new THREE.BoxGeometry(5, 3, 70), M.chrome, 505, 183, 30);
  // painel de baixo (frente da mesa)
  add(new THREE.BoxGeometry(586, 40, 62), M.black, 280, 1034, 14);
  { const q = new THREE.Mesh(new THREE.CircleGeometry(14, 28), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.textAlign = 'center'; c.fillStyle = '#1a0a04'; c.font = `900 34px ${FONT}`; c.fillText('BOLA', 64, 60); c.fillText('SALVA', 64, 94); }) })); q.rotation.x = -Math.PI / 2; q.position.copy(V(262, 962, 1.6)); q.renderOrder = 2; table.add(q); }
  const plaque = canvasTex(1120, 118, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5a0f14'); q.addColorStop(1, '#22050a'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd24a'; c.lineWidth = 4; c.strokeRect(8, 8, w - 16, h - 16); c.textAlign = 'center'; c.font = `italic 900 58px ${FONT}`; c.fillStyle = '#ffe9a8'; c.fillText('PINBALL ESPACIAL', w / 2, 80); c.font = `bold 24px ${FONT}`; c.fillStyle = '#ffb0a0'; c.fillText('3 BOLAS', 150, 68); c.fillText('SUBA AS RAMPAS', w - 170, 68); });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(560, 59), std({ map: plaque, roughness: 0.4, emissive: '#fff', emissiveMap: plaque, emissiveIntensity: 0.35 })); m.rotation.x = -Math.PI / 2; m.position.copy(V(280, 1034, 34.5)); m.receiveShadow = true; table.add(m); }
  add(new THREE.BoxGeometry(590, 6, 8), M.chrome, 280, 1066, 34);

  /* luzes do chão */
  const glowTex = canvasTex(128, 128, (c) => { const q = c.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,0.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); });
  const glows = []; const glowGeo = new THREE.PlaneGeometry(1, 1);
  function glow(x, y, z, size, col) { const m = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ map: glowTex, color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.scale.set(size, size, 1); m.position.copy(V(x, y, z)); m.visible = false; table.add(m); const o = { m, set(v) { m.visible = v > 0.01; m.material.opacity = v; } }; glows.push(o); return o; }
  function insert(shape, x, y, col, size, rot, tex) {           // lâmpada embutida no chão
    let geo; if (shape === 'round') geo = new THREE.CircleGeometry(size, 24); else if (shape === 'hex') geo = new THREE.CircleGeometry(size, 6, Math.PI / 6);
    else { const s = new THREE.Shape(); (shape === 'arrow' ? [[0, 1.2], [0.85, -0.8], [0, -0.35], [-0.85, -0.8]] : [[0, 1], [0.8, -0.8], [-0.8, -0.8]]).forEach((p, i) => i ? s.lineTo(p[0] * size, p[1] * size) : s.moveTo(p[0] * size, p[1] * size)); geo = new THREE.ShapeGeometry(s); }
    const rim = new THREE.Mesh(geo, M.dark); rim.rotation.set(-Math.PI / 2, 0, rot || 0); rim.scale.setScalar(1.24); rim.position.copy(V(x, y, 0.5)); table.add(rim);
    const base = new THREE.Color(col), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: base, map: tex || null, toneMapped: false })); m.rotation.set(-Math.PI / 2, 0, rot || 0); m.position.copy(V(x, y, 0.9)); table.add(m);
    const gl = glow(x, y, 2, size * 5.2, base); let last = -1;
    return { set(v) { if (Math.abs(v - last) < 0.02) return; last = v; m.material.color.copy(base).multiplyScalar(0.2 + 0.95 * v); if (v > 0.6) m.material.color.lerp(new THREE.Color('#fff'), (v - 0.6) * 0.7); gl.set(v * 0.75); } };
  }
  const ringL = Array.from({ length: 18 }, (_, i) => { const a = -Math.PI / 2 + i / 18 * TAU; return insert('round', 262 + Math.cos(a) * 74, 622 + Math.sin(a) * 74, i % 2 ? '#ff8a1e' : '#3f8cff', 6.4); });
  const hexTex = (t, n) => canvasTex(128, 128, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#10131f'; c.textAlign = 'center'; c.font = `900 ${n ? 56 : t.length > 8 ? 17 : 20}px ${FONT}`; c.fillText(n ? n : t, 64, n ? 92 : 71); if (n) { c.font = `900 20px ${FONT}`; c.fillText(t, 64, 40); } });
  const hexDef = [[262, 748, 'PRONTA'], [233, 797, 'MULTIBOLA'], [291, 797, 'ASTEROIDE'], [204, 846, 'DESAFIO'], [262, 846, 'NÍVEL'], [320, 846, 'JACKPOT']];
  const hexes = hexDef.map((h, i) => insert('hex', h[0], h[1], ['#ffd23c', '#ff7a2a', '#ffb070', '#5ad1ff', '#7dffb2', '#ff5ab0'][i], 24, 0, i === 4 ? null : hexTex(h[2])));
  const lvlTex = {}; const lvlPlate = new THREE.Mesh(new THREE.CircleGeometry(24, 6, Math.PI / 6), new THREE.MeshBasicMaterial({ toneMapped: false })); lvlPlate.rotation.x = -Math.PI / 2; lvlPlate.position.copy(V(262, 846, 1.2)); table.add(lvlPlate);
  const again = insert('round', 262, 962, '#ff9a2a', 15);
  const laneL = [202, 262, 322].map(x => insert('round', x, 86, '#ffe04a', 11));
  const laneA = [202, 262, 322].map(x => insert('tri', x, 118, '#ff5a3a', 7));
  const inL = [81, MIR - 81].map(x => insert('arrow', x, 762, '#5dff9a', 9, Math.PI));
  const outL = [41, MIR - 41].map(x => insert('tri', x, 782, '#ff3a2a', 8, Math.PI));
  const rampL = [0, 1].map(k => [0, 1, 2].map(i => { const x = k ? MIR - 140 : 140; return insert('arrow', x + (k ? -1 : 1) * i * 15, 420 + i * 24 + (i ? 8 : 0), k ? '#ff5ad0' : '#4ad8ff', 9, (k ? -1 : 1) * i * 0.3); }));
  const holeL = [insert('arrow', 100, 508, '#ff6ad8', 8), insert('arrow', MIR - 100, 508, '#b07aff', 8)];
  const tgtL = [0, 1, 2, 3, 4, 5].map(i => insert('tri', i < 3 ? 40 : 485, 400 + (i % 3) * 40, '#ffe04a', 6.5, i < 3 ? Math.PI / 2 : -Math.PI / 2));

  /* lâmpadas do arco e do painel (instanciadas) */
  const BN = 27, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(5, 12, 10), new THREE.MeshBasicMaterial({ toneMapped: false }), BN + 9), O = new THREE.Object3D();
  for (let i = 0; i < BN; i++) { const a = Math.PI + Math.PI * (i + 0.5) / BN; O.position.copy(V(280 + 276 * Math.cos(a), Math.max(4, 280 + 276 * Math.sin(a)), 36)); O.updateMatrix(); bulbs.setMatrixAt(i, O.matrix); }
  for (let i = 0; i < 9; i++) { O.position.copy(V(24 + i * 64, -52, 166)); O.updateMatrix(); bulbs.setMatrixAt(BN + i, O.matrix); }
  table.add(bulbs); const BC = ['#ffffff', '#ff3a2a', '#3f8cff', '#ffc83c'].map(k => new THREE.Color(k)), tmpC = new THREE.Color();

  /* batedores */
  const starTop = canvasTex(256, 256, (c) => { c.translate(128, 128); c.fillStyle = '#fbf7ee'; c.beginPath(); c.arc(0, 0, 128, 0, TAU); c.fill(); c.fillStyle = '#d8231e'; c.beginPath(); for (let i = 0; i < 20; i++) { const a = i * TAU / 20, r = i % 2 ? 62 : 122; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.strokeStyle = '#7a0d0a'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#fbf7ee'; c.beginPath(); c.arc(0, 0, 54, 0, TAU); c.fill(); const q = c.createRadialGradient(-12, -14, 3, 0, 0, 44); q.addColorStop(0, '#9fd0ff'); q.addColorStop(0.5, '#1f55d8'); q.addColorStop(1, '#0a1c66'); c.fillStyle = q; c.beginPath(); c.arc(0, 0, 44, 0, TAU); c.fill(); });
  const bumpers = T.circles.filter(p => p.kind === 'bumper').map(p => {
    const G = new THREE.Group(); G.position.copy(V(p.x, p.y, 0)); table.add(G);
    const part = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = m.receiveShadow = true; G.add(m); return m; };
    part(cyl(31, 34, 5, 40), M.black, 2.5); part(cyl(17, 17, 32, 32), M.white, 18);
    const skirt = part(new THREE.LatheGeometry([[16, 10], [27, 7], [28, 9], [18, 15]].map(q => new THREE.Vector2(q[0], q[1])), 40), M.white, 0);
    const ringM = std({ color: '#ff4a2a', emissive: '#ff3010', emissiveIntensity: 0.8, roughness: 0.4 }), rg = part(new THREE.TorusGeometry(25.5, 3.4, 10, 40), ringM, 29); rg.rotation.x = Math.PI / 2;
    const capM = [std({ color: '#f4efe4', roughness: 0.3 }), std({ map: starTop, roughness: 0.22, emissive: '#fff', emissiveMap: starTop, emissiveIntensity: 0.25 }), M.black], cap = part(cyl(24, 27, 8, 40), capM, 38);
    const dome = part(new THREE.SphereGeometry(8.5, 20, 12, 0, TAU, 0, Math.PI / 2), std({ color: '#2f6cff', emissive: '#2a60ff', emissiveIntensity: 0.6, roughness: 0.12 }), 42);
    return { p, cap, skirt, dome, ringM, capM, gl: glow(p.x, p.y, 3, 150, '#ff7a3a') };
  });

  /* pinos com borracha */
  T.circles.filter(p => p.kind === 'post').forEach(p => { add(cyl(4.5, 5.5, 30, 18), M.chrome, p.x, p.y, 15); add(cyl(8.6, 8.6, 9, 22), M.rubber, p.x, p.y, 13); add(new THREE.SphereGeometry(5.4, 16, 10), M.chrome, p.x, p.y, 31); });
  /* divisórias das raias de cima */
  T.segs.filter(s => s.kind === 'rubber' && s.ax > 200 && s.ax < 340).forEach(s => { [s.ay, s.by].forEach(y => { add(cyl(4, 4, 24, 16), M.chrome, s.ax, y, 12); add(cyl(5.2, 5.2, 6, 16), M.rubber, s.ax, y, 13); }); wall(s.ax, s.ay, s.bx, s.by, 5, 9, std({ color: '#38b6ff', emissive: '#1a70ff', emissiveIntensity: 0.6, roughness: 0.2, transparent: true, opacity: 0.85 }), 24); screw(s.ax, s.ay, 30); screw(s.ax, s.by, 30); });

  /* estilingues */
  const slingTex = (H) => canvasTex(256, 256, (c) => { const q = c.createRadialGradient(110, 150, 10, 128, 128, 170); q.addColorStop(0, '#dff6ff'); q.addColorStop(0.3, '#46b4ff'); q.addColorStop(1, '#0a1a4a'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); const R = rnd(H); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.shadowColor = '#9fe0ff'; c.shadowBlur = 10; for (let k = 0; k < 7; k++) { let x = 120, y = 150, a = R() * TAU; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 9; i++) { a += (R() - 0.5) * 1.3; x += Math.cos(a) * 17; y += Math.sin(a) * 17; c.lineTo(x, y); } c.stroke(); } });
  const slings = [0, 1].map(k => { const f = (x) => k ? MIR - x : x, P = [[f(102), 676], [f(102), 760], [f(146), 796]], cx = (P[0][0] + P[1][0] + P[2][0]) / 3, cy = (P[0][1] + P[1][1] + P[2][1]) / 3, tx = slingTex(20 + k);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1 / 130, 1 / 130); tx.offset.set(0.1, 0.1);
    P.forEach(p => { add(cyl(5, 5, 30, 16), M.chrome, p[0], p[1], 15); });
    const band = tube([P[0], P[1], P[2]].map(p => V(p[0] + (p[0] - cx) * 0.12, p[1] + (p[1] - cy) * 0.06, 14)), 3.4, M.white, 60, true);
    const mat = std({ map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: 0.55, roughness: 0.15 }), top = slab(P.map(p => [cx + (p[0] - cx) * 1.14, cy + (p[1] - cy) * 1.08]), 3, mat, 28, 1.5);
    tube(P.map(p => V(cx + (p[0] - cx) * 1.16, cy + (p[1] - cy) * 1.1, 31)), 2, M.red, 60, true); P.forEach(p => screw(cx + (p[0] - cx) * 0.93, cy + (p[1] - cy) * 0.93, 34));
    return { mat, band, gl: glow(cx + (k ? -14 : 14), cy, 3, 150, '#5ac8ff'), seg: T.segs.find(s => s.kind === 'sling' && s.tag === k) }; });

  /* alvos */
  const targets = T.segs.filter(s => s.kind === 'target').map(s => { const L = s.ax < 100, mat = std({ color: '#ffd84a', roughness: 0.35, emissive: '#ffb000', emissiveIntensity: 0.2 }), x = L ? 22.5 : 502.5; const m = add(new THREE.BoxGeometry(5, 25, 26), mat, x, (s.ay + s.by) / 2, 13); const d = add(cyl(7, 7, 1.4, 20), M.red, x + (L ? 3 : -3), (s.ay + s.by) / 2, 14); d.rotation.z = Math.PI / 2; return { s, m, mat, d, x, dir: L ? -1 : 1 }; });

  /* buracos */
  const spiral = (h) => canvasTex(256, 256, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); c.translate(128, 128); c.lineCap = 'round'; for (let k = 0; k < 4; k++) for (let i = 0; i < 60; i++) { const t = i / 60, a = k * TAU / 4 + t * 5, r = 122 * (1 - t); c.strokeStyle = `hsla(${h},100%,${70 - t * 50}%,${1 - t})`; c.lineWidth = 13 * (1 - t) + 1; c.beginPath(); c.arc(0, 0, r, a, a + 0.16); c.stroke(); } });
  const holes = T.holes.map(h => { const hue = h.kind === 'sink' ? 275 : 320; const d = new THREE.Mesh(new THREE.CircleGeometry(h.r + 5, 40), new THREE.MeshBasicMaterial({ map: spiral(hue), toneMapped: false })); d.rotation.x = -Math.PI / 2; d.position.copy(V(h.x, h.y, 1.4)); table.add(d); const r = add(new THREE.TorusGeometry(h.r + 6, 3, 12, 40), M.chrome, h.x, h.y, 2); r.rotation.x = Math.PI / 2; return { h, d, gl: glow(h.x, h.y, 3, 120, hsl(hue, 1, 0.6)), base: hsl(hue, 1, 0.6) }; });

  /* rampas: subida de plástico + trilho de arame */
  const ramps = T.ramps.map((rp, k) => {
    const N = rp.pts.length, cut = 40, side = (i) => { const a = rp.pts[Math.max(0, i - 1)], b = rp.pts[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const pos = [], uv = [], idx = [], prof = [[-1, 20], [-0.96, 1], [0.96, 1], [1, 20]];
    for (let i = 0; i <= cut; i++) { const p = rp.pts[i], n = side(i), w = 26 - 9 * Math.min(1, i / 26); prof.forEach((q, j) => { const v = V(p[0] + n[0] * q[0] * w, p[1] + n[1] * q[0] * w, p[2] + q[1] * (i < 3 ? 0.35 + i * 0.22 : 1)); pos.push(v.x, v.y, v.z); uv.push(j / 3, rp.len[i] / 60); if (i && j) { const a = (i - 1) * 4 + j - 1; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } }); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const col = k ? '#ff4ac8' : '#38c8ff', tex = canvasTex(128, 128, (c) => { c.fillStyle = k ? '#5a1048' : '#0c3a62'; c.fillRect(0, 0, 128, 128); c.fillStyle = col; c.beginPath(); c.moveTo(64, 18); c.lineTo(88, 74); c.lineTo(64, 60); c.lineTo(40, 74); c.fill(); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, 0, 42, 128); c.fillRect(86, 0, 42, 128); c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(41, 0, 2, 128); c.fillRect(85, 0, 2, 128); }); tex.wrapT = THREE.RepeatWrapping; tex.flipY = true;
    const mat = std({ map: tex, emissive: '#fff', emissiveMap: tex, emissiveIntensity: 0.4, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.86, side: THREE.DoubleSide }); const tr = new THREE.Mesh(geo, mat); tr.castShadow = tr.receiveShadow = true; table.add(tr);
    [-1, 1].forEach(s => tube(rp.pts.slice(0, cut + 1).filter((_, i) => i % 4 === 0).map((p, j) => { const i = j * 4, n = side(i), w = 26 - 9 * Math.min(1, i / 26); return V(p[0] + n[0] * s * w, p[1] + n[1] * s * w, p[2] + 20 * (i < 3 ? 0.4 : 1)); }), 1.8, M.chrome, 60));
    const flap = add(new THREE.BoxGeometry(50, 1.2, 16), M.chrome, rp.cx, 398, 1.5); flap.rotation.x = 0.1;
    const wire = (o, z, from) => tube(rp.pts.slice(from).filter((_, j) => j % 3 === 0 || from + j === N - 1).map((p, j) => { const i = Math.min(N - 1, from + j * 3), n = side(i); return V(p[0] + n[0] * o, p[1] + n[1] * o, p[2] + z); }), 1.5, M.chrome, 150);
    wire(-7, 0, cut - 3); wire(7, 0, cut - 3); wire(-15, 12, cut - 3); wire(15, 12, cut - 3);
    for (let i = cut; i < N; i += 9) { const p = rp.pts[i], n = side(i), hoop = new THREE.Mesh(new THREE.TorusGeometry(15, 1.3, 6, 18, Math.PI), M.chrome); hoop.position.copy(V(p[0], p[1], p[2] + 13)); hoop.rotation.set(0, Math.atan2(-n[1], n[0]), Math.PI, 'YXZ'); hoop.castShadow = true; table.add(hoop); }
    [[k ? MIR - 43 : 43, 322, 54], [k ? MIR - 41 : 41, 540, 43]].forEach(q => add(cyl(2, 2, q[2] - 2, 8), M.steel, q[0] + (k ? 15 : -15), q[1], q[2] / 2));
    // ponta fixa embaixo da rampa
    const f = (x) => k ? MIR - x : x; slab([[f(111), 322], [f(132), 292], [f(156), 322], [f(150), 326], [f(118), 326]], 16, M.red); wall(f(114), 392, f(111), 322, 14, 4, M.steel); wall(f(166), 392, f(156), 322, 14, 4, M.steel);
    return { rp, mat, gl: glow(rp.cx, 340, 60, 190, col) };
  });

  /* asteroide */
  const rockGeo = (r, seed, d) => { const q = new THREE.SphereGeometry(r, 40, 28), p = q.attributes.position, v = new THREE.Vector3(), R = rnd(seed), cr = Array.from({ length: 9 }, () => new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize()); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); let k = 1 + 0.07 * Math.sin(n.x * 7 + seed) * Math.cos(n.y * 6) + 0.05 * Math.sin(n.z * 13 + n.x * 9); cr.forEach(c => { const a = n.angleTo(c); if (a < 0.42) k -= 0.13 * (1 - a / 0.42); }); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); } q.computeVertexNormals(); return q; };
  const rockM = std({ color: '#8d7a6a', roughness: 0.92, emissive: '#ff6a20', emissiveIntensity: 0 }), rock = add(rockGeo(18.5, 4), rockM, 262, 438, 19), rockG = glow(262, 438, 3, 110, '#ff8a3a');
  add(rockGeo(30, 9), std({ color: '#75706e', roughness: 0.95 }), 34, 30, 58);

  /* planeta com anéis no canto direito */
  { const tx = canvasTex(256, 128, (c) => { for (let y = 0; y < 128; y++) { c.fillStyle = `hsl(${28 + 18 * Math.sin(y * 0.21)},${70 + 20 * Math.sin(y * 0.5)}%,${52 + 16 * Math.sin(y * 0.33 + 1)}%)`; c.fillRect(0, y, 256, 1); } }); const p = add(new THREE.SphereGeometry(32, 32, 20), std({ map: tx, roughness: 0.6 }), 520, 34, 66); p.rotation.z = 0.4;
    const r = add(new THREE.RingGeometry(40, 60, 48), std({ color: '#e8c48a', roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }), 520, 34, 66); r.rotation.set(-1.15, 0.35, 0); }

  /* lanternas coloridas, plásticos e parafusos espalhados */
  const domes = [[24, 262, '#ff3020'], [482, 262, '#ff3020'], [176, 40, '#2f7cff'], [350, 40, '#2f7cff'], [30, 690, '#ffb020'], [495, 690, '#ffb020']].map(([x, y, col], i) => { const lift = i === 2 || i === 3 ? 33 : 32; add(cyl(8, 9, 4, 20), M.chrome, x, y, lift); if (i !== 2 && i !== 3) add(cyl(2.5, 2.5, lift, 10), M.steel, x, y, lift / 2); const m = std({ color: col, emissive: col, emissiveIntensity: 0.4, roughness: 0.12, transparent: true, opacity: 0.92 }), d = add(new THREE.CapsuleGeometry(6.5, 7, 6, 16), m, x, y, lift + 8); return { m, d, gl: glow(x, y, lift + 14, 70, col) }; });
  const artP = (t, a, b) => { const q = canvasTex(256, 128, (c) => { const k = c.createLinearGradient(0, 0, 256, 128); k.addColorStop(0, a); k.addColorStop(1, b); c.fillStyle = k; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(4, 4, 248, 120); c.font = `italic 900 ${t.length > 6 ? 40 : 52}px ${FONT}`; c.textAlign = 'center'; c.lineWidth = 10; c.strokeStyle = '#0a0612'; c.strokeText(t, 128, 82); c.fillStyle = '#fff3c0'; c.fillText(t, 128, 82); }); return std({ map: q, emissive: '#fff', emissiveMap: q, emissiveIntensity: 0.45, roughness: 0.2, side: THREE.DoubleSide }); };
  [[0, 'TURBO', '#0a4a9a', '#2ad0ff'], [1, 'COMETA', '#7a0f5a', '#ff7ad0']].forEach(([k, t, a, b]) => { const x = k ? MIR - 132 : 132, m = new THREE.Mesh(new THREE.PlaneGeometry(54, 26), artP(t, a, b)); m.position.copy(V(x, 262, 88)); m.rotation.x = -0.75; m.castShadow = true; table.add(m); [-20, 20].forEach(q => add(cyl(1.6, 1.6, 78, 8), M.chrome, x + q, 256, 41)); });
  for (let i = 0; i < 12; i++) { screw(-4, 40 + i * 88, 72); screw(564, 40 + i * 88, 72); }
  [[30, 80], [70, 40], [490, 80], [540, 120], [22, 150]].forEach(q => screw(q[0], q[1], 33));

  /* nave no alto (desenho próprio) */
  const ship = new THREE.Group(); ship.position.copy(V(368, 6, 92)); ship.scale.setScalar(0.92); ship.rotation.set(0.42, 0, 0); table.add(ship);
  { const put = (geo, mat, x, y, z, rx, ry, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = true; ship.add(m); return m; }, hull = std({ color: '#dfe5f0', metalness: 0.55, roughness: 0.3 }), acc = std({ color: '#d02a20', roughness: 0.35, metalness: 0.2 });
    put(new THREE.LatheGeometry([[0, 62], [4, 54], [10, 34], [14, 8], [15, -22], [11, -42], [0, -44]].map(q => new THREE.Vector2(q[0], q[1])), 28), hull, 0, 0, 0, Math.PI / 2, 0, 0);
    const wing = (s) => { const q = new THREE.Shape(); [[0, 20], [62, -30], [66, -46], [44, -40], [0, -36]].forEach((p, i) => i ? q.lineTo(p[0] * s, p[1]) : q.moveTo(0, p[1])); const m = put(new THREE.ExtrudeGeometry(q, { depth: 4, bevelEnabled: true, bevelSize: 1, bevelThickness: 1, bevelSegments: 1 }), hull, 0, 0, 0, Math.PI / 2, 0, 0); m.position.y = 2; put(new THREE.BoxGeometry(5, 7, 40), acc, s * 63, 0, -34); put(cyl(6, 7.5, 34, 18), M.steel, s * 27, 4, -32, Math.PI / 2); put(new THREE.SphereGeometry(6, 14, 10), new THREE.MeshBasicMaterial({ color: '#5ad8ff', toneMapped: false }), s * 27, 4, -49); };
    wing(1); wing(-1); put(new THREE.SphereGeometry(8, 20, 14), std({ color: '#0a2a5a', roughness: 0.05, metalness: 0.3, emissive: '#1a70ff', emissiveIntensity: 0.4 }), 0, 9, 22).scale.set(1, 0.8, 2); put(new THREE.BoxGeometry(3, 22, 26), acc, 0, 16, -28); }

  /* flippers */
  const flips = T.flippers.map((f, i) => { const G = new THREE.Group(); G.position.copy(V(f.px, f.py, 0)); table.add(G); const o = { f, G, L: 0, build() { if (o.L === f.L) return; o.L = f.L; G.clear(); const mk = (r0, r1, h, z, mat) => { const s = new THREE.Shape(), b = Math.acos((r0 - r1) / f.L); s.absarc(0, 0, r0, b, TAU - b, false); s.absarc(f.L, 0, r1, TAU - b, TAU + b, false); s.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 1, bevelThickness: 1.2, bevelSegments: 2, curveSegments: 16 }), mat); m.rotation.x = -Math.PI / 2; m.position.y = z; m.castShadow = m.receiveShadow = true; G.add(m); }; mk(f.r0 - 1, f.r1 - 1, 9, 8, M.rubber); mk(f.r0 - 3.4, f.r1 - 3, 22, 4, M.white); const s = new THREE.Mesh(cyl(6, 6, 4, 20), M.red); s.position.y = 29; G.add(s); const t = new THREE.Mesh(cyl(2.6, 2.6, 3, 12), M.chrome); t.position.y = 32; G.add(t); } }; return o; });

  /* mola */
  const spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 73 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.785) * 9, Math.sin(i * 0.785) * 9, i / 72 * 40))), 200, 1.6, 6), M.chrome); spring.castShadow = true; table.add(spring);
  const knob = add(cyl(11, 11, 7, 24), M.red, 522, 966, 13); knob.rotation.x = Math.PI / 2;

  /* junta as peças paradas do mesmo material numa só (bem mais leve no celular) */
  { spring.userData.move = knob.userData.move = true; const groups = new Map(), mats = new Set(Object.values(M)); table.updateMatrixWorld(true);
    table.children.slice().forEach(m => { if (!m.isMesh || m.isInstancedMesh || m.userData.move || !mats.has(m.material)) return; const k = m.material.uuid + (m.castShadow ? 1 : 0); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); });
    groups.forEach(list => { if (list.length < 2) return; const P = [], N = [], U = []; list.forEach(m => { const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); q.applyMatrix4(m.matrix); const a = q.attributes; for (const v of a.position.array) P.push(v); for (const v of a.normal.array) N.push(v); if (a.uv) for (const v of a.uv.array) U.push(v); else for (let i = 0; i < a.position.count * 2; i++) U.push(0); table.remove(m); q.dispose(); });
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const m = new THREE.Mesh(q, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = true; table.add(m); }); }

  /* bolas */
  const ballG = new THREE.SphereGeometry(E.R, 36, 24), balls = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(ballG, new THREE.MeshStandardMaterial({ color: '#f4f7ff', metalness: 0.5, roughness: 0.16, envMapIntensity: 2.4, emissive: '#cfdcf0', emissiveIntensity: 0.42 })); m.castShadow = true; m.visible = false; table.add(m); const gl = glow(0, 0, 2, 74, '#ffd24a'); return { m, gl }; });

  /* câmera */
  const cam = new THREE.PerspectiveCamera(27, 560 / 1078, 200, 4000), camBase = new THREE.Vector3(), look = new THREE.Vector3();
  cam.setViewOffset(560, 1078, 0, -46, 560, 1078);
  const VIEW = { x: -8, h: 2010, d: 1330, lookZ: 20, lookY: 0 };
  function aim() { camBase.set(VIEW.x, VIEW.h, VIEW.d); look.set(VIEW.x, VIEW.lookY, VIEW.lookZ); cam.position.copy(camBase); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  aim();
  const pv = new THREE.Vector3();
  const flash = (t, d) => Math.max(0, 1 - (g.time - t) / (d || 0.25));

  const api = { VIEW, aim, renderer, scene, cam, THREE,
    resize(w, h) { renderer.setPixelRatio(1); renderer.setSize(w, h, false); },
    simples() { renderer.shadowMap.enabled = false; sun.castShadow = false; },
    project(x, y, z) { pv.copy(V(x, y, z == null ? 14 : z)).project(cam); return [(pv.x + 1) * 280, (1 - pv.y) * 539]; },
    update(H0, HC, shx, shy) {
      if (lvlDone !== H0) { lvlDone = H0; repaint(H0, HC); lampTop.color.copy(hsl(H0 + 10, 1, 0.7)); }
      const t = g.time, wall = performance.now() / 1000, idle = g.state === 'attract' || g.state === 'over', on = (b, k) => b ? 1 : (k || 0), blink = (sp, ph) => 0.5 + 0.5 * Math.sin(wall * sp + (ph || 0));
      table.position.set(shx || 0, 0, shy || 0);
      const show = (i, n) => ((wall * 6 | 0) + i) % n === 0;       // luzes de espera, com a máquina parada
      const prog = idle ? 0 : g.mission.n / g.mission.goal;
      ringL.forEach((l, i) => l.set(idle || g.multi ? on(show(i, 3), 0.1) : i < Math.round(prog * 18) ? 1 : i === (wall * 9 | 0) % 18 ? 0.7 : 0.08));
      [g.armed, g.multi, T.rock.active, prog > 0, false, g.multi].forEach((v, i) => { if (i !== 4) hexes[i].set(idle ? on(show(i, 6), 0.12) : v ? 0.75 + 0.25 * blink(7, i) : 0.1); });
      const key = g.level; if (!lvlTex[key]) lvlTex[key] = hexTex('NÍVEL', String(key)); if (lvlPlate.material.map !== lvlTex[key]) { lvlPlate.material.map = lvlTex[key]; lvlPlate.material.color.set('#8dffc0'); lvlPlate.material.needsUpdate = true; }
      again.set(g.multi || !idle && !g.saved && (g.state === 'ready' || t - g.launchT < 10) ? blink(8) : idle ? blink(3) : 0.15);
      laneL.forEach((l, i) => l.set(idle ? on(show(i, 3), 0.1) : on(g.lanes[i], 0.1))); laneA.forEach((l, i) => l.set(g.lanes[i] ? 0.1 : 0.3 + 0.6 * blink(5, i)));
      inL.forEach((l, i) => l.set(t - g.inl[i] < 1.2 && t > 1.2 ? 1 : 0.2)); outL.forEach((l, i) => l.set(0.25 + 0.4 * blink(4, i * 3)));
      rampL.forEach((a, k) => a.forEach((l, i) => l.set(flash(T.ramps[k].hit, 1.2) > 0 ? blink(26) : ((wall * 5 | 0) % 4) === 2 - i ? 1 : 0.15)));
      holeL.forEach((l, k) => l.set(k ? (g.armed ? blink(12) : 0.25) : g.multi ? blink(12) : 0.35)); tgtL.forEach((l, i) => l.set(g.tgt[i] ? 1 : idle ? on(show(i, 4), 0.1) : 0.12));
      const st = wall * 5 | 0; for (let i = 0; i < BN + 9; i++) { const lit = (i + st) % 3 === 0 || g.multi && (wall * 10 | 0) % 2; tmpC.copy(BC[i % 4]).multiplyScalar(lit ? 1.15 : 0.22); bulbs.setColorAt(i, tmpC); } bulbs.instanceColor.needsUpdate = true;
      const lvl = Math.min(4, 1 + (g.bumpHits / 15 | 0)), bh = [12, 40, 130, 200][lvl - 1];
      bumpers.forEach(b => { const f = flash(b.p.hit); b.cap.position.y = 38 - 6 * f; b.dome.position.y = 42 - 6 * f; b.skirt.position.y = -4 * f; b.ringM.color.copy(hsl(bh, 1, 0.55)); b.ringM.emissive.copy(hsl(bh, 1, 0.5)); b.ringM.emissiveIntensity = 0.7 + 3 * f; b.capM[1].emissiveIntensity = 0.25 + 1.1 * f; b.gl.m.material.color.copy(hsl(bh, 1, 0.6)); b.gl.set(0.22 + 0.78 * f); });
      slings.forEach(s => { const f = flash(s.seg.hit); s.mat.emissiveIntensity = 0.5 + 1.6 * f; s.gl.set(0.12 + 0.88 * f); });
      targets.forEach(q => { const f = flash(q.s.hit, 0.18), lit = g.tgt[q.s.tag]; q.m.position.x = q.x - 280 + q.dir * 3 * f; q.mat.emissiveIntensity = lit ? 1.1 : 0.15 + f; });
      holes.forEach(q => { const busy = g.balls.some(b => b.cap && b.cap.h === q.h), arm = q.h.kind === 'sink' && g.armed; q.d.rotation.z = wall * (q.h.kind === 'sink' ? -2.4 : 2); q.gl.m.material.color.copy(arm ? tmpC.set('#ffd23c') : q.base); q.gl.set(busy ? 1 : arm ? 0.5 + 0.5 * blink(9) : 0.35); });
      ramps.forEach(q => { const f = flash(q.rp.hit, 0.9); q.mat.emissiveIntensity = 0.35 + 1.3 * f; q.gl.set(0.8 * f); });
      domes.forEach((q, i) => { const v = g.multi || idle ? on(((wall * 5 | 0) + i) % 2 === 0) : i < 2 ? flash(T.ramps[i].hit, 1.2) : i < 4 ? Math.max(...bumpers.map(b => flash(b.p.hit, 0.4))) : flash(slings[i - 4].seg.hit, 0.4); q.m.emissiveIntensity = 0.35 + 2 * v; q.gl.set(v); });
      const rk = T.rock; rock.visible = rk.active; if (rk.active) { const f = flash(rk.hit); rock.position.copy(V(rk.x, rk.y, 19)); rock.rotation.set(wall * 0.9, wall * 1.2, 0); rockM.emissiveIntensity = f * 1.5; rockG.m.position.copy(V(rk.x, rk.y, 2)); rockG.set(0.2 + 0.8 * f); } else rockG.set(0);
      ship.position.y = 92 + Math.sin(wall * 1.3) * 4; ship.rotation.z = Math.sin(wall * 0.8) * 0.06;
      flips.forEach(o => { o.build(); const f = o.f; o.G.rotation.y = -Math.atan2(Math.sin(f.phi), f.s * Math.cos(f.phi)); });
      const ky = 965 + g.pull * 26; knob.position.copy(V(522.5, ky, 13)); spring.position.copy(V(522.5, ky + 3, 13)); spring.scale.set(1, 1, Math.max(4, 1000 - ky) / 40);
      balls.forEach((q, i) => { const b = g.balls[i], vis = !!b && !idle; q.m.visible = vis; if (!vis) { q.gl.set(0); return; } const z = E.R + (b.z || 0) - (b.cap ? 13 : 0); q.m.position.copy(V(b.x, b.y, z)); q.m.scale.setScalar(b.cap ? 0.8 : 1); q.m.material.color.set(g.multi ? '#ffdf8a' : '#f4f7ff'); q.gl.m.position.copy(V(b.x, b.y, (b.z || 0) + 2)); q.gl.set(g.multi ? 0.8 : 0); });
      lampMid.intensity = 2600 + (g.multi ? 3000 * blink(8) : 0);
      renderer.render(scene, cam);
    } };
  return api;
}
