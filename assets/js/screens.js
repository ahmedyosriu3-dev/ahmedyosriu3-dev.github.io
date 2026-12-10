/* MAIA Marine website (MAIA-MK-057): the live Power, Structure and FEA screens (one code for the three).
   A real screen of a MAIA Studio window (MT MAIA Tanker 108, revision B) with the app's own pictures laid over it: the visitor presses the
   app's own buttons (Power: the stage rail A–D; Structure: Look ▾ and its list; FEA: the ribbon's result buttons) and gets the screen MAIA
   shows for that choice. Pictures from src/power-capture.cjs / src/structure-capture.cjs, cut by src/make-screens.py.
   MaiaScreens(host, D, { dir, live, hits: [{ r, k: state | "menu", label, cls, menu }], say(k) }) */
function MaiaScreens(host, D, o) {
  if (!D || !host) return null;
  const hits = host.querySelector(".hits"), live = o.live && document.getElementById(o.live), H = host.querySelector(".hint");
  const pct = (r) => `left:${(r.x / D.W * 100).toFixed(4)}%;top:${(r.y / D.H * 100).toFixed(4)}%;width:${(r.w / D.W * 100).toFixed(4)}%;height:${(r.h / D.H * 100).toFixed(4)}%`;
  const byK = new Map(D.states.map((s) => [s.k, s])), cache = new Map();
  function layer(key, list) {   /* the app's pixels in rectangles, made when first needed */
    let L = cache.get(key); if (L) return L;
    const el = document.createElement("div"); el.className = "lay"; el.setAttribute("aria-hidden", "true");
    const imgs = (list || []).map((r) => { const i = new Image(); i.alt = ""; i.decoding = "async"; i.draggable = false; i.src = o.dir + r.f; i.style.cssText = pct(r); el.appendChild(i); return i; });
    host.insertBefore(el, hits);
    L = { el, ready: Promise.all(imgs.map((i) => i.decode().catch(() => 0))), ok: false }; L.ready.then(() => { L.ok = true; });
    cache.set(key, L); return L;
  }
  const st = { k: D.open, menu: false, tried: false };
  function paint() {
    for (const L of cache.values()) L.el.style.opacity = 0;
    const show = (L) => { if (L.ok) L.el.style.opacity = 1; else { host.classList.add("busy"); L.ready.then(() => { host.classList.remove("busy"); paint(); }); } };
    const s = byK.get(st.k);
    if (st.k !== D.open) show(layer("s" + st.k, s.lay));
    if (st.menu && s.menu) show(layer("m" + st.k, s.menu));
    for (const b of hits.querySelectorAll("[data-k]")) { const k = b.dataset.k;
      if (b.dataset.m) b.hidden = !st.menu;
      b.setAttribute("aria-pressed", String(k === "menu" ? st.menu : k === st.k)); }
  }
  function pick(k) {
    if (k === "menu") { st.menu = !st.menu; if (H) H.classList.remove("on"); paint(); return; }
    if (!byK.has(k)) return;
    st.k = k; st.menu = false; paint();
    if (live && o.say) live.textContent = o.say(k);
    if (!st.tried) { st.tried = true; if (H) H.classList.remove("on"); }
  }
  /* parts of the screen not on the site yet (owner 2026-12-07: Power's stages B–D until they are checked): a veil with a short word */
  for (const v of o.veil || []) { const d = document.createElement("div"); d.className = "veil"; d.style.cssText = pct(v.r); d.title = v.title || "";
    d.innerHTML = `<span>${v.label}</span>`; host.insertBefore(d, hits); }
  for (const h of o.hits) { const b = document.createElement("button"); b.type = "button"; b.className = h.cls || "chip"; b.style.cssText = pct(h.r);
    b.setAttribute("aria-label", h.label); b.dataset.k = h.k; if (h.menu) { b.dataset.m = "1"; b.hidden = true; } hits.appendChild(b); }
  hits.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) pick(b.dataset.k); });
  /* ahead of the pointer: a state's pictures start loading when the pointer reaches its button */
  hits.addEventListener("pointerover", (e) => { const b = e.target.closest("[data-k]"); if (!b) return; const s = byK.get(b.dataset.k);
    if (s && s.k !== D.open) layer("s" + s.k, s.lay); else if (b.dataset.k === "menu" && byK.get(st.k).menu) layer("m" + st.k, byK.get(st.k).menu); });
  host.addEventListener("keydown", (e) => { if (e.key === "Escape" && st.menu) { st.menu = false; paint(); } });
  document.addEventListener("pointerdown", (e) => { if (st.menu && !e.target.closest?.("#" + host.id + " .hits")) { st.menu = false; paint(); } });
  /* one hint until the visitor has tried a button, placed by o.hint {x, y, side} in screen pixels */
  if (H && o.hint) H.style.cssText = `left:${(o.hint.x / D.W * 100).toFixed(3)}%;top:${(o.hint.y / D.H * 100).toFixed(3)}%`;
  const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting) && !st.shown && host.offsetParent) { st.shown = true; setTimeout(() => { if (!st.tried && H) H.classList.add("on"); }, 900); } }, { threshold: 0.2 });
  io.observe(host);
  paint();
  return { pick, state: () => st.k, show: () => { st.shown = false; io.unobserve(host); io.observe(host); } };
}

