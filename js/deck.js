// Recap of Lectures 1-6 -- slide engine and drawing helpers.
//
// Every slide is a <section class="slide"> in index.html. A slide whose .fig
// carries data-anim="name" gets a canvas and the animation registered under that
// name in js/anim-*.js. An animation is a factory (view) -> {reset, frame}:
// reset() rebuilds its state from a fixed seed, frame(t, dt) advances it and
// redraws the whole canvas, t being seconds since the slide was entered. Every
// random quantity comes from a seeded generator, so a replay is identical.
//
// Keys: right / space / page-down next; left / page-up back; R replay;
// P pause; F full screen; Home / End.

const COL = {
  ink: '#1d2430', slate: '#5b6472', hair: '#dce1e7', axis: '#7c8590',
  indigo: '#1f3a68', crimson: '#b8325a', green: '#3f7d55', gold: '#c79a2c',
  plum: '#6a4c9c', paper: '#ffffff',
};
const THEMES = {
  base: { ...COL },
  // Daniil Coloscov: navy and orange on white, after his LaTeX slides
  dan: { ink: '#1f2a3a', slate: '#6b7075', hair: '#dde3ea', axis: '#8a929b', indigo: '#1f3a5f', crimson: '#e07a5f',
    green: '#5b7fa8', gold: '#c9a53a', plum: '#3a6496', paper: '#ffffff' },
  // Matteo Carrer: forest green, clay red and ball yellow on off-white
  mat: { ink: '#1b2a21', slate: '#5f6b63', hair: '#dfe5dd', axis: '#8a958c', indigo: '#1e5e3e', crimson: '#c35439',
    green: '#8ea01b', gold: '#a7b51f', plum: '#133c28', paper: '#f6f7f2' },
  matDark: { ink: '#f6f7f2', slate: '#b9c8bd', hair: '#2b5640', axis: '#8fa797', indigo: '#d8e729', crimson: '#f0876a',
    green: '#d8e729', gold: '#d8e729', plum: '#d8e729', paper: '#133c28' },
  // Aida Gasanova: orange, teal and slate on cream, navy for the openings
  aida: { ink: '#15212b', slate: '#4e5b66', hair: '#ddd6c8', axis: '#8b8f92', indigo: '#15212b', crimson: '#e07a45',
    green: '#5bb5a7', gold: '#e9a27a', plum: '#e07a45', paper: '#f3efe7' },
  aidaDark: { ink: '#f3efe7', slate: '#a9b8c2', hair: '#2c3a46', axis: '#6d7c88', indigo: '#a9b8c2', crimson: '#e07a45',
    green: '#5bb5a7', gold: '#e9a27a', plum: '#e07a45', paper: '#15212b' },
};
function useTheme(name) {
  const t = THEMES[name] ? name : 'base';
  Object.assign(COL, THEMES.base, THEMES[t]);
  FACE = FACES[t.replace('Dark', '')] || SERIF;
}
const SERIF = '"Palatino Linotype", Palatino, "Book Antiqua", "TeX Gyre Pagella", Georgia, serif';
// Each student's section keeps the look of their own slides: the slide's
// data-theme sets the canvas colours (the COL roles) and the typeface.
const FACES = {
  base: SERIF,
  dan: '"Source Serif 4", Charter, "Iowan Old Style", Georgia, serif',
  mat: 'Inter, "Helvetica Neue", Arial, sans-serif',
  aida: '"IBM Plex Sans", "Helvetica Neue", Arial, sans-serif',
};
let FACE = SERIF;
const font = (px, style = '') => `${style} ${px}px ${FACE}`;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a, b, s) => a + (b - a) * s;
const fmt = (x, d = 3) => x.toFixed(d);

