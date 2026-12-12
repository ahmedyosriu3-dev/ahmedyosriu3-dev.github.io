/* MAIA Marine website (MAIA-MK-057): the top bar, the film and its chapters.
   One page (owner 2026-12-07). Top bar: Software ▾ (film, Workbench, the live module screens) · Vision · About us · Contact us; folds behind
   the menu button where it does not fit; the item of the band in view lights.
   The film plays whole; its chapters beside it light with their progress; a chapter pressed loops that part, Play all plays the whole film. */
(() => {
  const MODS = window.MAIA_MODS;
  const $ = (s) => document.querySelector(s);
  const page = document.body.dataset.page || "overview";

  // ---- the top bar: Software ▾ (the film, Workbench and the live screens), fold where it does not fit, the band in view
  const bar = $(".top"), menu = $("#menu"), burger = $(".burger"), ddb = $(".ddb"), dd = ddb && ddb.parentNode;
  const ddOpen = (on) => { if (!dd) return; dd.classList.toggle("open", on); ddb.setAttribute("aria-expanded", on); if (!on) for (const o of dd.querySelectorAll(".sub.open")) o.classList.remove("open"); };
  if (ddb) {
    ddb.addEventListener("click", (e) => { e.stopPropagation(); ddOpen(!dd.classList.contains("open")); });
    dd.addEventListener("click", (e) => { if (e.target.closest("a")) ddOpen(false); });
    document.addEventListener("click", (e) => { if (!dd.contains(e.target)) ddOpen(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && dd.classList.contains("open")) { ddOpen(false); ddb.focus(); } });
    // an item with more inside (›): a click or Enter opens its panel beside it (hover opens it too, by CSS)
    for (const b of dd.querySelectorAll(".dsub")) b.addEventListener("click", (e) => { e.stopPropagation(); const s = b.parentNode, on = !s.classList.contains("open");
      for (const o of dd.querySelectorAll(".sub.open")) o.classList.remove("open"); s.classList.toggle("open", on); });
    dd.addEventListener("mouseleave", () => { for (const o of dd.querySelectorAll(".sub.open")) o.classList.remove("open"); if (dd.classList.contains("open")) ddOpen(false); });
  }
  if (bar && menu && burger) {
    const setOpen = (on) => { bar.classList.toggle("open", on); burger.setAttribute("aria-expanded", on); burger.setAttribute("aria-label", on ? "Close the menu" : "Open the menu"); };
    const fit = () => { const was = bar.classList.contains("fold"); bar.classList.remove("fold");
      const over = menu.scrollWidth > menu.clientWidth + 1; bar.classList.toggle("fold", over); if (was && !over) setOpen(false); };
    fit(); new ResizeObserver(fit).observe(bar); if (document.fonts) document.fonts.ready.then(fit);
    burger.addEventListener("click", () => setOpen(!bar.classList.contains("open")));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("click", (e) => { if (bar.classList.contains("open") && !bar.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && bar.classList.contains("open")) { setOpen(false); burger.focus(); } });
    // the band in view: the last one whose top has passed a line 40 % down the screen; Software lights while one of its own is in view
    const items = [...menu.querySelectorAll("a[data-sec]")];
    const bands = items.map((a) => a.dataset.sec).filter((id) => id !== "top").map((id) => [document.getElementById(id), id]).filter(([el]) => el);
    let last = "", queued = false;
    const spy = () => { queued = false; const y = bar.offsetHeight + innerHeight * 0.4, root = document.documentElement; let cur = "top";
      if (scrollY > 8) for (const [el, sec] of bands) if (el.getBoundingClientRect().top <= y) cur = sec;   // at the very top: the film
      if (bands.length && scrollY > 0 && innerHeight + scrollY >= root.scrollHeight - 2) cur = bands[bands.length - 1][1];
      if (cur === last) return; last = cur;
      for (const a of items) a.classList.toggle("on", a.dataset.sec === cur);
      if (ddb) ddb.classList.toggle("on", !!(dd.querySelector("a.on"))); };
    addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(spy); } }, { passive: true });
    addEventListener("resize", spy); spy();
  }

  /* the feature cards' clips (src/make-fcards.py; owner 2026-12-06): the poster (the result) with a play button; a press plays the clip
     once, then it stops on the result and the button turns to Replay. One plays at a time; a clip scrolled out of view pauses. */
  const fv = [...document.querySelectorAll("video.fvid")];
  const fstate = (v, s) => v.parentNode.dataset.state = s;   // "" poster · "play" · "pause" · "end"
  for (const v of fv) {
    const b = v.parentNode.querySelector(".fplay"), name = b ? b.getAttribute("aria-label").replace(/^\w+: /, "") : "";
    const go = () => {
      for (const o of fv) if (o !== v && !o.paused) { o.pause(); fstate(o, "pause"); }
      if (v.ended) v.currentTime = 0;
      v.preload = "auto"; v.play().then(() => fstate(v, "play")).catch(() => {});
    };
    const toggle = () => { if (!v.paused && !v.ended) { v.pause(); fstate(v, "pause"); } else go(); };
    if (b) b.addEventListener("click", toggle);
    v.addEventListener("click", toggle);
    v.addEventListener("ended", () => { fstate(v, "end"); if (b) b.setAttribute("aria-label", "Replay: " + name); });
    v.addEventListener("pause", () => { if (!v.ended) { if (v.parentNode.dataset.state === "play") fstate(v, "pause"); if (b) b.setAttribute("aria-label", "Play: " + name); } });
    v.addEventListener("play", () => { if (b) b.setAttribute("aria-label", "Pause: " + name); });
  }
  if (fv.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => { for (const e of es) if (!e.isIntersecting && !e.target.paused) e.target.pause(); }, { threshold: 0.2 });
    for (const v of fv) io.observe(v);
  }

  /* Contact us (owner 2026-12-10: "I do not want to reveal my email"): Send posts the message to Web3Forms, which forwards it to the
     founder's inbox; the page holds only the form's access key (data-key, build.cjs FORM_KEY), never the address. The hidden
     "botcheck" box is a trap for spam robots (Web3Forms drops a message that has it ticked). Every form.cform: the Contact us band and
     the Digital twin page's floating window; the subject is the form's data-subject + the sender's name. */
  for (const form of document.querySelectorAll("form.cform")) {
    const note = form.querySelector(".fnote"), btn = form.querySelector("button[type=submit]"), v = (k) => form.querySelector(`[name=${k}]`).value.trim();
    const say = (t, ok) => { note.textContent = t; note.classList.toggle("ok", !!ok); note.hidden = false; };
    form.addEventListener("submit", async (e) => { e.preventDefault();
      const key = form.dataset.key;
      if (!key) { say("The form is not connected yet. Please try again later."); return; }
      const n = v("cname"), m = v("cmail"), t = v("cmsg");
      btn.disabled = true; btn.textContent = "Sending…"; note.hidden = true;
      try {
        const r = await fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ access_key: key, subject: (form.dataset.subject || "MAIA website: message from") + " " + n, from_name: "MAIA website", name: n, email: m, message: t,
            botcheck: form.querySelector("[name=botcheck]").checked }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success === false) throw new Error(j.message || r.status);
        form.reset(); say("Thank you, your message has been sent. We will reply to " + m + ".", true);
        // the visit counter (stats.js) counts that a message went, from which form; never its words or the sender
        document.dispatchEvent(new CustomEvent("maia-stat", { detail: "contact sent · " + (form.closest("dialog[id]") ? form.closest("dialog[id]").id : "contact") }));
      } catch (err) { say("Sorry, the message could not be sent. Please try again in a few minutes."); }
      btn.disabled = false; btn.textContent = "Send";
    });
  }
  // the floating contact window (owner 2026-12-11: "Discuss a pilot … open a floating window like contact us"): a link with data-dlg opens the
  // <dialog> of that id (without scripts it still leads to the Contact us band); × , Esc or a click beside the window closes it
  for (const a of document.querySelectorAll("[data-dlg]")) {
    const dlg = document.getElementById(a.dataset.dlg); if (!dlg || !dlg.showModal) continue;
    a.addEventListener("click", (e) => { e.preventDefault(); dlg.showModal(); const f = dlg.querySelector("input:not(.hp)"); if (f) f.focus(); });
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    const x = dlg.querySelector(".x"); if (x) x.addEventListener("click", () => dlg.close());
  }

  const film = $("#film"); if (!film) return;
  // ---- the film's chapters (owner 2026-12-07: "jump and repeat the part the user needs to concentrate on"; a segmented bar at the film's
  // foot since 2026-12-10): a chapter = jump to its start and loop it; Play all = the whole film again. The chapter playing fills with its
  // progress (--p on its segment); a caption names it.
  const chap = [...document.querySelectorAll("#chap [data-id]")], allB = $("#chap .all");
  const chapter = (t) => MODS.find((m) => t >= m.t0 && t < m.t1) || null;
  // a looped chapter stays clear of the cross-fades between modules (the film fades over 0.7 s, centred on each boundary: film.js XF)
  const EDGE = 0.4; let loop = null;
  const setLoop = (m) => { loop = m; allB.hidden = !m;
    for (const b of chap) if (b !== allB) b.setAttribute("aria-pressed", String(!!m && b.dataset.id === m.id));
    if (m) { film.currentTime = m.t0 + EDGE; film.play().catch(() => {}); } };
  for (const b of chap) b.addEventListener("click", () => { const m = MODS.find((x) => x.id === b.dataset.id) || null;
    if (!m) { setLoop(null); return; } if (loop && loop.id === m.id) setLoop(null); else setLoop(m); });
  // a link to "#ch-<module>" (the Workbench's cards): back to the film, that chapter looping
  const fromHash = () => { const h = location.hash.match(/^#ch-(.+)$/), m = h && MODS.find((x) => x.id === h[1]);
    if (!m) return; scrollTo({ top: 0, behavior: "smooth" }); setLoop(m); history.replaceState(null, "", location.pathname + location.search); };
  addEventListener("hashchange", fromHash);
  if (film.readyState >= 1) fromHash(); else film.addEventListener("loadedmetadata", fromHash, { once: true });

  function onTime() {
    const t = film.currentTime || 0;
    if (loop && (t >= loop.t1 - EDGE || t < loop.t0)) { film.currentTime = loop.t0 + EDGE; return; }
    const c = chapter(t), cap = $("#cap");
    if (cap) { cap.classList.toggle("show", !!c); if (c && $("#capName").textContent !== c.name) { $("#capName").textContent = c.name; $("#capLine").textContent = c.line; } }
    const ci = c ? MODS.indexOf(c) : -1, cp = c ? Math.min(1, (t - c.t0) / (c.t1 - c.t0)) : 0;
    for (const b of chap) { if (b === allB) continue; const k = MODS.findIndex((x) => x.id === b.dataset.id), on = k === ci; b.classList.toggle("now", on); b.classList.toggle("done", ci >= 0 && k < ci); b.style.setProperty("--p", on ? cp.toFixed(3) : 0); }
  }
  film.addEventListener("timeupdate", onTime);
  /* the caption reads the film where it sits (a 24 x 48 sample, twice a second) and turns to dark ink over a bright picture (CFD, FEA), white
     over a dark one; a little hysteresis so it does not flicker. The chapter bar (along the top of the film since 2026-12-10) keeps its own dark shade instead */
  const railTone = (() => { const nav = $("#chap"), cv = document.createElement("canvas"); cv.width = 24; cv.height = 48;
    const cx = cv.getContext("2d", { willReadFrequently: true }), cap = $("#cap"), tone = { r: false, c: false };
    const lum = (sx, sy, sw, sh) => { const vw = film.videoWidth, vh = film.videoHeight; cx.drawImage(film, vw * sx, vh * sy, vw * sw, vh * sh, 0, 0, 24, 48);
      const d = cx.getImageData(0, 0, 24, 48).data; let L = 0; for (let i = 0; i < d.length; i += 4) L += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return L / (d.length / 4 * 255); };
    const set = (k, el, L) => { if (!tone[k] && L > 0.6) tone[k] = true; else if (tone[k] && L < 0.5) tone[k] = false; if (el) el.classList.toggle("lite", tone[k]); };
    return () => { if (!nav || film.readyState < 2 || getComputedStyle(nav).position !== "absolute") return;
      if (!film.videoWidth) return;
      try { set("c", cap, lum(0.02, 0.84, 0.36, 0.14)); } catch (e) { } }; })();
  setInterval(railTone, 500); film.addEventListener("seeked", railTone);
  if (film.paused && film.autoplay) film.play().catch(() => {});
  (function tick() { if (!film.paused) onTime(); requestAnimationFrame(tick); })();

  const pp = $("#pp"), ppi = $("#ppi");
  const ppIcon = () => { ppi.setAttribute("d", film.paused ? "M8 5v14l11-7z" : "M7 5h3v14H7zM14 5h3v14h-3z"); pp.setAttribute("aria-label", film.paused ? "Play the film" : "Pause the film"); };
  pp.addEventListener("click", () => { (film.paused ? film.play() : Promise.resolve(film.pause())).catch(() => {}); });
  film.addEventListener("play", ppIcon); film.addEventListener("pause", ppIcon); ppIcon();

})();
