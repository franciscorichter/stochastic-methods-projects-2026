// Aida Gasanova -- will the chain survive its start? A Galton-Watson process
// with Poisson(m) offspring. Also the closing slide.

const extQ = (m, n = 4000) => { if (m <= 1) return 1; let s = 0; for (let i = 0; i < n; i++) s = Math.exp(m * (s - 1)); return s; };
// Poisson draws for large means: normal approximation above 60 (population sizes only)
const poisBig = (r, l) => l < 60 ? r.pois(l) : Math.max(0, Math.round(l + Math.sqrt(l) * r.norm()));

// -------------------------------------------- 3: the cobweb q_n = G(q_{n-1})
register('cobweb', (v) => {
  const P = new Plot(v.g, { x: 100, y: 20, w: Math.min(v.H - 110, v.W - 140), h: v.H - 110 }, [0, 1], [0, 1]);
  const m = 2.5584;
  return {
    reset() {},
    frame(t) {
      const g = v.g, Gf = (s) => Math.exp(m * (s - 1));
      P.line([[0, 0], [1, 1]], { c: COL.slate, w: 1.5 });
      P.fn((s) => Math.exp(1 * (s - 1)), 0, 1, { c: COL.hair, w: 2 });
      P.fn((s) => Math.exp(2 * (s - 1)), 0, 1, { c: rgba(COL.plum, 0.35), w: 2 });
      P.fn(Gf, 0, 1, { c: COL.plum, w: 3 });
      P.label('m = 1', 0.62, Math.exp(-0.38), { dy: -16, size: 19, c: COL.slate, st: 'italic' });
      P.label('m = 2', 0.5, Math.exp(-1), { dx: 8, dy: -14, size: 19, c: rgba(COL.plum, 0.7), st: 'italic' });
      P.label('m = 2.558', 0.58, Gf(0.58), { dx: 12, dy: 12, size: 21, c: COL.plum, st: 'italic' });
      // the cobweb, one segment per 0.4 s
      const segs = Math.floor(t / 0.4); let s = 0; const pts = [[0, 0]];
      for (let i = 0; i < 30; i++) { const y = Gf(s); pts.push([s, y]); pts.push([y, y]); s = y; }
      P.line(pts.slice(0, Math.min(pts.length, segs + 1)), { c: COL.crimson, w: 2 });
      const n = Math.floor(Math.min(pts.length - 1, segs) / 2);
      let qq = 0; for (let i = 0; i < n; i++) qq = Gf(qq);
      P.dot(qq, qq, 6, COL.crimson);
      P.dot(0.1, 0.1, 9, COL.crimson, 1, true);
      P.axes({ xt: [0, 0.1, 0.5, 1], yt: [0, 0.5, 1], xl: 's', yl: 'G(s)' });
      const L = P.b.x + 40;
      text(g, `q${String(n).split('').map((d) => '₀₁₂₃₄₅₆₇₈₉'[d]).join('')} = ${qq.toFixed(4)}`, L, P.b.y + 40, { size: 28, c: COL.crimson });
      text(g, 'P(extinct by generation n)', L, P.b.y + 72, { size: 20, c: COL.slate, st: 'italic' });
      text(g, '→ q = 0.1', L, P.b.y + 118, { size: 26, c: COL.ink });
    },
  };
});

