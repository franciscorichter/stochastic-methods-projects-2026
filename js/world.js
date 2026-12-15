// The slides that pose each problem: scenes rather than plots, drawn in each
// student's own palette (COL is set from the slide's data-theme). The plots
// that explain the theory live in anim-daniil.js, anim-matteo.js, anim-aida.js.

// ------------------------------------------------------------------ glyphs
function person(g, x, y, s, c, a = 1) {
  g.save(); g.globalAlpha = a; g.fillStyle = c;
  g.beginPath(); g.arc(x, y - s * 0.52, s * 0.36, 0, 2 * Math.PI); g.fill();
  g.beginPath(); g.ellipse(x, y + s * 0.42, s * 0.6, s * 0.52, 0, Math.PI, 2 * Math.PI); g.fill();
  g.restore();
}
function envelope(g, x, y, s, c, paper) {
  g.save(); g.fillStyle = c; g.fillRect(x - s / 2, y - s * 0.34, s, s * 0.68);
  g.strokeStyle = paper; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - s / 2, y - s * 0.34); g.lineTo(x, y + s * 0.06); g.lineTo(x + s / 2, y - s * 0.34); g.stroke(); g.restore();
}
function monitor(g, x, y, w, fill, stroke, glowC = null) {
  g.save();
  if (glowC) { g.shadowColor = glowC; g.shadowBlur = 12; }
  g.fillStyle = fill; g.fillRect(x - w / 2, y - w * 0.42, w, w * 0.62);
  g.shadowBlur = 0; g.strokeStyle = stroke; g.lineWidth = 1.3; g.strokeRect(x - w / 2, y - w * 0.42, w, w * 0.62);
  g.fillStyle = stroke; g.fillRect(x - 1, y + w * 0.2, 2, w * 0.16); g.fillRect(x - w * 0.22, y + w * 0.34, w * 0.44, 2);
  g.restore();
}
// a curved branch, as in Aida's trees
function branch(g, x1, y1, x2, y2, c, w = 1.6) {
  g.save(); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1);
  const mx = (x1 + x2) / 2; g.bezierCurveTo(mx, y1, mx, y2, x2, y2); g.stroke(); g.restore();
}
function cross(g, x, y, s, c) {
  g.save(); g.strokeStyle = c; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath();
  g.moveTo(x - s, y - s); g.lineTo(x + s, y + s); g.moveTo(x + s, y - s); g.lineTo(x - s, y + s); g.stroke(); g.restore();
}
// two communities of people, in Daniil's colours
function drawCommunities(g, G, pos, s, holder = -1) {
  const k = G.k, cA = [0, 0], cB = [0, 0];
  for (let i = 0; i < k; i++) { cA[0] += pos[i][0] / k; cA[1] += pos[i][1] / k; cB[0] += pos[k + i][0] / k; cB[1] += pos[k + i][1] / k; }
  const R = Math.hypot(pos[0][0] - cA[0], pos[0][1] - cA[1]) + s * 1.9;
  for (const [c, col] of [[cA, '#edf0f4'], [cB, '#edf0f4']]) { g.fillStyle = col; g.beginPath(); g.arc(c[0], c[1], R, 0, 2 * Math.PI); g.fill(); }
  g.strokeStyle = 'rgba(31,58,95,0.13)'; g.lineWidth = 1.2;
  for (let i = 0; i < G.n; i++) for (const j of G.nb[i]) if (j > i && (i < k) === (j < k)) { g.beginPath(); g.moveTo(...pos[i]); g.lineTo(...pos[j]); g.stroke(); }
  g.strokeStyle = '#e07a5f'; g.lineWidth = 3.5;
  for (let i = 0; i < G.b; i++) { g.beginPath(); g.moveTo(...pos[i]); g.lineTo(...pos[k + i]); g.stroke(); }
  for (let i = 0; i < G.n; i++) person(g, pos[i][0], pos[i][1], s, i === holder ? '#e07a5f' : '#1f3a5f', i === holder ? 1 : 0.9);
  return { cA, cB, R };
}

