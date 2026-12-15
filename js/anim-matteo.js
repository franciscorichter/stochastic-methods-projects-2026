// Matteo Carrer -- a tennis game as an absorbing Markov chain.
// The chain, its fundamental matrix and every simulation are computed here.

const PTS = ['0', '15', '30', '40'];
// the 18 transient scores, in order of points played; then WON, LOST
function tennisStates() {
  const S = [];
  for (let n = 0; n <= 6; n++) for (let a = Math.min(n, 3); a >= 0; a--) { const b = n - a; if (b <= 3) S.push({ a, b, name: (a === 3 && b === 3) ? 'deuce' : `${PTS[a]}–${PTS[b]}` }); }
  S.push({ a: 4, b: 3, name: 'ad in' }, { a: 3, b: 4, name: 'ad out' });
  return S;
}
const TS = tennisStates();
const tsIndex = (a, b) => TS.findIndex((s) => s.a === a && s.b === b);
// next state after a point: index, or 'W' / 'L'
function tNext(i, won) {
  const { a, b } = TS[i];
  if (a === 4) return won ? 'W' : tsIndex(3, 3);
  if (b === 4) return won ? tsIndex(3, 3) : 'L';
  if (a === 3 && b === 3) return won ? tsIndex(4, 3) : tsIndex(3, 4);
  if (won) return a === 3 ? 'W' : tsIndex(a + 1, b);
  return b === 3 ? 'L' : tsIndex(a, b + 1);
}
function solve(A, B) { // Gauss-Jordan, A n x n, B n x m; returns A^{-1} B
  const n = A.length, m = B[0].length, M = A.map((r, i) => [...r, ...B[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c]; for (let j = 0; j < n + m; j++) M[c][j] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; if (f) for (let j = 0; j < n + m; j++) M[r][j] -= f * M[c][j]; }
  }
  return M.map((r) => r.slice(n));
}
function tennisChain(p) {
  const n = TS.length, Q = Array.from({ length: n }, () => new Array(n).fill(0)), R = Array.from({ length: n }, () => [0, 0]);
  for (let i = 0; i < n; i++) for (const [won, pr] of [[true, p], [false, 1 - p]]) {
    const j = tNext(i, won); if (j === 'W') R[i][0] += pr; else if (j === 'L') R[i][1] += pr; else Q[i][j] += pr;
  }
  const IQ = Q.map((r, i) => r.map((x, j) => (i === j ? 1 : 0) - x));
  const I = Q.map((r, i) => r.map((x, j) => (i === j ? 1 : 0)));
  const N = solve(IQ, I), B = solve(IQ, R);
  return { Q, R, N, win: B[0][0], points: N[0].reduce((a, b) => a + b, 0) };
}
const pGame = (p) => tennisChain(p).win;
function pTiebreak(p) {
  const q = 1 - p, memo = new Map();
  const f = (a, b) => {
    if (a >= 7 && a - b >= 2) return 1; if (b >= 7 && b - a >= 2) return 0;
    if (a === b && a >= 6) return p * p / (p * p + q * q);
    const key = a * 100 + b; if (memo.has(key)) return memo.get(key);
    const v = p * f(a + 1, b) + q * f(a, b + 1); memo.set(key, v); return v;
  };
  return f(0, 0);
}
function pSet(p) {
  const g = pGame(p), tb = pTiebreak(p), memo = new Map();
  const f = (a, b) => {
    if (a >= 6 && a - b >= 2) return 1; if (b >= 6 && b - a >= 2) return 0;
    if (a === 6 && b === 6) return tb;
    const key = a * 100 + b; if (memo.has(key)) return memo.get(key);
    const v = g * f(a + 1, b) + (1 - g) * f(a, b + 1); memo.set(key, v); return v;
  };
  return f(0, 0);
}
const scoreText = (i) => TS[i].name;

