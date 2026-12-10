/* MAIA Marine website (MAIA-MK-057): the live Stability screen.
   A real screen of MAIA Studio's Stability window (MT MAIA Tanker 108, revision B, stage C Intact, Look "By content"), and over it
   only the app's own pictures (src/stability-capture.cjs took them from the running app, src/make-stability.py cut them into layers):
   - point at a colour in the legend (a chip or its part of the strip): its tanks flash three times and stay lit, the rest dim, as in
     MAIA (maia-stab-looks.js: k = 0.5 - 0.5 cos(2π d / 300 ms) for 900 ms, then 0.4), from the app's frames at k = 0, 0.4 and 1;
   - click it: only that group, the rest faint glass, names on its tanks (click again or Esc: all back);
   - pick a loading condition in the tree: its screen (equilibrium in the 3D view, Properties, GZ curve and criteria).
   Layers: screen (the condition) → dim (every group dimmed) → k4 (the lit group, steady) → k0 / k1 (the flash) · or → ghost → iso (the group picked out). */
(() => {
  const D = window.MAIA_STAB, host = document.getElementById("stlmap"); if (!D || !host) return;
  const DIR = "assets/img/stability/", hits = host.querySelector(".hits"), live = document.getElementById("stllive");
  const pct = (r) => `left:${(r.x / D.W * 100).toFixed(4)}%;top:${(r.y / D.H * 100).toFixed(4)}%;width:${(r.w / D.W * 100).toFixed(4)}%;height:${(r.h / D.H * 100).toFixed(4)}%`;
  const byNo = new Map(D.conds.map((c) => [c.no, c]));
  const fmt = (n) => Math.round(n).toLocaleString("en-GB").replace(/,/g, " ");

  // a layer = the app's pixels in one or more rectangles; made when first needed, loaded before it is shown
  const cache = new Map();
  function layer(key, list, kind) {
    let L = cache.get(key); if (L) return L;
    const el = document.createElement("div"); el.className = "lay " + kind; el.setAttribute("aria-hidden", "true");
    const imgs = (list || []).map((r) => { const i = new Image(); i.alt = ""; i.decoding = "async"; i.draggable = false; i.src = DIR + r.f; i.style.cssText = pct(r); el.appendChild(i); return i; });
    host.insertBefore(el, hits);
    L = { el, ready: Promise.all(imgs.map((i) => i.decode().catch(() => 0))), ok: false }; L.ready.then(() => { L.ok = true; });
    cache.set(key, L); return L;
  }
  const show = (L, on, o = 1) => { if (!L) return; L.el.style.opacity = on && L.ok ? o : 0; };

  const st = { c: byNo.get(D.open), hov: null, iso: null, t0: 0, raf: 0, seen: { chip: false, row: false } };
  const lay = {
    screen: (c) => c.no === D.open ? null : layer("s" + c.no, c.screen, "s"),
    dim: (c) => layer("d" + c.no, c.dim, "d"), ghost: (c) => layer("h" + c.no, c.ghost, "g"),
    k4: (c, i) => layer(`k4-${c.no}-${i}`, c.groups[i].k4, "k"), k0: (c, i) => layer(`k0-${c.no}-${i}`, c.groups[i].k0, "k"), k1: (c, i) => layer(`k1-${c.no}-${i}`, c.groups[i].k1, "k"),
    iso: (c, i) => layer(`i-${c.no}-${i}`, c.groups[i].iso, "i")
  };
  const warm = (c) => { lay.screen(c); if (c.dim) { lay.dim(c); c.groups.forEach((g, i) => { lay.k4(c, i); lay.k0(c, i); lay.k1(c, i); }); } };   // the hover layers of a condition, ahead of the pointer

  // the app's flash: three pulses of 300 ms, then lit at 0.4 while the pointer stays. The page holds the app's frames at k 0, 0.4 and 1
  // (the steady one whole, the other two where they differ from it) and blends between the two nearest: exact at those three
  const kAt = (d) => d < 900 ? 0.5 - 0.5 * Math.cos(d / 300 * 2 * Math.PI) : 0.4;
  function paint() {
    const c = st.c, now = performance.now();
    for (const L of cache.values()) L.el.style.opacity = 0;
    show(lay.screen(c), true);
    if (st.iso != null && c.ghost) { const g = lay.ghost(c), i = lay.iso(c, st.iso);   // a state shows only once every layer of it has loaded
      if (g.ok && i.ok) { show(g, true); show(i, true); } else Promise.all([g.ready, i.ready]).then(paint); }
    else if (st.hov != null && c.dim) {
      const a = lay.dim(c), m = lay.k4(c, st.hov), lo = lay.k0(c, st.hov), hi = lay.k1(c, st.hov), k = kAt(now - st.t0);
      if (a.ok && m.ok && lo.ok && hi.ok) { show(a, true); show(m, true); show(lo, true, k < 0.4 ? (0.4 - k) / 0.4 : 0); show(hi, true, k > 0.4 ? (k - 0.4) / 0.6 : 0); }
      else Promise.all([a.ready, m.ready, lo.ready, hi.ready]).then(() => { st.t0 = performance.now(); tick(); });
    }
    host.classList.toggle("busy", false);
  }
  function tick() { cancelAnimationFrame(st.raf); paint(); if (st.hov != null && performance.now() - st.t0 < 900) st.raf = requestAnimationFrame(tick); }

  // hit areas on the screen: the chips and their parts of the strip, the condition rows
  const btn = (r, cls, label) => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.style.cssText = pct(r); b.setAttribute("aria-label", label); hits.appendChild(b); return b; };
  let chipEls = [];
  function chips() {
    chipEls.forEach((b) => b.remove()); chipEls = [];
    st.c.groups.forEach((g, i) => {
      const label = `${g.n}: ${g.rooms} ${g.rooms > 1 ? "tanks" : "tank"}, ${fmt(g.vol)} m³`;
      for (const r of [g.chip, g.seg]) if (r) { const q = r.w < 6 ? { ...r, x: r.x - (6 - r.w) / 2, w: 6 } : r, b = btn(q, r === g.chip ? "chip" : "seg", label); b.dataset.g = i; b._r = q; if (r !== g.chip) b.tabIndex = -1; chipEls.push(b); }
    });
    place();
  }
  // with a group picked out MAIA adds "Esc or click again: all back" under the chips and the legend grows upward: the click areas move with
  // the chips (idy, measured from the app's pictures by make-stability.py; owner 2026-12-05: "sometimes they can not be clicked")
  function place() { const dy = st.iso != null ? st.c.groups[st.iso].idy || 0 : 0; chipEls.forEach((b) => { b.style.cssText = pct({ ...b._r, y: b._r.y + dy }); }); }
  const say = (t) => { if (live) live.textContent = t; };
  function hover(i, auto) {
    if (i === st.hov) return; st.hov = i; st.t0 = performance.now();
    if (i != null) { const g = st.c.groups[i]; if (!auto) say(`${g.n}: ${g.rooms} ${g.rooms > 1 ? "tanks" : "tank"}, ${fmt(g.vol)} m³`); lay.ghost(st.c); lay.iso(st.c, i); if (!auto && !st.seen.chip) { st.seen.chip = true; hint("chip", false); } }
    tick();
  }
  function pick(i) { st.iso = st.iso === i ? null : i; st.hov = null; if (!st.seen.chip) { st.seen.chip = true; hint("chip", false); } const g = i != null && st.c.groups[i]; say(st.iso != null ? `Only ${g.n}` : "All groups"); place(); paint(); }
  hits.addEventListener("pointerover", (e) => { const b = e.target.closest("[data-g]"); if (b && e.pointerType !== "touch") hover(+b.dataset.g); });
  hits.addEventListener("pointerout", (e) => { const b = e.target.closest("[data-g]"); if (b && !b.contains(e.relatedTarget)) hover(null); });
  hits.addEventListener("focusin", (e) => { const b = e.target.closest("[data-g]"); if (b) hover(+b.dataset.g); });
  hits.addEventListener("focusout", (e) => { if (e.target.closest("[data-g]")) hover(null); });
  hits.addEventListener("click", (e) => {
    const b = e.target.closest("[data-g]"); if (b) { const i = +b.dataset.g;
      if (e.pointerType === "touch" && st.hov !== i && st.iso !== i) { hover(i); return; }   // a tap lights the group first, a second tap picks it out
      pick(i); return; }
    const r = e.target.closest("[data-c]"); if (r) cond(r.dataset.c);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && st.iso != null && host.closest("section").matches(":hover,:focus-within")) pick(null); });

  // the loading conditions in the tree: each opens its own screen
  const rows = D.rows.map((r) => { const c = D.conds.find((x) => x.id === r.id); const b = btn(r.r, "row", c ? "Loading condition " + c.name : "Loading condition"); b.dataset.c = c ? c.no : ""; return b; });
  rows.forEach((b) => b.addEventListener("pointerenter", () => { const c = byNo.get(b.dataset.c); if (c) { lay.screen(c); } if (!st.seen.row) { st.seen.row = true; hint("row", false); } }));
  function cond(no) {
    const c = byNo.get(no); if (!c || c === st.c) return;
    const s = lay.screen(c); host.classList.add("busy");
    (s ? s.ready : Promise.resolve()).then(() => { st.c = c; st.hov = st.iso = null; chips(); rows.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.c === no))); say("Loading condition " + c.name); paint(); warm(c); });
  }
  rows.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.c === D.open)));

  // two small hints until the visitor has tried each; the first time the screen comes into view the app's own flash plays once on FW
  const H = { chip: host.querySelector(".hint.chip"), row: host.querySelector(".hint.row") }, o = byNo.get(D.open), r0 = D.rows[0].r, rn = D.rows[D.rows.length - 1].r;
  if (H.chip) H.chip.style.cssText = `left:${((o.legend.x + 6) / D.W * 100).toFixed(3)}%;bottom:${((D.H - o.legend.y + 12) / D.H * 100).toFixed(3)}%`;   // just above the legend
  if (H.row) H.row.style.cssText = `left:${((r0.x + r0.w + 14) / D.W * 100).toFixed(3)}%;top:${(((r0.y + rn.y + rn.h) / 2 - 16) / D.H * 100).toFixed(3)}%`;   // beside the list
  function hint(k, on) { const h = H[k]; if (h) h.classList.toggle("on", on); }
  let shown = false;
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting && !shown) { shown = true; io.disconnect();
    warm(st.c); setTimeout(() => { hint("chip", !st.seen.chip); hint("row", !st.seen.row); }, 500);
    const fw = st.c.groups.findIndex((g) => g.s === "FW");
    if (fw >= 0) setTimeout(() => { if (st.hov == null && st.iso == null && !st.seen.chip) { hover(fw, true); setTimeout(() => { if (st.hov === fw && !st.seen.chip) hover(null, true); }, 2200); } }, 1400);
  } }, { rootMargin: "0px 0px -20% 0px" });
  io.observe(host);
  chips(); paint();
})();
/* the assistant (code in assistant.js, shared with the Seakeeping screen) */
MaiaAssistant(document.getElementById("stlmap"), { W: 1920, H: 1032, box: { x: 1830, y: 922, w: 86, h: 106 }, id: "stlbot", where: "Stability", card: `<button type="button" class="x" aria-label="Close">×</button>
    <h3 data-ty>Hi, I'm MAIA</h3>
    <p data-ty>I work with you in Stability. Give me the long jobs: many tanks, many limits. Tell me what you need and I'll give you a first draft that fits this ship and your limits.</p>
    <p data-ty>Every change comes as a card: you accept it or reject it. You can still edit my suggestions easily in the interface, or ask me to do it again.</p>
    <div class="q" data-ty>What do you need? For example:</div>
    <ul><li style="--i:0"><b>“Plan the ballast for the return voyage”</b><small>18 ballast tanks · MARPOL I/18.2 drafts and trim · least ballast</small></li>
      <li style="--i:1"><b>“Bring her to the design draught on even keel”</b><small>14 cargo tanks · port and starboard pairs filled alike</small></li>
      <li style="--i:2"><b>“Which stability criteria apply to this tanker?”</b><small>IS Code 2008 · MARPOL Annex I Reg. 27 · the criteria library</small></li>
      <li style="--i:3"><b>“Draft the cargo loading sequence”</b><small>14 cargo tanks, stage by stage · trim, GM and bending moment checked at every stage</small></li></ul>`});
