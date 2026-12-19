/**
 * Hero "portal" scene on <canvas>: a glowing ring around the floating VR
 * headset and a synthwave grid floor rolling towards the viewer. The portal
 * follows the .hero__visual box; the mouse adds a light parallax (also exposed
 * to CSS as --px / --py for the headset).
 * Respects prefers-reduced-motion (draws one still frame) and pauses when the
 * hero is off-screen or the tab is hidden.
 */
const COLORS = ['#2fe0ff', '#3d8bff', '#a35bff', '#ff3d9a', '#ffffff'];
const SPARK_COUNT = 46;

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
    sparks: [],
  };

  for (let i = 0; i < SPARK_COUNT; i += 1) {
    state.sparks.push({
      a: Math.random() * Math.PI * 2, // angle around the ring
      d: 1.12 + Math.random() * 0.75, // distance in ring radii
      v: (Math.random() - 0.5) * 0.00012, // angular speed
      size: 0.6 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      c: COLORS[(Math.random() * COLORS.length) | 0],
    });
  }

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
    // On narrow screens the portal sits above the text: keep the floor low.
    const horizon = Math.max(cy + state.r * 1.05, state.w < 900 ? state.h * 0.7 : 0);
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
    const offset = (state.t * 0.00035) % 1;
    ctx.beginPath();
    // Converging lines in true perspective: they all point to a vanishing
    // point a little above the horizon and are spaced evenly at the bottom.
    // Enough of them are drawn to reach both screen edges right at the
    // horizon, so the floor never ends at the sides.
    const step = state.w * 0.09; // spacing at the bottom edge
    const vy = horizon - floorH * 0.12; // vanishing point
    const k = (horizon - vy) / (state.h - vy); // horizon-to-bottom spacing ratio
    const reach = Math.max(cx, state.w - cx);
    const count = Math.ceil(reach / (step * k)) + 1;
    for (let i = -count; i <= count; i += 1) {
      const xb = cx + i * step;
      const xh = cx + i * step * k;
      if ((xh < 0 && xb < 0) || (xh > state.w && xb > state.w)) continue;
      ctx.moveTo(xh, horizon);
      ctx.lineTo(xb, state.h);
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

  function drawSparks(cx, cy, dt) {
    for (const p of state.sparks) {
      p.a += p.v * dt;
      const x = cx + Math.cos(p.a) * p.d * state.r;
      const y = cy + Math.sin(p.a) * p.d * state.r * 0.92;
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(state.t * 0.0018 + p.phase));
      ctx.globalAlpha = twinkle * 0.8;
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = twinkle * 0.18;
      ctx.beginPath();
      ctx.arc(x, y, p.size * 4, 0, Math.PI * 2);
      ctx.fill();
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
    // The floor is centred on the whole hero, so it looks the same across the width.
    drawGrid(state.w / 2 - state.px * 10, cy);
    drawPortal(cx, cy);
    drawSparks(cx, cy, dt);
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
    // One static frame for reduced motion.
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
