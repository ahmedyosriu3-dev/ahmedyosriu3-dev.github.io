/* MAIA Marine website (MAIA-MK-057): the assistant on a live screen (Stability, Seakeeping): MaiaAssistant(host, { W, H, box, id, where, card }).
   box = the app's dolphin box on the screen (the pictures are taken with the app's dolphin hidden), card = the card's HTML (lines with data-ty are
   typed in; an ul of examples comes in after). */
/* the assistant (owner 2026-12-05: "clickable and interactive without making it work like a bot … at the beginning it waves so it catches the eye,
   then it introduces itself with a nice animation"; review page docs/website/review-assistant, published).
   The screen's own dolphin: the pictures are taken with the app's dolphin hidden (src/stability-capture.cjs) and the page draws it in the same box
   (facts.json "dol") the way MAIA Studio draws its Illustrated assistant (maia-studio-prototype.html illusSVG: 100 x 124 box, water disc, ripples, the
   sprite cut at the waterline, faces at .52 on the box's foot, full-body poses at .32, a dive and splash between poses, irises that follow the pointer).
   It waves with "Ask MAIA" 2 s after the band comes into view and once more 12 s later, never after a click; a click: a leap, then it talks
   while its card grows out of its head with example questions. Nothing on the card runs a job: it shows the ability. */