// ----------------------------------------------- 2: the chain, walked
register('gameChain', (v) => {
  const p = 0.55, dx = (v.W - 160) / 8.2, dy = Math.min(62, (v.H - 120) / 9), x0 = 70, cy = v.H / 2;
  const posOf = (i) => {
    const { a, b } = TS[i];
    if (a === 4) return [x0 + 7 * dx, cy - dy];
    if (b === 4) return [x0 + 7 * dx, cy + dy];
    return [x0 + (a + b) * dx, cy + (b - a) * dy];
  };
  const yW = cy - 4.6 * dy, yL = cy + 4.6 * dy;
  const tgt = (i, j) => j === 'W' ? [posOf(i)[0] + dx * 0.7, yW] : j === 'L' ? [posOf(i)[0] + dx * 0.7, yL] : posOf(j);
  let r, cur, nxt, prog, tw, hot, games, loops;
  return {
    reset() { r = RNG(31); cur = 0; nxt = null; prog = 0; tw = 0; hot = new Map(); games = [0, 0]; loops = 0; },
    frame(t, dt) {
      const g = v.g;
      // the absorbing rules
      g.save(); g.lineWidth = 6;
      g.strokeStyle = rgba(COL.green, 0.5); g.beginPath(); g.moveTo(x0 + 3 * dx, yW); g.lineTo(x0 + 8.2 * dx, yW); g.stroke();
      g.strokeStyle = rgba(COL.crimson, 0.5); g.beginPath(); g.moveTo(x0 + 3 * dx, yL); g.lineTo(x0 + 8.2 * dx, yL); g.stroke(); g.restore();
      text(g, `game won  ${games[0]}`, x0 + 8.2 * dx, yW - 24, { size: 22, al: 'right', c: COL.green, st: 'bold' });
      text(g, `game lost  ${games[1]}`, x0 + 8.2 * dx, yL + 26, { size: 22, al: 'right', c: COL.crimson, st: 'bold' });
      // edges
      for (let i = 0; i < TS.length; i++) for (const won of [true, false]) {
        const j = tNext(i, won), a = posOf(i), b = tgt(i, j), key = `${i}${won}`, h = hot.get(key) || 0;
        g.save(); g.strokeStyle = won ? rgba(COL.green, 0.25 + 0.6 * h) : rgba(COL.crimson, 0.25 + 0.6 * h); g.lineWidth = 1.6 + 3 * h;
        g.beginPath();
        if (j !== 'W' && j !== 'L' && posOf(j)[0] < a[0]) { const m = [(a[0] + b[0]) / 2 + (won ? 0 : 0), (a[1] + b[1]) / 2]; g.moveTo(...a); g.quadraticCurveTo(m[0] - 30, m[1] + (won ? 34 : -34), ...b); }
        else { g.moveTo(...a); g.lineTo(...b); }
        g.stroke(); g.restore();
      }
      for (const [kk, h] of hot) hot.set(kk, Math.max(0, h - dt * 0.6));
      // nodes
      for (let i = 0; i < TS.length; i++) {
        const [x, y] = posOf(i), deuce = TS[i].name === 'deuce' || TS[i].a === 4 || TS[i].b === 4;
        g.beginPath(); g.arc(x, y, 25, 0, 2 * Math.PI); g.fillStyle = deuce ? rgba(COL.gold, 0.22) : COL.paper; g.fill();
        g.lineWidth = 1.8; g.strokeStyle = COL.indigo; g.stroke();
        text(g, TS[i].name, x, y, { size: TS[i].name.length > 5 ? 13 : 15, al: 'center' });
      }
      // the token
      tw += dt; const every = t < 8 ? 0.55 : 0.16;
      if (nxt === null && tw > every) { tw = 0; const won = r.u() < p; nxt = tNext(cur, won); hot.set(`${cur}${won}`, 1); prog = 0; if (TS[cur].a === 4 || TS[cur].b === 4) if (nxt !== 'W' && nxt !== 'L') loops++; }
      let pos = posOf(cur);
      if (nxt !== null) {
        prog += dt / (every * 0.7); const a = posOf(cur), b = tgt(cur, nxt), u = ease(prog);
        pos = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
        if (prog >= 1) { if (nxt === 'W' || nxt === 'L') { games[nxt === 'W' ? 0 : 1]++; cur = 0; } else cur = nxt; nxt = null; }
      }
      g.fillStyle = COL.ink; g.beginPath(); g.arc(pos[0], pos[1], 10, 0, 2 * Math.PI); g.fill();
      text(g, `back to deuce: ${loops}`, x0 + 6.5 * dx, cy + 2.6 * dy, { size: 19, al: 'center', c: COL.slate, st: 'italic' });
      text(g, '↗ point won, p = 0.55     ↘ point lost, q = 0.45', x0, v.H - 12, { size: 20, c: COL.slate, bl: 'bottom' });
    },
  };
});