// ------------------------------------------------------------ title slide
register('titleThree', (v) => {
  const G = barbell(5), cw = v.W / 3, top = 70, h = 330;
  let r, cur, prev, prog, tw, tree, ball;
  function grow(rr) {
    const gens = [[{ y: 0.5, p: -1, alive: true }]];
    for (let n = 1; n <= 5; n++) {
      const next = [];
      gens[n - 1].forEach((nd, i) => { const c = rr.pois(1.6); for (let j = 0; j < c && next.length < 8; j++) next.push({ p: i }); });
      if (!next.length) break;
      next.forEach((nd, i) => { nd.y = (i + 0.5) / next.length; });
      gens.push(next);
    }
    return gens;
  }
  return {
    reset() { r = RNG(17); cur = G.v0; prev = cur; prog = 1; tw = 0; let rr = RNG(3); tree = grow(rr); while (tree.length < 6) tree = grow(rr); ball = 0; },
    frame(t, dt) {
      const g = v.g;
      // Daniil: the message between communities
      const pos = bbLayout(G, cw * 0.5, top + h * 0.5, 62, 62);
      tw += dt; if (tw > 0.4) { tw = 0; prev = cur; cur = bbStep(G, cur, r); prog = 0; }
      prog = Math.min(1, prog + dt / 0.3);
      drawCommunities(g, G, pos, 13, cur);
      const u = ease(prog); envelope(g, lerp(pos[prev][0], pos[cur][0], u), lerp(pos[prev][1], pos[cur][1], u) - 24, 16, '#e07a5f', '#fff');
      // Matteo: a court and a rally
      const cx = cw + 30, cy = top + 70, W = cw - 60, H = h - 140;
      g.fillStyle = '#133c28'; g.fillRect(cx - 14, cy - 14, W + 28, H + 28);
      g.fillStyle = '#1e5e3e'; g.fillRect(cx, cy, W, H);
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.strokeRect(cx, cy, W, H);
      g.beginPath(); g.moveTo(cx + W / 2, cy - 6); g.lineTo(cx + W / 2, cy + H + 6); g.stroke();
      g.beginPath(); g.moveTo(cx + W * 0.25, cy + H * 0.12); g.lineTo(cx + W * 0.25, cy + H * 0.88); g.moveTo(cx + W * 0.75, cy + H * 0.12); g.lineTo(cx + W * 0.75, cy + H * 0.88);
      g.moveTo(cx + W * 0.25, cy + H / 2); g.lineTo(cx + W * 0.75, cy + H / 2); g.stroke();
      ball += dt * 0.9; const ph = ball % 2, s = ph < 1 ? ph : 2 - ph;
      const bx = cx + W * (0.1 + 0.8 * s), by = cy + H * (0.3 + 0.4 * Math.abs(Math.sin(ball * 2.1))), lift = 26 * Math.sin(Math.PI * (ph % 1));
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(bx, by + 4, 7, 3, 0, 0, 2 * Math.PI); g.fill();
      g.fillStyle = '#d8e729'; g.beginPath(); g.arc(bx, by - lift, 7, 0, 2 * Math.PI); g.fill();
      // Aida: a worm's family tree
      const tx = 2 * cw + 30, tw2 = cw - 60, shown = Math.min(tree.length, 1 + Math.floor(t / 0.7));
      const X = (n) => tx + n / 5 * tw2, Y = (nd) => top + 30 + nd.y * (h - 60);
      for (let n = 1; n < shown; n++) for (const nd of tree[n]) branch(g, X(n - 1), Y(tree[n - 1][nd.p]), X(n), Y(nd), '#e07a45', 1.6);
      for (let n = 0; n < shown; n++) for (const nd of tree[n]) { g.fillStyle = '#e07a45'; g.beginPath(); g.arc(X(n), Y(nd), n ? 3.5 : 6, 0, 2 * Math.PI); g.fill(); }
      ['a message between communities', 'points piling into games', 'a worm, generation by generation'].forEach((s2, i) =>
        text(g, s2, cw * (i + 0.5), top + h + 26, { size: 21, al: 'center', c: COL.slate, st: 'italic' }));
    },
  };
});