window.MaiaAssistant = (host, o) => {
  if (!host) return;
  const W = o.W, H = o.H, box = o.box, DIR = "assets/img/assistant/", id = o.id;
  const pct = (r) => `left:${(r.x / W * 100).toFixed(4)}%;top:${(r.y / H * 100).toFixed(4)}%;width:${(r.w / W * 100).toFixed(4)}%;height:${(r.h / H * 100).toFixed(4)}%`;
  const say = document.createElement("div"); say.className = "stlsay"; say.setAttribute("role", "dialog"); say.setAttribute("aria-label", "MAIA assistant"); say.setAttribute("aria-hidden", "true");
  say.innerHTML = `${o.card}`;
  const M = document.createElement("button"); M.type = "button"; M.className = "stlbot"; M.setAttribute("aria-label", "MAIA assistant: what it does in " + o.where); M.setAttribute("aria-expanded", "false");
  M.style.cssText = pct(box);
  const headTop = box.y + box.h * 20.5 / 124, mid = box.x + box.w / 2;   // the card's tail over the dolphin's head
  say.style.right = `${(100 - (mid / W * 100 + 1.85)).toFixed(4)}%`; say.style.bottom = `${((H - headTop + W * .009) / H * 100).toFixed(4)}%`;
  const S = { idle: [154, 199, 75.7], talk: [148, 197, 70.4], happy: [152, 198, 75.3], wave: [255, 315, 140.3], excited: [294, 389, 129.3] };   // ILL_SPRITES: width, height, anchor x
  const at = (n, sc, bot) => { const [w, h, ax] = S[n]; return `x="${(50 - ax * sc).toFixed(2)}" y="${(bot - h * sc).toFixed(2)}" width="${(w * sc).toFixed(2)}" height="${(h * sc).toFixed(2)}"`; };
  const drops = [[-30, -20], [-22, -31], [-14, -38], [-6, -30], [5, -36], [13, -40], [21, -30], [30, -22], [-36, -11], [37, -12], [-9, -44], [9, -26]]
    .map(([dx, dy], i) => `<circle class="drop" cx="${50 + dx * .25}" cy="111" r="${1.1 + (i % 3) * .45}" style="--dx:${dx}px;--dy:${dy}px"/>`).join("");
  const crown = [-30, -20, -9, 9, 20, 30].map((x, i) => `<ellipse class="crown" cx="${50 + x}" cy="${107 - Math.abs(x) * .05}" rx="1.3" ry="${4 + (i % 2) * 1.6}"/>`).join("");
  M.innerHTML = `<svg viewBox="0 0 100 124" aria-hidden="true"><defs>
    <radialGradient id="${id}W" cx="50%" cy="45%" r="50%"><stop offset="0" stop-color="#5cb4ee" stop-opacity=".75"/><stop offset=".6" stop-color="#2a7cc0" stop-opacity=".5"/><stop offset="1" stop-color="#0d3b66" stop-opacity="0"/></radialGradient>
    <clipPath id="${id}C"><rect x="-150" y="-150" width="400" height="262"/><ellipse cx="50" cy="112" rx="34" ry="5.5"/></clipPath>
    <mask id="${id}E" maskUnits="userSpaceOnUse" x="-60" y="-60" width="220" height="244"><image href="${DIR}idle-open.webp" ${at("idle", .52, 124)}/></mask></defs>
    <ellipse cx="50" cy="112" rx="48" ry="10" fill="url(#${id}W)"/><ellipse class="rip" cx="50" cy="112" rx="38" ry="7"/><ellipse class="rip r2" cx="50" cy="112" rx="38" ry="7"/>
    <path class="foam" d="M16 112A34 5.5 0 0 1 84 112"/>
    <g clip-path="url(#${id}C)"><g class="bob"><g class="lift"><g class="dive">
      <g class="pose on" data-p="idle"><image href="${DIR}idle-base.webp" ${at("idle", .52, 124)}/><g mask="url(#${id}E)"><image class="iris" href="${DIR}idle-iris.webp" ${at("idle", .52, 124)}/></g></g>
      <image class="pose" data-p="talk" href="${DIR}talk.webp" ${at("talk", .52, 124)}/><image class="pose" data-p="happy" href="${DIR}happy.webp" ${at("happy", .52, 124)}/><image class="pose" data-p="wave" href="${DIR}wave.webp" ${at("wave", .32, 117)}/><image class="pose" data-p="excited" href="${DIR}excited.webp" ${at("excited", .32, 117)}/>
    </g></g></g></g>
    <path class="foam" d="M16 112A34 5.5 0 0 0 84 112" opacity=".7"/>${crown}${drops}</svg><span class="tag">Ask MAIA</span>`;
  host.appendChild(say); host.appendChild(M);

  // it writes what it says (owner 2026-12-05: "the writing animation like it says it"): each line typed in with a caret; the rest of the line waits
  // invisible in place, so the card keeps its size and nothing jumps; the examples come in after the words. A click on the card shows it all at once.
  const TY = [...say.querySelectorAll("[data-ty]")].map((el) => { const full = el.textContent, a = document.createElement("span"), b = document.createElement("span");
    a.className = "ty"; b.className = "rest"; el.textContent = ""; el.append(a, b); el.setAttribute("aria-label", full); return { a, b, full }; });
  let typed = false, tyRun = 0;
  function showAll() { tyRun++; TY.forEach((t) => { t.a.textContent = t.full; t.b.textContent = ""; t.a.classList.remove("on"); }); say.classList.add("ready"); typed = true; }
  async function type() { const r = ++tyRun; say.classList.remove("ready"); TY.forEach((t) => { t.a.textContent = ""; t.b.textContent = t.full; });
    for (const t of TY) { t.a.classList.add("on");
      for (let i = 1; i <= t.full.length; i++) { if (r !== tyRun) return; t.a.textContent = t.full.slice(0, i); t.b.textContent = t.full.slice(i);
        const c = t.full[i - 1]; await sleep(/[.?:]/.test(c) && i < t.full.length ? 260 : c === "," ? 110 : 17); }
      t.a.classList.remove("on"); await sleep(140); }
    if (r !== tyRun) return; say.classList.add("ready"); typed = true; if (host.classList.contains("talk")) setPose("happy"); armFold(); }

  // poses change the app's way: dive under, change, come up (a splash for the big ones)
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let seq = 0; const live = (n) => n === seq;
  const setPose = (p) => M.querySelectorAll(".pose").forEach((x) => x.classList.toggle("on", x.dataset.p === p));
  const splash = () => { M.classList.remove("splash"); void M.getBoundingClientRect(); M.classList.add("splash"); };
  async function swap(p, n, wet = true) { M.classList.add("diving"); await sleep(210); if (!live(n)) return false; setPose(p); if (wet) splash(); M.classList.remove("diving"); await sleep(440); return live(n); }

  // its eyes follow the pointer while it rests (the app's idle irises move 4.5 x 3.3 sprite px inside the eye openings)
  const iris = M.querySelector(".iris"), mx = 4.5 * .52, my = 3.3 * .52;
  document.addEventListener("pointermove", (e) => { const r = M.getBoundingClientRect(); if (!r.width) return; const dx = e.clientX - (r.x + r.width * .5), dy = e.clientY - (r.y + r.height * .38), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 220);
    iris.setAttribute("transform", `translate(${(dx / d * mx * k).toFixed(2)} ${(dy / d * my * k).toFixed(2)})`); }, { passive: true });

  // catching the eye: out of the water waving, with its name, 2 s after the band comes into view; at 4 s it opens its card by itself
  // (owner 2026-12-05: "pop up by itself after 4 seconds"), only while the band is on screen, else as soon as it is again; once, never after a click
  let waves = 0, opened = false;
  async function wave() { if (opened) return; const n = ++seq; waves++;
    M.classList.add("calling"); if (!await swap("wave", n)) return; M.classList.add("waving"); await sleep(2000); M.classList.remove("waving");
    if (!live(n)) return; await swap("idle", n); M.classList.remove("calling"); if (waves < 2) setTimeout(() => { if (!opened) wave(); }, 12000); }
  let inView = false, seen = false, due = false;
  const auto = () => { if (opened) return; if (inView) { byAuto = true; open(); } else due = true; };
  // o.fold (ms, the Seakeeping screen: its card would cover the chips): opened by itself, it folds back that long after it has finished
  // writing, unless the pointer is on it; and a press anywhere else on the screen closes it. Opened by a click, it stays until closed.
  let byAuto = false, foldT = 0;
  function armFold() { clearTimeout(foldT); if (!o.fold || !byAuto) return; foldT = setTimeout(() => { if (say.matches(":hover")) return armFold(); byAuto = false; if (host.classList.contains("talk")) close(); }, o.fold); }
  if (o.fold) host.addEventListener("pointerdown", (e) => { if (host.classList.contains("talk") && !say.contains(e.target) && !M.contains(e.target)) { byAuto = false; close(); } }, true);
  const io = new IntersectionObserver((es) => { inView = es.some((x) => x.isIntersecting);
    if (inView && !seen) { seen = true; setTimeout(wave, 2000); setTimeout(auto, 4000); }
    if (inView && due) { due = false; auto(); } }, { rootMargin: "0px 0px -20% 0px" });
  io.observe(host);

  // introducing itself: the card opens out of its head at once (owner 2026-12-05: "directly shows the chat without waiting the animation"),
  // while the dolphin leaps with a splash and settles to talk
  async function open() { opened = true; const n = ++seq; M.classList.remove("waving", "calling", "hop"); M.setAttribute("aria-expanded", "true");
    host.classList.add("talk"); say.setAttribute("aria-hidden", "false"); if (!typed) type(); else say.classList.add("ready");
    if (!await swap("excited", n)) return; await sleep(380); if (!live(n)) return;
    M.classList.add("diving"); await sleep(200); if (!live(n)) return; setPose(typed ? "happy" : "talk"); M.classList.remove("diving"); }
  async function close() { const n = ++seq; if (!typed) showAll(); host.classList.remove("talk"); say.setAttribute("aria-hidden", "true"); M.setAttribute("aria-expanded", "false");
    await sleep(240); if (live(n)) await swap("idle", n, false); }
  M.addEventListener("click", () => { byAuto = false; clearTimeout(foldT); host.classList.contains("talk") ? close() : open(); });
  M.addEventListener("pointerenter", () => { if (!host.classList.contains("talk")) M.classList.add("hop"); });
  M.addEventListener("pointerleave", () => M.classList.remove("hop"));
  say.querySelector(".x").addEventListener("click", (e) => { e.stopPropagation(); close(); M.focus({ preventScroll: true }); });
  say.addEventListener("click", () => { byAuto = false; clearTimeout(foldT); if (!typed) { showAll(); setPose("happy"); } });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && host.classList.contains("talk")) { close(); M.focus({ preventScroll: true }); } });
};
