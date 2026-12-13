// Testes do motor do Agente no Prédio (Elevator Action). Uso: node elevator/teste.js
const E = require('./engine.js');
const { bot, mulberry } = require('./robo.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FALHOU: ' + m); } else console.log('  ok: ' + m); };
const DT = 1 / 60;
const step = (g, n) => { for (let i = 0; i < n; i++) { g.update(DT); g.events.length = 0; } };

function runBot(level, maxSec) {
  const g = E.create({ rng: mulberry(level * 7 + 1), peaceful: true }); g.start(); if (level > 1) g.setLevel(level);
  let t = 0; while (t < maxSec && g.state === 'play' || g.state === 'dying') { bot(g); g.update(DT); g.events.length = 0; t += DT; if (g.state === 'clear') break; if (g.state === 'over') break; }
  return { state: g.state, t: Math.round(t), docs: g.docs + '/' + g.totalDocs, y: g.p.y.toFixed(2), x: g.p.x | 0, lives: g.lives, N: g.N };
}
console.log('--- robô cumpre o prédio sem guardas ---');
for (const lv of [1, 2, 3, 4, 5]) { const r = runBot(lv, 400); ok(r.state === 'clear', `prédio ${lv} (${r.N} andares): ${r.state} em ${r.t}s, docs ${r.docs}, vidas ${r.lives}` + (r.state !== 'clear' ? ` parou em x=${r.x} y=${r.y}` : '')); }

// ---------- regras ----------
console.log('--- regras ---');
{ // esmagado pelo elevador (nível 1: poço vai até o térreo)
  const g = E.create({ rng: mulberry(3), peaceful: true }); g.start(); g.p.inv = 0; g.p.x = g.shafts[0].cx; g.p.y = 0; g.p.air = false; g.p.car = null; g.cars[0].y = 1.6; g.cars[0].target = 0; step(g, 95);
  ok(g.state === 'dying' && g.p.why === 'esmagado', 'elevador descendo esmaga quem está embaixo (' + g.state + ',' + g.p.why + ')'); }
{ const g = E.create({ rng: mulberry(3), peaceful: true }); g.start(); g.p.inv = 0; g.p.x = g.shafts[0].cx; g.p.y = 5; g.p.car = null; g.cars[0].y = 0; g.cars[1].y = 0; step(g, 90);
  ok(g.state === 'dying' && g.p.why === 'queda', 'cair mais de 2 andares no poço mata (' + g.p.why + ')'); }
{ const g = E.create({ rng: mulberry(3), peaceful: true }); g.start(); g.p.inv = 0; g.p.x = g.shafts[0].cx; g.p.y = 5; g.p.car = null; g.cars[0].y = 4; g.cars[1].y = 0; step(g, 60);
  ok(g.state === 'play' && g.p.car && g.p.car.off === 1, 'cair em cima do teto do elevador pousa nele'); }
{ // agachar: bala do guarda passa por cima
  for (const duck of [true, false]) {
    const g = E.create({ rng: mulberry(5) }); g.start(); g.p.inv = 0; g.spawnT = 999; g.p.x = 80; g.p.y = 3; g.p.car = null; g.p.air = false; g.input.d = duck ? 1 : 0;
    g.guards.push({ id: 99, x: 200, y: 3, dir: -1, mode: 'patrol', t: 0, cd: 0, door: null, down: 0, dead: false, aim: 0, hunt: 99, car: -1 }); step(g, 100);
    ok(duck ? g.state === 'play' : g.state === 'dying', duck ? 'agachado: a bala passa por cima' : 'em pé: o guarda acerta'); }
}
{ // guarda de costas não vê
  const g = E.create({ rng: mulberry(5) }); g.start(); g.p.inv = 0; g.spawnT = 999; g.p.x = 80; g.p.y = 3; g.p.car = null;
  g.guards.push({ id: 99, x: 200, y: 3, dir: 1, mode: 'patrol', t: 0, cd: 0, door: null, down: 0, dead: false, aim: 0, hunt: 99, car: -1 }); step(g, 40);
  ok(g.state === 'play' && g.bullets.filter(b => b.own === 'g').length === 0, 'guarda de costas não atira'); }
{ // dentro da sala vermelha: bala não pega
  const g = E.create({ rng: mulberry(5) }); g.start(); g.p.inv = 0; g.spawnT = 999; const d = g.doors.find(q => q.kind === 'red'); g.p.x = d.x; g.p.y = d.f; g.p.car = null; g.p.air = false; g.press('u'); step(g, 5);
  g.guards.push({ id: 99, x: d.x + 120, y: d.f, dir: -1, mode: 'patrol', t: 0, cd: 0, door: null, down: 0, dead: false, aim: 0, hunt: 99, car: -1 }); step(g, 60);
  ok(g.p.room >= 0 && g.state === 'play' && d.done && g.score >= 500, 'sala vermelha: pega o documento (+500) e fica protegida'); }
{ // lâmpada: tiro no alto derruba, mata o guarda embaixo (+300), só aquela seção escurece
  const g = E.create({ rng: mulberry(5) }); g.start(); g.spawnT = 999; g.p.inv = 0; const sec = g.secs[1], cx = (sec.a + sec.b) / 2;
  g.guards.push({ id: 99, x: cx, y: 3, dir: 1, mode: 'turn', t: 99, cd: 99, door: null, down: 0, dead: false, aim: 0, hunt: 99, car: -1 });
  g.bullets.push({ x: cx - 30, y: 3.93, vx: 350, own: 'p', f: 3 }); const s0 = g.score; step(g, 60);
  ok(!g.lamps[3][1].alive && g.lamps[3][0].alive && g.darkAt(3, cx) && !g.darkAt(3, g.secs[0].a + 20), 'tiro no alto derruba a lâmpada e escurece só aquela seção');
  ok(g.score - s0 === 300, 'lâmpada que cai em cima de guarda vale 300 (' + (g.score - s0) + ')'); }
{ // tiro na altura normal NÃO derruba lâmpada
  const g = E.create({ rng: mulberry(5) }); g.start(); g.spawnT = 999; const sec = g.secs[1], cx = (sec.a + sec.b) / 2; g.bullets.push({ x: cx - 30, y: 3.55, vx: 350, own: 'p', f: 3 }); step(g, 40);
  ok(g.lamps[3][1].alive, 'tiro em pé não derruba lâmpada'); }
{ // pular na cabeça
  const g = E.create({ rng: mulberry(5) }); g.start(); g.spawnT = 999; g.p.inv = 0; g.p.x = 100; g.p.y = 3.7; g.p.vy = -1; g.p.air = true; g.p.fallFrom = 4; g.p.car = null; const s0 = g.score;
  g.guards.push({ id: 99, x: 100, y: 3, dir: 1, mode: 'patrol', t: 0, cd: 99, door: null, down: 0, dead: false, aim: 0, hunt: 99, car: -1 }); step(g, 3);
  ok(g.guards[0].down > 2 && g.score - s0 === 50, 'pular na cabeça derruba o guarda (+50)'); }
{ // sair sem documentos não conta
  const g = E.create({ rng: mulberry(5), peaceful: true }); g.start(); g.setLevel(1); g.p.y = 0; g.p.x = 40; g.p.car = null; g.p.air = false; g.input.l = 1; step(g, 60);
  ok(g.state === 'play' && g.p.x >= E.WL + 13, 'saída fechada enquanto faltam documentos'); }
{ // 3 vidas → fim de jogo
  const g = E.create({ rng: mulberry(5), peaceful: true }); g.start(); for (let i = 0; i < 3; i++) { g.p.inv = 0; g.die('teste'); step(g, 120); }
  ok(g.state === 'over' && g.lives === 0, 'perder as 3 vidas termina o jogo'); }