// ----------------------------------- Daniil 1: one message among people
register('barbellOne', (v) => {
  const G = barbell(6), K2 = 36;
  const R = Math.min(118, (v.W - 120) / 5.2);
  const pos = bbLayout(G, v.W / 2, v.H * 0.38, R, R * 0.9);
  const S = new Plot(v.g, { x: 60, y: v.H - 70, w: v.W - 120, h: 26 }, [0, 160], [0, 1]);
  let r, cur, prev, prog, trail, tw, n, times, pause;
  return {
    reset() { r = RNG(11); cur = prev = G.v0; prog = 1; trail = [cur]; tw = 0; n = 0; times = []; pause = 0; },
    frame(t, dt) {
      const g = v.g, every = times.length ? 0.07 : 0.2;
      if (pause > 0) { pause -= dt; if (pause <= 0) { cur = prev = G.v0; trail = [cur]; n = 0; prog = 1; } }
      else {
        tw += dt;
        while (tw > every && pause <= 0) {
          tw -= every; prev = cur; cur = bbStep(G, cur, r); prog = 0; n++; trail.push(cur); if (trail.length > 8) trail.shift();
          if (cur >= G.k) { times.push(n); pause = times.length > 1 ? 0.4 : 1.4; }
        }
      }
      prog = Math.min(1, prog + dt / (every * 0.8));
      const { cA, cB } = drawCommunities(g, G, pos, 22, cur);
      for (let i = 1; i < trail.length; i++) { g.strokeStyle = rgba('#e07a5f', 0.15 + 0.55 * i / trail.length); g.lineWidth = 3; g.beginPath(); g.moveTo(...pos[trail[i - 1]]); g.lineTo(...pos[trail[i]]); g.stroke(); }
      const u = ease(prog); envelope(g, lerp(pos[prev][0], pos[cur][0], u), lerp(pos[prev][1], pos[cur][1], u) - 38, 22, '#e07a5f', '#fff');
      text(g, 'A', cA[0], 18, { size: 26, al: 'center', c: '#1f3a5f', st: '600' });
      text(g, 'B', cB[0], 18, { size: 26, al: 'center', c: '#1f3a5f', st: '600' });
      text(g, 'bridge', v.W / 2, pos[0][1] + 28, { size: 19, al: 'center', c: '#e07a5f', st: 'italic' });
      text(g, pause > 0 && times.length ? `across after ${times[times.length - 1]} steps` : `step ${n}`, v.W / 2, v.H * 0.38 + R + 70, { size: 25, al: 'center', c: pause > 0 ? '#e07a5f' : '#1f2a3a' });
      // the crossings so far, one dot each
      S.line([[0, 0], [160, 0]], { c: '#c5ccd5', w: 1.2 });
      S.line([[K2, -0.2], [K2, 1.2]], { c: '#1f3a5f', w: 1.6, dash: [4, 4] });
      S.label('k² = 36', K2, 1.6, { c: '#1f3a5f', al: 'center', size: 18 });
      times.forEach((x, i) => S.dot(Math.min(x, 160), 0.45, 5, '#e07a5f', 0.55));
      if (times.length >= 3) text(g, `${times.length} messages · mean ${(times.reduce((a, b) => a + b, 0) / times.length).toFixed(0)} steps`, v.W - 60, v.H - 98, { size: 20, al: 'right', c: '#6b7075' });
    },
  };
});