// ---------------------------------------------------------------- randomness
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function RNG(seed) {
  const u = mulberry32(seed);
  let spare = null;
  return {
    u,
    norm() {
      if (spare !== null) { const s = spare; spare = null; return s; }
      let a = u(); while (a === 0) a = u();
      const b = u(), r = Math.sqrt(-2 * Math.log(a));
      spare = r * Math.sin(2 * Math.PI * b);
      return r * Math.cos(2 * Math.PI * b);
    },
    exp(l = 1) { return -Math.log(1 - u()) / l; },
    int(n) { return Math.floor(u() * n); },
    pois(l) { const L = Math.exp(-l); let k = 0, p = u(); while (p >= L) { k++; p *= u(); } return k; },
    cauchy() { return Math.tan(Math.PI * (u() - 0.5)); },
    perm(n) { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  };
}

// ------------------------------------------------------------ exact numbers
const lgam = (() => {
  const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61503916999185, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  return function lg(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lg(1 - x);
    x -= 1; let a = c[0]; const t = x + g + 0.5;
    for (let i = 1; i < 9; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  };
})();
const binomPmf = (n, p, k) => (k < 0 || k > n) ? 0 :
  Math.exp(lgam(n + 1) - lgam(k + 1) - lgam(n - k + 1) + k * Math.log(p) + (n - k) * Math.log1p(-p));
const poisPmf = (l, k) => Math.exp(-l + k * Math.log(l) - lgam(k + 1));
const phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
function Phi(z) { // Abramowitz-Stegun 7.1.26 via erf, |error| < 1.5e-7
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}

// ------------------------------------------------------------------- plots
// A Plot maps data coordinates into a pixel box of the canvas.
class Plot {
  constructor(g, box, xd, yd, opt = {}) {
    Object.assign(this, { g, b: box, xd, yd, xlog: !!opt.xlog });
  }
  X(v) {
    const [a, b] = this.xd;
    const s = this.xlog ? (Math.log10(v) - Math.log10(a)) / (Math.log10(b) - Math.log10(a)) : (v - a) / (b - a);
    return this.b.x + s * this.b.w;
  }
  Y(v) { const [a, b] = this.yd; return this.b.y + this.b.h - (v - a) / (b - a) * this.b.h; }
  axes({ xt = [], yt = [], xl = '', yl = '', xf = (v) => String(v), yf = (v) => String(v), grid = false, noY = false } = {}) {
    const g = this.g, { x, y, w, h } = this.b;
    g.save();
    g.strokeStyle = COL.axis; g.lineWidth = 1.2; g.fillStyle = COL.slate; g.font = font(19);
    g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + w, y + h); g.stroke();
    if (!noY) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'top';
    for (const v of xt) {
      const px = this.X(v);
      g.beginPath(); g.moveTo(px, y + h); g.lineTo(px, y + h + 6); g.stroke();
      g.fillText(xf(v), px, y + h + 9);
    }
    g.textAlign = 'right'; g.textBaseline = 'middle';
    let tw = 0; for (const v of yt) tw = Math.max(tw, g.measureText(yf(v)).width);
    for (const v of yt) {
      const py = this.Y(v);
      if (grid) { g.save(); g.strokeStyle = COL.hair; g.beginPath(); g.moveTo(x, py); g.lineTo(x + w, py); g.stroke(); g.restore(); }
      g.beginPath(); g.moveTo(x - 6, py); g.lineTo(x, py); g.stroke();
      g.fillText(yf(v), x - 10, py);
    }
    g.font = font(21, 'italic'); g.fillStyle = COL.ink;
    if (xl) { g.textAlign = 'right'; g.textBaseline = 'top'; g.fillText(xl, x + w, y + h + 34); }
    if (yl) { g.save(); g.translate(Math.max(x - tw - 24, 14), y + h / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText(yl, 0, 0); g.restore(); }
    g.restore();
  }
  line(pts, { c = COL.indigo, w = 2.5, dash = null, a = 1 } = {}) {
    const g = this.g; if (pts.length < 2) return;
    g.save(); g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round';
    if (dash) g.setLineDash(dash);
    g.beginPath(); g.moveTo(this.X(pts[0][0]), this.Y(pts[0][1]));
    for (let i = 1; i < pts.length; i++) g.lineTo(this.X(pts[i][0]), this.Y(pts[i][1]));
    g.stroke(); g.restore();
  }
  fn(f, from, to, st = {}, n = 400) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const v = from + (to - from) * i / n; const y = f(v); if (isFinite(y)) pts.push([v, y]); }
    this.line(pts, st);
  }
  rect(x0, x1, y0, y1, { fill = null, stroke = null, a = 1, w = 1.5 } = {}) {
    const g = this.g, px = this.X(x0), py = this.Y(y1), pw = this.X(x1) - px, ph = this.Y(y0) - py;
    g.save(); g.globalAlpha = a;
    if (fill) { g.fillStyle = fill; g.fillRect(px, py, pw, ph); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.strokeRect(px, py, pw, ph); }
    g.restore();
  }
  dot(x, y, r = 4, c = COL.indigo, a = 1, ring = false) {
    const g = this.g; g.save(); g.globalAlpha = a;
    g.beginPath(); g.arc(this.X(x), this.Y(y), r, 0, 2 * Math.PI);
    if (ring) { g.strokeStyle = c; g.lineWidth = 2; g.fillStyle = COL.paper; g.fill(); g.stroke(); }
    else { g.fillStyle = c; g.fill(); }
    g.restore();
  }
  label(s, x, y, { c = COL.ink, size = 21, al = 'left', bl = 'middle', st = '', dx = 0, dy = 0 } = {}) {
    text(this.g, s, this.X(x) + dx, this.Y(y) + dy, { c, size, al, bl, st });
  }
  clip() { const g = this.g; g.save(); g.beginPath(); g.rect(this.b.x, this.b.y - 2, this.b.w + 2, this.b.h + 4); g.clip(); }
  unclip() { this.g.restore(); }
}
function text(g, s, x, y, { c = COL.ink, size = 21, al = 'left', bl = 'middle', st = '' } = {}) {
  g.save(); g.fillStyle = c; g.font = font(size, st); g.textAlign = al; g.textBaseline = bl;
  g.fillText(s, x, y); g.restore();
}
function hist(data, a, b, k) {
  const c = new Array(k).fill(0), w = (b - a) / k;
  for (const v of data) { const i = Math.floor((v - a) / w); if (i >= 0 && i < k) c[i]++; }
  return { c, w, a, n: data.length };
}
// draw histogram counts as a density on a plot
function drawHist(P, H, st = {}) {
  const n = Math.max(H.n, 1);
  for (let i = 0; i < H.c.length; i++) {
    const d = H.c[i] / (n * H.w);
    if (d > 0) P.rect(H.a + i * H.w, H.a + (i + 1) * H.w, 0, d, { fill: st.fill || rgba(COL.indigo, 0.28), stroke: st.stroke || null, w: 1 });
  }
}