// ---------- aleatório com guardas ----------
console.log('--- jogadas aleatórias com guardas (não pode quebrar) ---');
for (let s = 1; s <= 8; s++) {
  const lv = 1 + (s % 6), g = E.create({ rng: mulberry(s) }); g.start(); if (lv > 1) g.setLevel(lv); const r = mulberry(s + 100); let nan = 0, out = 0;
  for (let i = 0; i < 60 * 150 && g.state !== 'over'; i++) {
    if (i % 20 === 0) { const I = g.input; I.l = r() < 0.35 ? 1 : 0; I.r = r() < 0.35 ? 1 : 0; I.u = r() < 0.3 ? 1 : 0; I.d = r() < 0.25 ? 1 : 0; if (r() < 0.3) g.press('jump'); if (r() < 0.5) g.press('fire'); if (r() < 0.2) g.press('u'); }
    g.update(DT); g.events.length = 0; const p = g.p;
    if (!isFinite(p.x + p.y + g.score)) { nan++; break; } if (p.x < 0 || p.x > 560 || p.y < -0.01 || p.y > g.N + 1) out++;
    g.guards.forEach(q => { if (!isFinite(q.x + q.y)) nan++; });
  }
  ok(!nan && !out, `aleatório ${s} (prédio ${lv}): ${g.state}, pontos ${g.score}, vidas ${g.lives}` + (nan ? ' NaN' : '') + (out ? ' fora do prédio' : '')); }
console.log(bad ? `\nPROBLEMAS: ${bad}` : '\nTUDO CERTO.'); process.exit(bad ? 1 : 0);
