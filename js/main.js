/* Freefall: scroll engine for Satya Sriya Gurrala portfolio.
   One requestAnimationFrame loop reads scroll position and drives
   generative canvas light, particles, 3D type world and every section. */
(() => {
  'use strict';

  // ---------- helpers ----------
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const norm = (v, a, b) => clamp((v - a) / (b - a));
  const sstep = (a, b, v) => { const t = norm(v, a, b); return t * t * (3 - 2 * t); };
  const fract = (v) => v - Math.floor(v);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const bell = (v, a, peak, b) => (v <= a || v >= b ? 0 : v < peak ? sstep(a, peak, v) : 1 - sstep(peak, b, v));
  const rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const f1 = (v) => v.toFixed(1);
  const f2 = (v) => v.toFixed(2);

  const html = document.documentElement;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const S = {
    W: innerWidth, H: innerHeight, y: 0, vel: 0,
    mx: 0, my: 0, smx: 0, smy: 0, cx: innerWidth / 2, cy: innerHeight / 2,
    t: 0, entered: true, lastP: 0,
  };

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);

  // ---------- Generative Fall Engine: Particle warp, kinetic light streaks & cyber grid ----------
  class GenerativeFall {
    constructor(canvas) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.particles = [];
      this.numParticles = 200;
      this.initParticles();
    }
    initParticles() {
      this.particles = [];
      for (let i = 0; i < this.numParticles; i++) {
        this.particles.push({
          x: (Math.random() - 0.5) * 2,
          y: Math.random() * 2 - 1,
          z: Math.random() * 0.9 + 0.1,
          len: Math.random() * 32 + 12,
          speed: Math.random() * 0.85 + 0.65,
          hue: Math.random() > 0.5 ? 'cyan' : Math.random() > 0.3 ? 'blue' : 'white',
          alpha: Math.random() * 0.75 + 0.25,
        });
      }
    }
    resize() {
      const r = this.c.getBoundingClientRect();
      const d = Math.min(devicePixelRatio || 1, 1.75);
      this.w = this.c.width = Math.max(2, Math.round(r.width * d));
      this.h = this.c.height = Math.max(2, Math.round(r.height * d));
    }
    render(p = 0) {
      const { ctx, w, h } = this;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5 + S.smx * w * 0.08;
      const cy = h * 0.5 + S.smy * h * 0.06;
      const speedMult = 1 + Math.min(Math.abs(S.vel), 70) * 0.04;
      const maxDim = Math.max(w, h);

      // 1. Central Shaft of Radiant Sapphire & Cyan Light (Full bleed)
      const shaftGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, maxDim * 0.65);
      shaftGrad.addColorStop(0, 'rgba(224, 242, 254, 0.7)');
      shaftGrad.addColorStop(0.25, 'rgba(56, 189, 248, 0.4)');
      shaftGrad.addColorStop(0.65, 'rgba(37, 99, 235, 0.14)');
      shaftGrad.addColorStop(1, 'rgba(3,7,18,0)');
      ctx.fillStyle = shaftGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Streaking Fall Particles & Speed Lines across full width
      ctx.lineWidth = 1.5;
      for (const pt of this.particles) {
        pt.y -= 0.014 * pt.speed * speedMult;
        if (pt.y < -1) {
          pt.y = 1;
          pt.x = (Math.random() - 0.5) * 2;
        }

        const px = cx + pt.x * (w * 0.52);
        const py = cy + pt.y * (h * 0.52);
        const streakLen = pt.len * (1 + speedMult * 0.35);

        ctx.strokeStyle = pt.hue === 'cyan'
          ? `rgba(56, 189, 248, ${pt.alpha * 0.9})`
          : pt.hue === 'blue'
            ? `rgba(96, 165, 250, ${pt.alpha * 0.8})`
            : `rgba(255, 255, 255, ${pt.alpha * 0.95})`;

        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + S.smx * 12, py + streakLen);
        ctx.stroke();
      }
    }
  }

  // ---------- Generative Portal Engine: Expanding dimensional gateway ----------
  class GenerativePortal {
    constructor(canvas) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.rings = 10;
    }
    resize() {
      const r = this.c.getBoundingClientRect();
      const d = Math.min(devicePixelRatio || 1, 1.5);
      this.w = this.c.width = Math.max(2, Math.round(r.width * d));
      this.h = this.c.height = Math.max(2, Math.round(r.height * d));
    }
    render(w) {
      const { ctx, w: cw, h: ch } = this;
      if (!cw || !ch) return;
      ctx.clearRect(0, 0, cw, ch);

      const cx = cw * 0.5 + S.smx * cw * 0.08;
      const cy = ch * 0.44 + S.smy * ch * 0.06;

      // Event horizon core
      const coreR = Math.max(14, w * cw * 0.5);
      const coreGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, coreR);
      coreGrad.addColorStop(0, 'rgba(240, 249, 255, 0.98)');
      coreGrad.addColorStop(0.25, 'rgba(56, 189, 248, 0.8)');
      coreGrad.addColorStop(0.65, 'rgba(37, 99, 235, 0.4)');
      coreGrad.addColorStop(1, 'rgba(3,7,18,0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();

      // Expanding Concentric Gateway Arches (Neon Cyan & Sapphire)
      for (let i = 0; i < this.rings; i++) {
        const phase = fract(i / this.rings + w * 1.5 + S.t * 0.025);
        const radius = phase * cw * 0.68;
        const alpha = Math.sin(phase * Math.PI) * 0.75;
        if (alpha <= 0) continue;

        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.5 + phase * 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, Math.PI, 0, false);
        ctx.lineTo(cx + radius, cy + radius * 1.4);
        ctx.lineTo(cx - radius, cy + radius * 1.4);
        ctx.closePath();
        ctx.stroke();
      }
    }
  }

  // ---------- Ambient light halo ----------
  class Ambient {
    constructor(canvas) { this.c = canvas; this.ctx = canvas.getContext('2d'); }
    resize() { this.c.width = 64; this.c.height = Math.max(2, Math.round(64 * S.H / S.W)); }
    draw(p) {
      const { ctx, c } = this;
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, c.width, c.height);
      const g = ctx.createRadialGradient(c.width * 0.5, c.height * 0.5, 2, c.width * 0.5, c.height * 0.5, c.width * 0.6);
      if (p < CUT) {
        g.addColorStop(0, 'rgba(56, 189, 248, 0.5)');
        g.addColorStop(0.5, 'rgba(37, 99, 235, 0.25)');
        g.addColorStop(1, 'rgba(3,7,18,0)');
      } else if (p < 0.68) {
        g.addColorStop(0, 'rgba(96, 165, 250, 0.4)');
        g.addColorStop(0.6, 'rgba(37, 99, 235, 0.2)');
        g.addColorStop(1, 'rgba(3,7,18,0)');
      } else {
        g.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
        g.addColorStop(1, 'rgba(3,7,18,0)');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, c.width, c.height);
    }
  }

  const filmFall = new GenerativeFall($('#filmCanvas'));
  const filmPortal = new GenerativePortal($('#portalCanvas'));
  const ambient = new Ambient($('#ambient'));

  // ---------- story timeline (in story progress 0..1) ----------
  const CUT = 0.47;     // hard cut to impact, hidden in flash
  const SHOCK = 0.585;  // fire ring shockwave

  // ---------- 3D type world (cleaned: no chaotic floating text) ----------
  const WORLD = {
    fall: { back: [], front: [] },
    crowd: { back: [], front: [] },
    rise: { back: [], front: [] },
  };
  const LINES = [];
  const CTAS = [];

  const P = 900;
  const items = [];
  const rand = rng(11);

  function makeItem(cam, text, kind, o) {
    const el = document.createElement(o.jump ? 'a' : 'div');
    el.className = 'wi ' + kind;
    const span = document.createElement('span');
    span.textContent = text;
    el.appendChild(span);
    if (o.jump) {
      el.href = '#' + o.jump;
      el.dataset.jump = o.jump;
      el.dataset.cursor = 'Go';
    }
    cam.appendChild(el);
    items.push(Object.assign({ el, vis: false, ry: 0 }, o));
  }

  function buildWorld() {
    const back = $('.world--back .cam'), front = $('.world--front .cam'), ui = $('.world--ui .cam');
    for (const [set, def] of Object.entries(WORLD)) {
      def.back.forEach(([text, kind], i, arr) => {
        const side = i % 2 ? 1 : -1;
        const depth = rand();
        makeItem(back, text, kind, {
          set, loop: true, depth,
          xs: side * (0.16 + rand() * 0.28),
          z: -120 - depth * 1300, zIn: 260, zOut: -700,
          rate: lerp(1.15, 0.6, depth), phase: i / arr.length + rand() * 0.03,
          ry: Math.round((rand() * 22 + 6) * -side),
        });
      });
      def.front.forEach(([text, kind], i, arr) => {
        makeItem(front, text, kind, {
          set, loop: true, depth: 0,
          xs: (i % 2 ? 1 : -1) * (0.12 + rand() * 0.12),
          z: 60, zIn: 320, zOut: -260,
          rate: 2.2, phase: i / arr.length + 0.17, cap: 0.75,
          ry: Math.round((rand() - 0.5) * 20),
        });
      });
    }
    LINES.forEach(([text, p0, p1, xs]) => {
      makeItem(front, text, 'line', { set: 'line', loop: false, p0, p1, xs, z: 0, zIn: 180, zOut: -420 });
    });
    CTAS.forEach(([text, jump, set, xs], i) => {
      makeItem(ui, text, 'cta', {
        set: 'ui-' + set, loop: true, jump, xs,
        z: -60, zIn: 200, zOut: -420, rate: 0.55, phase: i * 0.5 + 0.12,
        ry: xs > 0 ? -14 : 14,
      });
    });
  }

  function placeWorld(p, travel, alpha, shockT) {
    const { W, H } = S;
    const stretch = 1 + Math.min(Math.abs(S.vel), 70) * 0.004;
    const skew = clamp(S.vel * 0.05, -5, 5);
    for (const it of items) {
      let a = alpha[it.set] || 0;
      let t;
      if (it.loop) t = fract(it.phase + travel * it.rate);
      else { t = (p - it.p0) / (it.p1 - it.p0); if (t <= 0 || t >= 1) a = 0; }
      if (a > 0) a *= sstep(0, 0.1, t) * (1 - sstep(0.86, 1, t)) * (it.cap || 1) * (1 - (it.depth || 0) * 0.55);

      let z = it.z + lerp(it.zIn, it.zOut, t);
      let xs = it.xs, rz = 0;
      if (it.set === 'crowd' && shockT > 0) {
        const dir = xs >= 0 ? 1 : -1;
        const e = easeOut(shockT);
        xs += dir * (0.35 + Math.abs(xs)) * e * 1.2;
        z += e * 650;
        rz = dir * e * 38;
        a *= 1 - shockT;
      }
      if (a <= 0.004) {
        if (it.vis) { it.el.style.visibility = 'hidden'; it.vis = false; }
        continue;
      }
      if (!it.vis) { it.el.style.visibility = 'visible'; it.vis = true; }
      z = Math.min(z, P - 140);
      const k = (P - z) / P;
      const x = xs * W * k;
      const y = lerp(0.72, -0.72, t) * H * k;
      const rx = lerp(-16, 34, t);
      it.el.style.opacity = f2(a);
      it.el.style.transform =
        `translate3d(${f1(x)}px,${f1(y)}px,${f1(z)}px) rotateX(${f2(rx)}deg) rotateY(${it.ry}deg) rotateZ(${f2(rz)}deg) skewY(${f2(skew)}deg) scaleY(${stretch.toFixed(3)})`;
    }
  }

  // ---------- DOM refs ----------
  const stageInner = $('.stage-inner');
  const filmEl = $('#film');
  const vignette = $('.vignette');
  const ambientEl = $('#ambient');
  const cams = $$('.world .cam');
  const hero = $('#hero');
  const flash = $('.flash:not(.flash--ember)');
  const flashWord = $('.flash b');
  const flashEmber = $('.flash--ember');
  const shock = $('.shock');
  const riseEls = $$('.rise span');
  const riseSeeds = riseEls.map((_, i) => ({
    x: (i - 1.5) * 0.5 + (rand() - 0.5) * 0.3, y: (rand() - 0.5) * 1.2, rx: (rand() - 0.5) * 160, ry: (rand() - 0.5) * 120,
  }));
  const indexName = $('.index-name');
  const tilesEl = $('#tiles');
  const tiles = $$('.tile', tilesEl).map((el) => ({
    el, x: +el.dataset.x, y: +el.dataset.y, s: +el.dataset.s, ar: +el.dataset.ar, z: +el.dataset.z, d: +el.dataset.d, vis: false,
  }));
  const hud = $('.hud');
  const hudNum = $('.hud-num'), hudName = $('.hud-name'), hudRead = $('.hud-read'), hudBar = $('.hud-bar i');

  const screens = $$('.screen').map((el) => ({
    el, title: $('.screen-title span', el), face: $('.disc-face', el), ring: $('.disc-ring', el), vis: true,
  }));
  const portalCanvas = $('#portalCanvas');
  const tunnelCam = $('.tunnel-cam');
  const portalLines = $$('.portal-line').map((el) => {
    const [a, b] = el.dataset.w.split(',').map(Number);
    return { el, a, b };
  });
  const portalCta = $('.portal-cta');

  const layout = {};
  let baseFeather = 18;

  // ---------- arches for the portal tunnel ----------
  const arches = [];
  (() => {
    for (let i = 0; i < 10; i++) {
      const el = document.createElement('div');
      el.className = 'arch';
      tunnelCam.appendChild(el);
      arches.push({ el });
    }
  })();

  // ---------- manifesto words ----------
  const manifesto = $('#manifesto');
  const words = [];
  (() => {
    const text = manifesto.textContent.trim().split(/\s+/);
    manifesto.textContent = '';
    text.forEach((w, i) => {
      const s = document.createElement('span');
      s.className = 'w';
      s.textContent = w;
      manifesto.appendChild(s);
      if (i < text.length - 1) manifesto.appendChild(document.createTextNode(' '));
      words.push({ el: s, o: -1 });
    });
  })();

  // ---------- marquee ----------
  const marquees = $$('.marquee-row').map((row) => {
    const track = $('.marquee-track', row);
    const clone = track.innerHTML;
    track.insertAdjacentHTML('beforeend', clone);
    $$('span', track).slice(track.children.length / 2).forEach((s) => s.setAttribute('aria-hidden', 'true'));
    return { track, dir: +row.dataset.dir, x: 0, half: 0 };
  });

  // ---------- measure ----------
  function measure() {
    S.W = innerWidth; S.H = innerHeight;
    for (const id of ['story', 'work', 'about', 'services', 'portal', 'contact']) {
      const el = document.getElementById(id);
      const r = el.getBoundingClientRect();
      layout[id] = { top: r.top + scrollY, h: r.height };
    }
    filmFall.resize(); filmPortal.resize(); ambient.resize();
    baseFeather = S.W / S.H < 0.8 ? 0 : 22;

    const base = Math.min(S.H, S.W * 1.25);
    tiles.forEach((tl) => {
      const w = tl.s * base;
      tl.el.style.width = f1(w) + 'px';
      tl.el.style.height = f1(w / tl.ar) + 'px';
    });

    const fw = Math.min(S.W, S.H * 0.72), fh = S.H;
    const sc = Math.max(fw / 720, fh / 1280);
    const dh = 1280 * sc;
    shock.style.top = f1((fh - dh) / 2 + 0.43 * dh) + 'px';

    const ps = Math.max(S.W / 1600, S.H / 900);
    const pdh = 900 * ps;
    tunnelCam.style.top = f1((S.H - pdh) * 0.45 + 0.44 * pdh) + 'px';

    marquees.forEach((m) => { m.half = m.track.scrollWidth / 2; });
  }

  // ---------- story update ----------
  function updateStory() {
    const L = layout.story;
    if (!L) return;
    if (S.y > L.top + L.h) return;
    const p = (L.h <= S.H) ? clamp(S.y / Math.max(1, S.H)) : clamp((S.y - L.top) / (L.h - S.H));

    // Generative fall + ambient
    filmFall.render(p);
    ambient.draw(p);

    // camera follows pointer
    const camT = `rotateX(${f2(-S.smy * 7)}deg) rotateY(${f2(S.smx * 10)}deg)`;
    for (const c of cams) c.style.transform = camT;

    // hero subtle parallax fade as you scroll down into Selected Work
    const scrollProgress = clamp(S.y / Math.max(1, S.H));
    hero.style.transform = `translate3d(0, ${f1(-scrollProgress * 60)}px, 0)`;
    hero.style.opacity = f2(1 - scrollProgress * 0.95);
    hero.style.visibility = scrollProgress >= 1 ? 'hidden' : 'visible';

    S.lastP = p;
    S.storyP = p;
  }

  function impact() {
    if (!reduce) {
      stageInner.classList.remove('is-shake');
      void stageInner.offsetWidth;
      stageInner.classList.add('is-shake');
    }
    hud.classList.remove('is-pulse');
    void hud.offsetWidth;
    hud.classList.add('is-pulse');
  }

  // ---------- work: stacked screens that slide in and recede backwards ----------
  function updateWork() {
    const L = layout.work;
    if (S.y + S.H < L.top || S.y > L.top + L.h) return;
    const w = clamp((S.y - L.top) / (L.h - S.H));
    const n = screens.length;
    const k = norm(w, 0, 0.88) * (n - 1);
    S.workCase = Math.round(k);
    screens.forEach((sc, i) => {
      const d = k - i;
      if (d < -1 || d > 2.4) {
        if (sc.vis) { sc.el.style.visibility = 'hidden'; sc.vis = false; }
        return;
      }
      if (!sc.vis) { sc.el.style.visibility = 'visible'; sc.vis = true; }
      let ty = 0, tz = 0, rx = 0, rz = 0, dim = 0;
      const side = i % 2 ? 1 : -1;
      if (d < 0) {
        const e = easeOut(d + 1);
        ty = (1 - e) * 115; rx = (1 - e) * 24; rz = (1 - e) * 7 * side;
      } else {
        const r = d;
        tz = -r * 420; ty = -r * 6; rz = -r * 2.6 * side; rx = r * 5;
        dim = Math.min(r, 1.4) * 0.6;
      }
      sc.el.style.transform = `translate3d(0,${f2(ty)}%,${f1(tz)}px) rotateX(${f2(rx)}deg) rotateZ(${f2(rz)}deg)`;
      sc.el.style.setProperty('--dim', f2(dim));
      const local = clamp((d + 1) / 2.4);
      sc.title.style.transform = `translate3d(${f2(lerp(4, -42, local))}%,0,0) skewX(${f2(clamp(-S.vel * 0.12, -12, 12))}deg)`;
      sc.face.style.transform = `rotate(${f1(S.y * 0.09 + i * 50)}deg)`;
      sc.ring.style.transform = `rotate(${f1(-S.y * 0.05)}deg)`;
    });
  }

  // ---------- about ----------
  function updateAbout() {
    const L = layout.about;
    if (S.y + S.H < L.top || S.y > L.top + L.h) return;
    const m = norm(S.y, L.top - S.H * 0.7, L.top + L.h * 0.5 - S.H * 0.35);
    const N = words.length;
    const head = m * (N + 5);
    for (let i = 0; i < N; i++) {
      const o = Math.round(lerp(0.13, 1, clamp((head - i) / 5)) * 50) / 50;
      if (o !== words[i].o) { words[i].o = o; words[i].el.style.opacity = o; }
    }
  }

  // ---------- marquee ----------
  let marqueeDir = 1;
  function updateMarquee(dt) {
    if (Math.abs(S.vel) > 0.5) marqueeDir = S.vel > 0 ? 1 : -1;
    const speed = (reduce ? 0 : 0.7) + Math.min(Math.abs(S.vel), 80) * 0.35;
    for (const m of marquees) {
      if (!m.half) continue;
      m.x += speed * m.dir * marqueeDir * (dt / 16.67);
      if (m.x <= -m.half) m.x += m.half;
      if (m.x > 0) m.x -= m.half;
      m.track.style.transform = `translate3d(${f1(m.x)}px,0,0)`;
    }
  }

  // ---------- portal ----------
  function updatePortal() {
    const L = layout.portal;
    if (S.y + S.H < L.top || S.y > L.top + L.h) { S.portalOpen = 0; return; }
    const w = clamp((S.y - L.top) / (L.h - S.H));
    filmPortal.render(w);

    const push = sstep(0.76, 1, w);
    portalCanvas.style.transform = `scale(${(1 + push * 0.32).toFixed(4)}) translate3d(${f1(S.smx * -10)}px,${f1(S.smy * -8)}px,0)`;

    const open = Math.max(sstep(0.1, 0.24, w) * (1 - sstep(0.4, 0.52, w)), sstep(0.78, 0.9, w));
    S.portalOpen = Math.max(open, sstep(0.1, 0.3, w) * (1 - sstep(0.9, 1, w)));
    const rush = w * 2.4 + push * 3;
    for (let i = 0; i < arches.length; i++) {
      const a = arches[i];
      const z = -3600 + fract(i / arches.length + rush + S.t * 0.012) * 4300;
      const o = open * sstep(-3600, -2300, z) * (1 - sstep(220, 680, z));
      a.el.style.opacity = f2(o);
      if (o > 0) a.el.style.transform = `translate3d(${f1(S.smx * -40)}px,${f1(S.smy * -26)}px,${f1(z)}px)`;
    }

    for (const l of portalLines) {
      const t = norm(w, l.a, l.b);
      const o = sstep(0, 0.25, t) * (1 - sstep(0.75, 1, t));
      l.el.style.opacity = f2(o);
      l.el.style.transform = `translate3d(-50%,${f1(lerp(50, -50, t))}px,0)`;
    }

    const c = sstep(0.8, 0.9, w);
    portalCta.style.opacity = f2(c);
    portalCta.style.transform = `translateY(${f1((1 - c) * 50)}px)`;
    portalCta.classList.toggle('is-live', c > 0.5);
  }

  // ---------- HUD ----------
  const CHAPTERS = ['Overview', 'Selected work', 'About', 'Competencies', 'The portal', 'Contact'];
  const hudState = { ch: -1, read: '', bar: -1 };
  function updateHud() {
    const mid = S.y + S.H * 0.5;
    let ch;
    if (layout.work && mid < layout.work.top) ch = 0;
    else if (layout.about && mid < layout.about.top) ch = 1;
    else if (layout.services && mid < layout.services.top) ch = 2;
    else if (layout.portal && mid < layout.portal.top) ch = 3;
    else if (layout.contact && mid < layout.contact.top) ch = 4;
    else ch = 5;

    if (ch !== hudState.ch) {
      hudState.ch = ch;
      hudNum.textContent = String(ch + 1).padStart(2, '0');
      hudName.textContent = CHAPTERS[ch];
    }
    const total = document.documentElement.scrollHeight - S.H;
    const pct = clamp(S.y / Math.max(1, total));
    let read;
    if (ch === 0) read = 'Ready // Scroll to explore';
    else if (ch === 1) read = `Case ${(S.workCase || 0) + 1} of 4`;
    else if (ch === 2) read = 'GITAM CSE • 8.46 CGPA';
    else if (ch === 3) read = 'Core Competencies';
    else if (ch === 4) read = 'Engineering Gateway';
    else read = 'Open for Opportunities';
    if (read !== hudState.read) { hudState.read = read; hudRead.textContent = read; }
    const b = Math.round(pct * 1000);
    if (b !== hudState.bar) { hudState.bar = b; hudBar.style.transform = `scaleX(${b / 1000})`; }
  }

  // ---------- cursor ----------
  const cursor = $('.cursor');
  const cDot = $('.cursor-dot'), cRing = $('.cursor-ring'), cLabel = $('.cursor-ring span');
  const ring = { x: S.cx, y: S.cy };
  let cursorTarget = null;
  if (fine) html.classList.add('has-cursor');
  addEventListener('pointermove', (e) => {
    S.cx = e.clientX; S.cy = e.clientY;
    S.mx = (e.clientX / S.W) * 2 - 1;
    S.my = (e.clientY / S.H) * 2 - 1;
  }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest && e.target.closest('[data-cursor]');
    if (t === cursorTarget) return;
    cursorTarget = t;
    if (t) { cLabel.textContent = t.dataset.cursor; cursor.classList.add('is-label'); }
    else cursor.classList.remove('is-label');
  });
  addEventListener('pointerdown', () => cursor.classList.add('is-down'));
  addEventListener('pointerup', () => cursor.classList.remove('is-down'));
  function updateCursor() {
    if (!fine) return;
    ring.x = lerp(ring.x, S.cx, 0.2);
    ring.y = lerp(ring.y, S.cy, 0.2);
    cDot.style.transform = `translate3d(${f1(S.cx)}px,${f1(S.cy)}px,0)`;
    cRing.style.transform = `translate3d(${f1(ring.x)}px,${f1(ring.y)}px,0)`;
  }

  // ---------- magnetic buttons ----------
  if (fine) {
    $$('.magnet').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
        el.classList.add('is-pull');
        el.style.transform = `translate(${f1(x * 0.22)}px,${f1(y * 0.34)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.classList.remove('is-pull'); el.style.transform = ''; });
    });
  }

  // ---------- smooth scroll ----------
  const lenis = typeof window.Lenis === 'function'
    ? new window.Lenis({
      duration: 1.3,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !reduce,
      wheelMultiplier: 0.85,
      touchMultiplier: 1.4,
    })
    : null;
  window.freefall = { lenis, jump: (key) => jump(key), step: () => step(performance.now()) };

  // ---------- navigation ----------
  const menu = $('#menu');
  const menuBtn = $('#menuBtn');
  function setMenu(open) {
    html.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
    if (lenis && S.entered) open ? lenis.stop() : lenis.start();
  }
  menuBtn.addEventListener('click', () => setMenu(!html.classList.contains('menu-open')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && html.classList.contains('menu-open')) setMenu(false); });

  function targetY(key) {
    if (key === 'top') return 0;
    if (key.startsWith('story:')) {
      const L = layout.story;
      return L.top + parseFloat(key.slice(6)) * (L.h - S.H);
    }
    if (key.startsWith('case:')) {
      const L = layout.work;
      const i = +key.slice(5);
      return L.top + (i / (screens.length - 1)) * 0.88 * (L.h - S.H);
    }
    if (key === 'contact') return document.documentElement.scrollHeight - S.H;
    return layout[key] ? layout[key].top : 0;
  }
  function jump(key) {
    if (!S.entered) return;
    const y = targetY(key);
    const dist = Math.abs(y - scrollY);
    if (lenis) lenis.scrollTo(y, { duration: clamp((dist / S.H) * 0.22, 1.2, 5), easing: easeInOut, force: true });
    else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    const a = e.target.closest('[data-jump]');
    if (!go && !a) return;
    e.preventDefault();
    if (html.classList.contains('menu-open')) setMenu(false);
    if (go) {
      const g = go.dataset.go;
      jump(/^\d+$/.test(g) ? 'case:' + g : g);
    } else jump(a.dataset.jump);
  });

  // copy email
  const copyBtn = $('#copyEmail');
  copyBtn.addEventListener('click', async () => {
    const email = copyBtn.dataset.email;
    try { await navigator.clipboard.writeText(email); copyBtn.textContent = 'Copied'; }
    catch { copyBtn.textContent = email; }
    setTimeout(() => { copyBtn.textContent = 'Copy email'; }, 2200);
  });

  // Visakhapatnam clock (IST)
  const clock = $('#clock');
  const tick = () => {
    try { clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date()); }
    catch { clock.textContent = new Date().toTimeString().slice(0, 5); }
  };
  tick(); setInterval(tick, 15000);

  // ---------- direct initialization & entrance animation ----------
  html.classList.add('is-entered');
  $$('.hn').forEach((el, i) => { el.style.transitionDelay = `${0.25 + i * 0.055}s`; });

  // ---------- main loop ----------
  buildWorld();
  measure();
  addEventListener('resize', () => { clearTimeout(measure.t); measure.t = setTimeout(measure, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  addEventListener('load', measure);

  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    step(now);
  }
  function step(now) {
    const dt = Math.min(64, now - last);
    last = now;
    if (lenis) lenis.raf(now);
    const y = window.scrollY;
    S.vel = lerp(S.vel, y - S.y, 0.3);
    S.y = y;
    S.t = now / 1000;
    if (!fine) { S.mx = Math.sin(S.t * 0.4) * 0.35; S.my = Math.cos(S.t * 0.3) * 0.25; }
    S.smx = lerp(S.smx, S.mx, 0.06);
    S.smy = lerp(S.smy, S.my, 0.06);

    updateStory();
    updateWork();
    updateAbout();
    updateMarquee(dt);
    updatePortal();
    updateHud();
    updateCursor();
  }
  requestAnimationFrame(loop);
})();