// ---------------------------- Daniil 3: five hundred messages, k = 8
register('swarm', (v) => {
  const k = 8, G = barbell(k), W = 500, NMAX = 200;
  const R = Math.min(115, (v.W * 0.7 - 100) / 4.6);
  const pos = bbLayout(G, v.W * 0.36, v.H * 0.48, R, R * 0.7);
  let r, at, crossed, off, n, tw, at64;
  return {
    reset() {
      r = RNG(21); at = new Array(W).fill(G.v0); crossed = new Array(W).fill(false); n = 0; tw = 0; at64 = null;
      off = Array.from({ length: W }, () => { const a = r.u() * 2 * Math.PI, rr = 8 + 16 * Math.sqrt(r.u()); return [rr * Math.cos(a), rr * Math.sin(a)]; });
    },
    frame(t, dt) {
      const g = v.g;
      tw += dt; const every = t < 2.5 ? 0.3 : 0.06;
      while (tw > every && n < NMAX) {
        tw -= every; n++;
        for (let w = 0; w < W; w++) { at[w] = bbStep(G, at[w], r); if (at[w] >= k) crossed[w] = true; }
        if (n === k * k) at64 = crossed.filter((c) => !c).length;
      }
      drawCommunities(g, G, pos, 13);
      for (let w = 0; w < W; w++) {
        g.fillStyle = crossed[w] ? 'rgba(91,127,168,0.55)' : 'rgba(224,122,95,0.75)';
        g.beginPath(); g.arc(pos[at[w]][0] + off[w][0], pos[at[w]][1] + off[w][1] - 6, 2.7, 0, 2 * Math.PI); g.fill();
      }
      // the counter and its tank
      const inA = crossed.filter((c) => !c).length, x0 = v.W * 0.8, tH = v.H * 0.62, tY = v.H * 0.16;
      g.fillStyle = '#edf0f4'; g.fillRect(x0, tY, 56, tH);
      g.fillStyle = '#e07a5f'; g.fillRect(x0, tY + tH * (1 - inA / W), 56, tH * inA / W);
      text(g, `${inA}`, x0 + 76, tY + tH * (1 - inA / W), { size: 40, c: '#e07a5f', st: '600' });
      text(g, 'still in A', x0 + 76, tY + tH * (1 - inA / W) + 34, { size: 19, c: '#6b7075', st: 'italic' });
      text(g, `step ${n}`, x0 + 28, tY + tH + 32, { size: 22, al: 'center', c: '#1f2a3a' });
      if (at64 !== null) text(g, `after k² = 64 steps: ${at64} of 500 still inside`, v.W * 0.36, v.H - 18, { size: 22, al: 'center', c: '#1f3a5f' });
    },
  };
});