(() => {
  const ASSIST = (id, D, where, card) => window.MaiaAssistant && D && MaiaAssistant(document.getElementById(id), { W: D.W, H: D.H, box: D.dol || { x: 1830, y: 922, w: 86, h: 106 }, id: id + "bot", where, fold: 7000, card });

  /* ---------------- Power: stage A Resistance only (owner 2026-12-07: the other stages wait until they are checked); the ribbon's
     chosen-method button (Holtrop–Mennen) and "Holtrop and CFD" switch the panel; B–D are shown as they are but do not open */
  const P = window.MAIA_POW;
  if (P) {
    const b = P.ui.btns, rail = P.ui.stages, name = { H: "Holtrop–Mennen", C: "Holtrop and CFD" };
    const sayK = { H: "Holtrop–Mennen: 204 kN at 13 knots, with the OpenFOAM wave pattern on the model",
      C: "Holtrop and CFD: CFD and Holtrop–Mennen within 0.2 % at 13 knots" };
    MaiaScreens(document.getElementById("pwmap"), P, { dir: "assets/img/power/", live: "pwlive",
      hits: ["H", "C"].filter((k) => b[k]).map((k) => ({ r: b[k], k, label: name[k], cls: "row" })),
      hint: { x: b.C.x - 4, y: b.C.y + b.C.h + 14 },
      say: (k) => sayK[k] });
    ASSIST("pwmap", P, "Power", `<button type="button" class="x" aria-label="Close">×</button>
    <h3 data-ty>Hi, I'm MAIA</h3>
    <p data-ty>In Power I take your hull from resistance to propeller, engine and EEDI, and propose the inputs that fit your ship.</p>
    <p data-ty>Every suggestion comes as a card you accept or change.</p>
    <div class="q" data-ty>For example:</div>
    <ul><li style="--i:0"><b>“Which resistance method fits this hull?”</b><small>Holtrop · Hollenbach · Delft · Savitsky</small></li>
      <li style="--i:1"><b>“Size the propeller for 13 knots”</b><small>largest that fits the stern · B-series</small></li>
      <li style="--i:2"><b>“Set up a CFD run at service speed”</b><small>OpenFOAM, from your hull</small></li>
      <li style="--i:3"><b>“How far are we below the EEDI line?”</b><small>EEDI · EEXI · CII</small></li></ul>`);
  }

  /* ---------------- Structure: Look ▾ and its list; FEA: the ribbon's result buttons; one band, two windows */
  const S = window.MAIA_STR, F = window.MAIA_FEA, looks = { shaded: "Shaded", edges: "Shaded + edges", tint: "Plate tint", fn: "Function colours", thick: "Thickness", hidden: "Hidden line", xray: "X-ray" };
  if (S) MaiaScreens(document.getElementById("stmap"), S, { dir: "assets/img/structure/", live: "stlive2",
    /* the stage rail: D Output opens the bill of materials (owner 2026-12-07), B Model goes back to the steel */
    hits: [{ r: S.menu.btn, k: "menu", label: "Look menu" }].concat(S.menu.items.filter((i) => S.states.some((s) => s.k === i.k)).map((i) => ({ r: i.r, k: i.k, label: "Look: " + looks[i.k], cls: "row", menu: true })))
      .concat(S.stages && S.states.some((s) => s.k === "bom") ? [{ r: S.stages.D, k: "bom", label: "Output: bill of materials", cls: "row" }, { r: S.stages.B, k: S.open, label: "Model: the steel", cls: "row" }] : []),
    hint: { x: S.menu.btn.x + S.menu.btn.w + 14, y: S.menu.btn.y + S.menu.btn.h / 2 },
    say: (k) => k === "bom" ? "Output: the bill of materials" : "Look: " + looks[k] });
  const fname = { feavm: "von Mises stress", feadisp: "displacement", feautil: "utilisation", feabuck: "buckling" };
  if (F) MaiaScreens(document.getElementById("femap"), F, { dir: "assets/img/fea/", live: "felive",
    hits: F.res.map((x) => ({ r: x.r, k: x.k, label: "Show " + fname[x.k], cls: "row" })),
    hint: { x: F.res[F.res.length - 1].r.x + F.res[F.res.length - 1].r.w + 14, y: F.res[F.res.length - 1].r.y + F.res[F.res.length - 1].r.h / 2 },
    say: (k) => "Showing " + fname[k] });
  /* the assistant: one card per window (owner 2026-12-07: Structure and FEA are bands of their own) */
  const SF = `<button type="button" class="x" aria-label="Close">×</button>
    <h3 data-ty>Hi, I'm MAIA</h3>
    <p data-ty>In Structure I frame the ship to your yard's practice and propose the details for every joint.</p>
    <p data-ty>Every suggestion comes as a card you accept or change.</p>
    <div class="q" data-ty>For example:</div>
    <ul><li style="--i:0"><b>“Frame the ship to our practice”</b><small>plates · stiffeners · webs · brackets</small></li>
      <li style="--i:1"><b>“Which joints still need a detail?”</b><small>proposed from your library</small></li>
      <li style="--i:2"><b>“Put a manhole in every floor”</b><small>clear of stiffeners and seams</small></li>
      <li style="--i:3"><b>“How heavy is the cargo block?”</b><small>steel weight · bill of materials</small></li></ul>`;
  const FF = `<button type="button" class="x" aria-label="Close">×</button>
    <h3 data-ty>Hi, I'm MAIA</h3>
    <p data-ty>In FEA I set up the study from your structure and your loading conditions, and show where the steel is over its limit.</p>
    <p data-ty>Every suggestion comes as a card you accept or change.</p>
    <div class="q" data-ty>For example:</div>
    <ul><li style="--i:0"><b>“Set up a cargo-hold FEA from full load”</b><small>loads · hull girder · end links</small></li>
      <li style="--i:1"><b>“Where is the hold over its limit?”</b><small>yield · buckling · hot spots</small></li>
      <li style="--i:2"><b>“Refine the mesh at the hopper knuckle”</b><small>50 × 50 mm, to the rules</small></li>
      <li style="--i:3"><b>“Which panels fail in buckling?”</b><small>UR S35 · UR S11A</small></li></ul>`;
  ASSIST("stmap", S, "Structure", SF); ASSIST("femap", F, "FEA", FF);

  /* ---------------- General arrangement (owner 2026-12-07): the GA window with the whole sheet; the assistant says what it does there */
  ASSIST("gamap", window.MAIA_GA, "General arrangement", `<button type="button" class="x" aria-label="Close">×</button>
    <h3 data-ty>Hi, I'm MAIA</h3>
    <p data-ty>In the General arrangement I draw every deck from your ship model and check the plans against the rules as you go.</p>
    <p data-ty>Every suggestion comes as a card you accept or change.</p>
    <div class="q" data-ty>For example:</div>
    <ul><li style="--i:0"><b>“What spaces do 16 crew members need?”</b><small>space programme · cabins · mess · galley</small></li>
      <li style="--i:1"><b>“Furnish every cabin on B deck”</b><small>berth · desk · wardrobe · wet unit</small></li>
      <li style="--i:2"><b>“Is every space two ways out?”</b><small>escape routes · dead ends · SOLAS II-2/13</small></li>
      <li style="--i:3"><b>“Set the fire classes the rules ask for”</b><small>SOLAS II-2/9 · A-60 · B-15</small></li></ul>`);
})();
