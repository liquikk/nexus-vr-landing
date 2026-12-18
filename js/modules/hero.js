/**
 * Hero "portal" scene on <canvas>: a glowing ring with a warp-speed starfield
 * flying out of it and a synthwave grid floor rolling towards the viewer.
 * The portal follows the .hero__visual box; the mouse adds a light parallax.
 * Respects prefers-reduced-motion (draws one still frame) and pauses when the
 * hero is off-screen or the tab is hidden.
 */
const COLORS = ['#2fe0ff', '#3d8bff', '#a35bff', '#ff3d9a', '#ffffff'];
const STAR_COUNT = 260;
const DEPTH = 1000;

export function initHero() {
  const canvas = document.querySelector('[data-hero-canvas]');
  const hero = canvas?.closest('.hero');
  const anchor = hero?.querySelector('.hero__visual');
  if (!canvas || !hero || !anchor) return;

  const ctx = canvas.getContext('2d');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const state = {
    w: 0, h: 0, dpr: 1,
    cx: 0, cy: 0, r: 0, // portal centre and radius (CSS px)
    mx: 0, my: 0, px: 0, py: 0, // mouse target / eased parallax
    t: 0, last: 0, running: false, visible: true,
    stars: [],
  };

  const spawn = (star, z = DEPTH) => {
    const a = Math.random() * Math.PI * 2;
    const d = 0.15 + Math.random() * 0.85;
    star.x = Math.cos(a) * d;
    star.y = Math.sin(a) * d;
    star.z = z;
    star.pz = z;
    star.c = COLORS[(Math.random() * COLORS.length) | 0];
    return star;
  };
  for (let i = 0; i < STAR_COUNT; i += 1) state.stars.push(spawn({}, Math.random() * DEPTH));

  function measure() {
    const rect = hero.getBoundingClientRect();
    const box = anchor.getBoundingClientRect();
    state.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    state.w = rect.width;
    state.h = rect.height;
    canvas.width = Math.round(state.w * state.dpr);
    canvas.height = Math.round(state.h * state.dpr);
    state.cx = box.left - rect.left + box.width / 2;
    state.cy = box.top - rect.top + box.height / 2;
    state.r = Math.min(box.width, box.height) * 0.36;
  }

  function drawGrid(cx, cy) {
    const horizon = cy + state.r * 1.05;
    if (horizon >= state.h) return;
    const floorH = state.h - horizon;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, horizon, state.w, floorH);
    ctx.clip();

    const fade = ctx.createLinearGradient(0, horizon, 0, state.h);
    fade.addColorStop(0, 'rgba(163, 91, 255, 0)');
    fade.addColorStop(0.35, 'rgba(163, 91, 255, 0.35)');
    fade.addColorStop(1, 'rgba(255, 61, 154, 0.55)');
    ctx.strokeStyle = fade;

    // All grid lines go into one path; it is stroked twice (wide + thin)
    // to fake a neon glow without the cost of shadowBlur.
    const spread = state.w * 1.6;
    const offset = (state.t * 0.00035) % 1;
    ctx.beginPath();
    for (let i = -18; i <= 18; i += 1) {
      ctx.moveTo(cx + i * 8, horizon);
      ctx.lineTo(cx + (i / 18) * spread, state.h);
    }
    for (let i = 0; i < 14; i += 1) {
      const p = (i + offset) / 14;
      const y = horizon + floorH * p * p;
      ctx.moveTo(0, y);
      ctx.lineTo(state.w, y);
    }
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawStars(cx, cy, dt) {
    const speed = 0.18 * dt;
    const scale = Math.max(state.w, state.h) * 0.55;
    ctx.lineCap = 'round';
    for (const s of state.stars) {
      s.pz = s.z;
      s.z -= speed * (1.2 + (DEPTH - s.z) / DEPTH * 2.5);
      if (s.z <= 1) {
        spawn(s);
        continue;
      }
      const k = scale / s.z;
      const pk = scale / s.pz;
      const x = cx + s.x * k * 0.35;
      const y = cy + s.y * k * 0.35;
      const px = cx + s.x * pk * 0.3;
      const py = cy + s.y * pk * 0.3;
      if (x < -20 || x > state.w + 20 || y < -20 || y > state.h + 20) {
        spawn(s);
        continue;
      }
      const life = 1 - s.z / DEPTH;
      ctx.globalAlpha = Math.min(1, life * 1.4) * 0.85;
      ctx.strokeStyle = s.c;
      ctx.lineWidth = 0.8 + life * 2.8;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawPortal(cx, cy) {
    const { r, t } = state;
    // Inner glow.
    const inner = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.05);
    inner.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    inner.addColorStop(0.25, 'rgba(163, 91, 255, 0.35)');
    inner.addColorStop(0.7, 'rgba(61, 139, 255, 0.12)');
    inner.addColorStop(1, 'rgba(9, 8, 14, 0)');
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.05, 0, Math.PI * 2);
    ctx.fill();

    // Rotating gradient ring with a soft neon bloom.
    const rot = t * 0.00025;
    const ring = ctx.createConicGradient
      ? ctx.createConicGradient(rot, cx, cy)
      : ctx.createLinearGradient(cx - r, cy, cx + r, cy);
    ring.addColorStop(0, '#3d8bff');
    ring.addColorStop(0.33, '#a35bff');
    ring.addColorStop(0.66, '#ff3d9a');
    ring.addColorStop(1, '#3d8bff');

    const pulse = 1 + Math.sin(t * 0.002) * 0.015;
    ctx.save();
    ctx.strokeStyle = ring;
    ctx.shadowColor = '#a35bff';
    for (const [width, blur, alpha, k] of [[14, 40, 0.35, 1], [5, 18, 0.9, 1], [2, 0, 1, 1], [1.5, 10, 0.5, 1.16]]) {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = width;
      ctx.shadowBlur = blur;
      ctx.beginPath();
      ctx.arc(cx, cy, r * k * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Orbiting arcs.
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 3;
    ctx.shadowBlur = 14;
    for (let i = 0; i < 3; i += 1) {
      const a = -rot * (1.6 + i * 0.4) + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r * (1.3 + i * 0.07), a, a + 0.5 + i * 0.25);
      ctx.stroke();
    }
    ctx.restore();
  }

  function frame(now) {
    const dt = state.last ? Math.min(now - state.last, 50) : 16;
    state.last = now;
    state.t += dt;

    state.px += (state.mx - state.px) * 0.05;
    state.py += (state.my - state.py) * 0.05;
    const cx = state.cx + state.px * 18;
    const cy = state.cy + state.py * 12;

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    ctx.clearRect(0, 0, state.w, state.h);
    drawGrid(state.cx - state.px * 10, cy);
    drawStars(cx, cy, dt);
    drawPortal(cx, cy);
    anchor.style.setProperty('--px', state.px.toFixed(3));
    anchor.style.setProperty('--py', state.py.toFixed(3));

    if (state.running) requestAnimationFrame(frame);
  }

  function start() {
    if (state.running || motion.matches || !state.visible || document.hidden) return;
    state.running = true;
    state.last = 0;
    requestAnimationFrame(frame);
  }

  function stop() {
    state.running = false;
  }

  function still() {
    // One static frame for reduced motion: advance the stars a bit first.
    for (let i = 0; i < 90; i += 1) drawStars(state.cx, state.cy, 16);
    frame(performance.now());
  }

  measure();
  if (motion.matches) still();
  else start();

  new ResizeObserver(() => {
    measure();
    if (!state.running) still();
  }).observe(hero);

  new IntersectionObserver(([entry]) => {
    state.visible = entry.isIntersecting;
    if (state.visible) start();
    else stop();
  }).observe(hero);

  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  motion.addEventListener('change', () => (motion.matches ? (stop(), still()) : start()));

  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const rect = hero.getBoundingClientRect();
    state.mx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    state.my = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
  });
  hero.addEventListener('pointerleave', () => {
    state.mx = 0;
    state.my = 0;
  });
}
