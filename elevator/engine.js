/* Agente no Prédio (estilo Elevator Action, Taito 1983) — motor de regras, sem tela e sem som.
 * Escrito do zero. Regras conferidas em recriações abertas (só lidas): portas vermelhas = documentos,
 * portas azuis soltam guardas, guarda só vê para a frente, agachar faz a bala passar por cima,
 * lâmpadas que caem, pular na cabeça, esmagar com o elevador, escada rolante, 3 vidas.
 * Unidades: x em pixels (0..560), y em ANDARES (0 = térreo, sobe para cima). */
(function (root) {
  'use strict';
  const W = 560, WL = 24, WR = 536, SH_W = 44;
  const SPEED = 105, JUMP_V = 3.15, GRAV = 9, CAR_V = 1.35, ESC_V = 45;
  const BAY0 = 452, BAY1 = 524, BAY_LIM = 440;
  const BULLET_V = 350, SIGHT = 230, STUN = 2.6;
  const SC = { doc: 500, shot: 100, stomp: 50, lamp: 300, crush: 300 };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  function info(level) {
    const floors = Math.min(6 + 2 * (level - 1), 16), lifts = level >= 5 ? 3 : 2;
    return {
      floors, lifts, xs: lifts === 2 ? [150, 330] : [110, 235, 360], bay: level >= 3, shaftMin: level >= 4 ? 1 : 0,
      reds: Math.min(2 + level, floors - 2), maxGuards: Math.min(2 + level, 7), spawnEvery: Math.max(2.4, 5.5 - 0.5 * level)
    };
  }

  function create(opts) {
    opts = opts || {};
    const rng = opts.rng || Math.random;
    const g = { W, WL, WR, SH_W, BAY0, BAY1, state: 'attract', stateT: 0, t: 0, level: 1, lives: 3, score: 0, high: opts.high || 0, newRecord: false, events: [], msg: '', msgT: 0, peaceful: !!opts.peaceful, input: { l: 0, r: 0, u: 0, d: 0, jump: 0, fire: 0 }, edge: { jump: 0, u: 0, fire: 0 } };
    const emit = (t, o) => { const e = o || {}; e.t = t; g.events.push(e); };
    const say = (m, d) => { g.msg = m; g.msgT = d || 2.2; };
    let gid = 1;

    // ---------- prédio ----------
    function build(level) {
      const I = info(level); g.I = I; g.level = level; g.N = I.floors;
      g.shafts = I.xs.map(cx => ({ cx, x0: cx - SH_W / 2, x1: cx + SH_W / 2 }));
      g.secs = []; let a = WL;
      g.shafts.forEach(s => { g.secs.push({ a, b: s.x0 }); a = s.x1; }); g.secs.push({ a, b: I.bay ? BAY_LIM : WR });
      g.ramps = I.bay ? [{ f: 1 }] : [];
      g.cars = g.shafts.map((s, i) => ({ i, x: s.cx, y: i === 0 ? g.N - 1 : Math.max(I.shaftMin, Math.floor(g.N / 2)), target: null, driver: null, moving: 0, dy: 0 }));
      g.lamps = []; for (let f = 0; f < g.N; f++) g.lamps.push(g.secs.map(() => ({ alive: true, fall: null })));
      // portas
      const slots = []; g.secs.forEach((s, si) => { const L = s.b - s.a; [0.26, 0.74].forEach(k => { const x = s.a + L * k; if (L > 70 && x < (I.bay ? 430 : 520)) slots.push({ x, si }); }); });
      g.doors = [];
      const floorsAvail = []; for (let f = 1; f <= g.N - 2; f++) floorsAvail.push(f);
      for (let i = floorsAvail.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0;[floorsAvail[i], floorsAvail[j]] = [floorsAvail[j], floorsAvail[i]]; }
      const redFloors = new Set(floorsAvail.slice(0, I.reds));
      for (let f = 1; f <= g.N - 2; f++) {
        const sl = slots.slice().sort(() => rng() - 0.5);
        if (redFloors.has(f)) g.doors.push({ f, x: sl[0].x, kind: 'red', done: false, open: 0 });
        const nb = 1 + (rng() < 0.5 ? 1 : 0), start = redFloors.has(f) ? 1 : 0;
        for (let k = 0; k < nb && start + k < sl.length; k++) g.doors.push({ f, x: sl[start + k].x, kind: 'blue', done: false, open: 0 });
      }
      g.guards = []; g.bullets = []; g.drops = []; g.spawnT = 3; g.docs = 0; g.totalDocs = I.reds;
    }
    const secOf = (x) => { for (let i = 0; i < g.shafts.length; i++) if (x < g.shafts[i].x0) return i; return g.shafts.length; };
    const shaftAt = (x) => { for (let i = 0; i < g.shafts.length; i++) if (x > g.shafts[i].x0 && x < g.shafts[i].x1) return i; return -1; };
    const floorBlack = (f) => g.lamps[f] && g.lamps[f].every(l => !l.alive);
    const darkAt = (f, x) => { if (f < 0 || f >= g.N) return false; if (floorBlack(f)) return true; const si = secOf(x); return shaftAt(x) < 0 && g.lamps[f][si] && !g.lamps[f][si].alive; };
    const rampTop = (k) => g.ramps.some(r => r.f === k);
    function floorExists(k, x) {
      if (k < 0 || k >= g.N) return false;
      if (shaftAt(x) >= 0) return k <= g.I.shaftMin;
      if (rampTop(k) && x > BAY0 && x < BAY1) return false;
      return true;
    }

    // ---------- jogador ----------
    function spawnPlayer() {
      g.p = { x: WL + 36, y: g.N - 1, vy: 0, face: 1, duck: false, air: false, car: null, room: -1, roomT: 0, ramp: 0, inv: 3.2, dead: false, fireCd: 0, fallFrom: 0, anim: 0 };
      g.guards.length = 0; g.bullets.length = 0; g.spawnT = 3.5; g.edge.jump = g.edge.u = g.edge.fire = 0;
    }
    g.start = function () {
      g.score = 0; g.lives = 3; g.newRecord = false; build(1); spawnPlayer(); g.state = 'play'; g.stateT = 0; say('PRONTO!', 2.2); emit('start');
    };
    g.press = function (k) { g.edge[k] = 1; };
    const pFloor = () => Math.round(g.p.y);

    function die(why) {
      const p = g.p; if (p.dead || p.inv > 0) return;
      p.dead = true; p.car = null; g.lives--; g.state = 'dying'; g.stateT = 0; p.why = why; emit('die', { why });
    }

    // superfícies onde se pode pousar em x entre y0 e y1 (descendo)
    function landing(x, y0, y1) {
      let best = null; const ks = [];
      for (let k = Math.floor(y1 + 1e-6); k <= Math.ceil(y0 - 1e-6); k++) ks.push(k);
      ks.forEach(k => { if (y0 >= k - 1e-6 && y1 <= k + 1e-9 && floorExists(k, x)) if (best === null || k > best.y) best = { y: k }; });
      g.cars.forEach(c => { if (Math.abs(x - c.x) <= SH_W / 2) [c.y + 1, c.y].forEach((s, idx) => { if (y0 >= s - 1e-6 && y1 <= s + 1e-9 && (best === null || s > best.y)) best = { y: s, car: c.i, off: idx === 0 ? 1 : 0 }; }); });
      return best;
    }

    function carAtFloor(x, k) {
      for (const c of g.cars) if (Math.abs(x - c.x) <= SH_W / 2) { if (Math.abs(c.y - k) < 0.1) return { i: c.i, off: 0 }; if (Math.abs(c.y + 1 - k) < 0.1) return { i: c.i, off: 1 }; }
      return null;
    }
    function updatePlayer(dt) {
      const p = g.p, I = g.input, E = g.edge;
      p.anim += dt; if (p.inv > 0) p.inv -= dt; p.fireCd -= dt;
      const dir = (I.r ? 1 : 0) - (I.l ? 1 : 0);
      // dentro de uma sala
      if (p.room >= 0) {
        p.roomT += dt; const d = g.doors[p.room];
        if (!d.done && p.roomT > 0.55) { d.done = true; g.docs++; g.score += SC.doc; emit('doc', { n: g.docs }); say(g.docs >= g.totalDocs ? 'TODOS OS DOCUMENTOS! VÁ PARA A SAÍDA' : 'DOCUMENTO! FALTAM ' + (g.totalDocs - g.docs), 2.4); }
        if (I.d && p.roomT > 0.4) { p.room = -1; p.roomT = 0; emit('door'); }
        E.fire = 0; E.jump = 0; E.u = 0; return;
      }
      if (dir) p.face = dir;
      // dentro ou em cima de um elevador
      if (p.car) {
        const c = g.cars[p.car.i];
        p.x = clamp(p.x, c.x - SH_W / 2 + 5, c.x + SH_W / 2 - 5);
        if (p.car.off === 0) {
          const up = I.u && !I.d, dn = I.d && !I.u;
          if (up || dn) { c.driver = 'p'; c.target = null; c.dy = up ? 1 : -1; } else { c.dy = 0; }
          p.duck = false;
        }
        p.y = c.y + p.car.off;
        // sair andando
        if (dir) {
          const nx = p.x + dir * SPEED * dt, edge = c.x + dir * (SH_W / 2 - 5);
          if ((dir > 0 && nx >= edge - 0.1) || (dir < 0 && nx <= edge + 0.1)) {
            const k = Math.round(p.y);
            if (Math.abs(p.y - k) < 0.12 && floorExists(k, c.x + dir * (SH_W / 2 + 4))) { p.y = k; p.x = c.x + dir * (SH_W / 2 + 2); p.car = null; }
            else if (p.car.off === 1) { p.x = c.x + dir * (SH_W / 2 + 1); p.car = null; p.vy = 0; p.air = true; p.fallFrom = p.y; }
            else p.x = clamp(nx, c.x - SH_W / 2 + 5, c.x + SH_W / 2 - 5);
          } else p.x = nx;
        }
        if (E.fire) shoot(); E.jump = 0; E.u = 0; E.fire = 0;
        return;
      }
      // escada rolante
      if (p.ramp) {
        const f = p.ramp, nx = p.x + dir * SPEED * dt - ESC_V * dt; p.x = nx;
        p.y = clamp(f - 1 + (p.x - BAY0) / (BAY1 - BAY0), f - 1, f);
        if (p.x <= BAY0) { p.x = BAY0 - 1; p.y = f - 1; p.ramp = 0; }
        else if (p.x >= BAY1) { p.x = BAY1 + 1; p.y = f; p.ramp = 0; }
        if (E.fire) shoot(); E.jump = 0; E.u = 0; E.fire = 0; return;
      }
      // no ar (pulo ou queda)
      if (p.air) {
        const inShaft = shaftAt(p.x) >= 0;
        if (dir && !(inShaft && p.vy <= 0 && p.fallFrom > p.y + 0.4)) p.x += dir * SPEED * dt;
        p.x = clamp(p.x, WL + 6, WR - 6);
        const y0 = p.y; p.vy -= GRAV * dt; p.y += p.vy * dt;
        if (p.vy <= 0) {
          const L = landing(p.x, y0, p.y);
          if (L) {
            const drop = p.fallFrom - L.y; p.y = L.y; p.vy = 0; p.air = false;
            if (L.car !== undefined) p.car = { i: L.car, off: L.off };
            if (drop > 2.05) { emit('thud'); if (!p.inv) { die('queda'); return; } }
            else if (drop > 1.05) emit('thud');
            else emit('land');
          } else if (p.y < 0) { p.y = 0; p.vy = 0; p.air = false; p.fallFrom = 0; }
        }
        if (E.fire) shoot(); E.jump = 0; E.u = 0; E.fire = 0; return;
      }
      // no chão
      const k = Math.round(p.y);
      p.duck = !!I.d && !I.u;
      if (dir && !p.duck) {
        p.x = clamp(p.x + dir * SPEED * dt, WL + 6, WR - 6);
        // saída
        if (k === 0 && p.x <= WL + 14) {
          if (g.docs >= g.totalDocs) { levelClear(); return; }
          p.x = WL + 14; if (g.msgT <= 0 || g.msg.indexOf('FALTAM') < 0) say('FALTAM DOCUMENTOS: ' + (g.totalDocs - g.docs) + ' (portas vermelhas)', 2.4);
        }
      }
      // rampa
      for (const r of g.ramps) {
        if (k === r.f && p.x > BAY0 && p.x < BAY1) { p.ramp = r.f; p.y = r.f - 1 + (p.x - BAY0) / (BAY1 - BAY0); return; }
        if (k === r.f - 1 && p.x >= BAY0 && dir > 0) { p.ramp = r.f; p.x = BAY0 + 1; p.y = r.f - 1 + 1 / (BAY1 - BAY0); return; }
      }
      // elevador parado neste andar (ou teto dele)? senão, buraco do poço
      const hc = carAtFloor(p.x, k);
      if (hc) { p.car = hc; p.y = g.cars[hc.i].y + hc.off; E.u = 0; E.jump = 0; return; }
      if (!floorExists(k, p.x)) { p.air = true; p.vy = 0; p.fallFrom = p.y; E.u = 0; E.jump = 0; return; }
      // pular
      if (E.jump && !p.duck) { p.air = true; p.vy = JUMP_V; p.fallFrom = p.y; emit('jump'); }
      // entrar em porta (↑) ou chamar elevador
      if (E.u || (I.u && !p.duck)) {
        const di = g.doors.findIndex(d => d.f === k && d.kind === 'red' && Math.abs(d.x - p.x) < 15);
        if (di >= 0 && E.u) { p.room = di; p.roomT = 0; p.x = g.doors[di].x; emit('door'); E.u = 0; E.fire = 0; return; }
        callLift(k, p.x, 'p');
      }
      if (I.d) callLift(k, p.x, 'p');
      E.u = 0;
      if (E.fire) shoot(); E.fire = 0; E.jump = 0;
    }
    // perto do poço: chama o elevador mais próximo
    function callLift(k, x, who) {
      if (k < g.I.shaftMin) return;
      let best = null;
      g.shafts.forEach((s, i) => { const d = x < s.x0 ? s.x0 - x : x > s.x1 ? x - s.x1 : 0; if (d < 40 && (!best || d < best.d)) best = { i, d }; });
      if (!best) return; const c = g.cars[best.i];
      if (c.driver === 'p' && g.p.car && g.p.car.i === c.i && g.p.car.off === 0) return;
      if (c.driver && c.driver !== 'p' && c.driver !== who) return;
      if (Math.abs(c.y - k) > 0.02) { c.target = k; }
    }
    function shoot() {
      const p = g.p; if (p.fireCd > 0 || p.room >= 0) return;
      if (g.bullets.filter(b => b.own === 'p').length >= 3) return;
      p.fireCd = 0.22; g.bullets.push({ x: p.x + p.face * 12, y: p.y + (p.duck ? 0.3 : 0.55), vx: p.face * BULLET_V, own: 'p', f: p.y });
      emit('shoot');
      g.guards.forEach(gd => { if (!gd.down && Math.abs(gd.y - p.y) < 0.4 && Math.abs(gd.x - p.x) < 300 && gd.dir !== Math.sign(p.x - gd.x) && gd.mode === 'patrol') { gd.mode = 'startle'; gd.t = 0.55; } });
    }

    // ---------- elevadores ----------
    function updateCars(dt) {
      g.cars.forEach(c => {
        const y0 = c.y; const mn = g.I.shaftMin, mx = g.N - 1;
        const boarded = g.p && g.p.car && g.p.car.i === c.i && g.p.car.off === 0 && !g.p.dead;
        if (boarded && c.driver === 'p' && c.dy) { c.y = clamp(c.y + c.dy * CAR_V * dt, mn, mx); c.target = null; }
        else if (c.target !== null) {
          const d = c.target - c.y; const step = CAR_V * dt;
          if (Math.abs(d) <= step) { c.y = c.target; c.target = null; if (c.driver !== 'p' && c.driver) { /* convidado chega */ } } else c.y += Math.sign(d) * step;
        }
        if (boarded && (!c.dy) && c.target === null) { const k = Math.round(c.y); if (Math.abs(c.y - k) < 0.12) c.y += (k - c.y) * Math.min(1, dt * 10); }
        c.dy = boarded ? c.dy : 0;
        c.moving = Math.abs(c.y - y0) > 1e-5 ? Math.sign(c.y - y0) : 0; c.d = c.y - y0;
        if (!boarded && c.driver === 'p') c.driver = null;
      });
    }
    // esmagamento
    function crushCheck() {
      const p = g.p;
      g.cars.forEach(c => {
        if (!c.moving) return;
        const top = c.y + 1, bot = c.y;
        if (!p.dead && p.inv <= 0 && !p.car && p.room < 0 && Math.abs(p.x - c.x) < SH_W / 2 - 2) { if (bot < p.y + 0.85 && top > p.y + 0.12 && !(p.air)) die('esmagado'); }
        g.guards.forEach(gd => {
          if (gd.dead || gd.mode === 'ride' || gd.mode === 'enter') return;
          if (Math.abs(gd.x - c.x) < SH_W / 2 + 2 && bot < gd.y + 0.8 && top > gd.y + 0.15) killGuard(gd, 'crush');
        });
      });
    }

    // ---------- guardas ----------
    function spawnGuard() {
      const cand = g.doors.filter(d => d.kind === 'blue' && !g.guards.some(q => q.door === d && q.mode === 'emerge'));
      if (!cand.length) return;
      const pf = g.p.y; cand.sort((a, b) => Math.abs(a.f - pf) - Math.abs(b.f - pf) + (rng() - 0.5) * 3);
      const d = cand[0]; d.open = 0.55;
      g.guards.push({ id: gid++, x: d.x, y: d.f, dir: rng() < 0.5 ? 1 : -1, mode: 'emerge', t: 0.55, cd: 1.0, door: d, down: 0, dead: false, aim: 0, hunt: 3 + rng() * 3, car: -1 });
      emit('gspawn');
    }
    function secBounds(gd) { if (gd.y === 0) return { a: WL + 30, b: g.I.bay ? BAY_LIM : WR - 10 }; const si = secOf(gd.x); const s = g.secs[Math.min(si, g.secs.length - 1)]; return { a: s.a + 6, b: s.b - 6 }; }
    function killGuard(gd, how) {
      if (gd.dead) return; gd.dead = true; gd.how = how;
      const pts = how === 'shot' ? SC.shot : how === 'stomp' ? SC.stomp : SC.crush; g.score += pts; emit('gkill', { how, x: gd.x, y: gd.y, pts });
    }
    function canSee(gd) {
      const p = g.p; if (p.dead || p.room >= 0 || p.inv > 0) return false;
      if (Math.abs(gd.y - p.y) > 0.35) return false;
      const dx = p.x - gd.x; if (Math.sign(dx) !== gd.dir || Math.abs(dx) > SIGHT) return false;
      if (darkAt(Math.round(p.y), p.x) || darkAt(gd.y, gd.x)) return false;
      return true;
    }
    function updateGuards(dt) {
      const p = g.p, I = g.I;
      g.guards.forEach(gd => {
        if (gd.dead) return;
        gd.cd -= dt; gd.hunt -= dt;
        if (gd.down > 0) { gd.down -= dt; return; }
        const spd = Math.min(52 + 4 * g.level, 80);
        switch (gd.mode) {
          case 'emerge': gd.t -= dt; if (gd.t <= 0) gd.mode = 'patrol'; break;
          case 'turn': gd.t -= dt; if (gd.t <= 0) { gd.dir = -gd.dir; gd.mode = 'patrol'; } break;
          case 'startle': gd.t -= dt; if (gd.t <= 0) { gd.dir = Math.sign(p.x - gd.x) || gd.dir; gd.mode = 'patrol'; gd.cd = Math.max(gd.cd, 0.5); } break;
          case 'aim': gd.t -= dt; if (gd.t <= 0) {
            if (canSee(gd)) { g.bullets.push({ x: gd.x + gd.dir * 12, y: gd.y + 0.55, vx: gd.dir * BULLET_V * 0.75, own: 'g', f: gd.y }); emit('gshoot'); gd.cd = Math.max(0.9, 1.5 - 0.04 * g.level); gd.mode = 'patrol'; } else gd.mode = 'patrol';
          } break;
          case 'patrol': {
            if (!g.peaceful && canSee(gd) && gd.cd <= 0) { gd.mode = 'aim'; gd.t = 0.5; break; }
            const bd = secBounds(gd); const nx = gd.x + gd.dir * spd * dt;
            if (nx < bd.a || nx > bd.b) { gd.mode = 'turn'; gd.t = 0.5; break; }
            gd.x = nx;
            if (gd.hunt <= 0) { gd.hunt = 4 + rng() * 4; if (!g.peaceful && Math.abs(gd.y - p.y) > 0.9 && !p.dead && p.room < 0 && gd.y > 0 || (gd.y === 0 && p.y > 0.9)) startSeek(gd); }
            break;
          }
          case 'seek': {
            gd.t -= dt; const s = g.shafts[gd.sh], c = g.cars[gd.sh];
            const tx = gd.side > 0 ? s.x0 - 6 : s.x1 + 6;
            if (c.driver === 'p' || gd.t < 0) { gd.mode = 'patrol'; break; }
            if (Math.abs(gd.x - tx) > 3) { gd.dir = Math.sign(tx - gd.x); gd.x += gd.dir * spd * dt; }
            else { if (c.target === null && Math.abs(c.y - gd.y) > 0.02 && !c.driver) c.target = gd.y; if (Math.abs(c.y - gd.y) < 0.05 && !c.driver) { gd.mode = 'enter'; gd.dir = gd.side; } }
            break;
          }
          case 'enter': {
            const c = g.cars[gd.sh]; gd.x += Math.sign(c.x - gd.x) * spd * dt;
            if (Math.abs(gd.x - c.x) < 3) { gd.x = c.x; gd.mode = 'ride'; c.driver = gd.id; c.target = clamp(Math.round(p.y), I.shaftMin, g.N - 1); gd.t = 12; }
            break;
          }
          case 'ride': {
            const c = g.cars[gd.sh]; gd.y = c.y; gd.t -= dt;
            if (c.driver !== gd.id) { gd.mode = 'patrol'; gd.y = Math.round(gd.y); break; }
            if (c.target === null) { gd.y = Math.round(c.y); c.driver = null; gd.mode = 'patrol'; gd.dir = Math.sign(p.x - gd.x) || 1; gd.x = c.x + gd.dir * (SH_W / 2 + 4); gd.hunt = 5; }
            break;
          }
        }
      });
    }
    function startSeek(gd) {
      const si = secOf(gd.x); const opts = [];
      if (si - 1 >= 0) opts.push({ sh: si - 1, side: -1 }); if (si < g.shafts.length) opts.push({ sh: si, side: 1 });
      opts.sort((a, b) => Math.abs((a.side > 0 ? g.shafts[a.sh].x0 : g.shafts[a.sh].x1) - gd.x) - Math.abs((b.side > 0 ? g.shafts[b.sh].x0 : g.shafts[b.sh].x1) - gd.x));
      const o = opts.find(q => g.cars[q.sh].driver === null); if (!o) return;
      if (gd.y < g.I.shaftMin) return;
      gd.mode = 'seek'; gd.sh = o.sh; gd.side = o.side; gd.t = 14;
    }

    // ---------- balas, lâmpadas ----------
    function updateBullets(dt) {
      const p = g.p;
      for (let i = g.bullets.length - 1; i >= 0; i--) {
        const b = g.bullets[i]; b.x += b.vx * dt; let gone = b.x < WL || b.x > WR;
        if (b.own === 'p') {
          for (const gd of g.guards) if (!gd.dead && Math.abs(b.x - gd.x) < 9 && b.y > gd.y + 0.05 && b.y < gd.y + 0.85 && Math.abs(Math.round(b.f) - Math.round(gd.y)) < 0.5 && gd.mode !== 'ride') { killGuard(gd, 'shot'); gone = true; break; }
          if (!gone) {   // lâmpada: o topo, depois de pular
            let f = Math.floor(b.y), fr = b.y - f; if (fr < 0.05) { f--; fr += 1; }
            if (f >= 0 && f < g.N && fr > 0.82 && fr < 1.05) { const si = secOf(b.x); const lp = g.lamps[f][si]; const sec = g.secs[si]; if (lp && lp.alive && shaftAt(b.x) < 0 && sec && Math.abs(b.x - (sec.a + sec.b) / 2) < 16) { lp.alive = false; lp.fall = { y: f + 0.93, vy: 0, f, x: (sec.a + sec.b) / 2 }; g.drops.push(lp.fall); emit('lamp', { f }); if (floorBlack(f)) { emit('blackout'); say('ANDAR NO ESCURO!', 1.6); } } }
          }
        } else if (!p.dead && p.inv <= 0 && p.room < 0 && Math.abs(b.x - p.x) < 8 && b.y > p.y + 0.02 && b.y < p.y + (p.duck ? 0.45 : 0.95) && Math.abs(b.f - Math.round(p.y)) < 0.5) { gone = true; die('bala'); }
        if (gone) g.bullets.splice(i, 1);
      }
      for (let i = g.drops.length - 1; i >= 0; i--) {
        const d = g.drops[i]; d.vy -= 5 * dt; d.y += d.vy * dt;
        for (const gd of g.guards) if (!gd.dead && gd.mode !== 'ride' && Math.abs(gd.x - d.x) < 18 && Math.abs(gd.y - d.f) < 0.1 && d.y < gd.y + 0.9) { killGuard(gd, 'lamp'); g.score += SC.lamp - SC.crush; }
        if (d.y <= d.f) { emit('lampcrash', { x: d.x, f: d.f }); g.drops.splice(i, 1); }
      }
    }
    // pular na cabeça
    function stompCheck() {
      const p = g.p; if (!p.air || p.vy >= 0 || p.dead) return;
      for (const gd of g.guards) {
        if (gd.dead || gd.down > 0 || gd.mode === 'ride') continue;
        const rel = p.y - gd.y;
        if (Math.abs(gd.x - p.x) < 13 && rel > 0.45 && rel < 0.95 && Math.abs(Math.round(p.fallFrom) - gd.y) < 2) { gd.down = STUN; g.score += SC.stomp; p.vy = 2.3; p.fallFrom = p.y; emit('stomp', { x: gd.x, y: gd.y }); }
      }
    }

    function levelClear() {
      const bonus = 1000 + 100 * g.N; g.score += bonus; g.state = 'clear'; g.stateT = 0; g.bonus = bonus; say('PRÉDIO ' + g.level + ' LIMPO! +' + bonus, 3); emit('clear', { bonus });
    }
    function endGame() { g.state = 'over'; g.stateT = 0; if (g.score > g.high) { g.high = g.score; g.newRecord = true; } emit('over'); }

    // ---------- passo principal ----------
    g.update = function (dt) {
      if (dt > 0.05) dt = 0.05;
      g.t += dt; g.stateT += dt; if (g.msgT > 0) g.msgT -= dt;
      if (g.state === 'attract' || g.state === 'over') return;
      if (g.state === 'clear') { if (g.stateT > 3) { build(g.level + 1); spawnPlayer(); g.state = 'play'; g.stateT = 0; say('PRÉDIO ' + g.level + '  —  ' + g.N + ' ANDARES', 2.6); } return; }
      if (g.state === 'dying') {
        updateBullets(dt); updateCars(dt);
        if (g.stateT > 1.6) { if (g.lives <= 0) endGame(); else { spawnPlayer(); g.state = 'play'; g.stateT = 0; say('PRONTO!', 2); } }
        return;
      }
      g.doors.forEach(d => { if (d.open > 0) d.open -= dt; });
      updatePlayer(dt);
      if (g.state !== 'play') return;
      updateCars(dt); crushCheck(); if (g.state !== 'play') return;
      g.spawnT -= dt;
      if (!g.peaceful && g.spawnT <= 0 && g.p.inv <= 0 && g.guards.filter(q => !q.dead).length < g.I.maxGuards) { spawnGuard(); g.spawnT = g.I.spawnEvery * (0.8 + rng() * 0.5); }
      updateGuards(dt); updateBullets(dt); stompCheck();
      for (let i = g.guards.length - 1; i >= 0; i--) if (g.guards[i].dead) { g.guards[i].rm = (g.guards[i].rm || 0) + dt; if (g.guards[i].rm > 0.9) g.guards.splice(i, 1); }
    };

    g.setLevel = function (n) { build(n); spawnPlayer(); g.state = 'play'; g.stateT = 0; };
    g.die = die; g.killGuard = killGuard; g.spawnPlayer = spawnPlayer;
    g.floorExists = floorExists; g.darkAt = darkAt; g.floorBlack = floorBlack; g.secOf = secOf; g.shaftAt = shaftAt; g.callLift = callLift;
    build(1); spawnPlayer(); g.state = 'attract';
    return g;
  }
  const api = { create, info, W, WL, WR, SH_W, BAY0, BAY1, SPEED, CAR_V };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ElevEngine = api;
})(typeof self !== 'undefined' ? self : this);
