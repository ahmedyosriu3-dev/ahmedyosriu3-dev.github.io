/* MAIA Marine website (MAIA-MK-057): the live Workbench.
   The real MAIA Workbench screen (assets/img/workbench.png) with its own wires redrawn on top, exactly where the app drew them
   (assets/js/workbench-map.js, recorded from the running Workbench).
   Owner 2026-12-03: a sharp rainbow of 7 colours turns round the MAIA Studio box; every line carries the same 7 colours (sharp bands)
   from its system into MAIA Studio, all at the same time, and the colour arriving where a line meets the box is always the ring's
   colour at that point (one clock for all).
   How the sync works: every point has a phase u (in turns); its colour is band floor(7 u) mod 7. Ring point at fraction q of its
   length (clockwise from the top centre): u = q - t/T, so the ring turns once every T seconds. Line i (length L, meeting the ring at
   fraction θ): u(s) = θ - 1 + s/L - t/T, so the whole line holds exactly one rainbow, the bands run towards MAIA Studio and at s = L
   u equals the ring's u at θ. A line through another system (FEA through Structure, CFD through Power) goes on from where that
   system's line starts, as if the colours ran through its card.
   Hover a system: its line gets thicker and a card says what it does; click: its page. No pause button (owner 2026-12-03); it runs
   even with reduced motion: the owner's Windows has animation effects off and he wants to see it. */
