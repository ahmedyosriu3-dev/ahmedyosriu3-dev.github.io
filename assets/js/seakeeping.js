/* MAIA Marine website (MAIA-MK-057): the live Seakeeping screen.
   A real screen of MAIA Studio's Seakeeping window (MT MAIA Tanker 108, revision B, loading condition 03 full load, stage B Motions,
   Properties › Animate, Results › RAO) with the ship moving in the 3D view: the app's own animation, recorded frame by frame over one
   encounter period so it loops without a seam (src/seakeeping-capture.cjs), the rest of the screen from the app's own pictures
   (src/make-seakeeping.py). Owner 2026-12-05: "one loading condition is enough".
   - pick a speed or a heading (the Animate panel or the RAO tab, as in MAIA: the two are one choice): its clip, its numbers, its RAO;
   - pick Heave / Pitch / Roll in the RAO tab: that motion's RAO, the wave on the model marked;
   - the Motion card's pause button: the ship stops where it is, again: it goes on.
   Layers: screen → the clip (3D view) → its panels (p) → the RAO on another motion → the Motion card paused. */
(() => {
  const D = window.MAIA_SEA, host = document.getElementById("skmap"); if (!D || !host) return;
  const DIR = "assets/img/seakeeping/", hits = host.querySelector(".hits"), live = document.getElementById("sklive");
  const pct = (r) => `left:${(r.x / D.W * 100).toFixed(4)}%;top:${(r.y / D.H * 100).toFixed(4)}%;width:${(r.w / D.W * 100).toFixed(4)}%;height:${(r.h / D.H * 100).toFixed(4)}%`;
  const byTag = new Map(D.clips.map((c) => [c.tag, c])), tagOf = (s, h) => `s${s}-h${h}`;

  // the app's pixels in rectangles, made when first needed
  const cache = new Map();
  function layer(key, list) {
    let L = cache.get(key); if (L) return L;
    const el = document.createElement("div"); el.className = "lay"; el.setAttribute("aria-hidden", "true");
    const imgs = (list || []).map((r) => { const i = new Image(); i.alt = ""; i.decoding = "async"; i.draggable = false; i.src = DIR + r.f; i.style.cssText = pct(r); el.appendChild(i); return i; });
    host.insertBefore(el, hits);
    L = { el, ready: Promise.all(imgs.map((i) => i.decode().catch(() => 0))), ok: false }; L.ready.then(() => { L.ok = true; });
    cache.set(key, L); return L;
  }

  // the clips: one video each over the 3D view, its first frame as poster (the same picture as the screen), kept once made
  const vids = document.createElement("div"); vids.className = "vids"; host.insertBefore(vids, host.querySelector(".lay") || hits);
  const vcache = new Map();
  function video(c, load) {
    let v = vcache.get(c.tag);
    if (!v) { v = document.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("muted", "");
      v.preload = "none"; v.poster = DIR + c.poster; v.src = c.video; v.style.cssText = pct(D.video); v.setAttribute("aria-hidden", "true"); vids.appendChild(v); vcache.set(c.tag, v); }
    if (load && v.preload !== "auto") { v.preload = "auto"; v.load(); }
    return v;
  }

  const o = D.clips.find((c) => c.tag === D.open);
  const st = { c: o, d: "pitch", paused: false, inView: false, seen: false };
  function play() { const v = video(st.c, true); if (st.paused || !st.inView) { v.pause(); return; } v.play().catch(() => {}); }
  function paint() {
    const c = st.c;
    for (const L of cache.values()) L.el.style.opacity = 0;
    const show = (L) => { if (L.ok) L.el.style.opacity = 1; else L.ready.then(paint); };
    if (c.tag !== D.open) show(layer("p" + c.tag, c.p));
    if (st.d !== "pitch") show(layer(st.d + c.tag, c[st.d]));
    if (st.paused) show(layer("z" + c.tag, c.paused));
    for (const [t, v] of vcache) { const on = t === c.tag; v.style.opacity = on ? 1 : 0; if (!on && !v.paused) v.pause(); }
  }
  const say = (t) => { if (live) live.textContent = t; };
  function clip(s, h) {
    const c = byTag.get(tagOf(s ?? st.c.s, h ?? st.c.h)); if (!c || c === st.c) return;
    const old = video(st.c), v = video(c, true); st.c = c;
    v.currentTime = 0; paint(); play(); if (old !== v) old.pause();
    say(`${c.kn} knots, waves from ${c.h} degrees: ${c.kpi.join(", ")}`);
    if (!st.seen) { st.seen = true; hint(false); }
  }
  function motion(d) { if (d === st.d) return; st.d = d; paint(); say(`RAO: ${d}`); }
  function pause(on) { st.paused = on; paint(); play(); say(on ? "Paused" : "Playing"); }

  // hit areas over the app's own buttons
  const btn = (r, cls, label, k) => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.style.cssText = pct(r); b.setAttribute("aria-label", label); b.dataset.k = k; hits.appendChild(b); return b; };
  const label = (k) => { const [a, v] = k.split(":"); if (a === "aspeed" || a === "s") return `Speed ${D.clips.find((c) => c.s === +v)?.kn ?? v} knots`; if (a === "ahead" || a === "h") return `Waves from ${v} degrees`; return `RAO of ${v}`; };
  for (const u of D.ui.anim.concat(D.ui.rao)) btn(u.r, "chip", label(u.k), u.k);
  for (const u of D.ui.pause) btn(u.r, "chip", "Pause the motion", "pause");
  hits.addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]"); if (!b) return; const [a, v] = b.dataset.k.split(":");
    if (a === "aspeed" || a === "s") clip(+v, null); else if (a === "ahead" || a === "h") clip(null, +v); else if (a === "d") motion(v); else if (a === "pause") pause(!st.paused);
    sync();
  });
  // ahead of the pointer: a clip starts loading when the pointer reaches its chip
  hits.addEventListener("pointerover", (e) => { const b = e.target.closest("[data-k]"); if (!b) return; const [a, v] = b.dataset.k.split(":");
    const c = byTag.get(a === "aspeed" || a === "s" ? tagOf(+v, st.c.h) : a === "ahead" || a === "h" ? tagOf(st.c.s, +v) : ""); if (c) video(c, true); });
  function sync() { for (const b of hits.querySelectorAll("[data-k]")) { const [a, v] = b.dataset.k.split(":");
    const on = a === "aspeed" || a === "s" ? +v === st.c.s : a === "ahead" || a === "h" ? +v === st.c.h : a === "d" ? v === st.d : st.paused; b.setAttribute("aria-pressed", String(on)); } }

  // one hint until the visitor has tried a chip, beside the Animate panel's headings
  const H = host.querySelector(".hint"), hr = D.ui.anim.filter((u) => u.k.startsWith("ahead:")), h0 = hr[0]?.r;
  if (H && h0) H.style.cssText = `right:${((D.W - D.ui.panel.x + 10) / D.W * 100).toFixed(3)}%;top:${((h0.y + h0.h / 2) / D.H * 100).toFixed(3)}%`;
  function hint(on) { if (H) H.classList.toggle("on", on); }

  // it plays only while on screen
  const io = new IntersectionObserver((es) => { st.inView = es.some((x) => x.isIntersecting);
    if (st.inView && !st.shown) { st.shown = true; setTimeout(() => hint(!st.seen), 900); }
    play(); }, { threshold: 0.15 });
  io.observe(host);
  video(st.c, true); paint(); sync();
})();

/* the assistant (code in assistant.js, shared with the Stability screen): what it does in Seakeeping */
MaiaAssistant(document.getElementById("skmap"), { W: 1920, H: 1032, box: (window.MAIA_SEA || {}).dol || { x: 1830, y: 922, w: 86, h: 106 }, id: "skbot", where: "Seakeeping", fold: 7000, card: `<button type="button" class="x" aria-label="Close">×</button>
    <h3 data-ty>Hi, I'm MAIA</h3>
    <p data-ty>In Seakeeping I start from your loading conditions and propose the inputs and the criteria that fit your ship.</p>
    <p data-ty>Every suggestion comes as a card you accept or change.</p>
    <div class="q" data-ty>For example:</div>
    <ul><li style="--i:0"><b>“Set up seakeeping for my loading conditions”</b><small>one case per condition · inputs proposed</small></li>
      <li style="--i:1"><b>“Which criteria fit this ship?”</b><small>NORDFORSK · STANAG · by ship type</small></li>
      <li style="--i:2"><b>“Mesh the hull and set the strips”</b><small>finer where the hull curves</small></li>
      <li style="--i:3"><b>“Compare strip theory with the panel method”</b><small>RAOs on one chart</small></li></ul>` });
