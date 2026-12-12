// Teste "imortal": uma bola de borracha no fundo da mesa impede o dreno, para jogar MUITO tempo e ver
// multibola, desafios, níveis e asteroide funcionando juntos. Uso: node pinball/teste-longo.js
const E = require('./engine.js');
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let bad = 0; const tot = { multi: 0, lv: 0, rock: 0 };
for (let seed = 1; seed <= 6; seed++) {
  const rng = mulberry(seed), g = E.create({ rng }); g.start();
  const c = {}, dt = 1 / 60; let nan = 0, maxBalls = 0, maxLevel = 1, stuck = 0, stuckMax = 0, rockHits = 0, multiSeen = 0, jack = 0;
  for (let f = 0; f < 60 * 60 * 8; f++) {
    g.input.plunger = false; g.input.left = g.input.right = false;
    if (g.state === 'ready') g.input.plunger = g.stateT < 1.1;
    if (g.state === 'play') {
      if (g.balls.some(b => b.x > E.LANE_X && Math.hypot(b.vx, b.vy) < 60)) g.input.plunger = g.pull < 1;
      const [L, R] = g.T.flippers;
      [[0, L], [1, R]].forEach(([i, fl]) => {
        const hit = g.balls.some(b => (i === 0 ? b.x < 262 : b.x >= 262) && b.y > 790 && Math.hypot(b.x - fl.px, b.y - fl.py) < fl.L + 45 && b.vy > 0);
        if (g.time > (c['cd' + i] || 0) && hit && rng() < 0.5) { c['h' + i] = g.time + 0.2; c['cd' + i] = g.time + 0.45; }
        if (g.time < (c['h' + i] || 0)) { if (i) g.input.right = true; else g.input.left = true; }
      });
      // "imortal": se a bola for cair no dreno, devolve para cima (só no teste)
      for (const b of g.balls) if (b.y > 955 && b.x < E.LANE_X && !b.cap) { b.vy = -1500 - rng() * 300; b.vx = (262 - b.x) * 2; }
    }
    g.update(dt);
    for (const e of g.events) { c[e.t] = (c[e.t] || 0) + 1; }
    g.events.length = 0;
    maxBalls = Math.max(maxBalls, g.balls.length); maxLevel = Math.max(maxLevel, g.level);
    let st = false;
    for (const b of g.balls) { if (!isFinite(b.x + b.y + b.vx + b.vy)) nan++; if (g.state === 'play' && !b.cap && Math.hypot(b.vx, b.vy) < 6 && b.x < E.LANE_X) st = true; }
    if (st) { stuck += dt; stuckMax = Math.max(stuckMax, stuck); } else stuck = 0;
    if (nan) break;
  }
  const ok = !nan && stuckMax < 8;
  tot.multi += c.multiball || 0; tot.lv += maxLevel >= 2 ? 1 : 0; tot.rock += c.rock || 0;
  if (!ok) bad++;
  console.log(`semente ${seed}: ${g.state}, pontos ${g.score}, bolas máx ${maxBalls}, nível máx ${maxLevel}, parada máx ${stuckMax.toFixed(1)}s, multibola ${c.multiball || 0}, jackpot ${c.jackpot || 0}, asteroide ${c.rock || 0}, nível-up ${c.level || 0}, armada ${c.armed || 0}, erro de conta ${nan} ${ok ? '' : '  <-- PROBLEMA'}`);
}
if (!tot.multi || tot.lv < 6 || !tot.rock) { bad++; console.log('FALTOU: multibola, nível ou asteroide nunca aconteceu', tot); }
console.log(bad ? `\nPROBLEMAS em ${bad}` : '\nTUDO CERTO (multibola, níveis e asteroide funcionam).');
process.exit(bad ? 1 : 0);
