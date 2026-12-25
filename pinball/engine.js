/* Pinball Espacial — motor de física e regras (sem tela, sem som).
 * Física inspirada no código aberto do Space Cadet (MIT): passos curtos (meio raio),
 * gravidade com atrito do ar, impulso extra em bumpers/kickers, flippers que passam
 * a velocidade da ponta para a bola, tilt por empurrões. Tudo reescrito do zero.
 * Versão 2: várias bolas (multibola), níveis com desafios, asteroide móvel. */
(function (root) {
  'use strict';

  const W = 560, H = 1000, R = 13;          // mesa e raio da bola
  const MIR = 525;                          // espelho: x' = 525 - x
  const G0 = 1400;                          // gravidade base (mesa inclinada), px/s²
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
    // canaleta de entrada (inlane): trilho que termina na "tampa" do pivô do flipper (sem degrau)
    segM(62, 730, 62, 790, { e: 0.4 });
    segM(62, 790, 166, 888, { e: 0.35 });
    // barreirinha na entrada dos corredores laterais: joga a bola de volta; só passa a que vem certeira no vão
    segM(20, 660, 54, 700, { kind: 'guard', e: 0.35 });
    segM(54, 700, 20, 712, { kind: 'guard', e: 0.35 });
    // estilingues (kickers): face ativa + lados de borracha
    segM(100, 672, 150, 800, { kind: 'sling', tag: 0, tagM: 1, e: 0.5 });
    segM(100, 672, 100, 760, { kind: 'rubber', e: 0.6 });
    segM(100, 760, 150, 800, { kind: 'rubber', e: 0.6 });
    // postes das raias do topo
    seg(232, 62, 232, 104, { kind: 'rubber', e: 0.5 });
    seg(292, 62, 292, 104, { kind: 'rubber', e: 0.5 });

    // rampas: laterais fixas (a bola que vem de cima desvia; a que vem de baixo sobe)
    segM(114, 392, 111, 322, { e: 0.35, kind: 'rampside' });
    segM(111, 322, 132, 292, { e: 0.35, kind: 'rampside' });
    segM(132, 292, 156, 322, { e: 0.35, kind: 'rampside' });
    segM(156, 322, 166, 392, { e: 0.35, kind: 'rampside' });

    // bumpers
    [[196, 235], [328, 235], [262, 325]].forEach((p, i) =>
      circles.push({ x: p[0], y: p[1], r: 27, e: 0.6, kick: 560, kind: 'bumper', tag: i, hit: -9 }));
    // pinos de borracha
    [[165, 590], [360, 590], [262, 505]].forEach((p, i) =>
      circles.push({ x: p[0], y: p[1], r: 9, e: 0.7, kick: 0, kind: 'post', tag: i, hit: -9 }));

    // sensores: raias do topo (0..2), entradas laterais (3,4) e rampa (5)
    sensors.push({ x: 202, y: 86, r: 17, kind: 'lane', tag: 0 },
                 { x: 262, y: 86, r: 17, kind: 'lane', tag: 1 },
                 { x: 322, y: 86, r: 17, kind: 'lane', tag: 2 },
                 { x: 81, y: 745, r: 15, kind: 'inlane', tag: 0 },
                 { x: MIR - 81, y: 745, r: 15, kind: 'inlane', tag: 1 },
                 { x: 522, y: 300, r: 17, kind: 'ramp', tag: 0 });
    // buracos
    holes.push({ x: 100, y: 470, r: 16, kind: 'kickout', ex: 0.75, ey: -0.62, ev: 950, hold: 1.1, n: 0, cd: 0 },
               { x: 425, y: 470, r: 16, kind: 'sink', ex: -0.75, ey: -0.62, ev: 950, hold: 0.8, n: 0, cd: 0 });

    const mkFlip = (s, px) => ({ s, px, py: 900, L: 90, r0: 15, r1: 8.5, rest: 0.52, up: -0.52,
      phi: 0.52, w: 0, pressed: false, tUp: 0.085, tDown: 0.16 });
    const flippers = [mkFlip(1, 157), mkFlip(-1, MIR - 157)];
    // asteroide móvel (aparece a partir do nível 2)
    const rock = { cx: 262, cy: 438, A: 88, w: 1, t: 0, x: 262, y: 438, vx: 0, r: 17, e: 0.85, kick: 360,
      kind: 'rock', active: false, hit: -9 };
    return { segs, circles, sensors, holes, flippers, rock, ramps: [makeRamp(false), makeRamp(true)] };
  }

  // ---- rampas: a bola sobe por um caminho com altura (z) e volta por cima, até a raia do flipper ----
  const RAMP_PTS = [[140, 392, 0], [137, 345, 20], [128, 298, 42], [106, 264, 54], [76, 256, 57], [52, 278, 56], [43, 322, 54],
    [41, 420, 49], [41, 540, 43], [46, 612, 38], [64, 662, 33], [81, 700, 29]];
  function makeRamp(mirror) {
    const P = RAMP_PTS.map(p => [mirror ? MIR - p[0] : p[0], p[1], p[2]]), pts = [];
    const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let k = 0; k < 12; k++) pts.push([0, 1, 2].map(j => cr(p0[j], p1[j], p2[j], p3[j], k / 12)));
    }
    pts.push(P[P.length - 1].slice());
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
    return { mirror, tag: mirror ? 1 : 0, pts, len, total: len[len.length - 1], hit: -9, n: 0, cx: mirror ? MIR - 140 : 140 };
  }
  // ponto e direção do caminho na distância s
  function rampAt(rp, s) {
    let i = 1; while (i < rp.len.length - 1 && rp.len[i] < s) i++;
    const a = rp.pts[i - 1], b = rp.pts[i], l = rp.len[i] - rp.len[i - 1] || 1, t = Math.max(0, Math.min(1, (s - rp.len[i - 1]) / l));
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t, dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l, dz: (b[2] - a[2]) / l };
  }

  const BUMP_PTS = [500, 1000, 1500, 2000];
  const KICKOUT_PTS = [10000, 20000, 50000, 150000];
  const SINK_PTS = [2500, 5000, 7500];

  // ---- desafios (missões): cada um dá um nível novo ----
  const MISSIONS = ['bumper', 'sling', 'lanes', 'holes', 'ramps', 'banks', 'multi', 'rock'];   // do mais fácil ao mais difícil
  function makeMission(level) {
    const type = MISSIONS[(level - 1) % MISSIONS.length], k = Math.floor((level - 1) / MISSIONS.length);
    let goal, text;
    switch (type) {
      case 'lanes': goal = 1 + k; text = goal > 1 ? 'Acenda as 3 raias do topo ' + goal + ' vezes' : 'Acenda as 3 raias do topo'; break;
      case 'bumper': goal = 4 + 2 * level; text = 'Acerte os batedores ' + goal + ' vezes'; break;
      case 'banks': goal = 1 + k; text = goal > 1 ? 'Complete os alvos de um lado ' + goal + ' vezes' : 'Complete os 3 alvos de um lado'; break;
      case 'sling': goal = 4 + level; text = 'Acerte os triângulos ' + goal + ' vezes'; break;
      case 'holes': goal = 2 + k + 1; text = 'Entre ' + goal + ' vezes nos buracos'; break;
      case 'ramps': goal = 2 + k; text = 'Suba ' + goal + ' vezes nas rampas'; break;
      case 'multi': goal = 1; text = 'Faça uma MULTIBOLA (Buraco Negro)'; break;
      default: goal = 3 + k; text = 'Acerte o asteroide ' + goal + ' vezes'; break;
    }
    return { type, goal, n: 0, text, level };
  }

  function create(opts) {
    opts = opts || {};
    const rng = opts.rng || Math.random;
    const T = buildTable();
    const g = {
      T, W, H, R, BALLS, LANE_X, LANE_REST,
      time: 0, state: 'attract', score: 0, ballNo: 1,
      balls: [], input: { left: false, right: false, plunger: false },
      pull: 0, acc: 0, events: [],
      msg: '', msgT: 0, tilted: false, nudge: 0, stateT: 0,
      bumpHits: 0, bonusBase: 0, bonusMult: 1,
      lanes: [false, false, false], tgt: [false, false, false, false, false, false],
      inl: [0, 0], lastBonus: 0, high: opts.high || 0, newRecord: false,
      launchT: 0, ballTime: 0, saved: false,
      level: 1, mission: makeMission(1), multi: false, armed: false, multiT: 0, jackpots: 0,
      gravity: G0, armHits: 0, rampCombo: 0, rampT: -99
    };
    Object.defineProperty(g, 'ball', { get() { return g.balls[0] || g.lastBall || null; } });

    const emit = (t, o) => { const e = o || {}; e.t = t; g.events.push(e); };
    const add = (n, x, y) => { n = n * (g.multi ? 2 : 1); g.score += n; emit('score', { n, x, y }); };
    const say = (m, d) => { g.msg = m; g.msgT = d || 2.2; };

    const timers = [];
    function later(fn, sec) { timers.push({ t: g.time + sec, fn }); }

    function newBall(x, y, vx, vy) {
      return { x, y, vx: vx || 0, vy: vy || 0, cap: null, still: 0, trail: [], ins: [], pinned: false, born: g.time, z: 0, ramp: null };
    }
    function resetBalls() {
      g.balls = [newBall(522.5, LANE_REST, 0, 0)];
      g.pull = 0; g.ballTime = 0;
    }

    // ---- nível e dificuldade ----
    function applyLevel() {
      const diff = Math.min(g.level - 1, 8), fd = Math.min(g.level - 1, 6);
      g.gravity = G0 * (1 + 0.045 * diff);
      T.flippers.forEach(f => { f.L = 90 - fd * 1.5; });
      T.rock.active = g.level >= 2;
      T.rock.w = 0.9 + 0.13 * diff;
    }
    function progress(type, n) {
      const m = g.mission;
      if (m.type !== type || g.tilted) return;
      m.n += n || 1;
      if (m.n >= m.goal) completeMission();
      else emit('mission', { n: m.n, goal: m.goal });
    }
    function completeMission() {
      const L = g.level;
      add(25000 * L, 262, 400);
      g.level++; g.mission = makeMission(g.level); applyLevel();
      g.bonusBase += 2000;
      say('NÍVEL ' + g.level + '! ' + (g.level >= 2 ? 'MAIS DIFÍCIL' : ''), 3);
      emit('level', { level: g.level });
    }

    g.start = function () {
      g.score = 0; g.saved = false; g.ballNo = 1; g.state = 'ready'; g.stateT = 0; g.tilted = false; g.nudge = 0;
      g.bumpHits = 0; g.bonusBase = 0; g.bonusMult = 1; g.newRecord = false;
      g.lanes = [false, false, false]; g.tgt = [false, false, false, false, false, false];
      g.T.holes.forEach(h => { h.n = 0; h.cd = 0; });
      g.level = 1; g.mission = makeMission(1); g.multi = false; g.armed = false; g.armHits = 0; g.jackpots = 0; g.rampCombo = 0; g.rampT = -99; applyLevel();
      g.lastBall = null; resetBalls(); say('SEGURE E SOLTE PARA LANÇAR', 4); emit('start');
    };

    function arm(why) {
      if (g.armed || g.multi) return;
      g.armed = true; say('MULTIBOLA PRONTA! ENTRE NO BURACO NEGRO', 3.2); emit('armed', { why });
    }

    // ---------- colisões ----------
    function hitSeg(s, b, vnIn) {
      const imp = -vnIn;
      if (s.kind === 'sling' && imp > 140 && g.time - s.hit > 0.12) {
        const l = Math.hypot(s.bx - s.ax, s.by - s.ay);
        let nx = -(s.by - s.ay) / l, ny = (s.bx - s.ax) / l;
        if ((b.x - s.ax) * nx + (b.y - s.ay) * ny < 0) { nx = -nx; ny = -ny; }
        // impulso LIMITADO (não soma sempre), senão a bola quica entre os dois estilingues para sempre
        const out = b.vx * nx + b.vy * ny;
        if (out < 520) { b.vx += nx * (520 - out); b.vy += ny * (520 - out); }
        s.hit = g.time; g.bonusBase += 100; add(500, b.x, b.y);
        emit('sling', { tag: s.tag, x: b.x, y: b.y });
        progress('sling');
      } else if (s.kind === 'target' && imp > 60 && g.time - s.hit > 0.15) {
        s.hit = g.time;
        const i = s.tag;
        emit('target', { x: b.x, y: b.y, tag: i });
        if (!g.tgt[i]) {
          g.tgt[i] = true; add(750, b.x, b.y);
          const base = i < 3 ? 0 : 3;
          if (g.tgt[base] && g.tgt[base + 1] && g.tgt[base + 2]) {
            add(5000, b.x, b.y); g.bonusBase += 1000; say('ALVOS COMPLETOS! +5.000', 2.2);
            emit('bank', { x: b.x, y: b.y, side: base ? 'r' : 'l' });
            arm('alvos'); progress('banks');
            later(() => { g.tgt[base] = g.tgt[base + 1] = g.tgt[base + 2] = false; }, 0.9);
          }
        } else add(250, b.x, b.y);
      } else if (imp > 160) {
        emit('wall', { v: imp, x: b.x, y: b.y, k: s.kind });
      }
    }

    function collideSeg(s, b) {
      const abx = s.bx - s.ax, aby = s.by - s.ay, len2 = abx * abx + aby * aby;
      let t = ((b.x - s.ax) * abx + (b.y - s.ay) * aby) / len2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = s.ax + abx * t, cy = s.ay + aby * t;
      const dx = b.x - cx, dy = b.y - cy;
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
        const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty;   // atrito de deslize leve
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
      const cvx = c.vx || 0;
      const vn = (b.vx - cvx) * nx + b.vy * ny;
      if (vn < 0) {
        const k = (1 + c.e) * vn;
        b.vx -= k * nx; b.vy -= k * ny;
        if (c.kind === 'bumper' || c.kind === 'rock') {
          const out = b.vx * nx + b.vy * ny;
          if (out < c.kick) { b.vx += nx * (c.kick - out); b.vy += ny * (c.kick - out); }
          if (g.time - c.hit > 0.08) {
            c.hit = g.time;
            if (c.kind === 'rock') {
              add(500, b.x, b.y); emit('rock', { x: c.x, y: c.y }); progress('rock');
            } else {
              g.bumpHits++; g.armHits++;
              const lvl = Math.min(4, 1 + Math.floor(g.bumpHits / 15));
              g.bonusBase += 100;
              add(BUMP_PTS[lvl - 1], b.x, b.y);
              emit('bumper', { tag: c.tag, x: c.x + nx * c.r, y: c.y + ny * c.r, lvl });
              if (g.bumpHits % 15 === 0 && lvl > 1) say('BATEDORES NÍVEL ' + lvl + '!', 2);
              progress('bumper');
              if (g.armHits >= 20) { g.armHits = 0; arm('bumpers'); }
            }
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
      const ex = b.x - cx, ey = b.y - cy;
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

    // bolas batendo uma na outra (multibola)
    function ballVsBall(a, b) {
      const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, rs = 2 * R;
      if (d2 >= rs * rs || a.cap || b.cap || a.ramp || b.ramp) return;
      const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d, pen = (rs - d) / 2;
      a.x -= nx * pen; a.y -= ny * pen; b.x += nx * pen; b.y += ny * pen;
      const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rv < 0) {
        const j = -(1 + 0.92) * rv / 2;
        a.vx -= j * nx; a.vy -= j * ny; b.vx += j * nx; b.vy += j * ny;
        if (-rv > 120) emit('wall', { v: -rv * 1.4, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, k: 'ball' });
      }
    }

    function sensorsAndHoles(b) {
      T.sensors.forEach((s, i) => {
        const inside = Math.hypot(b.x - s.x, b.y - s.y) < s.r;
        if (inside && !b.ins[i]) onSensor(s, b);
        b.ins[i] = inside;
      });
      if (b.cap) return;
      const sp = Math.hypot(b.vx, b.vy);
      for (const h of T.holes) {
        if (h.cd > g.time) continue;
        if (Math.hypot(b.x - h.x, b.y - h.y) < h.r * (h.kind === 'sink' && g.armed ? 1.35 : 1.1) && sp < 1500) {
          b.cap = { h, until: g.time + h.hold, multi: false }; b.x = h.x; b.y = h.y; b.vx = b.vy = 0;
          g.bonusBase += 500;
          if (h.kind === 'kickout') {
            let n;
            if (g.multi) { n = 100000 * g.level; g.jackpots++; say('JACKPOT! ' + n.toLocaleString('pt-BR'), 3); emit('jackpot', { x: h.x, y: h.y }); }
            else { n = KICKOUT_PTS[h.n % KICKOUT_PTS.length]; say('HIPERESPAÇO ' + n.toLocaleString('pt-BR'), 2.2); }
            h.n++; add(n, h.x, h.y);
          } else if (g.armed && !g.multi) {
            b.cap.multi = true; b.cap.until = g.time + 1.3; g.armed = false;
            add(5000, h.x, h.y); say('BURACO NEGRO — MULTIBOLA!', 2.5); h.n++;
          } else {
            const n = SINK_PTS[h.n % SINK_PTS.length]; h.n++; add(n, h.x, h.y);
            say('BURACO NEGRO ' + n.toLocaleString('pt-BR'), 2.2);
          }
          emit('hole', { x: h.x, y: h.y, kind: h.kind, multi: b.cap.multi });
          progress('holes');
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
            emit('bank', { x: s.x, y: s.y, side: 't' });
            arm('raias'); progress('lanes');
            later(() => { g.lanes = [false, false, false]; }, 0.9);
          }
        } else add(200, s.x, s.y);
      } else if (s.kind === 'inlane') {
        emit('rollover', { x: s.x, y: s.y }); add(2000, s.x, s.y); g.bonusBase += 200; g.inl[s.tag] = g.time;
      } else if (s.kind === 'ramp') {
        if (b.vy < 0) { emit('rollover', { x: s.x, y: s.y }); add(500, s.x, s.y); }
      }
    }

    // ---------- rampas ----------
    function enterRamp(b) {
      for (const rp of T.ramps) {
        if (b.y < 388 && b.y > 335 && Math.abs(b.x - rp.cx) < 30 && b.vy < 0) {
          b.ramp = { rp, s: Math.max(0, 392 - b.y), v: Math.hypot(b.vx * 0.7, b.vy) * 1.12, top: false };
          emit('rampIn', { x: b.x, y: b.y, tag: rp.tag }); return true;
        }
      }
      return false;
    }
    function rampStep(b) {
      const q = b.ramp, rp = q.rp, p = rampAt(rp, q.s);
      q.v += (g.gravity * p.dy - 500 * p.dz) * STEP; q.v *= 1 - 0.35 * STEP;
      if (q.top && q.v > 620) q.v = 620;                     // desce com calma, dá para preparar o flipper
      if (q.top && q.v < 90) q.v = 90;
      q.s += q.v * STEP;
      if (!q.top && p.y < 285 && q.s > rp.total * 0.24) {      // passou do alto: valeu a rampa
        q.top = true; rp.hit = g.time; rp.n++; g.bonusBase += 300;
        const combo = g.rampCombo && g.time - g.rampT < 9 ? Math.min(5, g.rampCombo + 1) : 1; g.rampCombo = combo; g.rampT = g.time;
        add(3000 * combo, b.x, b.y); say(combo > 1 ? 'RAMPA EM SEQUÊNCIA x' + combo + '!' : 'RAMPA!', 1.8);
        emit('ramp', { x: b.x, y: b.y, tag: rp.tag, combo }); progress('ramps');
      }
      if (q.s <= 0) {                                          // faltou força: volta por onde entrou
        b.ramp = null; b.z = 0; b.x = rp.cx; b.y = 394; b.vx = (rng() - 0.5) * 60; b.vy = Math.max(60, -q.v); return;
      }
      const e = rampAt(rp, Math.min(q.s, rp.total));
      b.x = e.x; b.y = e.y; b.z = e.z; b.vx = e.dx * q.v; b.vy = e.dy * q.v;
      if (q.s >= rp.total) { b.ramp = null; b.vx = 0; b.vy = Math.min(260, Math.max(80, b.vy)); emit('rampOut', { x: b.x, y: b.y, tag: rp.tag }); }
    }

    // ---------- passo de física ----------
    function substep() {
      for (const f of T.flippers) {
        const want = f.pressed ? f.up : f.rest;
        const spd = Math.abs(f.up - f.rest) / (f.pressed ? f.tUp : f.tDown);
        const old = f.phi;
        if (f.phi < want) f.phi = Math.min(want, f.phi + spd * STEP);
        else if (f.phi > want) f.phi = Math.max(want, f.phi - spd * STEP);
        f.w = (f.phi - old) / STEP;
      }
      const rk = T.rock;
      rk.t += STEP; rk.x = rk.cx + rk.A * Math.sin(rk.w * rk.t); rk.y = rk.cy + 14 * Math.sin(rk.w * rk.t * 1.7);
      rk.vx = rk.A * rk.w * Math.cos(rk.w * rk.t);
      if (g.state === 'drain') return;
      const k = 1 - DRAG * STEP, gy = g.gravity * STEP;
      for (const b of g.balls) {
        if (b.cap || b.pinned) continue;
        if (b.ramp) { rampStep(b); continue; }
        if (b.z > 0) { b.fall = (b.fall || 0) + 1600 * STEP; b.z = Math.max(0, b.z - b.fall * STEP); if (!b.z) b.fall = 0; }
        b.vy += gy; b.vx *= k; b.vy *= k;
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > MAXV) { b.vx *= MAXV / sp; b.vy *= MAXV / sp; }
        b.x += b.vx * STEP; b.y += b.vy * STEP;
        for (let pass = 0; pass < 3; pass++) {
          let any = false;
          for (const s of T.segs) if (collideSeg(s, b)) any = true;
          for (const c of T.circles) if (collideCircle(c, b)) any = true;
          if (rk.active && collideCircle(rk, b)) any = true;
          for (const f of T.flippers) if (collideFlipper(f, b)) any = true;
          if (!any) break;
        }
        if (enterRamp(b)) continue;
        sensorsAndHoles(b);
      }
      if (g.balls.length > 1) for (let i = 0; i < g.balls.length; i++) for (let j = i + 1; j < g.balls.length; j++) ballVsBall(g.balls[i], g.balls[j]);
    }

    // ---------- atualização por quadro ----------
    g.update = function (dt) {
      if (dt > 0.05) dt = 0.05;
      g.time += dt; g.stateT += dt;
      if (g.msgT > 0) g.msgT -= dt;
      for (let i = timers.length - 1; i >= 0; i--) if (timers[i].t <= g.time) { const f = timers[i].fn; timers.splice(i, 1); f(); }
      if (g.state === 'attract' || g.state === 'over') return;
      const inp = g.input;
      g.nudge = Math.max(0, g.nudge - dt);

      // flippers (botões)
      const can = (g.state === 'play' || g.state === 'ready') && !g.tilted;
      const wants = [inp.left && can, inp.right && can];
      T.flippers.forEach((f, i) => {
        if (wants[i] && !f.pressed) {
          f.pressed = true; emit('flipUp', { i });
          const L = g.lanes; // gira as luzes das raias, como na mesa de verdade
          if (g.state === 'play' && !(L[0] && L[1] && L[2])) g.lanes = i === 0 ? [L[1], L[2], L[0]] : [L[2], L[0], L[1]];
        } else if (!wants[i] && f.pressed) { f.pressed = false; emit('flipDown', { i }); }
      });

      // mola: qualquer bola parada na rampa pode ser lançada
      const lb = g.balls.find(b => b.x > LANE_X && b.y > 930 && Math.hypot(b.vx, b.vy) < 60 && !b.cap);
      g.balls.forEach(b => { b.pinned = false; });
      if (can && lb) {
        if (inp.plunger) {
          if (g.pull === 0) emit('pull');
          g.pull = Math.min(1, g.pull + dt / 1.1);
          lb.y = LANE_REST + g.pull * 26; lb.vx = lb.vy = 0; lb.pinned = true;
        } else if (g.pull > 0) {
          let p = g.pull; if (p < 0.25) p = 0.9; // toque rápido = lançamento forte
          const v = 500 + 1500 * p * (1 + 0.1 * rng());
          lb.y = LANE_REST; lb.vx = 0; lb.vy = -Math.min(v, MAXV);
          g.pull = 0; g.launchT = g.time; emit('launch', { p });
          if (g.state === 'ready') { g.state = 'play'; g.stateT = 0; }
        }
      } else if (g.pull > 0) g.pull = 0;

      g.acc += dt;
      while (g.acc >= STEP) { g.acc -= STEP; substep(); }
      g.ballTime += dt;

      for (const b of g.balls) {
        // buracos: soltar a bola (e fazer a multibola)
        if (b.cap && g.time >= b.cap.until) {
          const h = b.cap.h, multi = b.cap.multi; b.cap = null; h.cd = g.time + 0.5;
          b.vx = h.ex * h.ev * (0.9 + 0.2 * rng()); b.vy = h.ey * h.ev * (0.9 + 0.2 * rng());
          emit('eject', { x: h.x, y: h.y });
          if (multi) {
            const extra = g.level >= 4 ? 2 : 1;
            for (let i = 0; i < extra; i++) {
              const a = Math.atan2(h.ey, h.ex) + (i % 2 ? 0.5 : -0.5) * (1 + (i >> 1) * 0.5);
              g.balls.push(newBall(h.x, h.y, Math.cos(a) * h.ev * 0.95, Math.sin(a) * h.ev * 0.95));
            }
            g.multi = true; g.multiT = g.time; g.lastBall = null;
            emit('multiball', { n: g.balls.length, x: h.x, y: h.y });
            progress('multi');
          }
        }
        // bola parada em lugar errado: dá um empurrãozinho
        const sp = Math.hypot(b.vx, b.vy);
        if (g.state === 'play' && !b.cap && !b.ramp && sp < 6 && !(b.x > LANE_X)) {
          b.still += dt;
          const onFlipper = T.flippers.some(f => f.pressed && Math.hypot(b.x - f.px, b.y - f.py) < f.L + 30);
          if (b.still > (onFlipper ? 6 : 1.2)) { b.vx += (rng() < 0.5 ? -1 : 1) * 70; b.vy -= 40; b.still = 0; }
        } else b.still = 0;
        b.trail.push(b.x, b.y); if (b.trail.length > 14) b.trail.splice(0, 2);
      }

      // bolas perdidas / fora da mesa
      for (let i = g.balls.length - 1; i >= 0; i--) {
        const b = g.balls[i];
        const out = !b.cap && (b.x < -30 || b.x > W + 30 || b.y < -60);
        const drained = g.state === 'play' && !b.cap && b.y > 990 && b.x < LANE_X + 5;
        if (!out && !drained) continue;
        if (out && g.balls.length === 1) { resetBalls(); if (g.state === 'play') g.state = 'ready'; continue; }
        // "bola salva": caiu logo depois do lançamento, joga de novo (uma vez por bola)
        if (g.balls.length === 1 && !g.tilted && !g.saved && g.time - g.launchT < 10) { g.saved = true; resetBalls(); g.state = 'ready'; g.stateT = 0; say('BOLA SALVA! JOGUE DE NOVO', 3); emit('ballSave'); continue; }
        g.lastBall = b; g.balls.splice(i, 1);
        if (g.balls.length === 0) loseBall();
        else {
          emit('ballLost', { x: Math.min(500, Math.max(30, b.x)) });
          if (g.multi && g.balls.length < 2) { g.multi = false; say('MULTIBOLA ENCERRADA', 2); emit('multiEnd'); }
        }
      }
      if (g.state === 'drain' && g.stateT > 3.0) nextBall();
    };

    function loseBall() {
      g.state = 'drain'; g.stateT = 0; g.multi = false; g.armed = false;
      emit('drain');
      if (g.tilted) { g.lastBonus = 0; say('SACUDIU DEMAIS: SEM BÔNUS', 2.8); }
      else {
        g.lastBonus = g.bonusBase * g.bonusMult;
        if (g.lastBonus > 0) { g.score += g.lastBonus; say('BÔNUS ' + g.bonusBase.toLocaleString('pt-BR') + ' x' + g.bonusMult + ' = ' + g.lastBonus.toLocaleString('pt-BR'), 2.8); emit('bonus'); }
        else say('BOLA PERDIDA', 2.4);
      }
    }

    function nextBall() {
      if (g.ballNo >= BALLS) {
        g.state = 'over'; g.stateT = 0; g.lastBall = null;
        if (g.score > g.high) { g.high = g.score; g.newRecord = true; }
        say('', 0); emit('over');
        return;
      }
      g.ballNo++; g.saved = false; g.state = 'ready'; g.stateT = 0; g.tilted = false; g.nudge = 0;
      g.bonusBase = 0; g.bonusMult = 1; T.flippers.forEach(f => { f.pressed = false; });
      g.lastBall = null; resetBalls(); say('BOLA ' + g.ballNo, 2.2); emit('nextBall');
    }

    // empurrão na mesa (tilt)
    g.nudgeTable = function (dir) {
      if (g.state !== 'play' || g.tilted) return;
      for (const b of g.balls) { if (b.cap || b.ramp) continue; if (dir === 0) b.vy -= 130; else b.vx += dir * 140; }
      g.nudge += 0.45; emit('nudge');
      if (g.nudge > 1.4) { g.tilted = true; g.multi = false; T.flippers.forEach(f => { f.pressed = false; }); say('SACUDIU DEMAIS!', 3); emit('tilt'); }
      else if (g.nudge > 0.8) say('CUIDADO!', 1.2);
    };

    return g;
  }

  const api = { create, buildTable, rampAt, makeMission, W, H, R, G: G0, STEP, BALLS, LANE_X, MIR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PinEngine = api;
})(typeof self !== 'undefined' ? self : this);
