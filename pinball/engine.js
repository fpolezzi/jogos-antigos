/* Pinball Espacial — motor de física e regras (sem tela, sem som).
 * Física inspirada no código aberto do Space Cadet (MIT): passos curtos (meio raio),
 * gravidade com atrito do ar, impulso extra em bumpers/kickers, flippers que passam
 * a velocidade da ponta para a bola, tilt por empurrões. Tudo reescrito do zero. */
(function (root) {
  'use strict';

  const W = 560, H = 1000, R = 13;          // mesa e raio da bola
  const MIR = 525;                          // espelho: x' = 525 - x
  const G = 1400;                           // gravidade (mesa inclinada), px/s²
  const DRAG = 0.2;                         // atrito do ar (1/s) — igual ao do original
  const MAXV = R * 200;                     // velocidade máxima = 200 × raio (como no original)
  const STEP = 1 / 480;                     // passo fixo: bola nunca anda mais que meio raio
  const BALLS = 3;
  const LANE_X = 505, LANE_FLOOR = 962, LANE_REST = LANE_FLOOR - R;

  function buildTable() {
    const segs = [], circles = [], sensors = [], holes = [];
    let sid = 0;
    const seg = (ax, ay, bx, by, o) => {
      o = o || {};
      const s = { id: sid++, ax, ay, bx, by, e: o.e == null ? 0.45 : o.e, kind: o.kind || 'wall',
        one: o.one || null, tag: o.tag == null ? -1 : o.tag, hit: -9 };
      segs.push(s); return s;
    };
    const segM = (ax, ay, bx, by, o) => {
      o = o || {};
      seg(ax, ay, bx, by, o);
      const o2 = Object.assign({}, o);
      if (o.tag != null && o.tagM != null) o2.tag = o.tagM;
      seg(MIR - ax, ay, MIR - bx, by, o2);
    };

    // alvos nas paredes (vêm primeiro para registrar a batida antes da parede lisa)
    for (let i = 0; i < 3; i++) {
      const y0 = 385 + i * 40;
      segM(20, y0, 20, y0 + 30, { kind: 'target', tag: i, tagM: 3 + i, e: 0.4 });
    }
    // arco do topo
    const N = 44, cx = 280, cy = 280, rr = 260;
    for (let i = 0; i < N; i++) {
      const a0 = Math.PI + (Math.PI * i) / N, a1 = Math.PI + (Math.PI * (i + 1)) / N;
      seg(cx + rr * Math.cos(a0), cy + rr * Math.sin(a0), cx + rr * Math.cos(a1), cy + rr * Math.sin(a1),
        { e: 0.3, kind: 'arch' });
    }
    segM(20, 280, 20, 1000, { e: 0.4 });                       // paredes laterais (a canaleta de fora é o dreno)
    seg(540, 280, 540, LANE_FLOOR, { e: 0.4 });                // parede direita da rampa
    seg(LANE_X, 215, LANE_X, LANE_FLOOR, { e: 0.4 });          // divisória da rampa
    seg(LANE_X, 150, LANE_X, 215, { kind: 'gate', one: { x: -1, y: 0 }, e: 0.3 }); // portinhola de mão única
    seg(LANE_X, LANE_FLOOR, 540, LANE_FLOOR, { e: 0.15, kind: 'floor' });
    // guias das bolas para os flippers
    // canaleta de entrada (inlane): trilho que termina na "tampa" do pivô do flipper (sem degrau)
    segM(62, 730, 62, 790, { e: 0.4 });
    segM(62, 790, 166, 888, { e: 0.35 });
    // estilingues (kickers): face ativa + lados de borracha
    segM(100, 672, 150, 800, { kind: 'sling', tag: 0, tagM: 1, e: 0.5 });
    segM(100, 672, 100, 760, { kind: 'rubber', e: 0.6 });
    segM(100, 760, 150, 800, { kind: 'rubber', e: 0.6 });
    // postes das raias do topo
    seg(232, 62, 232, 104, { kind: 'rubber', e: 0.5 });
    seg(292, 62, 292, 104, { kind: 'rubber', e: 0.5 });

    // bumpers
    [[196, 235], [328, 235], [262, 325]].forEach((p, i) =>
      circles.push({ x: p[0], y: p[1], r: 27, e: 0.6, kick: 560, kind: 'bumper', tag: i, hit: -9 }));
    // pinos de borracha
    [[165, 590], [360, 590], [262, 505]].forEach((p, i) =>
      circles.push({ x: p[0], y: p[1], r: 9, e: 0.7, kick: 0, kind: 'post', tag: i, hit: -9 }));

    // sensores: raias do topo (0..2) e entradas laterais (3,4) e rampa (5)
    sensors.push({ x: 202, y: 86, r: 17, kind: 'lane', tag: 0, inside: false },
                 { x: 262, y: 86, r: 17, kind: 'lane', tag: 1, inside: false },
                 { x: 322, y: 86, r: 17, kind: 'lane', tag: 2, inside: false },
                 { x: 81, y: 745, r: 15, kind: 'inlane', tag: 0, inside: false },
                 { x: MIR - 81, y: 745, r: 15, kind: 'inlane', tag: 1, inside: false },
                 { x: 522, y: 300, r: 17, kind: 'ramp', tag: 0, inside: false });
    // buracos
    holes.push({ x: 100, y: 470, r: 16, kind: 'kickout', ex: 0.75, ey: -0.62, ev: 950, hold: 1.1, n: 0, cd: 0 },
               { x: 425, y: 470, r: 16, kind: 'sink', ex: -0.75, ey: -0.62, ev: 950, hold: 0.8, n: 0, cd: 0 });

    const mkFlip = (s, px) => ({ s, px, py: 900, L: 90, r0: 15, r1: 8.5, rest: 0.52, up: -0.52,
      phi: 0.52, w: 0, pressed: false, tUp: 0.085, tDown: 0.16 });
    const flippers = [mkFlip(1, 157), mkFlip(-1, MIR - 157)];
    return { segs, circles, sensors, holes, flippers };
  }

  const BUMP_PTS = [500, 1000, 1500, 2000];
  const KICKOUT_PTS = [10000, 20000, 50000, 150000];
  const SINK_PTS = [2500, 5000, 7500];

  function create(opts) {
    opts = opts || {};
    const rng = opts.rng || Math.random;
    const T = buildTable();
    const g = {
      T, W, H, R, BALLS, LANE_X, LANE_REST,
      time: 0, state: 'attract', score: 0, ballNo: 1,
      ball: { x: 522.5, y: LANE_REST, vx: 0, vy: 0, cap: null, still: 0 },
      input: { left: false, right: false, plunger: false },
      pull: 0, acc: 0, events: [],
      msg: '', msgT: 0, tilted: false, nudge: 0, stateT: 0,
      bumpHits: 0, bonusBase: 0, bonusMult: 1,
      lanes: [false, false, false], tgt: [false, false, false, false, false, false],
      inl: [0, 0], launched: false, lastBonus: 0, high: opts.high || 0, newRecord: false,
      launchT: 0, ballTime: 0, trail: []
    };

    const emit = (t, o) => { const e = o || {}; e.t = t; g.events.push(e); };
    const add = (n, x, y) => { g.score += n; emit('score', { n, x, y }); };
    const say = (m, d) => { g.msg = m; g.msgT = d || 2.2; };
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

    function resetBall() {
      const b = g.ball;
      b.x = 522.5; b.y = LANE_REST; b.vx = 0; b.vy = 0; b.cap = null; b.still = 0;
      g.pull = 0; g.launched = false; g.trail.length = 0; g.ballTime = 0;
    }

    g.start = function () {
      g.score = 0; g.ballNo = 1; g.state = 'ready'; g.stateT = 0; g.tilted = false; g.nudge = 0;
      g.bumpHits = 0; g.bonusBase = 0; g.bonusMult = 1; g.newRecord = false;
      g.lanes = [false, false, false]; g.tgt = [false, false, false, false, false, false];
      g.T.holes.forEach(h => { h.n = 0; h.cd = 0; });
      resetBall(); say('SEGURE A MOLA E SOLTE', 4); emit('start');
    };

    // ---------- colisões ----------
    function hitSeg(s, b, vnIn) {
      const imp = -vnIn;
      if (s.kind === 'sling' && imp > 140 && g.time - s.hit > 0.12) {
        // chute do estilingue
        const l = Math.hypot(s.bx - s.ax, s.by - s.ay);
        let nx = -(s.by - s.ay) / l, ny = (s.bx - s.ax) / l;
        if ((b.x - s.ax) * nx + (b.y - s.ay) * ny < 0) { nx = -nx; ny = -ny; }
        // impulso LIMITADO (não soma sempre), senão a bola quica entre os dois estilingues para sempre
        const out = b.vx * nx + b.vy * ny;
        if (out < 520) { b.vx += nx * (520 - out); b.vy += ny * (520 - out); }
        s.hit = g.time; g.bonusBase += 100; add(500, b.x, b.y);
        emit('sling', { tag: s.tag, x: b.x, y: b.y });
      } else if (s.kind === 'target' && imp > 60 && g.time - s.hit > 0.15) {
        s.hit = g.time;
        const i = s.tag;
        emit('target', { x: b.x, y: b.y, tag: i });
        if (!g.tgt[i]) {
          g.tgt[i] = true; add(750, b.x, b.y);
          const base = i < 3 ? 0 : 3;
          if (g.tgt[base] && g.tgt[base + 1] && g.tgt[base + 2]) {
            add(5000, b.x, b.y); g.bonusBase += 1000; say('ALVOS COMPLETOS! +5.000', 2.2);
            emit('bank', { x: b.x, y: b.y });
            setTimeout0(() => { g.tgt[base] = g.tgt[base + 1] = g.tgt[base + 2] = false; }, 0.9);
          }
        } else add(250, b.x, b.y);
      } else if (imp > 160) {
        emit('wall', { v: imp, x: b.x, y: b.y, k: s.kind });
      }
    }

    // pequenos "timers" do jogo
    const timers = [];
    function setTimeout0(fn, sec) { timers.push({ t: g.time + sec, fn }); }

    function collideSeg(s, b) {
      const abx = s.bx - s.ax, aby = s.by - s.ay, len2 = abx * abx + aby * aby;
      let t = ((b.x - s.ax) * abx + (b.y - s.ay) * aby) / len2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = s.ax + abx * t, cy = s.ay + aby * t;
      let dx = b.x - cx, dy = b.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 >= R * R) return false;
      const d = Math.sqrt(d2);
      let nx, ny;
      if (d > 1e-6) { nx = dx / d; ny = dy / d; } else { const l = Math.sqrt(len2); nx = -aby / l; ny = abx / l; }
      if (s.one) {
        const side = (b.x - s.ax) * s.one.x + (b.y - s.ay) * s.one.y;
        if (side <= 0 || b.vx * s.one.x + b.vy * s.one.y >= 0) return false;
        nx = s.one.x; ny = s.one.y;
      }
      b.x += nx * (R - d); b.y += ny * (R - d);
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        const k = (1 + s.e) * vn;
        b.vx -= k * nx; b.vy -= k * ny;
        // atrito de deslize leve
        const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty;
        const dv = Math.min(Math.abs(vt), 0.08 * Math.abs(k));
        const sg = vt < 0 ? -1 : 1;
        b.vx -= sg * dv * tx; b.vy -= sg * dv * ty;
        hitSeg(s, b, vn);
      }
      return true;
    }

    function collideCircle(c, b) {
      const dx = b.x - c.x, dy = b.y - c.y, rs = R + c.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rs * rs) return false;
      const d = Math.sqrt(d2) || 1e-6;
      const nx = dx / d, ny = dy / d;
      b.x = c.x + nx * rs; b.y = c.y + ny * rs;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        const k = (1 + c.e) * vn;
        b.vx -= k * nx; b.vy -= k * ny;
        if (c.kind === 'bumper') {
          const out = b.vx * nx + b.vy * ny;
          if (out < c.kick) { b.vx += nx * (c.kick - out); b.vy += ny * (c.kick - out); }
          if (g.time - c.hit > 0.08) {
            c.hit = g.time; g.bumpHits++;
            const lvl = Math.min(4, 1 + Math.floor(g.bumpHits / 15));
            g.bonusBase += 100;
            const pts = BUMP_PTS[lvl - 1] * (g.bonusMult > 1 ? 1 : 1);
            add(pts, b.x, b.y);
            emit('bumper', { tag: c.tag, x: c.x + nx * c.r, y: c.y + ny * c.r, lvl });
            if (g.bumpHits % 15 === 0 && lvl > 1) say('BUMPERS NÍVEL ' + lvl + '!', 2);
          }
        } else if (-vn > 160) {
          c.hit = g.time;
          emit('wall', { v: -vn, x: b.x, y: b.y, k: 'post' });
        }
      }
      return true;
    }

    function collideFlipper(f, b) {
      const dx = f.s * Math.cos(f.phi), dy = Math.sin(f.phi);
      let t = ((b.x - f.px) * dx + (b.y - f.py) * dy) / f.L;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = f.px + dx * f.L * t, cy = f.py + dy * f.L * t;
      const rc = f.r0 + (f.r1 - f.r0) * t, rs = R + rc;
      let ex = b.x - cx, ey = b.y - cy;
      const d2 = ex * ex + ey * ey;
      if (d2 >= rs * rs) return false;
      const d = Math.sqrt(d2);
      let nx, ny;
      if (d > 1e-6) { nx = ex / d; ny = ey / d; } else { nx = 0; ny = -1; }
      b.x += nx * (rs - d); b.y += ny * (rs - d);
      // velocidade da superfície do flipper no ponto de contato
      const rx = cx - f.px, ry = cy - f.py;
      const svx = f.w * f.s * (-ry), svy = f.w * f.s * rx;
      const rvx = b.vx - svx, rvy = b.vy - svy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        const e = f.w !== 0 ? 0.32 : 0.28;
        const k = (1 + e) * vn;
        b.vx -= k * nx; b.vy -= k * ny;
        if (-vn > 200) emit('wall', { v: -vn, x: b.x, y: b.y, k: 'flipper' });
      }
      return true;
    }

    function sensorsAndHoles(b) {
      for (const s of T.sensors) {
        const inside = Math.hypot(b.x - s.x, b.y - s.y) < s.r;
        if (inside && !s.inside) onSensor(s, b);
        s.inside = inside;
      }
      if (b.cap) return;
      const sp = Math.hypot(b.vx, b.vy);
      for (const h of T.holes) {
        if (h.cd > g.time) continue;
        if (Math.hypot(b.x - h.x, b.y - h.y) < h.r * 0.85 && sp < 1500) {
          b.cap = { h, until: g.time + h.hold }; b.x = h.x; b.y = h.y; b.vx = b.vy = 0;
          const pts = h.kind === 'kickout' ? KICKOUT_PTS : SINK_PTS;
          const n = pts[h.n % pts.length]; h.n++;
          add(n, h.x, h.y); g.bonusBase += 500;
          say((h.kind === 'kickout' ? 'HIPERESPAÇO ' : 'BURACO NEGRO ') + n.toLocaleString('pt-BR'), 2.2);
          emit('hole', { x: h.x, y: h.y, kind: h.kind });
        }
      }
    }

    function onSensor(s, b) {
      if (s.kind === 'lane') {
        emit('rollover', { x: s.x, y: s.y });
        if (!g.lanes[s.tag]) {
          g.lanes[s.tag] = true; add(1000, s.x, s.y);
          if (g.lanes[0] && g.lanes[1] && g.lanes[2]) {
            add(10000, s.x, s.y);
            if (g.bonusMult < 6) g.bonusMult++;
            say('MULTIPLICADOR x' + g.bonusMult + '!', 2.5);
            emit('bank', { x: s.x, y: s.y });
            setTimeout0(() => { g.lanes = [false, false, false]; }, 0.9);
          }
        } else add(200, s.x, s.y);
      } else if (s.kind === 'inlane') {
        emit('rollover', { x: s.x, y: s.y }); add(2000, s.x, s.y); g.bonusBase += 200; g.inl[s.tag] = g.time;
      } else if (s.kind === 'ramp') {
        if (g.ball.vy < 0) { emit('rollover', { x: s.x, y: s.y }); add(500, s.x, s.y); }
      }
    }

    // ---------- passo de física ----------
    function substep() {
      // flippers
      for (const f of T.flippers) {
        const want = f.pressed ? f.up : f.rest;
        const spd = Math.abs(f.up - f.rest) / (f.pressed ? f.tUp : f.tDown);
        const old = f.phi;
        if (f.phi < want) f.phi = Math.min(want, f.phi + spd * STEP);
        else if (f.phi > want) f.phi = Math.max(want, f.phi - spd * STEP);
        f.w = (f.phi - old) / STEP;
      }
      const b = g.ball;
      if (b.cap || g.state === 'drain') return;
      if (g.pull > 0 && b.x > LANE_X && b.y > 930 && Math.abs(b.vy) < 60) return; // presa na mola
      const k = 1 - DRAG * STEP;
      b.vy += G * STEP; b.vx *= k; b.vy *= k;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > MAXV) { b.vx *= MAXV / sp; b.vy *= MAXV / sp; }
      b.x += b.vx * STEP; b.y += b.vy * STEP;
      for (let pass = 0; pass < 3; pass++) {
        let any = false;
        for (const s of T.segs) if (collideSeg(s, b)) any = true;
        for (const c of T.circles) if (collideCircle(c, b)) any = true;
        for (const f of T.flippers) if (collideFlipper(f, b)) any = true;
        if (!any) break;
      }
      sensorsAndHoles(b);
    }

    // ---------- atualização por quadro ----------
    g.update = function (dt) {
      if (dt > 0.05) dt = 0.05;
      g.time += dt; g.stateT += dt;
      if (g.msgT > 0) g.msgT -= dt;
      for (let i = timers.length - 1; i >= 0; i--) if (timers[i].t <= g.time) { const f = timers[i].fn; timers.splice(i, 1); f(); }
      if (g.state === 'attract' || g.state === 'over') { return; }
      const inp = g.input, b = g.ball;
      g.nudge = Math.max(0, g.nudge - dt);

      // flippers (botões)
      const can = (g.state === 'play' || g.state === 'ready') && !g.tilted;
      const wants = [inp.left && can, inp.right && can];
      T.flippers.forEach((f, i) => {
        if (wants[i] && !f.pressed) {
          f.pressed = true; emit('flipUp', { i });
          const L = g.lanes; // gira as luzes das raias, como na mesa de verdade
          if (g.state === 'play' && !(L[0] && L[1] && L[2])) {
            g.lanes = i === 0 ? [L[1], L[2], L[0]] : [L[2], L[0], L[1]];
          }
        } else if (!wants[i] && f.pressed) { f.pressed = false; emit('flipDown', { i }); }
      });

      // mola
      const inLane = b.x > LANE_X && b.y > 930 && Math.hypot(b.vx, b.vy) < 60 && !b.cap;
      if (can && inLane) {
        if (inp.plunger) {
          if (g.pull === 0) emit('pull');
          g.pull = Math.min(1, g.pull + dt / 1.1);
          b.y = LANE_REST + g.pull * 26; b.vx = b.vy = 0;
        } else if (g.pull > 0) {
          let p = g.pull; if (p < 0.25) p = 0.9; // toque rápido = lançamento forte
          const v = 500 + 1500 * p * (1 + 0.1 * rng());
          b.y = LANE_REST; b.vx = 0; b.vy = -Math.min(v, MAXV);
          g.pull = 0; g.launchT = g.time; emit('launch', { p });
          if (g.state === 'ready') { g.state = 'play'; g.stateT = 0; g.launched = true; }
        }
      } else if (g.pull > 0) g.pull = 0;

      g.acc += dt;
      while (g.acc >= STEP) { g.acc -= STEP; substep(); }
      g.ballTime += dt;

      // buracos: soltar a bola
      if (b.cap && g.time >= b.cap.until) {
        const h = b.cap.h; b.cap = null; h.cd = g.time + 0.5;
        b.vx = h.ex * h.ev * (0.9 + 0.2 * rng()); b.vy = h.ey * h.ev * (0.9 + 0.2 * rng());
        emit('eject', { x: h.x, y: h.y });
      }
      // bola parada em lugar errado: dá um empurrãozinho
      const sp = Math.hypot(b.vx, b.vy);
      if (g.state === 'play' && !b.cap && sp < 6 && !(b.x > LANE_X)) {
        b.still += dt;
        const onFlipper = T.flippers.some(f => f.pressed && Math.hypot(b.x - f.px, b.y - f.py) < f.L + 30);
        if (b.still > (onFlipper ? 6 : 1.2)) { b.vx += (rng() < 0.5 ? -1 : 1) * 70; b.vy -= 40; b.still = 0; }
      } else b.still = 0;
      // rastro
      g.trail.push(b.x, b.y); if (g.trail.length > 14) g.trail.splice(0, 2);

      // segurança: bola fora da mesa
      if (!b.cap && (b.x < -30 || b.x > W + 30 || b.y < -60)) { resetBall(); g.state = g.state === 'play' ? 'ready' : g.state; }

      // bola perdida
      if (g.state === 'play' && b.y > 990 && b.x < LANE_X + 5) loseBall();
      // bola voltou para a rampa depois do lançamento
      if (g.state === 'play' && inLane && g.time - g.launchT > 1.5) { /* pode lançar de novo */ }

      if (g.state === 'drain' && g.stateT > 3.0) nextBall();
    };

    function loseBall() {
      g.state = 'drain'; g.stateT = 0;
      emit('drain');
      if (g.tilted) { g.lastBonus = 0; say('TILT — SEM BÔNUS', 2.8); }
      else {
        g.lastBonus = g.bonusBase * g.bonusMult;
        if (g.lastBonus > 0) { g.score += g.lastBonus; say('BÔNUS ' + g.bonusBase.toLocaleString('pt-BR') + ' x' + g.bonusMult + ' = ' + g.lastBonus.toLocaleString('pt-BR'), 2.8); emit('bonus'); }
        else say('BOLA PERDIDA', 2.4);
      }
    }

    function nextBall() {
      if (g.ballNo >= BALLS) {
        g.state = 'over'; g.stateT = 0;
        if (g.score > g.high) { g.high = g.score; g.newRecord = true; }
        say('', 0); emit('over');
        return;
      }
      g.ballNo++; g.state = 'ready'; g.stateT = 0; g.tilted = false; g.nudge = 0;
      g.bonusBase = 0; g.bonusMult = 1; T.flippers.forEach(f => { f.pressed = false; });
      resetBall(); say('BOLA ' + g.ballNo, 2.2); emit('nextBall');
    }

    // empurrão na mesa (tilt)
    g.nudgeTable = function (dir) {
      if (g.state !== 'play' || g.tilted) return;
      const b = g.ball; if (b.cap) return;
      if (dir === 0) b.vy -= 130; else b.vx += dir * 140;
      g.nudge += 0.45; emit('nudge');
      if (g.nudge > 1.4) { g.tilted = true; T.flippers.forEach(f => { f.pressed = false; }); say('TILT!', 3); emit('tilt'); }
      else if (g.nudge > 0.8) say('CUIDADO!', 1.2);
    };

    return g;
  }

  const api = { create, buildTable, W, H, R, G, STEP, BALLS, LANE_X, MIR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PinEngine = api;
})(typeof self !== 'undefined' ? self : this);