// ---------------------------------- 4: survival against m, simulated here
register('survivalSim', (v) => {
  const ms = []; for (let x = 0.8; x <= 3.21; x += 0.2) ms.push(+x.toFixed(2));
  const R = 2000, cap = 1000;
  const P = new Plot(v.g, { x: 100, y: 20, w: v.W - 130, h: v.H - 110 }, [0.7, 3.3], [0, 1]);
  let r, res, next;
  return {
    reset() { r = RNG(20261201); res = []; next = 0; },
    frame(t) {
      const g = v.g;
      while (next < ms.length && t > 0.4 + next * 0.35) {
        const m = ms[next]; let s = 0;
        for (let i = 0; i < R; i++) { let pop = 1; while (pop > 0 && pop < cap) pop = poisBig(r, m * pop); if (pop >= cap) s++; }
        const th = s / R; res.push({ m, th, se: Math.sqrt(th * (1 - th) / R) }); next++;
      }
      P.fn((m) => 1 - extQ(m, 600), 0.7, 3.3, { c: COL.plum, w: 3 }, 260);
      P.line([[0.7, 0.9], [3.3, 0.9]], { c: COL.hair, w: 1.4, dash: [5, 4] });
      for (const q of res) { P.line([[q.m, q.th - 2 * q.se], [q.m, q.th + 2 * q.se]], { c: COL.crimson, w: 2.5 }); P.dot(q.m, q.th, 6, COL.crimson); }
      P.line([[2.558, 0], [2.558, 0.9]], { c: COL.ink, w: 1.5, dash: [3, 4] });
      P.label('2.558', 2.558, 0.04, { dx: 8, size: 20 });
      P.label('90%', 0.72, 0.9, { dy: -14, size: 20, c: COL.slate });
      P.label('theory 1 − q(m)', 3.25, 1 - extQ(3.25), { dy: 22, al: 'right', size: 21, c: COL.plum, st: 'italic' });
      P.label(`dots: ${R} families per m, ±2 s.e.`, 1.5, 0.12, { size: 21, c: COL.crimson, st: 'italic' });
      P.axes({ xt: [1, 1.5, 2, 2.5, 3], yt: [0, 0.5, 0.9, 1], xl: 'm, mean number of children', yl: 'chance of survival' });
      if (v.step >= 1) {
        P.rect(2.552 - 0.016, 2.552 + 0.016, 0, 1, { fill: rgba(COL.crimson, 0.2) });
      }
    },
  };
});

// ------------------------- 5: many founders, and when extinction happens
register('startRisk', (v) => {
  const m = 2.56, q = extQ(m), lg = Math.log10;
  const A = new Plot(v.g, { x: 110, y: 30, w: v.W * 0.42, h: v.H - 120 }, [0.4, 10.6], [-10.5, 0]);
  const B = new Plot(v.g, { x: v.W * 0.42 + 230, y: 30, w: v.W * 0.58 - 260, h: v.H - 120 }, [0.4, 6.6], [0, 0.85]);
  const qn = [0]; for (let n = 1; n <= 6; n++) qn.push(Math.exp(m * (qn[n - 1] - 1)));
  return {
    reset() {},
    frame(t) {
      const u = ease(t / 2.5), w = ease((t - 2.5) / 2.5);
      for (let j = 1; j <= 10; j++) {
        const y = j * lg(q) * u, key = j === 1 || j === 2 || j === 10;
        A.rect(j - 0.35, j + 0.35, y, 0, { fill: rgba(COL.plum, key ? 0.75 : 0.3) });
        if (key && u > 0.99) A.label(['', '10%', '1%', '', '', '', '', '', '', '', '10⁻¹⁰'][j], j, y, { al: 'center', bl: 'top', dy: 6, size: 20, c: COL.plum });
      }
      A.axes({ xt: [1, 2, 5, 10], yt: [0, -2, -4, -6, -8, -10], yf: (y) => y === 0 ? '1' : `10${'⁻'}${'⁰¹²³⁴⁵⁶⁷⁸⁹'[-y] || '¹⁰'}`.replace('10⁻¹⁰', '10⁻¹⁰'), xl: 'founders j', yl: 'P(dies out) = qʲ' });
      for (let n = 1; n <= 6; n++) {
        const share = (qn[n] - qn[n - 1]) / q;
        B.rect(n - 0.35, n + 0.35, 0, share * w, { fill: rgba(n === 1 ? COL.crimson : COL.slate, 0.6) });
        if (w > 0.99 && share > 0.004) B.label(`${(100 * share).toFixed(share < 0.1 ? 1 : 0)}%`, n, share, { al: 'center', bl: 'bottom', dy: -6, size: 20 });
      }
      B.axes({ xt: [1, 2, 3, 4, 5, 6], yt: [0, 0.25, 0.5, 0.75], yf: (y) => `${100 * y}%`, xl: 'generation of extinction', yl: 'share of extinctions' });
    },
  };
});