// --------------------------------- 3: N = I + Q + Q^2 + ..., as a heat map
register('fundamental', (v) => {
  const C = tennisChain(0.55), n = TS.length;
  const side = Math.min(v.H - 60, v.W - 330), cell = side / n, x0 = 110, y0 = 10;
  let maxN = 0; for (const r of C.N) for (const x of r) maxN = Math.max(maxN, x);
  const mm = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
  let S, Qn, it, tw;
  return {
    reset() { S = C.Q.map((r, i) => r.map((_, j) => (i === j ? 1 : 0))); Qn = S.map((r) => [...r]); it = 0; tw = 0; },
    frame(t, dt) {
      const g = v.g;
      tw += dt; while (tw > 0.45 && it < 40) { tw -= 0.45; Qn = mm(Qn, C.Q); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S[i][j] += Qn[i][j]; it++; }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = S[i][j] / maxN;
        g.fillStyle = x > 0.001 ? rgba(COL.indigo, 0.08 + 0.92 * Math.sqrt(x)) : rgba(COL.slate, 0.07);
        g.fillRect(x0 + j * cell + 1, y0 + i * cell + 1, cell - 2, cell - 2);
      }
      g.strokeStyle = COL.crimson; g.lineWidth = 2.5; g.strokeRect(x0, y0, side, cell);
      for (let i = 0; i < n; i++) text(g, TS[i].name, x0 - 8, y0 + (i + 0.5) * cell, { size: 14, al: 'right', c: i === 0 ? COL.crimson : COL.slate });
      text(g, 'from score (rows) → expected visits to score (columns)', x0, y0 + side + 24, { size: 20, c: COL.slate, st: 'italic' });
      const pts = S[0].reduce((a, b) => a + b, 0);
      const win = S[0].reduce((s, x, j) => s + x * C.R[j][0], 0);
      const L = x0 + side + 30;
      text(g, `n = ${it}`, L, y0 + 20, { size: 28 });
      text(g, 'row 0–0:', L, y0 + 80, { size: 22, c: COL.crimson });
      text(g, `P(win) = ${win.toFixed(3)}`, L, y0 + 116, { size: 24 });
      text(g, `E[points] = ${pts.toFixed(2)}`, L, y0 + 150, { size: 24 });
      text(g, `exact: ${C.win.toFixed(3)}, ${C.points.toFixed(2)}`, L, y0 + 196, { size: 20, c: COL.slate, st: 'italic' });
    },
  };
});

// --------------------------- 4: 100 000 games per p, and the ten z-scores
register('tennisSim', (v) => {
  const ps = [0.5, 0.55, 0.6, 0.65, 0.7], NG = 100000;
  const th = ps.map((p) => tennisChain(p));
  const A = new Plot(v.g, { x: 100, y: 20, w: v.W * 0.48, h: v.H - 110 }, [0.45, 0.75], [0.4, 1]);
  const Z = new Plot(v.g, { x: v.W * 0.48 + 190, y: 40, w: v.W * 0.52 - 220, h: v.H - 130 }, [-3.2, 3.2], [0, 0.5]);
  let r, res, next;
  return {
    reset() { r = RNG(2026); res = []; next = 0; },
    frame(t) {
      const g = v.g;
      while (next < ps.length && t > 0.6 + next * 0.8) {
        const p = ps[next]; let w = 0, sp = 0, sp2 = 0;
        for (let i = 0; i < NG; i++) { let s = 0, k = 0; for (;;) { const j = tNext(s, r.u() < p); k++; if (j === 'W') { w++; break; } if (j === 'L') break; s = j; } sp += k; sp2 += k * k; }
        const m = w / NG, se = Math.sqrt(m * (1 - m) / NG), mp = sp / NG, sep = Math.sqrt((sp2 / NG - mp * mp) / NG);
        res.push({ p, m, se, z: (m - th[next].win) / se, zp: (mp - th[next].points) / sep }); next++;
      }
      A.fn(pGame, 0.45, 0.75, { c: COL.indigo, w: 2.4 }, 120);
      for (const q of res) { A.dot(q.p, q.m, 6, COL.crimson); A.label(`${q.m.toFixed(3)}`, q.p, q.m, { dx: 12, dy: 16, size: 19, c: COL.crimson }); }
      A.axes({ xt: [0.5, 0.55, 0.6, 0.65, 0.7], yt: [0.4, 0.6, 0.8, 1], xf: (x) => x.toFixed(2), xl: 'p, points', yl: 'P(win the game)' });
      A.label('theory', 0.66, pGame(0.66), { dx: -16, dy: -16, al: 'right', c: COL.indigo, size: 20, st: 'italic' });
      // z panel
      Z.rect(-2, 2, 0, 0.5, { fill: rgba(COL.green, 0.1) });
      Z.fn((z) => phi(z), -3.2, 3.2, { c: COL.slate, w: 1.5 });
      res.forEach((q, i) => { Z.dot(clamp(q.z, -3.1, 3.1), 0.06 + 0.03 * i, 7, COL.crimson); Z.dot(clamp(q.zp, -3.1, 3.1), 0.25 + 0.03 * i, 7, COL.indigo, 1, true); });
      Z.axes({ xt: [-2, 0, 2], xl: 'z', noY: true });
      Z.label('● P(win)', -3.1, 0.47, { c: COL.crimson, size: 20 });
      Z.label('○ E[points]', -3.1, 0.43, { c: COL.indigo, size: 20 });
      if (res.length === ps.length) {
        const all = res.flatMap((q) => [q.z, q.zp]), inside = all.filter((z) => Math.abs(z) < 2).length;
        text(g, `${inside} of 10 within ±2`, Z.b.x + Z.b.w / 2, Z.b.y + Z.b.h + 80, { size: 23, al: 'center', c: COL.green });
      }
    },
  };
});

