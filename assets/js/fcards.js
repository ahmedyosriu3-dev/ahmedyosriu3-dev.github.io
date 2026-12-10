/* MAIA Marine website (MAIA-MK-057): the Seakeeping band's feature cards (owner 2026-12-06), from window.MAIA_FCARDS (fcards-map.js, written by
   build.cjs from src/sea-fcards-map.json; the pictures from the running app: src/sea-fcards-capture.cjs → src/make-sea-fcards.py).
   .fpic.loop   the fully loaded ship in waves: one encounter period, a seamless loop that plays by itself while on screen ("like a GIF")
   .fpic.split  strips | panels, the same view twice: drag the line (or the arrow keys on it); it sweeps once by itself the first time it is seen
   .fpic.acc    MAIA's suggestion cards as the app's tray shows them: ✓ / ✗ on each card, Accept all / Reject all, Undo. Every state is the app's
                own picture (the pieces that change laid on the picture with every card open); once all are decided the tray fades as in the
                app, then the cards come back. */
(() => {
  "use strict";
  const FC = window.MAIA_FCARDS || {};
  const seen = (el, on, off, threshold = 0.3) => { if (!("IntersectionObserver" in window)) { on(); return; }
    new IntersectionObserver((es) => { for (const e of es) e.isIntersecting ? on() : off && off(); }, { threshold }).observe(el); };

  /* ---------------- the loop ---------------- */
  for (const v of document.querySelectorAll("video.floop")) {
    seen(v, () => { if (v.preload === "none") v.preload = "auto"; v.play().catch(() => {}); }, () => v.pause(), 0.2);
  }

  /* ---------------- strips | panels ---------------- */
  for (const el of document.querySelectorAll(".fpic.split")) {
    const hd = el.querySelector(".hd"); let p = 50, drag = false, swept = false, raf = 0;
    const set = (v) => { p = Math.max(0, Math.min(100, v)); el.style.setProperty("--p", p + "%"); hd.setAttribute("aria-valuenow", Math.round(p));
      el.classList.toggle("al", p < 18); el.classList.toggle("ar", p > 82); };
    const at = (e) => { const r = el.getBoundingClientRect(); return 100 * (e.clientX - r.left) / r.width; };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    el.addEventListener("pointerdown", (e) => { if (e.button) return; stop(); swept = true; drag = true; el.setPointerCapture(e.pointerId); el.classList.add("drag"); set(at(e)); e.preventDefault(); });
    el.addEventListener("pointermove", (e) => { if (drag) set(at(e)); });
    const up = () => { drag = false; el.classList.remove("drag"); };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    hd.addEventListener("keydown", (e) => { const d = { ArrowLeft: -5, ArrowRight: 5, Home: -100, End: 100 }[e.key]; if (d == null) return; stop(); swept = true; set(p + d); e.preventDefault(); });
    /* the first time it is seen: the line goes left (the strips), right (the panels) and back, so the visitor sees it moves */
    seen(el, () => { if (swept) return;   /* also with reduced motion: the owner's Windows has animation effects off (CLAUDE.md gotcha 3) */ swept = true; const t0 = performance.now(), K = [[0, 50], [900, 22], [2100, 78], [2900, 50]];
      const f = (now) => { const t = now - t0; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
        const [a, va] = K[i], [b, vb] = K[i + 1], u = Math.min(1, Math.max(0, (t - a) / (b - a))), s = u * u * (3 - 2 * u); set(va + (vb - va) * s);
        if (t < K[K.length - 1][0]) raf = requestAnimationFrame(f); else { raf = 0; set(50); } };
      setTimeout(() => { if (!drag) raf = requestAnimationFrame(f); }, 500); }, null, 0.55);
  }

  /* ---------------- the suggestion cards ---------------- */
  for (const el of document.querySelectorAll(".fpic.acc")) {
    const A = (FC[el.dataset.fc] || {}).ai; if (!A) continue;
    const box = (r, e) => { e.style.left = r.x + "%"; e.style.top = r.y + "%"; e.style.width = r.w + "%"; e.style.height = r.h + "%"; return e; };
    const lay = (L) => { const i = box(L, document.createElement("img")); i.src = L.src; i.alt = ""; i.className = "lay"; i.decoding = "async"; i.loading = "lazy"; el.appendChild(i); return i; };
    const btn = (r, cls, label, fn) => { const b = box(r, document.createElement("button")); b.type = "button"; b.className = "hit " + cls; b.setAttribute("aria-label", label);
      b.addEventListener("click", (e) => { e.stopPropagation(); fn(); }); el.appendChild(b); return b; };
    const cards = A.cards.map((c) => ({ c, acc: lay(c.acc), rej: lay(c.rej), accD: lay(c.accD), rejD: lay(c.rejD) }));
    const headO = { 2: lay(A.head.open["2"]), 1: lay(A.head.open["1"]) }, headD = {}; for (const k in A.head.done) headD[k] = lay(A.head.done[k]);
    const clean = document.createElement("img"); clean.src = A.clean; clean.alt = ""; clean.className = "lay clean"; clean.loading = "lazy"; el.appendChild(clean);
    const live = document.createElement("p"); live.className = "vh"; live.setAttribute("aria-live", "polite"); el.appendChild(live);
    let st = ["o", "o", "o"], timer = 0, touched = false;
    const ring = document.createElement("span"); ring.className = "ring"; ring.setAttribute("aria-hidden", "true"); el.appendChild(ring);
    const yes = [], no = [];
    cards.forEach((k, i) => { yes.push(btn(k.c.yes, "y", `Accept: ${k.c.title}, ${k.c.sub}`, () => decide(i, "a"))); no.push(btn(k.c.no, "n", `Reject: ${k.c.title}`, () => decide(i, "r"))); });
    const all = btn(A.all, "pill ok", "Accept all", () => { st = st.map((s) => s === "o" ? "a" : s); after(); });
    const none = btn(A.none, "pill no", "Reject all", () => { st = st.map((s) => s === "o" ? "r" : s); after(); });
    const undos = {}; for (const k in A.undo) if (A.undo[k]) undos[k] = btn(A.undo[k], "pill", "Undo", () => reset());
    const show = (e, on) => e.classList.toggle("on", !!on);
    function decide(i, s) { if (st[i] !== "o") return; st[i] = s; after(); }
    function after() { touched = true; render();
      const n = st.filter((s) => s === "o").length, a = st.filter((s) => s === "a").length;
      live.textContent = n ? `${A.cards.filter((_, i) => st[i] !== "o").map((c, i) => c.title).join(", ")} decided; ${n} left` : `${a} accepted, ${3 - a} rejected`;
      if (!n) { clearTimeout(timer); timer = setTimeout(fade, a ? 6000 : 2600); } }
    function render() {
      const n = st.filter((s) => s === "o").length, a = st.filter((s) => s === "a").length, done = !n, key = `${a},${3 - a}`;
      cards.forEach((k, i) => { show(k.acc, !done && st[i] === "a"); show(k.rej, !done && st[i] === "r"); show(k.accD, done && st[i] === "a"); show(k.rejD, done && st[i] === "r");
        yes[i].hidden = no[i].hidden = done || st[i] !== "o"; });
      show(headO[2], n === 2); show(headO[1], n === 1); for (const k in headD) show(headD[k], done && k === key);
      all.hidden = none.hidden = done; for (const k in undos) undos[k].hidden = !(done && k === key);
      const first = st.indexOf("o"); el.classList.toggle("hint", !touched && first >= 0 && !el.classList.contains("gone"));
      if (first >= 0) box(A.cards[first].yes, ring); }
    function fade() { el.classList.add("gone"); for (const b of el.querySelectorAll(".hit")) b.hidden = true; show(clean, true);
      timer = setTimeout(() => reset(true), 2200); }
    function reset(back) { clearTimeout(timer); st = ["o", "o", "o"]; show(clean, false); el.classList.remove("gone"); render();
      live.textContent = back ? "The suggestions are back" : "Undone: the suggestions wait again"; }
    render();
  }
})();
