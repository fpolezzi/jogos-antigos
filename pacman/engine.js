/* Come-Come: motor de regras do jogo do "comilão de labirinto" (sem tela, testável em Node).
   Regras baseadas no comportamento clássico de fliperama (alvos dos fantasmas, modos de perseguir/espalhar,
   pílulas de poder, túnel, frutas, mais rápido a cada fase). Tudo escrito do zero.
   Unidades: tiles. Centro do tile (c,r) = (c+0.5, r+0.5). Direções: 0 cima, 1 esquerda, 2 baixo, 3 direita. */
(function (root) {
  'use strict';
  const COLS = 28, ROWS = 31;
  const MAZE = [
    '############################',
    '#............##............#',
    '#.####.#####.##.#####.####.#',
    '#o####.#####.##.#####.####o#',
    '#.####.#####.##.#####.####.#',
    '#..........................#',
    '#.####.##.########.##.####.#',
    '#.####.##.########.##.####.#',
    '#......##....##....##......#',
    '######.#####.##.#####.######',
    '######.#####.##.#####.######',
    '######.##          ##.######',
    '######.## ###--### ##.######',
    '######.## #      # ##.######',
    '      .   #      #   .      ',
    '######.## #      # ##.######',
    '######.## ######## ##.######',
    '######.##          ##.######',
    '######.## ######## ##.######',
    '######.## ######## ##.######',
    '#............##............#',
    '#.####.#####.##.#####.####.#',
    '#.####.#####.##.#####.####.#',
    '#o..##................##..o#',
    '###.##.##.########.##.##.###',
    '###.##.##.########.##.##.###',
    '#......##....##....##......#',
    '#.##########.##.##########.#',
    '#.##########.##.##########.#',
    '#..........................#',
    '############################'
  ];
  const DX = [0, -1, 0, 1], DY = [-1, 0, 1, 0], OPP = [2, 3, 0, 1];
  const FULL = 9.47;                       // tiles por segundo a 100%
  const DOOR_X = 14.0, EXIT_Y = 11.5, HOME_Y = 14.5;
  const FRUITS = [['cereja', 100], ['morango', 300], ['laranja', 500], ['laranja', 500], ['maca', 700], ['maca', 700], ['melao', 1000], ['melao', 1000], ['sino', 2000], ['sino', 2000], ['chave', 3000], ['chave', 3000], ['chave', 5000]];
  const NO_UP = { '12,11': 1, '15,11': 1 };
  const CORNER = [[25, -3], [2, -3], [27, 31], [0, 31]];   // vermelho, rosa, azul, laranja
  const NAMES = ['vermelho', 'rosa', 'azul', 'laranja'];

  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function info(L) {
    const a = L === 1 ? 0 : L <= 4 ? 1 : 2;
    const FR = [6, 5, 4, 3, 2, 5, 2, 2, 1, 5, 2, 1, 1, 3, 1, 1, 0, 1, 0, 0, 0];
    const EL = [20, 30, 40, 40, 40, 50, 50, 50, 60, 60, 60, 80, 80, 80, 100, 100, 100, 100, 120, 120, 120];
    const sched = a === 0 ? [['s', 7], ['c', 20], ['s', 7], ['c', 20], ['s', 5], ['c', 20], ['s', 5], ['c', 1e9]]
      : a === 1 ? [['s', 7], ['c', 20], ['s', 7], ['c', 20], ['s', 5], ['c', 1033], ['s', 1 / 60], ['c', 1e9]]
        : [['s', 5], ['c', 20], ['s', 5], ['c', 20], ['s', 5], ['c', 1037], ['s', 1 / 60], ['c', 1e9]];
    return {
      pac: (L >= 21 ? 0.9 : [0.8, 0.9, 1][a]) * FULL, pacF: [0.9, 0.95, 1][a] * FULL,
      gh: [0.75, 0.85, 0.95][a] * FULL, ghF: [0.5, 0.55, 0.6][a] * FULL, tun: [0.4, 0.45, 0.5][a] * FULL,
      frT: FR[Math.min(L, 21) - 1], elroy: EL[Math.min(L, 21) - 1], sched,
      idle: L >= 5 ? 3 : 4, fruit: FRUITS[Math.min(L, 13) - 1],
      limit: L === 1 ? [0, 0, 30, 60] : L === 2 ? [0, 0, 0, 50] : [0, 0, 0, 0]   // pontos para sair: [vermelho, rosa, azul, laranja]
    };
  }

  function create(opts) {
    opts = opts || {};
    const g = {
      COLS, ROWS, state: 'attract', stateT: 0, t: 0, level: 1, score: 0, high: opts.high || 0, newRecord: false, lives: 3, events: [],
      rnd: mulberry32(opts.seed || 12345), noGhosts: !!opts.noGhosts, extraGiven: false,
      grid: [], dotsLeft: 0, dotsEaten: 0, totalDots: 0, pac: null, ghosts: [], fruit: null, fruitCount: 0,
      frT: 0, chain: 0, freezeT: 0, modeIdx: 0, modeT: 0, mode: 's', globalMode: false, globalCount: 0, idleT: 0, bonusMsg: null, flashT: 0, I: info(1)
    };
    const tileAt = (tx, ty) => {
      if (ty < 0 || ty >= ROWS) return '#';
      if (ty === 14) tx = ((tx % COLS) + COLS) % COLS;
      if (tx < 0 || tx >= COLS) return '#';
      return g.grid[ty][tx];
    };
    g.tileAt = tileAt;
    const walkable = (ch, ghostMode) => ch !== '#' && ch !== 'H' && (ch !== '-' || ghostMode === 'eaten');

    function buildMaze() {
      g.grid = MAZE.map(r => r.split(''));
      for (let r = 13; r <= 15; r++) for (let c = 11; c <= 16; c++) g.grid[r][c] = 'H';
      g.dotsLeft = 0; for (const row of g.grid) for (const ch of row) if (ch === '.' || ch === 'o') g.dotsLeft++;
      g.totalDots = g.dotsLeft; g.dotsEaten = 0;
    }
    function resetActors(fullGhostsInHouse) {
      g.pac = { x: 14.0, y: 23.5, dir: 1, want: 1, pause: 0, mouth: 0, eaten: 0, dead: false, alt: 0 };
      g.ghosts = NAMES.map((n, i) => ({
        id: i, name: n, x: i === 0 ? 13.5 : [0, 14.0, 12.5, 15.5][i], y: i === 0 ? EXIT_Y : HOME_Y, dir: i === 0 ? 1 : 2, st: i === 0 ? 'out' : 'house', fr: false,
        rev: false, ph: 0, phase: 0, bob: i, wasOut: false
      }));
      g.fruit = null; g.frT = 0; g.chain = 0; g.freezeT = 0; g.idleT = 0;
      g.modeIdx = 0; g.modeT = 0; g.mode = g.I.sched[0][0];
    }
    g.setLevel = function (L) {
      g.level = L; g.I = info(L); buildMaze(); g.fruitCount = 0; g.globalMode = false; g.globalCount = 0; resetActors();
      g.state = 'ready'; g.stateT = 0; g.msg = null;
    };
    g.start = function () {
      g.score = 0; g.lives = 3; g.extraGiven = false; g.newRecord = false; g.setLevel(1); g.events.push({ t: 'start' });
    };
    g.press = function (d) { if (g.pac) g.pac.want = d; };

    const ghostOpen = (gh, tx, ty) => walkable(tileAt(tx, ty), gh.st === 'eaten' ? 'eaten' : 'out');
    const inTunnel = (e) => Math.floor(e.y) === 14 && (e.x < 6 || e.x > 22);

    function walk(e, dist, choose) {
      const eps = 1e-7;
      let guard = 0;
      while (dist > eps && guard++ < 12) {
        const cx = Math.floor(e.x) + 0.5, cy = Math.floor(e.y) + 0.5;
        if (Math.abs(e.x - cx) < eps && Math.abs(e.y - cy) < eps) {
          e.x = cx; e.y = cy;
          choose(e, Math.floor(e.x), Math.floor(e.y));
          if (e.dir < 0) return;
        }
        const dx = DX[e.dir], dy = DY[e.dir];
        let target, d;
        if (dx !== 0) { target = dx > 0 ? (e.x < cx - eps ? cx : cx + 1) : (e.x > cx + eps ? cx : cx - 1); d = Math.abs(target - e.x); }
        else { target = dy > 0 ? (e.y < cy - eps ? cy : cy + 1) : (e.y > cy + eps ? cy : cy - 1); d = Math.abs(target - e.y); }
        const step = Math.min(d, dist);
        if (dx !== 0) e.x = step >= d - 1e-12 ? target : e.x + dx * step; else e.y = step >= d - 1e-12 ? target : e.y + dy * step;
        dist -= step;
        if (e.x <= -0.5) e.x += COLS; else if (e.x >= COLS + 0.5) e.x -= COLS;
      }
    }

    function addScore(n) {
      g.score += n;
      if (g.score > g.high) { g.high = g.score; g.newRecord = true; }
      if (!g.extraGiven && g.score >= 10000) { g.extraGiven = true; g.lives++; g.events.push({ t: 'extra' }); }
    }

    function releaseNext(why) {
      for (const i of [1, 2, 3]) { const gh = g.ghosts[i]; if (gh.st === 'house') { gh.st = 'leave'; gh.phase = 0; return true; } }
      return false;
    }
    function onDot() {
      g.idleT = 0;
      if (g.globalMode) {
        g.globalCount++;
        const th = [0, 7, 17, 32];
        for (const i of [1, 2, 3]) if (g.globalCount === th[i] && g.ghosts[i].st === 'house') { g.ghosts[i].st = 'leave'; g.ghosts[i].phase = 0; if (i === 3) g.globalMode = false; }
      } else {
        for (const i of [1, 2, 3]) {
          const gh = g.ghosts[i];
          if (gh.st === 'house') { gh.cnt = (gh.cnt || 0) + 1; if (gh.cnt >= g.I.limit[i]) { gh.st = 'leave'; gh.phase = 0; } break; }
        }
      }
    }

    function pacChoose(e, tx, ty) {
      const ch = g.grid[ty][tx];
      if (ch === '.' || ch === 'o') {
        g.grid[ty][tx] = ' '; g.dotsLeft--; g.dotsEaten++;
        if (ch === 'o') {
          addScore(50); e.pause = 3 / 60; g.events.push({ t: 'pellet' }); startFright();
        } else { addScore(10); e.pause = 1 / 60; e.alt ^= 1; g.events.push({ t: 'dot', alt: e.alt }); }
        onDot();
        if (g.dotsEaten === 70 || g.dotsEaten === 170) g.fruit = { x: DOOR_X, y: 17.5, life: 9.5 + g.rnd() * 0.8, kind: g.I.fruit[0], pts: g.I.fruit[1] };
      }
      const w = e.want;
      if (w >= 0 && walkable(tileAt(tx + DX[w], ty + DY[w]))) e.dir = w;
      else if (e.dir >= 0 && walkable(tileAt(tx + DX[e.dir], ty + DY[e.dir]))) { /* segue reto */ }
      else e.dir = -1;
    }

    function startFright() {
      g.chain = 0;
      for (const gh of g.ghosts) if (gh.st === 'out' || gh.st === 'leave' || gh.st === 'house') { if (g.I.frT > 0) gh.fr = true; if (gh.st === 'out') gh.rev = true; }
      g.frT = g.I.frT;
    }

    function pacTile() { return [Math.floor(g.pac.x), Math.floor(g.pac.y)]; }
    function ghostTarget(gh) {
      const [px, py] = pacTile(), pd = g.pac.dir < 0 ? 1 : g.pac.dir;
      const scatter = g.mode === 's' && !(gh.id === 0 && elroyLevel() > 0);
      if (gh.st === 'eaten') return [13, 11];
      if (scatter) return CORNER[gh.id];
      switch (gh.id) {
        case 0: return [px, py];
        case 1: return pd === 0 ? [px - 4, py - 4] : [px + 4 * DX[pd], py + 4 * DY[pd]];
        case 2: {
          const vx = pd === 0 ? px - 2 : px + 2 * DX[pd], vy = py + 2 * DY[pd], r = g.ghosts[0], rx = Math.floor(r.x), ry = Math.floor(r.y);
          return [2 * vx - rx, 2 * vy - ry];
        }
        default: { const gx = Math.floor(gh.x), gy = Math.floor(gh.y); return ((gx - px) ** 2 + (gy - py) ** 2 > 64) ? [px, py] : CORNER[3]; }
      }
    }
    function elroyLevel() { const r = g.ghosts[0]; if (!g.ghosts.length || r.st === 'house') return 0; return g.dotsLeft <= g.I.elroy / 2 ? 2 : g.dotsLeft <= g.I.elroy ? 1 : 0; }

    function ghostChoose(gh, tx, ty) {
      if (gh.st === 'eaten' && tx >= 13 && tx <= 14 && ty === 11) { gh.st = 'enter'; gh.phase = 0; gh.dir = -1; return; }
      if (gh.rev) { gh.rev = false; const o = OPP[gh.dir]; if (ghostOpen(gh, tx + DX[o], ty + DY[o])) { gh.dir = o; return; } }
      const cand = [];
      for (let d = 0; d < 4; d++) {
        if (d === OPP[gh.dir]) continue;
        if (!ghostOpen(gh, tx + DX[d], ty + DY[d])) continue;
        if (d === 0 && gh.st === 'out' && !gh.fr && NO_UP[tx + ',' + ty]) continue;
        cand.push(d);
      }
      if (!cand.length) { const o = OPP[gh.dir]; if (ghostOpen(gh, tx + DX[o], ty + DY[o])) gh.dir = o; else gh.dir = -1; return; }
      if (gh.fr && gh.st !== 'eaten') { gh.dir = cand[Math.floor(g.rnd() * cand.length)]; return; }
      const [tgx, tgy] = ghostTarget(gh);
      let best = cand[0], bd = 1e18;
      for (const d of cand) { const nx = tx + DX[d], ny = ty + DY[d], dd = (nx - tgx) ** 2 + (ny - tgy) ** 2; if (dd < bd - 1e-9) { bd = dd; best = d; } }
      gh.dir = best;
    }

    function moveGhost(gh, dt) {
      const sp = (gh.st === 'eaten' || gh.st === 'enter') ? 2.0 * FULL : (gh.st === 'house' || gh.st === 'leave') ? 0.45 * FULL : null;
      if (gh.st === 'house') { gh.bob += dt * 7; gh.y = HOME_Y + Math.sin(gh.bob) * 0.28; return; }
      if (gh.st === 'leave') {            // sai da casa em linha reta, fora da grade
        let d = sp * dt;
        if (gh.phase === 0) { const t = DOOR_X, dx = t - gh.x, s = Math.min(Math.abs(dx), d); gh.x += Math.sign(dx) * s; d -= s; if (Math.abs(gh.x - t) < 1e-9) gh.phase = 1; const dy = HOME_Y - gh.y; if (Math.abs(dy) > 1e-3) { const s2 = Math.min(Math.abs(dy), sp * dt); gh.y += Math.sign(dy) * s2; } }
        if (gh.phase === 1 && d > 0) { gh.y = Math.max(EXIT_Y, gh.y - d); if (gh.y <= EXIT_Y + 1e-9) { gh.phase = 2; } }
        else if (gh.phase === 2) { gh.x = Math.max(13.5, gh.x - d); if (gh.x <= 13.5 + 1e-9) { gh.st = 'out'; gh.dir = 1; gh.x = 13.5; gh.y = EXIT_Y; gh.rev = false; } }
        return;
      }
      if (gh.st === 'enter') {
        let d = sp * dt;
        if (gh.phase === 0) { const dx = DOOR_X - gh.x, s = Math.min(Math.abs(dx), d); gh.x += Math.sign(dx) * s; d -= s; if (Math.abs(gh.x - DOOR_X) < 1e-9) gh.phase = 1; }
        if (gh.phase === 1 && d > 0) { gh.y = Math.min(HOME_Y, gh.y + d); if (gh.y >= HOME_Y - 1e-9) { gh.st = 'leave'; gh.fr = false; gh.phase = 0; } }
        return;
      }
      let v;
      if (gh.st === 'eaten') v = 2.0 * FULL;
      else if (gh.fr) v = g.I.ghF;
      else if (inTunnel(gh)) v = g.I.tun;
      else { v = g.I.gh; if (gh.id === 0) { const el = elroyLevel(); if (el > 0) v += FULL * 0.05 * el; } }
      walk(gh, v * dt, (e, tx, ty) => ghostChoose(e, tx, ty));
    }

    function schedule(dt) {
      if (g.frT > 0) return;
      g.modeT += dt;
      const cur = g.I.sched[g.modeIdx];
      if (cur && g.modeT >= cur[1] && g.modeIdx < g.I.sched.length - 1) {
        g.modeIdx++; g.modeT = 0; g.mode = g.I.sched[g.modeIdx][0];
        for (const gh of g.ghosts) if (gh.st === 'out' || gh.st === 'leave') gh.rev = true;
      }
    }

    function die() {
      g.state = 'dying'; g.stateT = 0; g.pac.dead = true; g.events.push({ t: 'die' });
    }
    function finishDeath() {
      g.lives--;
      if (g.lives <= 0) { g.state = 'over'; g.stateT = 0; g.events.push({ t: 'over' }); return; }
      resetActors(); g.globalMode = true; g.globalCount = 0; for (const gh of g.ghosts) gh.cnt = 0;
      g.state = 'ready'; g.stateT = 0;
    }

    g.update = function (dt) {
      g.t += dt; g.stateT += dt;
      if (g.state === 'attract' || g.state === 'over') return;
      if (g.state === 'ready') { if (g.stateT > (g.level === 1 && g.lives === 3 ? 2.6 : 1.8)) { g.state = 'play'; g.stateT = 0; } return; }
      if (g.state === 'dying') { if (g.stateT > 1.9) finishDeath(); return; }
      if (g.state === 'clear') { if (g.stateT > 2.6) { g.setLevel(g.level + 1); } return; }
      // jogando
      if (g.freezeT > 0) { g.freezeT -= dt; if (g.freezeT > 0) { for (const gh of g.ghosts) if (gh.st === 'eaten' && gh.justAte) { } return; } g.freezeT = 0; for (const gh of g.ghosts) gh.justAte = false; }
      const pc = g.pac;
      if (g.fruit) { g.fruit.life -= dt; if (g.fruit.life <= 0) g.fruit = null; }
      if (g.frT > 0) { g.frT -= dt; if (g.frT <= 0) { g.frT = 0; for (const gh of g.ghosts) gh.fr = false; } }
      schedule(dt);
      g.idleT += dt; if (g.idleT >= g.I.idle) { g.idleT = 0; releaseNext(); }
      // pac-man
      if (pc.pause > 0) pc.pause -= dt;
      else {
        if (pc.want >= 0 && pc.dir >= 0 && pc.want === OPP[pc.dir]) pc.dir = pc.want;     // meia-volta no meio do tile
        const v = g.frT > 0 ? g.I.pacF : g.I.pac;
        const before = pc.x + pc.y;
        walk(pc, v * dt, pacChoose);
        if (pc.dir >= 0) pc.mouth += dt * 11;
        void before;
      }
      if (g.fruit && Math.hypot(pc.x - g.fruit.x, pc.y - g.fruit.y) < 0.8) { addScore(g.fruit.pts); g.events.push({ t: 'fruit', pts: g.fruit.pts, x: g.fruit.x, y: g.fruit.y }); g.fruit = null; }
      if (g.dotsLeft <= 0) { g.state = 'clear'; g.stateT = 0; g.events.push({ t: 'clear' }); return; }
      // fantasmas
      if (!g.noGhosts) {
        for (const gh of g.ghosts) moveGhost(gh, dt);
        for (const gh of g.ghosts) {
          if (gh.st === 'house' || gh.st === 'eaten' || gh.st === 'enter') continue;
          if (Math.hypot(gh.x - pc.x, gh.y - pc.y) < 0.62) {
            if (gh.fr) {
              g.chain++; const pts = 200 * Math.pow(2, Math.min(g.chain, 4) - 1); addScore(pts);
              gh.st = 'eaten'; gh.fr = false; gh.justAte = true; g.freezeT = 0.7; g.events.push({ t: 'gkill', pts, x: gh.x, y: gh.y });
              if (g.chain === 4 && false) { /* bônus extra não usado */ }
            } else { die(); return; }
          }
        }
      }
    };
    g.elroyLevel = elroyLevel;
    g.ghostTarget = ghostTarget;
    g.pacTile = pacTile;
    buildMaze(); resetActors();
    return g;
  }

  const api = { create, info, MAZE, COLS, ROWS, DX, DY, OPP, FULL, FRUITS, NAMES };
  if (typeof module !== 'undefined') module.exports = api; else root.PacEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