// ------------------------------- 5: a set, probability flowing over scores
register('setFlow', (v) => {
  const G = pGame(0.55), TB = pTiebreak(0.55), M = 8;
  const won = (a, b) => (a >= 6 && a - b >= 2) || (a === 7 && b === 6);
  const lost = (a, b) => (b >= 6 && b - a >= 2) || (b === 7 && a === 6);
  const side = Math.min(v.H - 90, v.W * 0.62), cell = side / M, x0 = 70, y0 = 10;
  let mass, absW, absL, gN, tw;
  return {
    reset() { mass = Array.from({ length: M }, () => new Array(M).fill(0)); mass[0][0] = 1; absW = 0; absL = 0; gN = 0; tw = 0; },
    frame(t, dt) {
      const g = v.g;
      tw += dt;
      while (tw > 0.85 && gN < 13) {
        tw -= 0.85; gN++;
        const nm = Array.from({ length: M }, () => new Array(M).fill(0));
        for (let a = 0; a < M; a++) for (let b = 0; b < M; b++) {
          const x = mass[a][b]; if (!x || won(a, b) || lost(a, b)) { if (x) nm[a][b] += x; continue; }
          if (a === 6 && b === 6) { nm[7][6] += x * TB; nm[6][7] += x * (1 - TB); continue; }
          nm[a + 1][b] += x * G; nm[a][b + 1] += x * (1 - G);
        }
        mass = nm;
        absW = 0; absL = 0; for (let a = 0; a < M; a++) for (let b = 0; b < M; b++) { if (won(a, b)) absW += mass[a][b]; if (lost(a, b)) absL += mass[a][b]; }
      }
      for (let a = 0; a < M; a++) for (let b = 0; b < M; b++) {
        const reach = a + b <= 13 && !(a === 7 && b < 5) && !(b === 7 && a < 5) && !(a === 7 && b === 7);
        if (!reach) continue;
        const X = x0 + a * cell, Y = y0 + (M - 1 - b) * cell, x = mass[a][b];
        const base = won(a, b) ? COL.green : lost(a, b) ? COL.crimson : COL.indigo;
        g.fillStyle = rgba(COL.slate, 0.07); g.fillRect(X + 2, Y + 2, cell - 4, cell - 4);
        if (x > 0) { g.fillStyle = rgba(base, Math.min(1, 0.12 + 2.2 * Math.sqrt(x) * 0.6)); g.fillRect(X + 2, Y + 2, cell - 4, cell - 4); }
        text(g, `${a}–${b}`, X + cell / 2, Y + cell / 2, { size: 16, al: 'center', c: x > 0.08 ? COL.paper : COL.slate });
      }
      g.strokeStyle = COL.crimson; g.lineWidth = 2.5; g.strokeRect(x0 + 6 * cell + 2, y0 + (M - 7) * cell + 2, cell - 4, cell - 4);
      text(g, 'your games →', x0 + side / 2, y0 + side + 22, { size: 20, al: 'center', c: COL.slate, st: 'italic' });
      g.save(); g.translate(x0 - 22, y0 + side / 2); g.rotate(-Math.PI / 2); text(g, "opponent's games →", 0, 0, { size: 20, al: 'center', c: COL.slate, st: 'italic' }); g.restore();
      const L = x0 + side + 40;
      text(g, `after ${gN} games`, L, y0 + 30, { size: 26 });
      text(g, `set won ${absW.toFixed(3)}`, L, y0 + 84, { size: 26, c: COL.green, st: 'bold' });
      text(g, `set lost ${absL.toFixed(3)}`, L, y0 + 124, { size: 26, c: COL.crimson, st: 'bold' });
      text(g, `still playing ${Math.max(0, 1 - absW - absL).toFixed(3)}`, L, y0 + 164, { size: 22, c: COL.indigo });
      text(g, '6–6: tiebreak', L, y0 + 230, { size: 20, c: COL.slate, st: 'italic' });
      text(g, `game won w.p. ${G.toFixed(3)}`, L, y0 + 262, { size: 20, c: COL.slate, st: 'italic' });
    },
  };
});

