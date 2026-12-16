// Aida Gasanova -- will the chain survive its start? A Galton-Watson process
// with Poisson(m) offspring. Most slides of this section are still; wormTree
// follows the steps, startSketch does not move, and oneRun, landing and
// twoWorms play once and stop.

const extQ = (m, n = 4000) => { if (m <= 1) return 1; let s = 0; for (let i = 0; i < n; i++) s = Math.exp(m * (s - 1)); return s; };
// Poisson draws for large means: normal approximation above 60 (population sizes only)
const poisBig = (r, l) => l < 60 ? r.pois(l) : Math.max(0, Math.round(l + Math.sqrt(l) * r.norm()));
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill(); };

// ------------------------ the opening tree: one generation per step
register('wormTree', (v) => {
  // [generation, height, parent, its branch dies out]
  const N = [[0, 0.28, -1, 0],
    [1, 0.05, 0, 1], [1, 0.20, 0, 1], [1, 0.55, 0, 0],
    [2, 0.00, 1, 1], [2, 0.11, 1, 1], [2, 0.35, 3, 0], [2, 0.49, 3, 1], [2, 0.80, 3, 0],
    [3, 0.00, 4, 1], [3, 0.30, 6, 0], [3, 0.40, 6, 1], [3, 0.68, 8, 0], [3, 0.92, 8, 0],
    [4, 0.30, 10, 0], [4, 0.58, 12, 0], [4, 0.68, 12, 0], [4, 0.78, 12, 0], [4, 0.87, 13, 0], [4, 0.97, 13, 0]];
  const X = (n) => 40 + n * (v.W - 190) / 4, Y = (h) => 30 + h * (v.H - 130);
  const leaf = N.map((_, i) => !N.some((q) => q[2] === i));
  return {
    reset() {},
    frame(t) {
      const g = v.g, u = v.step ? ease((t - v.stepT) / 0.6) : 1;
      const from = [0, 1, 2, 3][v.step], upto = [0, 1, 2, 4][v.step];
      const al = (n) => n < from || n === 0 ? 1 : u;
      for (const [n, h, p, dead] of N) if (p >= 0 && n <= upto) {
        g.save(); g.globalAlpha = al(n);
        branch(g, X(n - 1), Y(N[p][1]), X(n), Y(h), dead ? '#4e5b66' : '#e07a45', 2.5); g.restore();
      }
      N.forEach(([n, h, , dead], i) => {
        if (n > upto) return;
        g.save(); g.globalAlpha = al(n);
        if (n === 4) branch(g, X(4), Y(h), X(4) + 80, Y(h), rgba('#e07a45', 0.4), 2);
        disc(g, X(n), Y(h), n ? 9 : 15, dead ? '#6d7c88' : '#e07a45');
        if (!n) { g.strokeStyle = rgba('#e07a45', 0.5); g.lineWidth = 2; g.beginPath(); g.arc(X(0), Y(h), 24, 0, 2 * Math.PI); g.stroke(); }
        if (dead && leaf[i]) cross(g, X(n) + 25, Y(h), 7, '#a9b8c2');
        g.restore();
      });
      disc(g, v.W - 330, v.H - 24, 8, '#e07a45'); text(g, 'infected', v.W - 314, v.H - 24, { size: 21, c: COL.slate });
      disc(g, v.W - 190, v.H - 24, 8, '#6d7c88'); text(g, 'branch died out', v.W - 174, v.H - 24, { size: 21, c: COL.slate });
    },
  };
});

