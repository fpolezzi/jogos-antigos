/* Testes do Come-Come: node pacman/teste.js */
'use strict';
const E = require('./engine.js');
const { bot } = require('./robo.js');
let fails = 0, oks = 0;
const ok = (c, msg) => { if (c) oks++; else { fails++; console.log('FALHOU:', msg); } };
const DT = 1 / 60;
function step(g, n, botOpts) { for (let i = 0; i < n; i++) { if (g.state === 'play' && botOpts) g.press(bot(g, botOpts)); g.update(DT); g.events.length = 0; } }
function toPlay(g) { while (g.state === 'ready') g.update(DT); }

// 1) labirinto
{ const M = E.MAZE; ok(M.length === 31 && M.every(r => r.length === 28), 'tamanho 28x31'); ok(M.every(r => r === r.split('').reverse().join('')), 'labirinto simétrico'); }

// 2) robô limpa fases sem fantasmas
for (const L of [1, 2, 3, 5]) {
  const g = E.create({ noGhosts: true }); g.start(); g.setLevel(L); toPlay(g);
  let n = 0; while (g.state === 'play' && n < 60 * 240) { g.press(bot(g, { brave: true })); g.update(DT); g.events.length = 0; n++; }
  ok(g.state === 'clear', 'robô limpa fase ' + L + ' (estado ' + g.state + ', faltam ' + g.dotsLeft + ')');
  console.log('  fase', L, 'limpa em', (n / 60).toFixed(0), 's, pontos', g.score);
}

// 3) modos de perseguir/espalhar (fase 1: 7s espalhar, 20s perseguir, 7s espalhar...)
{ const g = E.create({ noGhosts: true }); g.start(); toPlay(g); g.pac.want = -1; g.pac.dir = -1;
  const at = (s) => { while (g.t < s0 + s) g.update(DT); return g.mode; }; const s0 = g.t;
  ok(at(6.8) === 's', 'espalhar até 7s'); ok(at(7.3) === 'c', 'perseguir após 7s'); ok(at(26.8) === 'c', 'perseguir até 27s'); ok(at(27.3) === 's', 'espalhar de novo após 27s'); }

// 4) alvos dos fantasmas
{ const g = E.create({ noGhosts: true }); g.start(); toPlay(g); g.mode = 'c';
  g.pac.x = 10.5; g.pac.y = 23.5; g.pac.dir = 3;   // olhando para a direita
  g.ghosts[0].x = 20.5; g.ghosts[0].y = 5.5;
  ok(JSON.stringify(g.ghostTarget(g.ghosts[0])) === '[10,23]', 'vermelho mira no jogador');
  ok(JSON.stringify(g.ghostTarget(g.ghosts[1])) === '[14,23]', 'rosa mira 4 tiles à frente');
  ok(JSON.stringify(g.ghostTarget(g.ghosts[2])) === '[4,41]' || JSON.stringify(g.ghostTarget(g.ghosts[2])) === '[4,41]', 'azul: vetor dobrado a partir do vermelho (got ' + JSON.stringify(g.ghostTarget(g.ghosts[2])) + ')');
  g.ghosts[3].x = 12.5; g.ghosts[3].y = 23.5; ok(JSON.stringify(g.ghostTarget(g.ghosts[3])) === '[0,31]', 'laranja perto foge para o canto');
  g.ghosts[3].x = 1.5; g.ghosts[3].y = 5.5; ok(JSON.stringify(g.ghostTarget(g.ghosts[3])) === '[10,23]', 'laranja longe persegue');
  g.mode = 's'; ok(JSON.stringify(g.ghostTarget(g.ghosts[1])) === '[2,-3]', 'espalhar: rosa vai ao seu canto'); }

// 5) pílula de poder, fantasma assustado, sequência 200/400/800/1600, olhos voltam para a casa
{ const g = E.create({ seed: 7 }); g.start(); toPlay(g);
  g.pac.x = 1.5; g.pac.y = 3.5; g.pac.dir = 2; g.pac.want = 2;       // vai comer a pílula (1,3)
  g.pac.y = 2.5; g.grid[3][1] = 'o';
  step(g, 20);
  ok(g.frT > 0, 'pílula assusta os fantasmas'); ok(g.ghosts[0].fr, 'vermelho assustado');
  const before = g.score; const scoreSeq = [];
  for (let k = 0; k < 4; k++) { const gh = g.ghosts[k]; gh.st = 'out'; gh.fr = true; gh.x = g.pac.x; gh.y = g.pac.y; g.freezeT = 0; g.update(DT); scoreSeq.push(g.score); g.events.length = 0; }
  const d = scoreSeq.map((s, i) => s - (i ? scoreSeq[i - 1] : before));
  ok(d.join() === '200,400,800,1600' || d.join().indexOf('200,400,800,1600') >= 0, 'sequência 200/400/800/1600: ' + d.join());
  g.freezeT = 0; for (let i = 0; i < 60 * 12; i++) { g.pac.want = -1; g.pac.dir = -1; g.pac.x = 1.5; g.pac.y = 29.5; g.update(DT); g.events.length = 0; }
  ok(g.ghosts.every(gh => gh.st !== 'eaten' && gh.st !== 'enter'), 'olhos voltaram para a casa e reviveram (' + g.ghosts.map(x => x.st).join() + ')'); }