// ------------------------------------------------------------------ engine
const ANIM = {};
function register(name, factory) { ANIM[name] = factory; }

const Deck = {
  slides: [], i: 0, step: 0, scale: 1, live: null, paused: false, last: 0, t: 0,

  init() {
    this.stage = document.getElementById('stage');
    this.slides = [...document.querySelectorAll('.slide')];
    document.querySelectorAll('.tex').forEach((el) =>
      katex.render(el.textContent, el, { displayMode: true, throwOnError: false }));
    document.querySelectorAll('.m').forEach((el) =>
      katex.render(el.textContent, el, { displayMode: false, throwOnError: false }));
    document.querySelectorAll('.d').forEach((el) =>
      katex.render(el.textContent, el, { displayMode: true, throwOnError: false }));
    window.addEventListener('resize', () => this.fit());
    window.addEventListener('keydown', (e) => this.key(e));
    this.fit();
    const h = parseInt(location.hash.slice(1), 10);
    this.go(isFinite(h) ? h - 1 : 0, false);
    // ?t=8&s=1 renders the slide as it stands 8 s in, after 1 step: for checking
    // the deck frame by frame in a headless browser. Not used when presenting.
    const q = new URLSearchParams(location.search);
    if (q.has('t')) {
      document.body.classList.add('still');
      for (let k = 0; k < parseInt(q.get('s') || '0', 10); k++) this.next();
      const T = parseFloat(q.get('t')), v = this.live;
      if (v) { const st = v.stepT; for (let t = 0; t <= T; t += 1 / 30) { this.t = t; if (v.step) v.stepT = Math.min(st, t); v.g.clearRect(0, 0, v.W, v.H); v.anim.frame(t, 1 / 30); } }
      this.frozen = true;
    }
    requestAnimationFrame((ts) => this.loop(ts));
  },

  fit() {
    const s = Math.min(innerWidth / 1600, innerHeight / 900);
    this.scale = s;
    this.stage.style.transform = `translate(-50%, -50%) scale(${s})`;
    this.stage.style.transformOrigin = '50% 50%';
    for (const sl of this.slides) if (sl._view) this.size(sl._view);
  },

  size(v) {
    const r = Math.min(this.scale * (window.devicePixelRatio || 1), 4);
    v.cv.width = Math.round(v.W * r); v.cv.height = Math.round(v.H * r);
    v.cv.style.width = v.W + 'px'; v.cv.style.height = v.H + 'px';
    v.g.setTransform(r, 0, 0, r, 0, 0);
  },

  view(sl) {
    if (sl._view !== undefined) return sl._view;
    const fig = sl.querySelector('.fig[data-anim]');
    if (!fig || !ANIM[fig.dataset.anim]) { sl._view = null; return null; }
    const cv = document.createElement('canvas'); fig.appendChild(cv);
    const v = { cv, g: cv.getContext('2d'), W: fig.clientWidth, H: fig.clientHeight, step: 0, stepT: 0, slide: sl, fig };
    this.size(v);
    v.anim = ANIM[fig.dataset.anim](v);
    sl._view = v;
    return v;
  },

  go(n, fade = true) {
    n = clamp(n, 0, this.slides.length - 1);
    this.slides[this.i].classList.remove('on');
    this.i = n; this.step = 0;
    const sl = this.slides[n];
    sl.classList.add('on');
    useTheme(sl.dataset.theme || 'base');
    this.stage.classList.toggle('dark', /Dark$/.test(sl.dataset.theme || ''));
    sl.querySelectorAll('.step').forEach((e) => e.classList.remove('shown', 'current'));
    history.replaceState(null, '', '#' + (n + 1));
    document.getElementById('num').textContent = `${n + 1} / ${this.slides.length}`;
    document.getElementById('part').textContent = sl.dataset.part || '';
    document.getElementById('bar').style.width = `${100 * (n + 1) / this.slides.length}%`;
    this.live = this.view(sl);
    if (this.live) { this.live.step = 0; this.live.broken = false; this.live.anim.reset(); }
    this.t = 0;
  },

  steps(sl) { return sl.querySelectorAll('.step').length + (parseInt(sl.dataset.steps || '0', 10)); },

  next() {
    const sl = this.slides[this.i], total = this.steps(sl);
    if (this.step < total) {
      this.step++;
      const st = sl.querySelectorAll('.step');
      st.forEach((e, k) => { e.classList.toggle('shown', k < this.step); e.classList.toggle('current', k === this.step - 1); });
      if (this.live) { this.live.step = this.step; this.live.stepT = this.t; }
      return;
    }
    this.go(this.i + 1);
  },

  key(e) {
    const k = e.key;
    if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(k)) { e.preventDefault(); this.next(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); this.go(this.i - 1); }
    else if (k === 'Home') this.go(0);
    else if (k === 'End') this.go(this.slides.length - 1);
    else if (k === 'r' || k === 'R') { if (this.live) { this.live.broken = false; this.live.anim.reset(); this.live.step = this.step; this.live.stepT = 0; } this.t = 0; }
    else if (k === 'p' || k === 'P') { this.paused = !this.paused; document.getElementById('paused').style.display = this.paused ? 'block' : 'none'; }
    else if (k === 'f' || k === 'F') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); }
  },

  loop(ts) {
    // schedule the next frame first, so that an error on one slide can never
    // stop the animations of the others
    requestAnimationFrame((t2) => this.loop(t2));
    const dt = this.last ? Math.min((ts - this.last) / 1000, 0.05) : 0;
    this.last = ts;
    const v = this.live;
    if (!v || v.broken) return;
    try {
      if (this.frozen) { v.g.clearRect(0, 0, v.W, v.H); v.anim.frame(this.t, 0); }
      else if (!this.paused) { this.t += dt; v.g.clearRect(0, 0, v.W, v.H); v.anim.frame(this.t, dt); }
    } catch (err) {
      v.broken = true;
      console.error(err);
      text(v.g, `animation error: ${err.message}`, 10, v.H - 14, { size: 18, c: COL.crimson });
    }
  },
};
window.addEventListener('load', () => Deck.init());
