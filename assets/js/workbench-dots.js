/* MAIA Marine website (MAIA-MK-057): the Workbench's dotted background comes alive.
   Owner 2026-12-03: "inside the workbench I need these points, with some getting bigger and moving around, especially with the mouse";
   then "smaller and sharper"; then "appear smoothly like a normal grid point getting bigger, then move slowly and smoothly, then fade as
   it moves; while moving it disturbs the small points it passes through, like a disturbed flow".
   A canvas between the Workbench screen and the rainbow lines redraws the screen's own dot grid (22 px, 2 × 2 px dots), only on the
   empty background cells found by src/make-dots.py (never over a card, text or wire), so the static dots underneath are replaced:
   - near the pointer the dots swell, turn blue and step aside; a press on the empty background sends a ring out;
   - a ripple leaves MAIA Studio every 7 s, in step with the rainbow ring's turn (workbench.js T);
   - specks: a grid dot swells into a small dark speck, glides off slowly on a gently curving path (towards the pointer and round it when
     it is near), fades out as it goes, and a new one is born elsewhere; the grid dots it passes sway aside on springs and settle back
     behind it, a small wake.
   It runs while the Workbench is on screen; the Workbench's Pause button stops the specks and the ripple (the pointer still works). */
(() => {
  const D = window.MAIA_WB, host = document.getElementById("wbmap"), cv = host && host.querySelector("canvas.dots");
  if (!D || !D.dots || !cv) return;
  const G = D.dots, P = G.pitch, ctx = cv.getContext("2d"), T = 7;
  const isFree = (i, j) => i >= 0 && j >= 0 && i < G.cols && j < G.rows && G.free[j * G.cols + i] === "1";
  const cellOf = (x, y) => [Math.round((x - G.x0 - 1) / P), Math.round((y - G.y0 - 1) / P)];
  const freeAround = (x, y, m) => { const [i, j] = cellOf(x, y); for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) if (!isFree(i + a, j + b)) return false; return true; };
  const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

  // the dots of the empty background (centres in screen-image pixels) and the clip that keeps everything off the cards
  // per dot: base place, eased offset (pointer, rings), wake on a spring (wx, wy, vx, vy), size s, blue c
  const dots = [], clip = new Path2D();
  for (let j = 0; j < G.rows; j++) for (let i = 0; i < G.cols; i++) if (isFree(i, j)) {
    const x = G.x0 + i * P + 1, y = G.y0 + j * P + 1; dots.push({ x0: x, y0: y, ox: 0, oy: 0, wx: 0, wy: 0, vx: 0, vy: 0, s: 1, c: 0 }); clip.rect(x - P / 2, y - P / 2, P, P); }
  const S = D.studio, sc = [S.x + S.w / 2, S.y + S.h / 2];
  const births = dots.filter((d) => freeAround(d.x0, d.y0, 2));
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // specks, all in screen-image pixels (the screen is 1920 wide; the page shows it smaller)
  const ALIVE = 9, SPEED = 26, GROW = 1.1, FADE = 1.8, WAKE = 30;
  const specks = []; let spawnIn = 0;
  function spawn(age) {
    let b = null;
    if (mx !== null && rnd() < 0.5) { const near = births.filter((d) => Math.hypot(d.x0 - mx, d.y0 - my) < 220); if (near.length) b = near[Math.floor(rnd() * near.length)]; }
    for (let n = 0; !b && n < 30; n++) { const c = births[Math.floor(rnd() * births.length)]; if (!specks.some((s) => Math.hypot(s.x - c.x0, s.y - c.y0) < 120)) b = c; }
    if (!b) return;
    const ink = rnd() < 0.7;
    specks.push({ x: b.x0, y: b.y0, th: rnd() * 6.2832, om: 0, omT: 0, omIn: 0, age: age || 0, life: 4.5 + rnd() * 3, sp: SPEED * (0.75 + rnd() * 0.5),
      r: ink ? 2.1 : 1.7, col: ink ? [15, 26, 38] : [86, 98, 112], blocked: 0, ux: 0, uy: 0, v: 0, a: 0, rr: 1 });
  }

  let mx = null, my = null, mOn = 0, waves = [], running = false, last = 0, tAmb = 0;
  const toImg = (e) => { const r = host.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * D.W, (e.clientY - r.top) / r.height * D.H]; };
  host.addEventListener("pointermove", (e) => { [mx, my] = toImg(e); });
  host.addEventListener("pointerleave", () => { mx = null; });
  host.addEventListener("pointerdown", (e) => { const [x, y] = toImg(e); if (!e.target.closest("a,button")) waves.push({ x, y, t: 0, sp: 520, life: 1.3 }); });
  for (let k = 0; k < ALIVE; k++) spawn(rnd() * 4);   /* a few already on their way when the page opens */

  function size() { const k = window.devicePixelRatio || 1, w = Math.round(host.clientWidth * k), h = Math.round(host.clientHeight * k);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return w / D.W; }

  const BLUE = [47, 143, 207], BASE = [211, 218, 225];
  const mix = (a, b, f) => `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`;
  const R = 150;   /* reach of the pointer, screen-image pixels */

  function stepSpecks(dt) {
    spawnIn -= dt; if (specks.length < ALIVE && spawnIn <= 0) { spawn(0); spawnIn = 0.35 + rnd() * 0.7; }
    for (const s of specks) {
      s.age += dt;
      // heading: a slow wander (the turn rate eases to a new random value every second or so); near the pointer it bends round it
      s.omIn -= dt; if (s.omIn <= 0) { s.omT = (rnd() - 0.5) * 1.1; s.omIn = 0.8 + rnd() * 1.4; }
      s.om += (s.omT - s.om) * Math.min(1, dt * 1.5); s.th += s.om * dt;
      if (mx !== null) { const dx = mx - s.x, dy = my - s.y, d = Math.hypot(dx, dy);
        if (d < 320 && d > 1) { const want = Math.atan2(dy, dx) + (d < 70 ? 1.9 : 0.9) * (s.ux * dy - s.uy * dx > 0 ? -1 : 1);   /* towards it, then round it */
          let e = want - s.th; e = Math.atan2(Math.sin(e), Math.cos(e)); s.th += e * Math.min(1, dt * 1.6 * (1 - d / 320)); } }
      // speed: still while it swells, then eases up; fades over the end of its life
      const grow = smooth(s.age / GROW), go = smooth((s.age - GROW * 0.6) / 1.2), fade = 1 - smooth((s.age - (s.life - FADE)) / FADE);
      s.ux = Math.cos(s.th); s.uy = Math.sin(s.th); s.v = s.sp * go * (0.4 + 0.6 * fade);
      const nx = s.x + s.ux * s.v * dt, ny = s.y + s.uy * s.v * dt;
      if (freeAround(nx + s.ux * 14, ny + s.uy * 14, 0)) { s.x = nx; s.y = ny; s.blocked = Math.max(0, s.blocked - dt); }
      else { s.th += 2.4 * dt * (s.om >= 0 ? 1 : -1); s.blocked += dt; if (s.blocked > 1 && s.life - s.age > FADE) s.life = s.age + FADE; }   /* turn away from cards; fade if stuck */
      s.a = grow * fade; s.rr = 0.55 + 0.45 * grow - 0.25 * (1 - fade);
    }
    for (let i = specks.length - 1; i >= 0; i--) if (specks[i].age >= specks[i].life) specks.splice(i, 1);
  }

  function step(dt) {
    const paused = host.dataset.paused === "1"; if (!paused) { tAmb += dt; stepSpecks(dt); }
    mOn += ((mx !== null ? 1 : 0) - mOn) * Math.min(1, dt * 6);
    for (const w of waves) w.t += dt; waves = waves.filter((w) => w.t < w.life);
    const rr = ((tAmb % T) / T) * 1500, e = Math.min(1, dt * 9);
    for (const d of dots) {
      let ox = 0, oy = 0, s = 1, c = 0;
      if (mx !== null) { const dx = d.x0 - mx, dy = d.y0 - my, dd = Math.hypot(dx, dy);
        if (dd < R) { const w = (1 - dd / R) ** 2 * mOn; s += 2.4 * w; c = Math.max(c, w); if (dd > 0.1) { ox += dx / dd * 16 * w; oy += dy / dd * 16 * w; } } }
      const ds = Math.hypot(d.x0 - sc[0], d.y0 - sc[1]), band = Math.max(0, 1 - Math.abs(ds - rr) / 60) * (1 - rr / 1500);
      s += 1.3 * band * band;
      for (const w of waves) { const dw = Math.hypot(d.x0 - w.x, d.y0 - w.y), b = Math.max(0, 1 - Math.abs(dw - w.t * w.sp) / 40) * (1 - w.t / w.life);
        if (b > 0) { s += 2 * b; c = Math.max(c, b * 0.8); const k = dw > 0.1 ? 8 * b / dw : 0; ox += (d.x0 - w.x) * k; oy += (d.y0 - w.y) * k; } }
      // the wake: a passing speck pushes the dot along its way and a little aside; a spring brings it back with a small sway
      let fx = 0, fy = 0;
      for (const sp of specks) { if (sp.v < 1) continue; const dx = d.x0 + d.wx - sp.x, dy = d.y0 + d.wy - sp.y, dd = Math.hypot(dx, dy);
        if (dd < WAKE && dd > 0.1) { const w = (1 - dd / WAKE) ** 2 * sp.a * (sp.v / SPEED); fx += (sp.ux * 70 + dx / dd * 110) * w; fy += (sp.uy * 70 + dy / dd * 110) * w; } }
      d.vx += (fx - 55 * d.wx - 6 * d.vx) * dt; d.vy += (fy - 55 * d.wy - 6 * d.vy) * dt; d.wx += d.vx * dt; d.wy += d.vy * dt;
      d.ox += (ox - d.ox) * e; d.oy += (oy - d.oy) * e; d.s += (s - d.s) * e; d.c += (c - d.c) * e;
    }
  }

  function draw() {
    const k = size(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.save(); ctx.clip(clip); ctx.fillStyle = G.bg; ctx.fill(clip);
    ctx.fillStyle = G.dot; const big = [];
    for (const d of dots) { const x = d.x0 + d.ox + d.wx, y = d.y0 + d.oy + d.wy; if (d.s < 1.06 && d.c < 0.03) ctx.fillRect(x - 1, y - 1, 2, 2); else big.push([d, x, y]); }
    for (const [d, x, y] of big) { ctx.fillStyle = mix(BASE, d.c > 0.03 ? BLUE : [150, 162, 176], d.c > 0.03 ? Math.min(1, d.c * 1.3) : Math.min(1, (d.s - 1) / 1.3));
      ctx.beginPath(); ctx.arc(x, y, 1.15 * d.s, 0, 6.2832); ctx.fill(); }
    // specks: born in the grid dot's colour and size, darkening as they swell; drawn without rounding so the slow glide stays smooth
    for (const s of specks) { if (s.a <= 0.005) continue; const g = smooth(s.age / GROW);
      ctx.globalAlpha = Math.min(1, s.a * 1.15); ctx.fillStyle = mix(BASE, s.col, g);
      ctx.beginPath(); ctx.arc(s.x, s.y, Math.max(1.05, s.r * s.rr), 0, 6.2832); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.restore();
  }

  function frame(now) { if (!running) return; const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; step(dt); draw(); requestAnimationFrame(frame); }
  draw(); new ResizeObserver(draw).observe(host);
  new IntersectionObserver((es) => { for (const e of es) {
    if (e.isIntersecting && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!e.isIntersecting) running = false; } }, { threshold: 0.1 }).observe(host);
})();