// --------------------------------------- Matteo 1: a court and a scoreboard
register('rally', (v) => {
  const p = 0.55;
  const cx = 30, cy = 26, W = v.W - 60, H = Math.min(v.H * 0.44, W * 0.46);
  let r, cur, pw, pl, gw, gl, tw, fly, last, games;
  const side = (i) => { const { a, b } = TS[i]; const P = ['0', '15', '30', '40']; if (a === 4) return ['AD', '']; if (b === 4) return ['', 'AD']; return [P[a], P[b]]; };
  return {
    reset() { r = RNG(55); cur = 0; pw = pl = gw = gl = 0; tw = 0; fly = null; last = []; games = []; },
    frame(t, dt) {
      const g = v.g, slow = t < 9;
      const play = (anim) => {
        const won = r.u() < p; won ? pw++ : pl++;
        if (anim) fly = { won, u: 0, y0: 0.25 + 0.5 * r.u(), y1: 0.15 + 0.7 * r.u() };
        const j = tNext(cur, won);
        if (j === 'W' || j === 'L') { j === 'W' ? gw++ : gl++; games.push(j === 'W'); if (games.length > 40) games.shift(); cur = 0; } else cur = j;
      };
      tw += dt;
      if (slow) { while (tw > 0.75) { tw -= 0.75; play(true); } }
      else { fly = null; const per = Math.min(5000, 15 * Math.pow(1.7, t - 9)); let n = Math.floor(tw * per); tw -= n / per; while (n-- > 0) play(false); }
      // the court, seen from above
      g.fillStyle = '#1e5e3e'; g.fillRect(cx, cy, W, H);
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2.4; g.strokeRect(cx + W * 0.04, cy + H * 0.06, W * 0.92, H * 0.88);
      g.beginPath();
      g.moveTo(cx + W * 0.04, cy + H * 0.17); g.lineTo(cx + W * 0.96, cy + H * 0.17);
      g.moveTo(cx + W * 0.04, cy + H * 0.83); g.lineTo(cx + W * 0.96, cy + H * 0.83);
      g.moveTo(cx + W * 0.27, cy + H * 0.17); g.lineTo(cx + W * 0.27, cy + H * 0.83);
      g.moveTo(cx + W * 0.73, cy + H * 0.17); g.lineTo(cx + W * 0.73, cy + H * 0.83);
      g.moveTo(cx + W * 0.27, cy + H / 2); g.lineTo(cx + W * 0.73, cy + H / 2); g.stroke();
      g.strokeStyle = '#f6f7f2'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + W / 2, cy); g.lineTo(cx + W / 2, cy + H); g.stroke();
      person(g, cx + W * 0.02, cy + H / 2, 22, '#f6f7f2'); person(g, cx + W * 0.98, cy + H / 2, 22, 'rgba(246,247,242,0.55)');
      text(g, 'you', cx + W * 0.02, cy + H + 22, { size: 19, al: 'center', c: '#d8e729' });
      text(g, 'opponent', cx + W * 0.98, cy + H + 22, { size: 19, al: 'center', c: '#a9bcae' });
      if (fly) {
        fly.u = Math.min(1, fly.u + dt / 0.6);
        const u = fly.u, from = fly.won ? 0.12 : 0.88, to = fly.won ? 0.86 : 0.14;
        const bx = cx + W * lerp(from, to, u), by = cy + H * lerp(fly.y0, fly.y1, u), lift = 40 * Math.sin(Math.PI * u);
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(bx, by + 5, 9, 4, 0, 0, 2 * Math.PI); g.fill();
        g.fillStyle = '#d8e729'; g.beginPath(); g.arc(bx, by - lift, 9, 0, 2 * Math.PI); g.fill();
      }
      // the scoreboard
      const sy = cy + H + 50, [ya, yb] = side(cur);
      g.fillStyle = '#0d2a1c'; g.fillRect(cx, sy, 330, 104);
      text(g, 'YOU', cx + 18, sy + 30, { size: 22, c: '#f6f7f2' }); text(g, 'OPP', cx + 18, sy + 74, { size: 22, c: '#a9bcae' });
      text(g, `${gw}`, cx + 150, sy + 30, { size: 26, al: 'right', c: '#f6f7f2', st: '600' }); text(g, `${gl}`, cx + 150, sy + 74, { size: 26, al: 'right', c: '#a9bcae', st: '600' });
      text(g, ya, cx + 260, sy + 30, { size: 30, al: 'right', c: '#d8e729', st: '700' }); text(g, yb, cx + 260, sy + 74, { size: 30, al: 'right', c: '#d8e729', st: '700' });
      text(g, 'games', cx + 150, sy + 120, { size: 16, al: 'right', c: '#a9bcae' }); text(g, 'points', cx + 260, sy + 120, { size: 16, al: 'right', c: '#a9bcae' });
      // the two shares, large
      const fp = pw / Math.max(1, pw + pl), fg = gw / Math.max(1, gw + gl), rx = cx + 400;
      text(g, `${(100 * fp).toFixed(1)}%`, rx, sy + 34, { size: 46, c: '#f6f7f2', st: '600' });
      text(g, `of ${(pw + pl).toLocaleString('en-US')} points`, rx + 190, sy + 36, { size: 20, c: '#a9bcae' });
      text(g, `${(100 * fg).toFixed(1)}%`, rx, sy + 96, { size: 46, c: '#d8e729', st: '600' });
      text(g, `of ${(gw + gl).toLocaleString('en-US')} games`, rx + 190, sy + 98, { size: 20, c: '#a9bcae' });
    },
  };
});

