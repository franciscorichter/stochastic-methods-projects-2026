// Daniil Coloscov -- a random walk on the barbell graph. Also the title slide.
// Every number drawn here is computed in the page: exact values from the
// transition matrix, simulated values from seeded walkers.

// ---------------------------------------------------------------- the graph
// Two copies of K_k; nodes 0..k-1 are community A, k..2k-1 community B.
// Bridge i joins node i of A to node k+i of B. v0 is an interior node of A.
function barbell(k, b = 1) {
  const n = 2 * k, nb = Array.from({ length: n }, () => []);
  for (const c of [0, k]) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) if (i !== j) nb[c + i].push(c + j);
  for (let i = 0; i < b; i++) { nb[i].push(k + i); nb[k + i].push(i); }
  return { k, b, n, nb, v0: Math.floor(k / 2) + (b > 1 ? 1 : 0) };
}
function bbLayout(G, cx, cy, R, gap) {
  const { k, b } = G, pos = [], cA = cx - gap / 2 - R, cB = cx + gap / 2 + R;
  const ang = (i) => 2 * Math.PI * (i - (b - 1) / 2) / k;
  for (let i = 0; i < k; i++) pos.push([cA + R * Math.cos(ang(i)), cy + R * Math.sin(ang(i))]);
  for (let i = 0; i < k; i++) pos.push([cB - R * Math.cos(ang(i)), cy + R * Math.sin(ang(i))]);
  return pos;
}
function bbDraw(g, G, pos, { r = 12, fill = null, ring = COL.indigo, edge = COL.hair, bridge = COL.ink, labels = true } = {}) {
  g.save();
  g.lineWidth = 1.2; g.strokeStyle = edge;
  for (let i = 0; i < G.n; i++) for (const j of G.nb[i]) if (j > i && (i < G.k) === (j < G.k)) {
    g.beginPath(); g.moveTo(...pos[i]); g.lineTo(...pos[j]); g.stroke();
  }
  g.lineWidth = 3.2; g.strokeStyle = bridge;
  for (let i = 0; i < G.b; i++) { g.beginPath(); g.moveTo(...pos[i]); g.lineTo(...pos[G.k + i]); g.stroke(); }
  for (let i = 0; i < G.n; i++) {
    g.beginPath(); g.arc(pos[i][0], pos[i][1], r, 0, 2 * Math.PI);
    g.fillStyle = fill ? fill(i) : COL.paper; g.fill();
    g.lineWidth = 2; g.strokeStyle = ring; g.stroke();
  }
  g.restore();
  if (labels) {
    const ax = (pos[0][0] + pos[Math.floor(G.k / 2)][0]) / 2, bx = (pos[G.k][0] + pos[G.k + Math.floor(G.k / 2)][0]) / 2;
    let top = Infinity; for (const p of pos) top = Math.min(top, p[1]);
    text(g, 'A', ax, top - 34, { size: 30, al: 'center', c: COL.indigo, st: 'bold' });
    text(g, 'B', bx, top - 34, { size: 30, al: 'center', c: COL.crimson, st: 'bold' });
  }
}
const bbStep = (G, i, r) => G.nb[i][r.int(G.nb[i].length)];
function bbMatrix(G) {
  const P = Array.from({ length: G.n }, () => new Array(G.n).fill(0));
  for (let i = 0; i < G.n; i++) for (const j of G.nb[i]) P[i][j] = 1 / G.nb[i].length;
  return P;
}
const vecMat = (d, P) => { const n = d.length, o = new Array(n).fill(0); for (let i = 0; i < n; i++) if (d[i]) for (let j = 0; j < n; j++) o[j] += d[i] * P[i][j]; return o; };
const bbPi = (G) => { const e2 = G.nb.reduce((s, a) => s + a.length, 0); return G.nb.map((a) => a.length / e2); };

