/* Robô do Come-Come: anda até a bolinha mais perto fugindo dos fantasmas (para os testes). */
'use strict';
const E = require('./engine.js');
const { DX, DY } = E;
function open(g, x, y) { const c = g.tileAt(x, y); return c !== '#' && c !== 'H' && c !== '-'; }
function bot(g, opts) {
  opts = opts || {};
  const pc = g.pac, px = Math.floor(pc.x), py = Math.floor(pc.y);
  const danger = new Map();
  if (!opts.brave) for (const gh of g.ghosts) {
    if (gh.st === 'house' || gh.st === 'eaten' || gh.st === 'enter' || gh.fr) continue;
    const gx = Math.floor(gh.x), gy = Math.floor(gh.y);
    // marca tiles perto do fantasma (distância no labirinto <= 4)
    const q = [[gx, gy, 0]], seen = new Set([gx + ',' + gy]);
    while (q.length) { const [x, y, d] = q.shift(); danger.set(x + ',' + y, d); if (d >= 4) continue; for (let k = 0; k < 4; k++) { const nx = x + DX[k], ny = y + DY[k], kk = ((nx + 28) % 28) + ',' + ny; if (!seen.has(kk) && open(g, nx, ny)) { seen.add(kk); q.push([nx, ny, d + 1]); } } }
  }
  const wantPellet = !opts.brave && g.frT <= 0 && [...danger.values()].some(d => d <= 3);
  { const c0 = g.grid[py][px]; if ((c0 === '.' || c0 === 'o') && pc.dir >= 0) { const ahead = (DX[pc.dir] !== 0) ? (DX[pc.dir] > 0 ? pc.x < px + 0.5 : pc.x > px + 0.5) : (DY[pc.dir] > 0 ? pc.y < py + 0.5 : pc.y > py + 0.5); if (ahead) return pc.dir; } }
  // BFS a partir do pac
  const q = [[px, py, -1]], seen = new Set([px + ',' + py]);
  let head = 0;
  while (head < q.length) {
    const [x, y, first] = q[head++];
    const c = g.grid[y][x];
    if (!(x === px && y === py) && (c === '.' || c === 'o')) { if (first >= 0) return first; }
    for (let k = 0; k < 4; k++) {
      const nx = ((x + DX[k]) + 28) % 28, ny = y + DY[k];
      if (!open(g, x + DX[k], ny)) continue;
      const kk = nx + ',' + ny; if (seen.has(kk)) continue;
      if (danger.has(kk) && !(x === px && y === py && danger.get(kk) > 1 && false)) continue;
      seen.add(kk); q.push([nx, ny, first < 0 ? k : first]);
    }
  }
  // sem caminho seguro: foge para onde houver espaço
  for (let k = 0; k < 4; k++) if (open(g, px + DX[k], py + DY[k]) && !danger.has((((px + DX[k]) + 28) % 28) + ',' + (py + DY[k]))) return k;
  return pc.dir;
}
module.exports = { bot };