// ----------------------------------- Aida 1: one infected computer, twice
register('outbreak', (v) => {
  const m = 2.56, cols = 13, rows = 9, half = v.W / 2;
  function machines(seed) {
    const r = RNG(seed), M = [];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
      M.push({ x: 26 + (i + 0.5 + 0.4 * (r.u() - 0.5)) * (half - 60) / cols, y: 20 + (j + 0.5 + 0.4 * (r.u() - 0.5)) * (v.H - 100) / rows });
    return M;
  }
  function run(seed, M) {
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
    }
    return gens;
  }
  let M, die, boom;
  return {
    reset() {
      M = machines(1);
      for (let s = 1; ; s++) { const g = run(s, M); if (g.length >= 3 && g.length <= 4) { die = g; break; } }
      for (let s = 100; ; s++) { const g = run(s, M); if (g.length >= 7 && g.reduce((a, x) => a + x.length, 0) > 90) { boom = g; break; } }
    },
    frame(t) {
      const g = v.g, gn = Math.floor(t / 1.0);
      const panel = (gens, ox, label) => {
        const shown = Math.min(gens.length, gn + 1), done = gn + 1 > gens.length;
        const infected = new Set(); for (let n = 0; n < shown; n++) for (const nd of gens[n]) infected.add(nd.i);
        for (let n = 1; n < shown; n++) for (const nd of gens[n]) {
          const a = M[nd.p], b = M[nd.i], fade = n === shown - 1 && !done ? ease((t - gn) * 1.4) : 1;
          branch(g, ox + a.x, a.y, ox + lerp(a.x, b.x, fade), lerp(a.y, b.y, fade), rgba('#e07a45', 0.7), 1.5);
        }
        for (let j = 0; j < M.length; j++) {
          const on = infected.has(j);
          monitor(g, ox + M[j].x, M[j].y, 17, on ? '#e07a45' : '#1c2b37', on ? '#e9a27a' : '#4e5b66', on ? '#e07a45' : null);
        }
        if (done && gens === die) { const last = gens[gens.length - 1]; for (const nd of last) cross(g, ox + M[nd.i].x + 12, M[nd.i].y - 10, 5, '#a9b8c2'); }
        text(g, `generation ${Math.min(gn, gens.length - 1)} · ${infected.size} infected`, ox + half / 2 - 16, v.H - 44, { size: 22, al: 'center', c: '#f3efe7' });
        if (done) text(g, label, ox + half / 2 - 16, v.H - 14, { size: 22, al: 'center', c: gens === die ? '#a9b8c2' : '#e07a45', st: 'italic' });
      };
      panel(die, 0, 'died out on its own');
      panel(boom, half, 'an outbreak');
    },
  };
});

// ------------------------------------- Aida 2: sixty families at m = 2
register('families', (v) => {
  const m = 2, NF = 60, cols = 10, rows = 6, GEN = 5, cw = v.W / cols, ch = (v.H - 70) / rows;
  const qn = (() => { let s = 0; for (let i = 0; i < GEN; i++) s = Math.exp(m * (s - 1)); return s; })();
  let fam;
  function build(seed) {
    const r = RNG(seed); fam = [];
    for (let f = 0; f < NF; f++) {
      const gens = [[{ y: 0.5, p: -1 }]];
      for (let n = 1; n <= GEN; n++) {
        const next = [];
        gens[n - 1].forEach((nd, i) => { const c = r.pois(m); for (let j = 0; j < c; j++) next.push({ p: i }); });
        if (!next.length) { gens.push([]); break; }
        const draw = next.slice(0, 9); draw.forEach((nd, i) => { nd.y = (i + 0.5) / draw.length; });
        gens.push(draw);
      }
      fam.push({ gens, diedAt: gens[gens.length - 1].length ? -1 : gens.length - 1 });
    }
  }
  return {
    reset() { for (let seed = 1; ; seed++) { build(seed); if (Math.abs(fam.filter((F) => F.diedAt >= 0).length - qn * NF) <= 1) break; } },
    frame(t) {
      const g = v.g, gn = Math.min(GEN, Math.floor(t / 0.8));
      let dead = 0;
      fam.forEach((F, f) => {
        const ox = (f % cols) * cw + 8, oy = Math.floor(f / cols) * ch + 6, w = cw - 22, h = ch - 18;
        const isDead = F.diedAt >= 0 && F.diedAt <= gn; if (isDead) dead++;
        const c = isDead ? '#a9b8c2' : '#e07a45';
        const X = (n) => ox + n / GEN * w, Y = (nd) => oy + nd.y * h;
        const upto = Math.min(gn, F.gens.length - 1);
        for (let n = 1; n <= upto; n++) for (const nd of F.gens[n]) { const par = F.gens[n - 1][nd.p]; if (par) branch(g, X(n - 1), Y(par), X(n), Y(nd), c, 1.2); }
        for (let n = 0; n <= upto; n++) for (const nd of F.gens[n]) { g.fillStyle = c; g.beginPath(); g.arc(X(n), Y(nd), n ? 1.8 : 3.5, 0, 2 * Math.PI); g.fill(); }
        if (isDead) { const lastG = F.gens[F.diedAt - 1]; const nd = lastG[lastG.length - 1]; cross(g, X(F.diedAt - 1) + 8, Y(nd), 4, '#4e5b66'); }
      });
      text(g, `${dead}`, 8, v.H - 30, { size: 40, c: '#15212b', st: '600' });
      text(g, `of ${NF} families have died out by generation ${gn}`, 62, v.H - 28, { size: 22, c: '#4e5b66' });
      text(g, `theory: ${(100 * qn).toFixed(0)}% by generation ${GEN}, 20.3% eventually`, v.W - 8, v.H - 28, { size: 19, al: 'right', c: '#4e5b66', st: 'italic' });
    },
  };
});

