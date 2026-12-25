// Teste do motor sem tela: um robô joga várias partidas e conferimos se nada quebra.
// Uso: node pinball/teste.js
const E = require('./engine.js');

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function playGame(seed, skill) {
  const rng = mulberry(seed);
  const g = E.create({ rng });
  g.start();
  const st = { frames: 0, maxSpeed: 0, nan: 0, outOfBounds: 0, stuckMax: 0, launches: 0, reachedTop: 0, counts: {}, minY: 1e9 };
  let stuck = 0;
  const dt = 1 / 60;
  while (g.state !== 'over' && st.frames < 60 * 60 * 20) {
    st.frames++;
    // robô "humano": aperta quando uma bola chega perto, segura um instante, solta e espera um pouco
    g.input.plunger = false; g.input.left = g.input.right = false;
    if (g.state === 'ready') g.input.plunger = g.stateT < 0.9 + rng() * 0.2 + (st.frames % 3) * 0.1;
    if (g.state === 'play') {
      const lane = g.balls.find(b => b.x > E.LANE_X && Math.hypot(b.vx, b.vy) < 60);
      if (lane) g.input.plunger = g.pull < 1 && rng() < 0.97;
      const [L, Rr] = g.T.flippers;
      [[0, L], [1, Rr]].forEach(([i, f]) => {
        const hit = g.balls.some(b => (i === 0 ? b.x < 262 : b.x >= 262) && b.y > 790 && Math.hypot(b.x - f.px, b.y - f.py) < f.L + 45 && b.vy > 0);
        if (g.time > (st['cd' + i] || 0) && hit && rng() < skill * 0.5) { st['hold' + i] = g.time + 0.15 + rng() * 0.15; st['cd' + i] = st['hold' + i] + 0.2; }
        if (g.time < (st['hold' + i] || 0)) { if (i === 0) g.input.left = true; else g.input.right = true; }
      });
      if (rng() < 0.004) g.input.left = g.input.right = true; // aperta à toa de vez em quando
    }
    g.update(dt);
    for (const e of g.events) st.counts[e.t] = (st.counts[e.t] || 0) + 1;
    g.events.length = 0;
    st.maxBalls = Math.max(st.maxBalls || 0, g.balls.length);
    st.maxLevel = Math.max(st.maxLevel || 1, g.level);
    let anyStuck = false;
    for (const b of g.balls) {
      const sp = Math.hypot(b.vx, b.vy);
      if (!isFinite(b.x) || !isFinite(b.y) || !isFinite(sp)) { st.nan++; break; }
      st.maxSpeed = Math.max(st.maxSpeed, sp);
      if (b.x < 0 || b.x > E.W || b.y < -20 || b.y > 1100) { st.outOfBounds++; if (st.outOfBounds === 1) st.firstOut = `${g.state} t=${g.time.toFixed(1)} x=${b.x.toFixed(0)} y=${b.y.toFixed(0)}`; }
      if (g.state === 'play' && !b.cap && !b.ramp && sp < 6 && b.x < E.LANE_X) anyStuck = true;
      st.minY = Math.min(st.minY, b.y);
    }
    if (st.nan) break;
    if (anyStuck) { stuck += dt; st.stuckMax = Math.max(st.stuckMax, stuck); } else stuck = 0;
  }
  st.score = g.score; st.state = g.state; st.seconds = (st.frames / 60) | 0;
  return st;
}

let bad = 0;
const rows = [];
for (let seed = 1; seed <= 12; seed++) {
  const st = playGame(seed, 0.55 + (seed % 4) * 0.12);
  rows.push(st);
  if (st.nan || st.outOfBounds || st.stuckMax > 8) bad++;
  console.log(`partida ${seed}: ${st.state}, ${st.seconds}s, pontos ${st.score}, vel.máx ${st.maxSpeed | 0}, fora da mesa ${st.outOfBounds}, parada máx ${st.stuckMax.toFixed(1)}s, bolas máx ${st.maxBalls}, nível máx ${st.maxLevel}, topo y=${st.minY | 0}${st.firstOut ? ' FORA: ' + st.firstOut : ''}`,
    JSON.stringify(st.counts));
}
console.log(bad ? `\nPROBLEMAS em ${bad} partida(s)` : '\nTUDO CERTO: nenhuma partida travou, saiu da mesa ou deu erro de conta.');
process.exit(bad ? 1 : 0);
