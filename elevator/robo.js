const E = require('./engine.js');
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// ---------- robô pacífico: cumpre o prédio inteiro ----------
function bot(g) {
  const p = g.p, I = g.input; I.l = I.r = I.u = I.d = 0;
  if (p.dead || p.air || p.ramp) { if (p.ramp) I.l = 0; return; }
  if (p.room >= 0) { if (g.doors[p.room].done) I.d = 1; return; }
  const undone = g.doors.filter(d => d.kind === 'red' && !d.done);
  const cur = p.car ? p.y : Math.round(p.y);
  let tf, tx; if (undone.length) { undone.sort((a, b) => Math.abs(a.f - cur) - Math.abs(b.f - cur)); tf = undone[0].f; tx = undone[0].x; } else { tf = 0; tx = E.WL + 3; }
  const tfe = Math.max(tf, g.I.shaftMin);
  if (tf < tfe && cur >= tfe - 0.5) tx = E.BAY1 + 10;   // vai para a escada rolante (à direita)
  if (p.car) {
    const c = g.cars[p.car.i];
    if (p.car.off === 1) { if ((tx - c.x) < 0) I.l = 1; else I.r = 1; return; }
    if (Math.abs(c.y - tfe) > 0.05) { if (c.y < tfe) I.u = 1; else I.d = 1; return; }
    if (Math.abs(c.y - tfe) <= 0.05 && Math.abs(c.y - Math.round(c.y)) < 0.12) { const d = Math.sign(tx - c.x) || 1; if (d > 0) I.r = 1; else I.l = 1; } return;
  }
  const k = Math.round(p.y);
  if (k === tf) { if (Math.abs(p.x - tx) < 4) { if (tf > 0) g.press('u'); } else if (p.x < tx) I.r = 1; else I.l = 1; return; }
  if (k === tfe && tf < tfe) { // rampa
    if (p.x < E.BAY1 + 4) I.r = 1; else I.l = 1; if (p.x > E.BAY1 + 3) I.l = 1; return; }
  // pegar elevador
  let best = null; g.shafts.forEach((s, i) => { const d = Math.abs(s.cx - p.x); if (!best || d < best.d) best = { i, d, s }; });
  const s = best.s, c = g.cars[best.i], sx = p.x < s.cx ? s.x0 - 14 : s.x1 + 14;
  if (Math.abs(p.x - sx) > 3 && !(Math.abs(c.y - k) < 0.05 && Math.abs(p.x - sx) < 20 + 0)) { if (p.x < sx) I.r = 1; else I.l = 1; return; }
  if (Math.abs(c.y - k) < 0.05) { if (p.x < s.cx) I.r = 1; else I.l = 1; } else { I.u = 1; g.callLift(k, p.x, 'p'); }
}

module.exports = { bot, mulberry };