// -------------------------------------- 6: saturation in a finite network
register('saturation', (v) => {
  const m = 2.56, N = 5000, GN = 14;
  const P = new Plot(v.g, { x: 110, y: 20, w: v.W - 140, h: v.H * 0.58 }, [0, GN], [0, N * 1.15]);
  const E = new Plot(v.g, { x: 110, y: v.H * 0.58 + 70, w: v.W - 140, h: v.H * 0.25 }, [0, GN], [0, 4.5]);
  let tot, meff;
  return {
    reset() {
      for (let seed = 1; ; seed++) {
        const r = RNG(seed), inf = new Uint8Array(N); inf[0] = 1; let cur = [0], total = 1; tot = [1]; meff = [];
        for (let n = 1; n <= GN; n++) {
          const nx = [];
          for (const i of cur) { const c = r.pois(m); for (let k = 0; k < c; k++) { const j = r.int(N); if (!inf[j]) { inf[j] = 1; nx.push(j); } } }
          meff.push(cur.length ? nx.length / cur.length : 0);
          total += nx.length; tot.push(total); cur = nx;
        }
        if (total > N / 2) break;
      }
    },
    frame(t) {
      const n = Math.min(GN, Math.floor(t / 0.6));
      P.clip();
      P.fn((x) => (Math.pow(m, x + 1) - 1) / (m - 1), 0, GN, { c: COL.crimson, w: 2, dash: [6, 4] });
      P.unclip();
      P.line([[0, N], [GN, N]], { c: COL.slate, w: 1.2, dash: [3, 4] });
      P.label('all 5000 machines', GN, N, { al: 'right', dy: -14, size: 20, c: COL.slate });
      P.line(tot.slice(0, n + 1).map((y, i) => [i, y]), { c: COL.indigo, w: 3.2 });
      for (let i = 0; i <= n; i++) P.dot(i, tot[i], 4.5, COL.indigo);
      P.label('branching: 1 + m + … + mⁿ', 7.3, N * 1.05, { size: 21, c: COL.crimson, st: 'italic', al: 'right' });
      P.axes({ xt: [0, 2, 4, 6, 8, 10, 12, 14], yt: [0, 2500, 5000], yl: 'infected' });
      E.line([[0, 1], [GN, 1]], { c: COL.hair, w: 1.2 });
      E.line([[0, m], [GN, m]], { c: COL.crimson, w: 1.5, dash: [6, 4] });
      E.line(meff.slice(0, n).map((y, i) => [i + 1, y]), { c: COL.green, w: 3 });
      for (let i = 0; i < n; i++) E.dot(i + 1, meff[i], 4, COL.green);
      E.label('effective m', 0.3, 2.2, { size: 20, c: COL.green, st: 'italic' });
      E.axes({ xt: [0, 2, 4, 6, 8, 10, 12, 14], yt: [0, 1, 2.56], yf: (y) => String(y), xl: 'generation' });
    },
  };
});

// --------------------------------------------------- 7: patching a fraction
register('patch', (v) => {
  const m = 2.56, fc = 1 - 1 / m;
  const P = new Plot(v.g, { x: 110, y: 20, w: v.W - 140, h: v.H * 0.64 }, [0, 0.8], [0, 1]);
  return {
    reset() {},
    frame(t) {
      const g = v.g;
      const f = 0.4 + 0.38 * Math.sin(t * 0.55 - Math.PI / 2) * 1 + 0.0, ff = clamp(f, 0.02, 0.78);
      P.rect(fc, 0.8, 0, 1, { fill: rgba(COL.green, 0.1) });
      P.fn((x) => 1 - extQ(m * (1 - x), 800), 0, 0.8, { c: COL.plum, w: 3 }, 240);
      P.line([[fc, 0], [fc, 1]], { c: COL.green, w: 2, dash: [5, 4] });
      P.label('61%: m(1 − f) = 1', fc, 0.9, { dx: 10, size: 22, c: COL.green });
      const sv = 1 - extQ(m * (1 - ff), 800);
      P.dot(ff, sv, 8, COL.crimson);
      P.axes({ xt: [0, 0.2, 0.4, 0.61, 0.8], yt: [0, 0.5, 0.9, 1], xf: (x) => `${Math.round(100 * x)}%`, xl: 'machines patched, f', yl: 'chance of an outbreak' });
      text(g, `f = ${(100 * ff).toFixed(0)}%:   m_eff = ${(m * (1 - ff)).toFixed(2)},   outbreak ${(100 * sv).toFixed(1)}%`, P.b.x + 30, P.b.y + P.b.h * 0.62, { size: 24 });
      // a row of machines, patched ones in green
      const nM = 50, y = v.H - 40, w = (v.W - 140) / nM;
      for (let i = 0; i < nM; i++) { g.fillStyle = i < Math.round(ff * nM) ? COL.green : rgba(COL.indigo, 0.3); g.fillRect(110 + i * w + 2, y - 12, w - 4, 24); }
    },
  };
});

// ------------------------------------------------------------- closing