// 6) toque num fantasma normal tira uma vida; 3 vidas -> fim
{ const g = E.create({ seed: 3 }); g.start(); toPlay(g); step(g, 5);
  const gh = g.ghosts[0]; gh.x = g.pac.x; gh.y = g.pac.y; gh.fr = false; g.update(DT);
  ok(g.state === 'dying', 'morreu ao encostar'); let n = 0; while (g.state === 'dying' && n++ < 400) g.update(DT);
  ok(g.lives === 2 && g.state === 'ready', 'perdeu 1 vida e voltou para a posição inicial'); ok(g.ghosts[0].st === 'out' && g.ghosts[1].st === 'house', 'fantasmas voltaram à posição inicial');
  for (let life = 0; life < 2; life++) { toPlay(g); const h = g.ghosts[0]; h.x = g.pac.x; h.y = g.pac.y; h.fr = false; g.update(DT); n = 0; while (g.state === 'dying' && n++ < 400) g.update(DT); }
  ok(g.state === 'over' && g.lives === 0, 'fim de jogo após 3 mortes'); }

// 7) túnel
{ const g = E.create({ noGhosts: true }); g.start(); toPlay(g); g.pac.x = 3.5; g.pac.y = 14.5; g.pac.dir = 1; g.pac.want = 1; let sawRight = false;
  for (let i = 0; i < 60 * 2; i++) { g.update(DT); if (g.pac.x > 20) sawRight = true; }
  ok(sawRight, 'túnel leva para o outro lado (x=' + g.pac.x.toFixed(1) + ')'); }

// 8) fruta com 70 bolinhas e pontos
{ const g = E.create({ noGhosts: true }); g.start(); toPlay(g); let seen = null, n = 0;
  while (n++ < 60 * 90 && g.state === 'play') { g.press(bot(g, { brave: true })); g.update(DT); if (g.fruit) { seen = g.fruit; break; } }
  ok(seen && g.dotsEaten >= 70 && seen.pts === 100, 'fruta aparece com 70 bolinhas (cereja 100)'); }

// 9) vida extra com 10 mil
{ const g = E.create({ noGhosts: true }); g.start(); toPlay(g); g.score = 9990; g.pac.x = 1.5; g.pac.y = 1.5; g.pac.dir = 3; g.pac.want = 3; step(g, 30); ok(g.lives === 4, 'vida extra aos 10.000 (vidas=' + g.lives + ')'); }

// 10) saída da casa por contagem de bolinhas e por tempo parado
{ const g = E.create({ seed: 5 }); g.start(); toPlay(g); g.pac.want = -1; g.pac.dir = -1;
  step(g, 60 * 4.3); ok(g.ghosts[1].st !== 'house', 'rosa sai por tempo parado (4s)'); }
{ const g = E.create({ noGhosts: true }); g.start(); toPlay(g);
  let n = 0; while (n++ < 60 * 60 && g.ghosts[2].st === 'house') { g.press(bot(g, { brave: true })); g.update(DT); }
  ok(g.dotsEaten >= 25 && g.ghosts[2].st !== 'house', 'azul sai depois de ~30 bolinhas (comeu ' + g.dotsEaten + ')'); }

// 11) partidas aleatórias: sem NaN, ninguém atravessa parede
for (let s = 1; s <= 8; s++) {
  const g = E.create({ seed: s * 11 }); g.start(); g.setLevel(1 + (s % 4) * 2); const rnd = (() => { let a = s; return () => (a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; })();
  let bad = '', n = 0;
  while (n++ < 60 * 90 && g.state !== 'over' && !bad) {
    if (g.state === 'play' && n % 25 === 0) g.press(Math.floor(rnd() * 4));
    if (g.state === 'play' && rnd() < 0.002) g.press(bot(g));
    g.update(DT); g.events.length = 0;
    const objs = [g.pac, ...g.ghosts];
    for (const o of objs) { if (!isFinite(o.x) || !isFinite(o.y)) bad = 'NaN'; else { const tx = Math.floor(o.x), ty = Math.floor(o.y); const ch = g.tileAt(tx, ty); if (ch === '#' ) bad = 'parede em ' + tx + ',' + ty + ' ' + (o.name || 'pac') + ' ' + o.st; } }
    if (g.state === 'dying' || g.state === 'ready') { /* ok */ }
  }
  ok(!bad, 'partida aleatória ' + s + ': ' + bad);
}

// 12) robô com fantasmas: sobrevive um tempo e come bastante (prova de que dá para jogar)
{ const g = E.create({ seed: 21 }); g.start(); let n = 0; while (n++ < 60 * 120 && g.state !== 'over') { if (g.state === 'play') g.press(bot(g)); g.update(DT); g.events.length = 0; if (g.state === 'clear') break; }
  console.log('  robô com fantasmas: pontos', g.score, 'fase', g.level, 'vidas', g.lives, 'estado', g.state); ok(g.score > 500, 'robô come bolinhas com fantasmas na tela'); }

console.log(fails ? ('\n' + fails + ' falhas, ' + oks + ' ok') : '\nTUDO CERTO. (' + oks + ' verificações)');
process.exit(fails ? 1 : 0);