// ------------------- {1} two runs of the program, each one family tree
register('oneRun', (v) => {
  const m = 2.56, cap = 1000, SHOW = 34, rowH = v.H / 2, dx = (v.W - 330) / 8, BEAT = 0.9;
  function run(seed) {
    const r = RNG(seed), pop = [1], gens = [[{ p: -1, h: 0.5 }]];
    while (pop[pop.length - 1] > 0 && pop[pop.length - 1] < cap) {
      const last = gens[gens.length - 1], n = pop[pop.length - 1], next = [];
      let c = 0;
      if (n <= SHOW) last.forEach((_, i) => { const k = r.pois(m); for (let j = 0; j < k; j++) next.push({ p: i }); c += k; });
      else { c = poisBig(r, m * n); for (let j = 0; j < SHOW; j++) next.push({ p: j }); }
      const d = next.slice(0, SHOW); d.forEach((q, i) => { q.h = 0.5 + (i - (d.length - 1) / 2) * Math.min(0.2, 1 / d.length); });
      pop.push(c); gens.push(d);
    }
    return { pop, gens };
  }
  let A, B;
  return {
    reset() {
      for (let s = 1; ; s++) { A = run(s); if (A.pop.length === 5 && A.pop[4] === 0 && A.pop[1] === 2 && A.pop[2] > 2) break; }
      for (let s = 1; ; s++) { B = run(s); if (B.pop.length === 9 && B.pop[8] >= cap && B.pop[1] >= 2) break; }
    },
    frame(t) {
      const g = v.g;
      const row = (R, oy, t0, word, c) => {
        const k = (t - t0) / BEAT; if (k < 0) return;
        const X = (n) => 30 + n * dx, Y = (h) => oy + 14 + h * (rowH - 92);
        const L = R.pop.length - 1, n1 = Math.min(L, Math.floor(k));
        for (let n = 1; n <= n1; n++) { if (R.pop[n] > SHOW) break; const u = n === n1 ? ease((k - n) * 2.2) : 1;
          for (const q of R.gens[n]) { const p = R.gens[n - 1][q.p]; if (p) branch(g, X(n - 1), Y(p.h), lerp(X(n - 1), X(n), u), lerp(Y(p.h), Y(q.h), u), rgba(c, 0.55), 1.4); } }
        for (let n = 0; n <= n1; n++) { const u = n && n === n1 ? ease((k - n) * 2.2 - 0.6) : 1;
          g.save(); g.globalAlpha = u;
          const N = R.pop[n], GAP = 4.6, perCol = Math.floor((rowH - 92) / GAP);
          if (N <= SHOW) for (const q of R.gens[n]) disc(g, X(n), Y(q.h), n ? 4.5 : 8, c);
          else { // a block with one dot per individual
            const nc = Math.ceil(N / perCol);
            for (let i = 0; i < N; i++) disc(g, X(n) + (Math.floor(i / perCol) - (nc - 1) / 2) * GAP, Y(0) + (i % perCol + 0.5) * GAP, 1.6, c);
          }
          text(g, String(R.pop[n]), X(n), oy + rowH - 48, { size: 28, al: 'center', c: n === L ? c : COL.ink, st: n === L ? '600' : '' });
          if (n === L && !R.pop[n]) cross(g, X(n), Y(0.5), 10, c);
          if (n === L) text(g, word, X(n) + 60, oy + rowH - 48, { size: 28, c, st: '600' });
          g.restore(); }
      };
      row(A, 0, 0.3, '→ extinct', '#a9b8c2');
      row(B, rowH, 0.3 + 5.5 * BEAT, '→ survived', '#e07a45');
      text(g, 'population in each generation', 22, v.H - 12, { size: 20, c: COL.slate });
    },
  };
});

// ----------- {2} simulated chances of survival land on the theoretical curve
register('landing', (v) => {
  const ms = []; for (let i = 11; i <= 30; i++) ms.push(i / 10);
  const R = 8000, cap = 1000, ms0 = 2.558, teal = '#1f7a68';
  const P = new Plot(v.g, { x: 90, y: 30, w: v.W - 120, h: v.H - 120 }, [1, 3.05], [0, 1]);
  let res;
  return {
    reset() {
      const r = RNG(20261201);
      res = ms.map((m) => { let s = 0; for (let i = 0; i < R; i++) { let n = 1; while (n > 0 && n < cap) n = poisBig(r, m * n); if (n >= cap) s++; } return s / R; });
    },
    frame(t) {
      P.axes({ xt: [1, 1.5, 2, 3], yt: [0, 0.5], xl: 'm, mean number of children' });
      P.line([[1, 0.9], [3.05, 0.9]], { c: teal, w: 2, dash: [8, 6] });
      P.line([[ms0, 0], [ms0, 0.9]], { c: teal, w: 2, dash: [8, 6] });
      P.fn((m) => 1 - extQ(m, 600), 1, 3.05, { c: COL.ink, w: 3.5 }, 260);
      P.label('0.9', 1, 0.9, { al: 'right', dx: -10, size: 21, c: teal, st: '600' });
      P.label('2.558', ms0, 0, { al: 'center', dy: 20, size: 21, c: teal, st: '600' });
      P.label('chance of survival', 1, 1, { dx: 12, size: 21, c: COL.slate });
      P.label('line: theory', 1.75, 0.27, { size: 22, c: COL.slate });
      P.label('dots: simulation', 1.75, 0.2, { size: 22, c: '#a84b24' });
      res.forEach((y, i) => {
        const u = (t - 0.6 - i * 0.22) / 0.5; if (u <= 0) return;
        const w = ease(u);
        P.dot(ms[i], lerp(y + 0.16, y, w), 9, COL.paper, w); P.dot(ms[i], lerp(y + 0.16, y, w), 7, '#a84b24', w);
      });
      const u = ease((t - 0.6 - ms.length * 0.22 - 0.4) / 0.5);
      if (u > 0) { const g = v.g; g.save(); g.globalAlpha = u; g.strokeStyle = teal; g.lineWidth = 3; g.beginPath(); g.arc(P.X(ms0), P.Y(0.9), 17, 0, 2 * Math.PI); g.stroke(); g.restore(); }
    },
  };
});