(() => {
  const D = window.MAIA_WB, host = document.getElementById("wbmap"); if (!D || !host) return;
  const NS = "http://www.w3.org/2000/svg";
  const svg = host.querySelector("svg.fx"); svg.setAttribute("viewBox", `0 0 ${D.W} ${D.H}`); svg.setAttribute("preserveAspectRatio", "none");
  const el = (n, a, p = svg) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
  const COL = ["#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e88e5", "#3949ab", "#8e24aa"];   /* red, orange, yellow, green, blue, indigo, violet */
  const T = 7, LINE_PX = 2, RING_PX = 2.5, HOVER_PX = 3;   /* widths in screen pixels, whatever the page size (thin and crisp like SimScale's) */
  let hover = null, t0 = null, frozen = 0, last = 0, running = false, paused = false;

  // a path drawn as 7 sharp colour bands: one copy per colour, dash = one band, gap = the other six
  const tracks = [];
  function banded(d, lam, a, kind, parent) {
    const g = el("g", {}, parent), paths = COL.map((c) => el("path", { d, fill: "none", stroke: c, "stroke-linecap": "butt", "stroke-linejoin": "round", "shape-rendering": "geometricPrecision" }, g));
    const seg = lam / 7; for (const p of paths) p.setAttribute("stroke-dasharray", `${seg} ${lam - seg}`);
    const tr = { g, paths, lam, a, seg, kind }; tracks.push(tr); return tr;
  }
  const len = (d) => { const p = el("path", { d }); const L = p.getTotalLength(); return { p, L }; };

  // the ring round MAIA Studio, from the top centre clockwise, on the card's edge
  const S = D.studio, P = 0.5, R0 = 10, x0 = S.x - P, y0 = S.y - P, x1 = S.x + S.w + P, y1 = S.y + S.h + P, cx = (x0 + x1) / 2;
  const ringD = `M${cx},${y0}H${x1 - R0}Q${x1},${y0} ${x1},${y0 + R0}V${y1 - R0}Q${x1},${y1} ${x1 - R0},${y1}H${x0 + R0}Q${x0},${y1} ${x0},${y1 - R0}V${y0 + R0}Q${x0},${y0} ${x0 + R0},${y0}H${cx}`;
  const rp = len(ringD), ringL = rp.L, ringPts = [];
  for (let s = 0; s <= ringL; s += 1) { const q = rp.p.getPointAtLength(s); ringPts.push([q.x, q.y, s / ringL]); } rp.p.remove();
  const thetaAt = (x, y) => { let b = 0, bd = Infinity; for (const r of ringPts) { const dd = (r[0] - x) ** 2 + (r[1] - y) ** 2; if (dd < bd) { bd = dd; b = r[2]; } } return b; };

  // the lines: own part of each system's wire (from its card into MAIA Studio) + the short piece of a system wired through another
  const lines = svg.appendChild(document.createElementNS(NS, "g"));
  const own = {};   /* id → { L, theta } of the system's own line into MAIA Studio */
  const parts = D.systems.map((s) => { const sub = s.d.split(/(?=M)/).map((x) => x.trim()); return { s, sub }; });
  for (const { s, sub } of parts) if (!s.via) { const m = len(sub[0]), end = m.p.getPointAtLength(m.L); m.p.remove(); own[s.id] = { L: m.L, theta: thetaAt(end.x, end.y), d: sub[0] }; }
  const SYS = parts.map(({ s, sub }) => {
    const g = el("g", {}, lines);
    if (!s.via) { const o = own[s.id]; banded(o.d, o.L, o.theta - 1, "line", g); return { ...s, g }; }
    const v = own[s.via], m = len(sub[0]), end = m.p.getPointAtLength(m.L); m.p.remove();
    const vr = D.systems.find((x) => x.id === s.via).r, gap = Math.max(0, end.x - (vr.x + vr.w)) + vr.w;   /* through the other system's card */
    banded(sub[0], v.L, v.theta - 1 - (m.L + gap) / v.L, "line", g);   /* same colour rate as the line it joins */
    return { ...s, g };
  });
  banded(ringD, ringL, 0, "ring", svg);   /* the ring on top of the line ends */

  function paint(t) {
    const tt = t / T;
    for (const tr of tracks) { const base = tr.lam * (tr.a - tt);
      tr.paths.forEach((p, k) => { let o = (base - k * tr.seg) % tr.lam; if (o < 0) o += tr.lam; p.setAttribute("stroke-dashoffset", o.toFixed(2)); }); }
  }

  // clickable systems (links over the screen) + chips for phones
  for (const s of SYS) { const a = document.createElement("a"); a.className = "hot"; a.href = s.href; a.setAttribute("aria-label", `${s.name}: show it on this page`);
    Object.assign(a.style, { left: (s.r.x / D.W * 100) + "%", top: (s.r.y / D.H * 100) + "%", width: (s.r.w / D.W * 100) + "%", height: (s.r.h / D.H * 100) + "%" });
    const b = D.dots && D.dots.body && D.dots.body[s.id];   /* the card's body under its title rolls up like a box to show the description (site.css) */
    if (b && s.tip) { const pct = (v, w) => (v / w * 100) + "%", img = host.querySelector("img"), src = img.currentSrc || img.src;
      const flip = document.createElement("span"); flip.className = "flip" + (b.h < 70 ? " sm" : "");
      Object.assign(flip.style, { left: pct(b.x - s.r.x, s.r.w), top: pct(b.y - s.r.y, s.r.h), width: pct(b.w, s.r.w), height: pct(b.h, s.r.h) });
      flip.style.setProperty("--hz", (b.h / D.W * 50) + "cqw");   /* half the body's height: the box's depth = its height */
      const box = document.createElement("span"); box.className = "box";
      const fr = document.createElement("span"); fr.className = "fr";
      Object.assign(fr.style, { backgroundImage: `url("${src}")`, backgroundSize: `${D.W / b.w * 100}% ${D.H / b.h * 100}%`,
        backgroundPosition: `${b.x / (D.W - b.w) * 100}% ${b.y / (D.H - b.h) * 100}%` });
      const bk = document.createElement("span"); bk.className = "bk"; bk.textContent = s.tip;
      box.append(fr, bk); flip.appendChild(box); a.appendChild(flip); }
    host.appendChild(a);
    const on = () => { hover = s; widths(); };
    const off = () => { if (hover === s) hover = null; widths(); };
    a.addEventListener("pointerenter", on); a.addEventListener("pointerleave", off); a.addEventListener("focus", on); a.addEventListener("blur", off); }
  // MAIA Studio card: below its logo row the card peels from the bottom-right corner like a sheet of drawing paper and shows MAIA's
  // AI assistant (owner 2026-12-03; "Page peel" of docs/website/review-flip). Hover or focus opens it, a tap or Enter toggles it.
  // The sheet = that slice of the screen picture, clipped along the fold; the flap = the peeled part folded back over the sheet
  // (foreshortened ×0.8, it lifts off), shaded from the fold, fading as it leaves; the fold casts a soft shadow on the page below.
  {
    const PL = { x: 611, y: 364, w: 338, h: 360 };   /* the card inside its border, below the logo row (measured on workbench.png) */
    const S = D.studio, pct = (v, w) => (v / w * 100) + "%", img = host.querySelector("img"), src = img.currentSrc || img.src;
    const sc = document.createElement("div"); sc.className = "studio"; sc.tabIndex = 0; sc.setAttribute("role", "button");
    sc.setAttribute("aria-label", "MAIA Studio: what its AI assistant does"); sc.setAttribute("aria-expanded", "false");
    Object.assign(sc.style, { left: pct(S.x, D.W), top: pct(S.y, D.H), width: pct(S.w, D.W), height: pct(S.h, D.H) });
    const pl = document.createElement("span"); pl.className = "peel";
    Object.assign(pl.style, { left: pct(PL.x - S.x, S.w), top: pct(PL.y - S.y, S.h), width: pct(PL.w, S.w), height: pct(PL.h, S.h) });
    pl.innerHTML = `<span class="under"><img src="assets/img/maia-assistant.png" alt="" width="255" height="315">`
      + `<h3><small>MAIA AI assistant</small>A ship design in days, not months</h3><ul>`
      + `<li>Ask in plain words. It reads the whole ship model and answers from it.</li>`
      + `<li>It does the work as proposals: tanks, geometry, ballast, meshes, framing. You accept or reject each one.</li>`
      + `<li>One engineer, or a whole team working on the same ship at the same time.</li>`
      + `<li class="eco">Sustainable and low-cost: the lightest AI model that can do each job does it, and the maths runs in MAIA's own engine.</li></ul></span><span class="sheet"></span>`
      + `<svg class="curl"><defs><linearGradient id="stP" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#aab6c1"/><stop offset=".22" stop-color="#dfe5ea"/>`
      + `<stop offset=".75" stop-color="#f8fafb"/><stop offset="1" stop-color="#edf1f4"/></linearGradient><linearGradient id="stC" gradientUnits="userSpaceOnUse">`
      + `<stop offset="0" stop-color="#0a1016" stop-opacity=".38"/><stop offset="1" stop-color="#0a1016" stop-opacity="0"/></linearGradient>`
      + `<filter id="stF" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#0a1016" flood-opacity=".3"/></filter></defs>`
      + `<polygon class="cs" fill="url(#stC)"/><polygon class="fl" fill="url(#stP)" filter="url(#stF)" stroke="rgba(10,16,22,.18)" stroke-width=".6"/></svg>`;
    const sheet = pl.querySelector(".sheet"), curl = pl.querySelector("svg"), gP = curl.querySelector("#stP"), gC = curl.querySelector("#stC");
    const cs = curl.querySelector(".cs"), fl = curl.querySelector(".fl");
    Object.assign(sheet.style, { backgroundImage: `url("${src}")`, backgroundSize: `${D.W / PL.w * 100}% ${D.H / PL.h * 100}%`,
      backgroundPosition: `${PL.x / (D.W - PL.w) * 100}% ${PL.y / (D.H - PL.h) * 100}%` });
    sc.appendChild(pl); host.appendChild(sc);
    const cut = (P, f, sg) => { const out = [];   /* polygon cut by a half-plane */
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], fa = sg * f(a[0], a[1]), fb = sg * f(b[0], b[1]);
        if (fa >= 0) out.push(a); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); } }
      return out; };
    const pts = (a) => a.map((q) => q[0].toFixed(2) + "," + q[1].toFixed(2)).join(" ");
    const grad = (g, x1, y1, x2, y2) => { g.setAttribute("x1", x1); g.setAttribute("y1", y1); g.setAttribute("x2", x2); g.setAttribute("y2", y2); };
    const n = Math.hypot(1, .55), ux = -1 / n, uy = -.55 / n;   /* the fold moves from the bottom-right corner towards the top left */
    let p = 0, v = 0, goal = 0, raf = 0, lastT = 0;
    function draw() { const w = pl.clientWidth, h = pl.clientHeight; if (!w || !h) return;
      const L = -w * ux - h * uy, s0 = .05 * w, q = Math.min(1, Math.max(0, p)), s = s0 + (L - s0) * q;   /* s0 = the turned-up corner at rest */
      const Px = w + ux * s, Py = h + uy * s, f = (x, y) => (x - Px) * ux + (y - Py) * uy, R = [[0, 0], [w, 0], [w, h], [0, h]];
      const front = cut(R, f, 1), off = cut(R, f, -1), flap = off.map(([x, y]) => { const d = 1.6 * f(x, y); return [x - d * ux, y - d * uy]; });
      sheet.style.clipPath = front.length > 2 ? `polygon(${front.map((c) => c[0].toFixed(2) + "px " + c[1].toFixed(2) + "px").join(",")})` : "polygon(0 0,0 0,0 0)";
      curl.setAttribute("width", w); curl.setAttribute("height", h); fl.setAttribute("points", pts(flap)); cs.setAttribute("points", pts(off));
      grad(gP, Px, Py, Px + ux * .8 * s, Py + uy * .8 * s); const c = Math.min(18, s); grad(gC, Px, Py, Px - ux * c, Py - uy * c);
      curl.style.opacity = q < .55 ? 1 : Math.max(0, 1 - (q - .55) / .45); }
    function step(now) { const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
      for (let k = 0; k < 4; k++) { const a = 110 * (goal - p) - 21 * v; v += a * dt / 4; p += v * dt / 4; }   /* a spring without overshoot */
      if (Math.abs(goal - p) < 5e-4 && Math.abs(v) < 5e-3) { p = goal; v = 0; raf = 0; } else raf = requestAnimationFrame(step);
      draw(); }
    const aim = (on) => { goal = on ? 1 : 0; sc.classList.toggle("open", on); sc.setAttribute("aria-expanded", String(on));
      if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(step); } };
    sc.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") aim(true); });
    sc.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") aim(false); });
    sc.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") aim(goal < .5); });
    sc.addEventListener("focus", () => { if (sc.matches(":focus-visible")) aim(true); });   /* keyboard only: a tap focuses too */ sc.addEventListener("blur", () => aim(false));
    sc.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aim(goal < .5); } });
    new ResizeObserver(draw).observe(pl); draw();
  }
  const chips = document.getElementById("wbchips");
  if (chips) chips.innerHTML = [...new Map(SYS.map((s) => [s.href, s.page])).entries()].map(([h, n]) => `<a href="${h}">${n}</a>`).join("");

  // stroke widths in screen pixels: the drawing is scaled with the page, so divide by its scale (dash lengths stay in drawing units, so the sync holds)
  function widths() { const k = host.clientWidth / D.W || 1;
    for (const tr of tracks) { const px = tr.kind === "ring" ? RING_PX : hover && SYS.some((s) => s === hover && s.g.contains(tr.g)) ? HOVER_PX : LINE_PX;
      for (const p of tr.paths) p.setAttribute("stroke-width", (px / k).toFixed(3)); } }
  widths(); new ResizeObserver(widths).observe(host);

  function frame(now) {
    if (!running) return;
    if (t0 === null) t0 = now;
    if (paused) frozen += now - last; last = now;
    paint((now - t0 - frozen) / 1000); requestAnimationFrame(frame);
  }
  paint(0);
  // runs while the screen is in view
  new IntersectionObserver((es) => { for (const e of es) {
    if (e.isIntersecting && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!e.isIntersecting) running = false; } }, { threshold: 0.2 }).observe(host);
})();