// ----------------------------------------------------------- closing slide
// Three panels, each in its student's own look: the scene that posed the question, the
// question, and the answer in large type.
function wrapText(g, s, x, y, maxW, lh, o) {
  g.save(); g.font = font(o.size, o.st || ''); const words = s.split(' '); let line = '', yy = y;
  for (const w of words) { const tryL = line ? line + ' ' + w : w; if (g.measureText(tryL).width > maxW && line) { text(g, line, x, yy, o); line = w; yy += lh; } else line = tryL; }
  if (line) text(g, line, x, yy, o); g.restore(); return yy;
}
function spaced(g, s, x, y, o) { text(g, s.toUpperCase().split('').join(String.fromCharCode(8202)), x, y, o); }
register('closingThree', (v) => {
  const G = barbell(4), M = 60, GAP = 30, PW = (v.W - 2 * M - 2 * GAP) / 3, PY = 40, PH = v.H - 60;
  const P = [
    { name: 'Daniil Coloscov', face: 'dan', bg: '#ffffff', edge: '#dce1e7', ink: '#1f2a3a', muted: '#6b7075', hot: '#1f3a5f', acc: '#e07a5f',
      q: 'How long is a message trapped inside one community?', a: 'k²', unit: 'steps', sub: '7 steps to forget the start · twice as fast with two bridges' },
    { name: 'Matteo Carrer', face: 'mat', bg: '#133c28', edge: '#133c28', ink: '#f6f7f2', muted: '#a9bcae', hot: '#d8e729', acc: '#d8e729',
      q: 'If you win 55% of the points, how often do you win the game?', a: '62.3%', unit: 'of games', sub: '81.5% of sets' },
    { name: 'Aida Gasanova', face: 'aida', bg: '#15212b', edge: '#15212b', ink: '#f3efe7', muted: '#a9b8c2', hot: '#e07a45', acc: '#5bb5a7',
      q: 'How many children for a 90% chance of an outbreak?', a: '2.56', unit: 'children', sub: '61% of machines patched stops the worm' },
  ];
  let r, cur, prev, prog, tw, tree;
  return {
    reset() {
      r = RNG(5); cur = prev = G.v0; prog = 1; tw = 0;
      const rr = RNG(8);
      for (;;) {
        tree = [[{ y: 0.5, p: -1 }]];
        for (let n = 1; n <= 5; n++) { const nx = []; tree[n - 1].forEach((nd, i) => { const c = rr.pois(1.7); for (let j = 0; j < c && nx.length < 9; j++) nx.push({ p: i }); }); if (!nx.length) break; nx.forEach((nd, i) => { nd.y = (i + 0.5) / nx.length; }); tree.push(nx); }
        if (tree.length === 6) break;
      }
    },
    frame(t, dt) {
      const g = v.g, keep = FACE;
      tw += dt; if (tw > 0.45) { tw = 0; prev = cur; cur = bbStep(G, cur, r); prog = 0; }
      prog = Math.min(1, prog + dt / 0.3);
      P.forEach((p, i) => {
        const a = clamp((t - 0.25 * i) / 0.6, 0, 1); if (a <= 0) return;
        const x = M + i * (PW + GAP), y = PY + 24 * (1 - ease(a));
        g.save(); g.globalAlpha = ease(a); FACE = FACES[p.face];
        g.fillStyle = p.bg; g.strokeStyle = p.edge; g.lineWidth = 1.5;
        g.beginPath(); g.roundRect(x, y, PW, PH, 12); g.fill(); g.stroke();
        g.fillStyle = p.hot; g.fillRect(x + 28, y + 26, 34, 4);
        spaced(g, p.name, x + 28, y + 52, { size: 17, c: p.muted, st: '600' });
        // the scene, 190 px tall
        const sx = x + 28, sy = y + 78, sw = PW - 56, sh = 180;
        if (i === 0) {
          const pos = bbLayout(G, sx + sw / 2, sy + sh / 2, 50, 46);
          drawCommunities(g, G, pos, 11, cur);
          const u = ease(prog); envelope(g, lerp(pos[prev][0], pos[cur][0], u), lerp(pos[prev][1], pos[cur][1], u) - 20, 14, p.acc, '#fff');
        } else if (i === 1) {
          const W = sw, H = sh - 20, cx = sx, cy = sy + 10;
          g.fillStyle = '#1e5e3e'; g.fillRect(cx, cy, W, H);
          g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.strokeRect(cx + 10, cy + 10, W - 20, H - 20);
          g.beginPath(); g.moveTo(cx + W / 2, cy); g.lineTo(cx + W / 2, cy + H);
          g.moveTo(cx + W * 0.27, cy + 10); g.lineTo(cx + W * 0.27, cy + H - 10); g.moveTo(cx + W * 0.73, cy + 10); g.lineTo(cx + W * 0.73, cy + H - 10);
          g.moveTo(cx + W * 0.27, cy + H / 2); g.lineTo(cx + W * 0.73, cy + H / 2); g.stroke();
          const ph = (t * 0.8) % 2, s = ph < 1 ? ph : 2 - ph, bx = cx + W * (0.1 + 0.8 * s), by = cy + H * (0.35 + 0.3 * Math.abs(Math.sin(t * 1.7))), lift = 22 * Math.sin(Math.PI * (ph % 1));
          g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(bx, by + 4, 7, 3, 0, 0, 2 * Math.PI); g.fill();
          g.fillStyle = '#d8e729'; g.beginPath(); g.arc(bx, by - lift, 7, 0, 2 * Math.PI); g.fill();
        } else {
          const shown = Math.min(tree.length, 1 + Math.floor(t / 0.6)), X = (n) => sx + 10 + n / 5 * (sw - 20), Y = (nd) => sy + 10 + nd.y * (sh - 20);
          for (let n = 1; n < shown; n++) for (const nd of tree[n]) branch(g, X(n - 1), Y(tree[n - 1][nd.p]), X(n), Y(nd), p.hot, 1.6);
          for (let n = 0; n < shown; n++) for (const nd of tree[n]) { g.fillStyle = p.hot; g.beginPath(); g.arc(X(n), Y(nd), n ? 3.5 : 6, 0, 2 * Math.PI); g.fill(); }
        }
        // the question, the answer
        wrapText(g, p.q, x + 28, y + 300, PW - 56, 34, { size: 26, c: p.ink, st: i === 0 ? '600' : '500' });
        const b = clamp((t - 1.2 - 0.5 * i) / 0.5, 0, 1);
        g.globalAlpha = ease(a) * ease(b);
        text(g, p.a, x + 28, y + 440, { size: 84, c: p.hot, st: '700' });
        g.save(); g.font = font(84, '700'); const aw = g.measureText(p.a).width; g.restore();
        text(g, p.unit, x + 40 + aw, y + 452, { size: 24, c: p.muted });
        wrapText(g, p.sub, x + 28, y + 512, PW - 56, 28, { size: 20, c: p.muted });
        g.restore();
      });
      FACE = keep;
    },
  };
});