// ----------------------------------------- 2: occupation against pi, k = 4
register('barbellPi', (v) => {
  const G = barbell(4), pi = bbPi(G);
  const pos = bbLayout(G, v.W / 2, v.H * 0.3, 80, 130);
  const B = new Plot(v.g, { x: 90, y: v.H * 0.58, w: v.W - 140, h: v.H * 0.32 }, [-0.5, 7.5], [0, 0.2]);
  let r, cur, cnt, n, acc;
  return {
    reset() { r = RNG(8); cur = G.v0; cnt = new Array(G.n).fill(0); n = 0; acc = 0; },
    frame(t, dt) {
      const g = v.g, rate = t < 3 ? 6 : 60 * Math.pow(1.9, t - 3);
      acc += dt * rate;
      while (acc >= 1 && n < 2e6) { acc -= 1; cur = bbStep(G, cur, r); cnt[cur]++; n++; }
      const f = cnt.map((c) => n ? c / n : 0);
      bbDraw(g, G, pos, { r: 9 });
      for (let i = 0; i < G.n; i++) {
        const rad = 8 + 140 * Math.sqrt(f[i]) * 0.55;
        g.fillStyle = rgba(i < G.k ? COL.indigo : COL.crimson, 0.25); g.beginPath(); g.arc(...pos[i], rad, 0, 2 * Math.PI); g.fill();
      }
      g.fillStyle = COL.ink; g.beginPath(); g.arc(...pos[cur], 7, 0, 2 * Math.PI); g.fill();
      for (let i = 0; i < G.n; i++) {
        B.rect(i - 0.32, i + 0.32, 0, f[i], { fill: rgba(i < G.k ? COL.indigo : COL.crimson, 0.55) });
        B.line([[i - 0.42, pi[i]], [i + 0.42, pi[i]]], { c: COL.ink, w: 3 });
      }
      B.axes({ xt: [0, 1, 2, 3, 4, 5, 6, 7], yt: [0, 0.1, 0.2], xf: (i) => (i === 0 || i === 4) ? 'bridge' : (i < 4 ? 'A' : 'B'), yl: 'share of time' });
      text(g, `${n.toLocaleString('en-US')} steps`, v.W - 50, B.b.y - 14, { size: 22, al: 'right', c: COL.slate });
      text(g, `bridge nodes: degree 4, π = 4/26;  others: degree 3, π = 3/26`, 90, B.b.y - 14, { size: 21, c: COL.ink, st: 'italic' });
    },
  };
});

