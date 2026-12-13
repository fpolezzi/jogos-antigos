// Testes do motor do Frogger sem tela. Uso: node frogger/teste.js
const E = require('./engine.js');
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// robô "perfeito": procura no tempo (largura) um caminho seguro até uma casinha, usando o próprio motor
function plan(g) {
  const f = g.frog, acts = ['u', 'l', 'r', 'w', 'd'];
  let layer = [{ row: f.row, x: f.x, t: g.t, first: null }];
  const seen = new Set(); let best = null;
  for (let depth = 0; depth < 70 && layer.length; depth++) {
    const next = [];
    for (const s of layer) {
      for (const a of acts) {
        const r = g.sim(s.row, s.x, s.t, a); if (!r) continue;
        const key = r.row + ':' + Math.round(r.x * 4) + ':' + depth; if (seen.has(key)) continue; seen.add(key);
        const first = s.first || a;
        if (r.row === 0) return first;
        next.push({ row: r.row, x: r.x, t: r.t, first });
        if (!best || r.row < best.row) best = { row: r.row, first };
      }
    }
    layer = next;
    if (layer.length > 4000) layer = layer.slice(0, 4000);
  }
  return best ? best.first : 'w';
}

function play(seed, mode, maxSec, startLevel) {
  const rng = mulberry(seed), g = E.create({ rng }); g.start();
  if (startLevel > 1) { g.level = startLevel; g.lanes = E.makeLanes(startLevel); }
  const c = {}, dt = 1 / 60; let act = null, nextPlan = 0, maxLevel = g.level, deaths = {}, homes = 0, nan = 0;
  for (let fr = 0; fr < 60 * maxSec && g.state !== 'over'; fr++) {
    if (g.state === 'play' && !g.frog.hop) {
      if (mode === 'ideal') { if (g.t >= nextPlan) { act = plan(g); nextPlan = g.t + 0.11; } if (act && act !== 'w') { g.press(act); act = null; } }
      else if (mode === 'random') { if (rng() < 0.12) g.press(['u', 'u', 'l', 'r', 'd'][(rng() * 5) | 0]); }
    }
    g.update(dt);
    for (const e of g.events) { c[e.t] = (c[e.t] || 0) + 1; if (['splat', 'drown', 'chomp', 'timeout'].includes(e.t)) deaths[e.why] = (deaths[e.why] || 0) + 1; if (e.t === 'home') homes++; }
    g.events.length = 0;
    maxLevel = Math.max(maxLevel, g.level);
    if (!isFinite(g.frog.x + g.score + g.timer)) { nan++; break; }
  }
  return { state: g.state, score: g.score, level: maxLevel, homes, deaths, nan, lives: g.lives, secs: (g.t | 0), c };
}

let bad = 0;
console.log('--- robô perfeito (prova que cada fase DÁ para vencer) ---');
for (const lv of [1, 2, 3, 5, 8]) {
  const r = play(lv, 'ideal', 400, lv);
  const ok = !r.nan && r.homes >= 5;
  if (!ok) bad++;
  console.log(`fase ${lv}: ${r.state}, casinhas ${r.homes}, fase máx ${r.level}, vidas ${r.lives}, pontos ${r.score}, mortes ${JSON.stringify(r.deaths)}${ok ? '' : '   <-- PROBLEMA'}`);
}
console.log('--- parado (deve perder por tempo e acabar o jogo) ---');
{ const r = play(1, 'idle', 400, 1); const ok = r.state === 'over' && !r.nan; if (!ok) bad++; console.log(`parado: ${r.state}, mortes ${JSON.stringify(r.deaths)}${ok ? '' : '   <-- PROBLEMA'}`); }
console.log('--- aleatório (não pode quebrar) ---');
for (let s = 1; s <= 8; s++) { const r = play(s, 'random', 400, 1 + (s % 4) * 2); const ok = !r.nan && r.state === 'over'; if (!ok) bad++; console.log(`aleatório ${s}: ${r.state}, casinhas ${r.homes}, pontos ${r.score}, mortes ${JSON.stringify(r.deaths)}${ok ? '' : '   <-- PROBLEMA'}`); }
console.log(bad ? `\nPROBLEMAS: ${bad}` : '\nTUDO CERTO.');
process.exit(bad ? 1 : 0);