// ------------------------------------- 6: point -> game -> set, as curves
register('amplify', (v) => {
  const P = new Plot(v.g, { x: 110, y: 20, w: v.W - 150, h: v.H - 110 }, [0.35, 0.75], [0, 1]);
  const grid = []; for (let i = 0; i <= 80; i++) { const p = 0.35 + 0.4 * i / 80; grid.push([p, pGame(p), pSet(p)]); }
  return {
    reset() {},
    frame(t) {
      const g = v.g, fixed = v.step >= 1;
      const p = fixed ? 0.5 : 0.55 + 0.13 * Math.sin(t * 0.7) * Math.min(1, t / 2) - 0.0;
      P.line([[0.35, 0.35], [0.75, 0.75]], { c: COL.slate, w: 1.5, dash: [5, 4] });
      P.line(grid.map((q) => [q[0], q[1]]), { c: COL.indigo, w: 3 });
      P.line(grid.map((q) => [q[0], q[2]]), { c: COL.crimson, w: 3 });
      P.label('point', 0.74, 0.74, { dy: 18, al: 'right', size: 21, c: COL.slate, st: 'italic' });
      P.label('game', 0.735, pGame(0.735), { dy: 22, al: 'right', size: 21, c: COL.indigo, st: 'italic' });
      P.label('set', 0.585, pSet(0.585), { dx: 14, dy: 10, size: 21, c: COL.crimson, st: 'italic' });
      const pg = pGame(p), psx = pSet(p);
      P.line([[p, 0], [p, psx]], { c: COL.ink, w: 1.4, dash: [3, 4] });
      for (const [y, c] of [[p, COL.slate], [pg, COL.indigo], [psx, COL.crimson]]) { P.line([[0.35, y], [p, y]], { c: rgba(c, 0.6), w: 1.2, dash: [3, 4] }); P.dot(p, y, 7, c); }
      P.axes({ xt: [0.4, 0.5, 0.55, 0.6, 0.7], yt: [0, 0.25, 0.5, 0.75, 1], xf: (x) => `${Math.round(100 * x)}%`, yf: (y) => `${Math.round(100 * y)}%`, xl: 'points won', yl: 'won' });
      text(g, `points ${(100 * p).toFixed(1)}%  →  games ${(100 * pg).toFixed(1)}%  →  sets ${(100 * psx).toFixed(1)}%`, P.X(0.43), P.Y(0.08), { size: 25 });
    },
  };
});

// ------------------------------------------- 7: the odds at deuce, squared
register('odds', (v) => {
  const ps = [0.5, 0.52, 0.55, 0.6, 0.65];
  const lg = Math.log10;
  const P = new Plot(v.g, { x: 110, y: 30, w: v.W - 150, h: v.H - 130 }, [-0.5, ps.length - 0.5], [0, lg(4)]);
  return {
    reset() {},
    frame(t) {
      const g = v.g, u = ease((t - 0.5) / 2), w = ease((t - 2.8) / 2);
      ps.forEach((p, i) => {
        const o = p / (1 - p), o2 = o * o;
        P.rect(i - 0.36, i - 0.02, 0, lg(o) * u, { fill: rgba(COL.slate, 0.55) });
        P.rect(i + 0.02, i + 0.36, 0, lg(o2) * w, { fill: rgba(COL.green, 0.75) });
        if (u > 0.99) P.label(o.toFixed(2), i - 0.19, lg(o), { al: 'center', bl: 'bottom', dy: -6, size: 20, c: COL.slate });
        if (w > 0.99) P.label(o2.toFixed(2), i + 0.19, lg(o2), { al: 'center', bl: 'bottom', dy: -6, size: 20, c: COL.green });
      });
      P.axes({ xt: ps.map((_, i) => i), yt: [0, lg(1.5), lg(2), lg(3)], xf: (i) => `p = ${ps[i]}`, yf: (y) => (Math.pow(10, y)).toFixed(1), yl: 'odds, log scale' });
      text(g, 'odds of a point, p/q', P.b.x + 20, P.b.y + 10, { size: 22, c: COL.slate });
      text(g, 'odds of winning from deuce, (p/q)²', P.b.x + 20, P.b.y + 42, { size: 22, c: COL.green });
    },
  };
});
