/* Frogger — motor de regras (sem tela, sem som), escrito do zero.
 * Regras do arcade (Konami, 1981) conferidas em reimplementações abertas:
 * 13 fileiras (casinhas, 5 do rio, margem, 5 da estrada, saída), 5 casinhas por fase,
 * +10 por avanço novo, +50 por casinha, +10 × segundos que sobraram, +1000 por fase,
 * +200 mosca / sapa, vida extra a cada 20.000, tartarugas que mergulham, jacaré (fase 2+),
 * cobras e jacaré na casinha (fase 3+), mais rápido a cada fase.
 * Tudo é função do tempo (g.t): as posições dos carros e troncos são calculadas, não guardadas. */
(function (root) {
  'use strict';

  const COLS = 14, ROWS = 13;
  const HOP = 0.11;                       // duração do pulo (s)
  const TIME = 30;                        // segundos para cada sapo (como no arcade)
  const BAYS = [1.5, 4.25, 7, 9.75, 12.5];// centro das 5 casinhas (em colunas)
  const BAY_W = 0.72;                     // tolerância para entrar na casinha
  const START_X = 7;
  const mod = (a, n) => ((a % n) + n) % n;
  const tri = (u) => (u < 0.5 ? 2 * u : 2 - 2 * u);

  // fileiras: 0 casinhas · 1..5 rio · 6 margem · 7..11 estrada · 12 saída
  const isRiver = (r) => r >= 1 && r <= 5;
  const isRoad = (r) => r >= 7 && r <= 11;

  function makeLanes(level) {
    const k = Math.min(level - 1, 8);
    const ml = Math.min(1 + 0.1 * (level - 1), 2.2), rv = 1 + 0.6 * (ml - 1);
    const road = 1 - 0.035 * k, rsp = 1 + 0.04 * k;
    const L = [];
    const add = (o) => { o.n = Math.ceil(20 / o.spacing); o.loop = o.n * o.spacing; L[o.row] = o; };
    // estrada (de baixo para cima): amarelos ←, tratores →, roxos ←, corrida → (rápido), caminhões ←
    add({ row: 11, kind: 'yellow',    dir: -1, v: 1.8 * ml, w: 1, spacing: 5 * road,   off: 1 });
    add({ row: 10, kind: 'bulldozer', dir: 1,  v: 1.3 * ml, w: 1, spacing: 6 * road,   off: 2 });
    add({ row: 9,  kind: 'purple',    dir: -1, v: 2.3 * ml, w: 1, spacing: 5.5 * road, off: 0.5 });
    add({ row: 8,  kind: 'race',      dir: 1,  v: 4.2 * ml, w: 1, spacing: 9 * road,   off: 3 });
    add({ row: 7,  kind: 'truck',     dir: -1, v: 1.6 * ml, w: 2, spacing: 7 * road,   off: 4 });
    // rio (de baixo para cima): tartarugas ← (3), troncos curtos →, troncos longos → (rápido), tartarugas ← (2), troncos médios →
    add({ row: 5, kind: 'turtle', dir: -1, v: 1.5 * rv, w: 3, spacing: 6.5 * rsp, off: 0,   dive: true });
    add({ row: 4, kind: 'log',    dir: 1,  v: 1.4 * rv, w: 3, spacing: 7 * rsp,   off: 2 });
    add({ row: 3, kind: 'log',    dir: 1,  v: 2.5 * rv, w: 6, spacing: 10 * rsp,  off: 1 });
    add({ row: 2, kind: 'turtle', dir: -1, v: 1.9 * rv, w: 2, spacing: 5.2 * rsp, off: 3,   dive: true });
    add({ row: 1, kind: 'log',    dir: 1,  v: 1.6 * rv, w: 4, spacing: 8 * rsp,   off: 0 });
    if (level >= 2) L[1].croc = 0;            // um dos troncos de cima vira jacaré
    return L;
  }
  const objX = (lane, i, t) => mod(lane.off + lane.dir * lane.v * t + i * lane.spacing, lane.loop) - lane.w;

  // estado do mergulho de um grupo de tartarugas: u (em cima), s (afundando), d (embaixo), r (subindo)
  function diveState(lane, i, t, level) {
    const P = 8.5, down = Math.min(1.4 + 0.15 * (level - 1), 2.4);
    const ph = mod(t + i * 1.7 + lane.row * 0.9, P), upEnd = P - 0.7 - down - 0.7;
    if (ph < upEnd) return 'u';
    if (ph < upEnd + 0.7) return 's';
    if (ph < upEnd + 0.7 + down) return 'd';
    return 'r';
  }

  function create(opts) {
    opts = opts || {};
    const rng = opts.rng || Math.random;
    const g = {
      COLS, ROWS, BAYS, HOP, TIME, START_X,
      t: 0, state: 'attract', stateT: 0, score: 0, lives: 3, level: 1, timer: TIME,
      high: opts.high || 0, newRecord: false, events: [], msg: '', msgT: 0,
      frog: null, queue: null, lanes: makeLanes(1), bays: [], carryLady: false,
      fly: null, flyAt: 0, hcroc: null, crocAt: 0, lady: null, ladyAt: 0, nextLife: 20000
    };
    const emit = (t, o) => { const e = o || {}; e.t = t; g.events.push(e); };
    const say = (m, d) => { g.msg = m; g.msgT = d || 2; };
    const newBays = () => BAYS.map(() => ({ filled: false }));

    function addScore(n, x, row) {
      g.score += n; emit('score', { n, x, row });
      while (g.score >= g.nextLife) { g.nextLife += 20000; g.lives++; say('VIDA EXTRA!', 2); emit('life'); }
    }

    function spawnFrog() {
      g.frog = { x: START_X, row: 12, hop: null, face: 'u', best: 12, dead: null };
      g.queue = null; g.timer = TIME; g.carryLady = false; g.frogT = 0;
    }

    g.start = function () {
      g.score = 0; g.lives = 3; g.level = 1; g.nextLife = 20000; g.newRecord = false;
      g.lanes = makeLanes(1); g.bays = newBays(); g.fly = null; g.hcroc = null; g.lady = null;
      g.flyAt = g.t + 4; g.crocAt = g.t + 8; g.ladyAt = g.t + 5;
      spawnFrog(); g.state = 'play'; g.stateT = 0; say('PULE!', 1.5); emit('start');
    };

    // ---------- perigos (tudo calculado a partir do tempo) ----------
    function snakeMedian(t) { return 0.5 + 13 * tri(mod(t * 0.09 + 0.3, 1)); }
    function snakeLog(lane, t) { // posição da cobra sobre o primeiro tronco longo
      const x = objX(lane, 0, t); return { x: x + 0.5 + (lane.w - 1) * tri(mod(t * 0.22, 1)), logX: x };
    }
    /* null = seguro; senão o motivo da morte. Só vale para um sapo PARADO (sem pulo). */
    function hazard(row, x, t) {
      const lv = g.level;
      if (row === 12) return null;
      if (row === 6) return lv >= 3 && Math.abs(x - snakeMedian(t)) < 0.55 ? 'cobra' : null;
      if (isRoad(row)) {
        const ln = g.lanes[row];
        for (let i = 0; i < ln.n; i++) { const cx = objX(ln, i, t); if (x + 0.33 > cx + 0.06 && x - 0.33 < cx + ln.w - 0.06) return 'carro'; }
        return null;
      }
      if (isRiver(row)) {
        const ln = g.lanes[row];
        for (let i = 0; i < ln.n; i++) {
          const cx = objX(ln, i, t);
          if (x < cx - 0.12 || x > cx + ln.w + 0.12) continue;
          if (ln.dive && diveState(ln, i, t, lv) === 'd') return 'afogou';
          if (ln.croc === i && lv >= 2) { const head = ln.dir > 0 ? x > cx + ln.w - 1.1 : x < cx + 1.1; if (head) return 'jacare'; }
          if (row === 3 && lv >= 3 && i === 0) { const s = snakeLog(ln, t); if (Math.abs(x - s.x) < 0.55) return 'cobra'; }
          return null;
        }
        return 'afogou';
      }
      return null;
    }
    // velocidade com que o rio leva o sapo nesta fileira
    const carryV = (row) => (isRiver(row) ? g.lanes[row].dir * g.lanes[row].v : 0);

    // ---------- movimento ----------
    g.press = function (dir) { if (g.state === 'play' || g.state === 'respawn') g.queue = dir; };

    function tryHop(dir) {
      const f = g.frog; let tx = f.x, tr = f.row;
      if (dir === 'u') tr--; else if (dir === 'd') tr++; else if (dir === 'l') tx -= 1; else tx += 1;
      if (tr < 0 || tr > 12 || tx < 0.5 || tx > 13.5) return false;
      f.hop = { t: 0, fx: f.x, fr: f.row, tx, tr }; f.face = dir; emit('hop');
      return true;
    }

    function die(why) {
      if (g.state !== 'play') return;
      g.state = 'dying'; g.stateT = 0; g.frog.dead = why; g.frog.hop = null; g.lives--; g.carryLady = false;
      emit(why === 'carro' ? 'splat' : why === 'tempo' ? 'timeout' : why === 'jacare' || why === 'cobra' || why === 'casinha' ? 'chomp' : 'drown', { why });
    }

    function land() {
      const f = g.frog, h = f.hop; f.hop = null; f.x = h.tx; f.row = h.tr;
      if (f.row < f.best) { f.best = f.row; addScore(10, f.x, f.row); }
      if (f.row === 0) { enterBay(); return; }
      if (f.row === 4 && g.lady && !g.carryLady) tryLady();
    }

    function enterBay() {
      const f = g.frog; let bi = -1;
      for (let i = 0; i < BAYS.length; i++) if (Math.abs(f.x - BAYS[i]) < BAY_W) bi = i;
      if (bi < 0 || g.bays[bi].filled) { die('casinha'); return; }
      if (g.hcroc && g.hcroc.bay === bi) { die('jacare'); return; }
      const secs = Math.max(0, Math.floor(g.timer));
      g.bays[bi].filled = true; f.row = 0; f.x = BAYS[bi];
      addScore(50, f.x, 0); addScore(10 * secs, f.x, 0);
      emit('home', { bay: bi, secs });
      if (g.fly && g.fly.bay === bi) { addScore(200, f.x, 0); emit('fly'); g.fly = null; }
      if (g.carryLady) { addScore(200, f.x, 0); emit('lady'); g.carryLady = false; }
      if (g.bays.every(b => b.filled)) {
        addScore(1000, 7, 0); g.state = 'levelup'; g.stateT = 0; emit('level', { level: g.level + 1 }); say('FASE ' + (g.level + 1) + '!', 2.4);
      } else { g.state = 'respawn'; g.stateT = 0; }
    }

    function tryLady() {
      const ln = g.lanes[4], i = g.lady.i, x = objX(ln, i, g.t) + g.lady.rel;
      if (Math.abs(g.frog.x - x) < 0.75) { g.carryLady = true; g.lady = null; g.ladyAt = g.t + 12; emit('ladyPick'); say('SAPA RESGATADA! LEVE PARA CASA', 2.2); }
    }

    // ---------- atualização ----------
    g.update = function (dt) {
      if (dt > 0.05) dt = 0.05;
      g.t += dt; g.stateT += dt; if (g.msgT > 0) g.msgT -= dt;
      if (g.state === 'attract' || g.state === 'over') return;
      const lv = g.level;
      // mosca, jacaré da casinha e sapa (aparecem de vez em quando)
      if (g.state === 'play' || g.state === 'respawn') {
        if (g.fly && g.t > g.fly.until) g.fly = null;
        if (!g.fly && g.t > g.flyAt) {
          const free = g.bays.map((b, i) => i).filter(i => !g.bays[i].filled && !(g.hcroc && g.hcroc.bay === i));
          if (free.length) { g.fly = { bay: free[(rng() * free.length) | 0], until: g.t + 4.5 }; }
          g.flyAt = g.t + 7 + rng() * 6;
        }
        if (g.hcroc && g.t > g.hcroc.until) g.hcroc = null;
        if (lv >= 3 && !g.hcroc && g.t > g.crocAt) {
          const free = g.bays.map((b, i) => i).filter(i => !g.bays[i].filled && !(g.fly && g.fly.bay === i));
          if (free.length) { g.hcroc = { bay: free[(rng() * free.length) | 0], until: g.t + 3.2 }; }
          g.crocAt = g.t + 9 + rng() * 6;
        }
        if (lv >= 2 && !g.lady && !g.carryLady && g.t > g.ladyAt) { g.lady = { i: (rng() * g.lanes[4].n) | 0, rel: 0.5 + rng() * 1.5 }; }
      }
      if (g.state === 'dying') { if (g.stateT > 1.15) { if (g.lives <= 0) endGame(); else { spawnFrog(); g.state = 'play'; g.stateT = 0; } } return; }
      if (g.state === 'respawn') { if (g.stateT > 0.5) { spawnFrog(); g.state = 'play'; g.stateT = 0; } return; }
      if (g.state === 'levelup') {
        if (g.stateT > 2.4) { g.level++; g.lanes = makeLanes(g.level); g.bays = newBays(); g.fly = null; g.hcroc = null; g.lady = null; spawnFrog(); g.state = 'play'; g.stateT = 0; }
        return;
      }
      // --- jogando ---
      const f = g.frog; g.frogT += dt;
      g.timer -= dt;
      if (g.timer <= 0) { die('tempo'); return; }
      if (g.timer < 6 && Math.floor(g.timer + dt) !== Math.floor(g.timer)) emit('tick');
      if (f.hop) {
        f.hop.t += dt;
        if (f.hop.t >= HOP) { land(); if (g.state !== 'play') return; }
      }
      if (!f.hop && g.queue) { const d = g.queue; g.queue = null; tryHop(d); }
      // sapo parado: o rio leva, a estrada mata
      if (!f.hop) {
        if (isRiver(f.row)) { f.x += carryV(f.row) * dt; if (f.x < 0 || f.x > COLS) { die('afogou'); return; } }
        const why = hazard(f.row, f.x, g.t); if (why) { die(why); return; }
        if (f.row === 4 && g.lady && !g.carryLady) tryLady();
      } else if (isRoad(f.hop.tr) || isRoad(f.hop.fr)) {         // carro pega o sapo mesmo no ar
        const r = f.hop.t / HOP < 0.5 ? f.hop.fr : f.hop.tr;
        if (isRoad(r)) { const why = hazard(r, f.hop.fx + (f.hop.tx - f.hop.fx) * (f.hop.t / HOP), g.t); if (why) die(why); }
      }
    };

    function endGame() {
      g.state = 'over'; g.stateT = 0;
      if (g.score > g.high) { g.high = g.score; g.newRecord = true; }
      emit('over');
    }

    // para o robô de teste: o que acontece se eu fizer "act" daqui a pouco?
    g.sim = function (row, x, t, act) {
      let nr = row, nx = x, nt = t + HOP;
      if (act === 'u') nr--; else if (act === 'd') nr++; else if (act === 'l') nx -= 1; else if (act === 'r') nx += 1;
      if (nr < 0 || nr > 12 || nx < 0.5 || nx > 13.5) return null;
      if (act === 'w') { nx = x + carryV(row) * HOP; if (nx < 0.3 || nx > 13.7) return null; }
      if (nr === 0) { for (let i = 0; i < BAYS.length; i++) if (Math.abs(nx - BAYS[i]) < BAY_W && !g.bays[i].filled && !(g.hcroc && g.hcroc.bay === i)) return { row: 0, x: BAYS[i], t: nt }; return null; }
      // arrisca no tempo de chegada e um instante depois (para não ser atropelado logo em seguida)
      if (hazard(nr, nx, nt) || hazard(nr, nx + carryV(nr) * 0.1, nt + 0.1)) return null;
      return { row: nr, x: nx, t: nt };
    };
    g.hazard = hazard; g.objX = objX; g.diveState = (ln, i, t) => diveState(ln, i, t, g.level);
    g.snakeMedian = snakeMedian; g.snakeLog = () => snakeLog(g.lanes[3], g.t);
    return g;
  }

  const api = { create, makeLanes, objX, diveState, isRiver, isRoad, COLS, ROWS, HOP, TIME, BAYS, START_X };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FrogEngine = api;
})(typeof self !== 'undefined' ? self : this);