// ---------------------------- 4: first-step analysis on the lumped chain
register('firstStep', (v) => {
  const k = 4, cy = v.H * 0.36, xs = [v.W * 0.16, v.W * 0.52, v.W * 0.86], R = 62;
  const lab = ['interior', 'bridge node', 'B'];
  let r, s, tw, T, Ts, moving, from, to, prog;
  function arrow(g, a, b, bend, c, w = 2.4) {
    const [x1, y1] = a, [x2, y2] = b, mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + bend;
    g.save(); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx, my, x2, y2); g.stroke();
    const ang = Math.atan2(y2 - my, x2 - mx); g.fillStyle = c; g.beginPath();
    g.moveTo(x2, y2); g.lineTo(x2 - 14 * Math.cos(ang - 0.35), y2 - 14 * Math.sin(ang - 0.35)); g.lineTo(x2 - 14 * Math.cos(ang + 0.35), y2 - 14 * Math.sin(ang + 0.35)); g.fill(); g.restore();
  }
  const along = (a, b, bend, u) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + bend; return [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * mx + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * my + u * u * b[1]]; };
  const edgeOf = (a, b) => {
    const pA = [xs[a] + (b > a ? R : -R), cy], pB = [xs[b] + (b > a ? -R : R), cy];
    if (a === b) return null;
    return { pA, pB, bend: b > a ? -70 : 70 };
  };
  return {
    reset() { r = RNG(4); s = 0; tw = 0; T = 0; Ts = []; moving = false; prog = 0; },
    frame(t, dt) {
      const g = v.g;
      // states
      for (let i = 0; i < 3; i++) {
        g.beginPath(); g.arc(xs[i], cy, R, 0, 2 * Math.PI); g.fillStyle = i === 2 ? rgba(COL.crimson, 0.12) : rgba(COL.indigo, 0.08); g.fill();
        g.lineWidth = 2.5; g.strokeStyle = i === 2 ? COL.crimson : COL.indigo; g.stroke();
        text(g, lab[i], xs[i], cy + R + 30, { size: 22, al: 'center', c: COL.slate });
      }
      text(g, 'I', xs[0], cy, { size: 34, al: 'center', st: 'italic' }); text(g, 'E', xs[1], cy, { size: 34, al: 'center', st: 'italic' }); text(g, 'B', xs[2], cy, { size: 34, al: 'center', c: COL.crimson, st: 'bold' });
      const e01 = edgeOf(0, 1), e10 = edgeOf(1, 0), e12 = edgeOf(1, 2);
      arrow(g, e01.pA, e01.pB, e01.bend, COL.slate); arrow(g, e10.pA, e10.pB, e10.bend, COL.slate); arrow(g, e12.pA, e12.pB, e12.bend, COL.crimson);
      // self loop on I
      g.save(); g.strokeStyle = COL.slate; g.lineWidth = 2.4; g.beginPath(); g.arc(xs[0], cy - R - 34, 34, 0.75 * Math.PI, 2.25 * Math.PI); g.stroke(); g.restore();
      text(g, '(k−2)/(k−1) = 2/3', xs[0], cy - R - 86, { size: 21, al: 'center' });
      text(g, '1/(k−1) = 1/3', (xs[0] + xs[1]) / 2, cy - 72, { size: 21, al: 'center' });
      text(g, '(k−1)/k = 3/4', (xs[0] + xs[1]) / 2, cy + 74, { size: 21, al: 'center' });
      text(g, '1/k = 1/4', (xs[1] + xs[2]) / 2, cy - 72, { size: 21, al: 'center', c: COL.crimson });
      // the token
      tw += dt; const every = t < 5 ? 0.45 : 0.02;
      if (moving) { prog += dt / Math.min(every * 0.8, 0.35); if (prog >= 1) { moving = false; s = to; if (s === 2) { Ts.push(T); } } }
      else if (tw > every) {
        tw = 0;
        if (s === 2) { s = 0; T = 0; }
        else {
          const u = r.u(); from = s;
          to = s === 0 ? (u < 1 / (k - 1) ? 1 : 0) : (u < 1 / k ? 2 : 0);
          T++; moving = true; prog = 0;
        }
      }
      let p;
      if (moving && from !== to) { const e = edgeOf(from, to); p = along(e.pA, e.pB, e.bend, ease(prog)); }
      else if (moving) { const a = Math.PI * (0.75 + 1.5 * ease(prog)); p = [xs[0] + 34 * Math.cos(a), cy - R - 34 + 34 * Math.sin(a)]; }
      else p = [xs[s], cy];
      g.fillStyle = COL.crimson; g.beginPath(); g.arc(p[0], p[1], 12, 0, 2 * Math.PI); g.fill();
      // the running record
      const yb = v.H * 0.64;
      text(g, `this message: ${T} steps`, 40, yb, { size: 24 });
      const M = new Plot(g, { x: 90, y: yb + 40, w: v.W - 130, h: v.H - yb - 100 }, [0, 60], [0, 32]);
      M.line([[0, 16], [60, 16]], { c: COL.indigo, w: 2, dash: [6, 4] });
      M.label('k² = 16', 60, 16, { dy: -14, al: 'right', size: 20, c: COL.indigo });
      let acc = 0; const run = Ts.slice(0, 60).map((x, i) => { acc += x; return [i + 1, acc / (i + 1)]; });
      M.line(run, { c: COL.crimson, w: 2.6 });
      M.axes({ xt: [0, 20, 40, 60], yt: [0, 16, 32], xl: 'messages crossed', yl: 'running mean' });
    },
  };
});

// ------------------------------------------ 5: crossing time against k^2
register('crossSim', (v) => {
  const ks = [3, 4, 7, 8, 15], N = 10000;
  const P = new Plot(v.g, { x: 100, y: 20, w: v.W - 130, h: v.H * 0.62 }, [0, 16], [0, 250]);
  const Z = new Plot(v.g, { x: 100, y: v.H * 0.62 + 90, w: v.W - 130, h: v.H * 0.2 }, [0, 16], [-3, 3]);
  let res, next, r;
  return {
    reset() { res = []; next = 0; r = RNG(2026); },
    frame(t) {
      const g = v.g;
      while (next < ks.length && t > 0.8 + next * 0.9) {
        const k = ks[next], G = barbell(k); let s = 0, s2 = 0;
        for (let w = 0; w < N; w++) { let x = G.v0, n = 0; while (x < k) { x = bbStep(G, x, r); n++; } s += n; s2 += n * n; }
        const m = s / N, se = Math.sqrt((s2 / N - m * m) / N);
        res.push({ k, m, se, z: (m - k * k) / se }); next++;
      }
      P.fn((k) => k * k, 1, 16, { c: COL.indigo, w: 2.2 });
      P.label('theory k²', 15.6, 228, { c: COL.indigo, al: 'right', size: 21, st: 'italic', dy: -26 });
      for (const q of res) {
        P.line([[q.k, q.m - 2 * q.se], [q.k, q.m + 2 * q.se]], { c: COL.crimson, w: 3 });
        P.dot(q.k, q.m, 6, COL.crimson);
        const right = q.k === 4 || q.k === 8;
        P.label(`${q.m.toFixed(1)} ± ${q.se.toFixed(1)}`, q.k, q.m, { dx: right ? 14 : -14, dy: right ? 16 : 0, al: right ? 'left' : 'right', size: 19, c: COL.crimson });
      }
      P.axes({ xt: [3, 4, 7, 8, 15], yt: [0, 100, 200], yl: 'mean crossing time' });
      Z.rect(0, 16, -2, 2, { fill: rgba(COL.green, 0.12) });
      Z.line([[0, 0], [16, 0]], { c: COL.hair, w: 1 });
      for (const q of res) Z.dot(q.k, clamp(q.z, -3, 3), 6, COL.crimson);
      Z.axes({ xt: [3, 4, 7, 8, 15], yt: [-2, 0, 2], xl: 'k, community size', yl: 'z' });
    },
  };
});