// ------------------------------- where the branching model stops: a sketch
register('startSketch', (v) => {
  const P = new Plot(v.g, { x: 30, y: 20, w: v.W - 60, h: v.H - 80 }, [0, 10], [0, 1.1]);
  const S = (x) => 1 / (1 + Math.exp(-1.5 * (x - 5))), E = (x) => Math.exp(1.5 * (x - 5));
  return {
    reset() {},
    frame() {
      P.rect(0, 4, 0, 1.1, { fill: rgba('#e07a45', 0.12) });
      P.fn(E, 0, 5.06, { c: '#a84b24', w: 2.5, dash: [8, 6] });
      P.fn(S, 4, 10, { c: COL.ink, w: 4 });
      P.fn(S, 0, 4, { c: '#e07a45', w: 6 });
      P.axes({ noY: true });
      P.label('The start: where the model works', 0.2, 0.62, { size: 28, c: '#a84b24', st: '600' });
      P.label('Then saturation: contacts hit machines', 6.2, 0.5, { size: 25, c: COL.slate });
      P.label('already infected, and the effective m drops', 6.2, 0.43, { size: 25, c: COL.slate });
      P.label('time →', 10, 0, { al: 'right', dy: 26, size: 22, c: COL.slate });
    },
  };
});

// --------------------------------- {3} the worm again, at m = 1 and m = 2.56
register('twoWorms', (v) => {
  const cols = 13, rows = 8, half = v.W / 2;
  function machines(seed) {
    const r = RNG(seed), M = [];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
      M.push({ x: 26 + (i + 0.5 + 0.4 * (r.u() - 0.5)) * (half - 60) / cols, y: 70 + (j + 0.5 + 0.4 * (r.u() - 0.5)) * (v.H - 140) / rows });
    return M;
  }
  function run(seed, M, m) {
    const r = RNG(seed), inf = new Array(M.length).fill(-1), start = Math.floor(cols / 2) * rows + Math.floor(rows / 2), gens = [[{ i: start, p: -1 }]];
    inf[start] = 0;
    for (let n = 1; n <= 8; n++) {
      const next = [];
      for (const nd of gens[n - 1]) {
        const c = r.pois(m), me = M[nd.i];
        const cand = M.map((q, j) => [j, (q.x - me.x) ** 2 + (q.y - me.y) ** 2 + 16000 * r.u()]).filter(([j]) => inf[j] < 0).sort((a, b) => a[1] - b[1]);
        for (let k = 0; k < c && k < cand.length; k++) { inf[cand[k][0]] = n; next.push({ i: cand[k][0], p: nd.i }); }
      }
      if (!next.length) break;
      gens.push(next);
      if (gens.reduce((a, x) => a + x.length, 0) > 45) break;
    }
    return gens;
  }
  const total = (g) => g.reduce((a, x) => a + x.length, 0);
  let M, die, boom;
  return {
    reset() {
      M = machines(1);
      for (let s = 1; ; s++) { const g = run(s, M, 1); if (g.length === 4 && total(g) >= 6 && total(g) <= 9) { die = g; break; } }
      for (let s = 100; ; s++) { const g = run(s, M, 2.56); if (g.length >= 5 && total(g) > 45 && total(g) < 62) { boom = g; break; } }
    },
    frame(t) {
      const g = v.g, gn = Math.floor(t);
      const panel = (gens, ox, head, label, c) => {
        const shown = Math.min(gens.length, gn + 1), done = gn + 1 > gens.length, infected = new Set();
        for (let n = 0; n < shown; n++) for (const nd of gens[n]) infected.add(nd.i);
        for (let n = 1; n < shown; n++) for (const nd of gens[n]) {
          const a = M[nd.p], b = M[nd.i], u = n === shown - 1 && !done ? ease((t - gn) * 1.4) : 1;
          branch(g, ox + a.x, a.y, ox + lerp(a.x, b.x, u), lerp(a.y, b.y, u), rgba('#e07a45', 0.7), 1.5);
        }
        M.forEach((q, j) => { const on = infected.has(j); monitor(g, ox + q.x, q.y, 17, on ? '#e07a45' : '#1c2b37', on ? '#e9a27a' : '#4e5b66', on ? '#e07a45' : null); });
        text(g, head, ox + half / 2 - 16, 26, { size: 30, al: 'center', c: '#f3efe7', st: '600' });
        if (done) text(g, label, ox + half / 2 - 16, v.H - 30, { size: 28, al: 'center', c, st: '600' });
      };
      panel(die, 0, 'each infects 1 other, on average', 'the worm dies out', '#a9b8c2');
      panel(boom, half, 'each infects 2.56 others, on average', 'nine times in ten, an outbreak', '#e07a45');
    },
  };
});