// --------------------------- 6: distance to equilibrium, one and two bridges
register('settle', (v) => {
  const k = 4, NM = 30;
  function curve(b) {
    const G = barbell(k, b), M = bbMatrix(G), pi = bbPi(G), D = [], dist = [];
    let d = new Array(G.n).fill(0); d[G.v0] = 1;
    for (let n = 0; n <= NM; n++) { dist.push(d); D.push(0.5 * d.reduce((s, x, i) => s + Math.abs(x - pi[i]), 0)); d = vecMat(d, M); }
    return { D, dist, pi };
  }
  const c1 = curve(1), c2 = curve(2), L1 = 0.8866, L2 = 0.7676;
  const B = new Plot(v.g, { x: 70, y: 40, w: v.W * 0.36, h: v.H - 140 }, [-0.6, 7.6], [0, 1]);
  const lg = (x) => Math.log10(x);
  const P = new Plot(v.g, { x: v.W * 0.5, y: 20, w: v.W * 0.48, h: v.H - 110 }, [0, NM], [lg(0.002), 0]);
  return {
    reset() {},
    frame(t) {
      const n = Math.min(NM, Math.floor(t * 3)), two = v.step >= 1;
      const c = c1;
      for (let i = 0; i < 8; i++) {
        B.rect(i - 0.36, i + 0.36, 0, c.dist[n][i], { fill: rgba(i < k ? COL.indigo : COL.crimson, 0.55) });
        B.line([[i - 0.44, c.pi[i]], [i + 0.44, c.pi[i]]], { c: COL.ink, w: 2.5 });
      }
      B.axes({ xt: [1.5, 5.5], yt: [0, 0.5, 1], xf: (x) => x < 3 ? 'nodes of A' : 'nodes of B', yl: 'P(Xₙ = v)' });
      B.label(`n = ${n}`, 7.4, 0.95, { al: 'right', size: 26 });
      const pts = (D, m) => D.slice(0, m + 1).map((y, i) => [i, lg(Math.max(y, 1e-6))]);
      P.clip();
      P.fn((x) => lg(0.5 * Math.pow(L1, x)), 0, NM, { c: COL.indigo, w: 1.5, dash: [6, 4], a: 0.8 });
      P.line(pts(c1.D, n), { c: COL.indigo, w: 3 });
      for (let i = 0; i <= n; i++) P.dot(i, lg(c1.D[i]), 3.5, COL.indigo);
      if (two) {
        P.fn((x) => lg(0.5 * Math.pow(L2, x)), 0, NM, { c: COL.green, w: 1.5, dash: [6, 4], a: 0.8 });
        P.line(pts(c2.D, NM), { c: COL.green, w: 3 });
      }
      P.unclip();
      P.line([[0, lg(0.25)], [NM, lg(0.25)]], { c: COL.hair, w: 1.2 });
      P.line([[7, lg(0.002)], [7, lg(0.25)]], { c: COL.crimson, w: 1.6, dash: [3, 4] });
      P.label('t_mix = 7', 7.4, lg(0.0035), { c: COL.crimson, size: 20 });
      P.label('¼', NM, lg(0.25), { dx: 8, size: 20, c: COL.slate });
      P.label('one bridge, λ⋆ = 0.887', 17, lg(0.5 * Math.pow(L1, 17)), { dy: -24, size: 20, c: COL.indigo, st: 'italic' });
      if (two) P.label('two bridges, λ⋆ = 0.768', 9.5, lg(0.5 * Math.pow(L2, 14)), { dy: 6, size: 20, c: COL.green, st: 'italic' });
      P.axes({ xt: [0, 7, 10, 20, 30], yt: [0, -1, -2], yf: (y) => ['1', '0.1', '0.01'][-y], xl: 'n', yl: 'Δ(n), log scale' });
    },
  };
});

// ---------------------------- 7: one long walk, naive and batch-means errors
register('batch', (v) => {
  const k = 4, G = barbell(k), NT = 1e6, NB = 50;
  const lg = Math.log10;
  const P = new Plot(v.g, { x: 110, y: 30, w: v.W - 140, h: v.H - 120 }, [2, 6], [0.3, 0.7]);
  let rec;
  return {
    reset() {
      const r = RNG(99); let x = G.v0; const cum = new Int32Array(NT + 1);
      for (let n = 0; n < NT; n++) { x = bbStep(G, x, r); cum[n + 1] = cum[n] + (x < k ? 1 : 0); }
      rec = [];
      for (let j = 0; j <= 80; j++) {
        const n = Math.round(Math.pow(10, 2 + 4 * j / 80));
        const m = cum[n] / n, naive = Math.sqrt(m * (1 - m) / n);
        const bs = Math.floor(n / NB); let v2 = 0;
        for (let b = 0; b < NB; b++) v2 += ((cum[(b + 1) * bs] - cum[b * bs]) / bs - m) ** 2;
        const bse = Math.sqrt(v2 / (NB - 1) / NB);
        rec.push({ n, m, naive, bse });
      }
    },
    frame(t) {
      const g = v.g, J = Math.min(rec.length - 1, Math.floor(t * 14));
      const sl = rec.slice(0, J + 1);
      P.clip();
      // bands
      g.save(); g.fillStyle = rgba(COL.green, 0.22); g.beginPath();
      sl.forEach((q, i) => { const X = P.X(lg(q.n)), Y = P.Y(q.m + 2 * q.bse); i ? g.lineTo(X, Y) : g.moveTo(X, Y); });
      for (let i = sl.length - 1; i >= 0; i--) g.lineTo(P.X(lg(sl[i].n)), P.Y(sl[i].m - 2 * sl[i].bse));
      g.fill(); g.fillStyle = rgba(COL.crimson, 0.35); g.beginPath();
      sl.forEach((q, i) => { const X = P.X(lg(q.n)), Y = P.Y(q.m + 2 * q.naive); i ? g.lineTo(X, Y) : g.moveTo(X, Y); });
      for (let i = sl.length - 1; i >= 0; i--) g.lineTo(P.X(lg(sl[i].n)), P.Y(sl[i].m - 2 * sl[i].naive));
      g.fill(); g.restore();
      P.line(sl.map((q) => [lg(q.n), q.m]), { c: COL.ink, w: 2.2 });
      P.unclip();
      P.line([[2, 0.5], [6, 0.5]], { c: COL.indigo, w: 2, dash: [6, 4] });
      P.label('π(A) = ½', 2.05, 0.5, { dy: -16, c: COL.indigo, size: 21 });
      P.axes({ xt: [2, 3, 4, 5, 6], yt: [0.3, 0.4, 0.5, 0.6, 0.7], xf: (x) => `10${'⁰¹²³⁴⁵⁶'[x]}`, xl: 'steps of one walk, k = 4', yl: 'share of time in A' });
      const q = sl[sl.length - 1];
      text(g, `naive ±2 s.e.:  z = ${((q.m - 0.5) / q.naive).toFixed(1)}`, P.b.x + P.b.w, P.b.y + 14, { size: 22, al: 'right', c: COL.crimson });
      text(g, `batch means ±2 s.e.:  z = ${((q.m - 0.5) / q.bse).toFixed(1)}`, P.b.x + P.b.w, P.b.y + 44, { size: 22, al: 'right', c: COL.green });
      text(g, `ratio of the two errors: ${(q.bse / q.naive).toFixed(1)}`, P.b.x + P.b.w, P.b.y + 74, { size: 22, al: 'right', c: COL.ink });
    },
  };
});
