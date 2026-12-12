/* MAIA website: the visit counter (MAIA-MK-057, owner 2026-12-12: "I need to have statistics of who visited the website ... in MAIA").
   Sends what a visitor does on the page to MAIA's own counter (docs/website/stats, a Cloudflare Worker); the Dev Hub › Website page
   reads it once a day or when asked. The counter's address is this script tag's data-stats (build.cjs STATS_URL).

   No cookies, nothing written to the browser (no storage of any kind), no text the visitor types is ever read. privacy.html says
   what is sent: change it when this changes. Nothing is sent:
   - from a page opened on a PC (file://, localhost) or by automation (navigator.webdriver);
   - when the browser asks not to be tracked (Do Not Track, Global Privacy Control).
   What is sent, one small batch every few seconds and when the page is left:
   - view: the page, where the visitor came from (the other site's address without its query, or campaign:<utm_source>), language
     (owner 2026-12-12: no screen size or time zone read from the device; the counter takes the time zone from the address);
   - band: each band of the page that came into view (its section id), once;
   - click: each button or link pressed, as "<band> · <its label>" (and the other site for a link that leaves), once per label;
   - point: a legend chip pointed at for a moment on a live screen (Stability's colours), once per label;
   - event: things the page reports itself (site.js: "contact sent"), through document.dispatchEvent(new CustomEvent("maia-stat", {detail}));
   - leave: seconds the page was in front, how far down it was scrolled (%), seconds of the film watched. */
(() => {
  const me = document.currentScript, url = me && me.dataset.stats, nav = navigator, loc = location;
  const local = loc.protocol === "file:" || /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|0\.0\.0\.0)$/.test(loc.hostname) || loc.hostname.endsWith(".local");
  if (!url || local || nav.webdriver || nav.doNotTrack === "1" || window.doNotTrack === "1" || nav.globalPrivacyControl === true) return;

  const pv = (Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-6)).replace(/[^a-z0-9]/g, "");
  const page = (loc.pathname.replace(/index\.html$/, "") || "/").slice(0, 120);
  const q = [], seen = new Set(); let n = 0, timer = 0, leaves = 0;
  const send = () => {
    clearTimeout(timer); timer = 0;
    while (q.length) {
      const body = JSON.stringify({ pv, page, items: q.splice(0, 40) });
      let ok = false; try { ok = nav.sendBeacon && nav.sendBeacon(url, new Blob([body], { type: "text/plain" })); } catch (e) { ok = false; }
      if (!ok) try { fetch(url, { method: "POST", body, keepalive: true, mode: "no-cors", headers: { "Content-Type": "text/plain" } }).catch(() => {}); } catch (e) { /* offline */ }
    }
  };
  const add = (o, once) => {
    if (n >= 120) return;
    if (once) { if (seen.has(once)) return; seen.add(once); }
    n++; q.push(o); if (!timer) timer = setTimeout(send, 4000);
  };

  // ---- the page view, sent at once (a visitor who leaves after two seconds still counts)
  const utm = new URLSearchParams(loc.search).get("utm_source");
  let ref = ""; try { const r = new URL(document.referrer); if (r.host !== loc.host) ref = r.origin + r.pathname; } catch (e) { /* typed or bookmarked */ }
  add({ k: "view", ref: utm ? "campaign:" + utm.slice(0, 40) : ref, lang: (nav.language || "").slice(0, 16) });
  send();

  // ---- bands that came into view (their top past 60 % of the screen)
  const bandOf = (el) => { const s = el.closest("section[id]"); return s ? s.id : el.closest(".hero") ? "film" : el.closest("header, .top") ? "menu" : el.closest("footer") ? "footer"
    : el.closest("dialog[id]") ? el.closest("dialog[id]").id : "page"; };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { add({ k: "band", what: e.target.id }, "b:" + e.target.id); io.unobserve(e.target); } },
      { rootMargin: "0px 0px -40% 0px" });
    for (const s of document.querySelectorAll("section[id]")) io.observe(s);
  }

  // ---- buttons and links pressed (their label, never anything typed)
  const label = (el) => (el.getAttribute("aria-label") || el.getAttribute("title") || el.dataset.id || el.dataset.sec || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60);
  document.addEventListener("click", (e) => {
    const el = e.target && e.target.closest && e.target.closest("a, button, summary, [role=button]"); if (!el) return;
    let what = bandOf(el) + " · " + (label(el) || el.tagName.toLowerCase());
    const a = el.closest("a[href]"); if (a && a.host && a.host !== loc.host) what += " → " + a.host;
    add({ k: "click", what: what.slice(0, 120) }, "c:" + what);
  }, true);
  // a live screen's legend chip pointed at for a moment (Stability's colours flash on hover)
  let ptT = 0;
  document.addEventListener("pointerover", (e) => {
    const el = e.target && e.target.closest && e.target.closest("[id$='-live'] .hits button"); clearTimeout(ptT); if (!el || e.pointerType === "touch") return;
    ptT = setTimeout(() => { const what = (bandOf(el) + " · pointed: " + label(el)).slice(0, 120); add({ k: "click", what }, "p:" + what); }, 700);
  });
  // what the page reports itself (site.js: a message sent)
  document.addEventListener("maia-stat", (e) => { const what = String(e.detail || "").slice(0, 120); if (what) add({ k: "event", what }, "e:" + what); });

  // ---- time in front, how far down, film watched; sent when the page goes to the back or is left
  let on = 0, since = document.visibilityState === "visible" ? performance.now() : 0, deep = 0, film = 0, last = null, filmSeen = false;
  const scrolled = () => { const d = document.documentElement, h = d.scrollHeight - innerHeight; deep = Math.max(deep, h > 0 ? Math.round(Math.min(1, scrollY / h) * 100) : 100); };
  addEventListener("scroll", scrolled, { passive: true }); scrolled();
  const fv = document.getElementById("film");
  if (fv) {
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { filmSeen = es[es.length - 1].intersectionRatio >= 0.5; }, { threshold: [0, 0.5, 1] }).observe(fv);
    fv.addEventListener("timeupdate", () => { const t = fv.currentTime; if (last != null && filmSeen && document.visibilityState === "visible" && t > last && t - last < 2) film += t - last; last = t; });
  }
  const leave = () => {
    if (since) { on += performance.now() - since; since = 0; }
    if (leaves++ < 20) q.push({ k: "leave", secs: Math.round(on / 1000), scroll: deep, film: Math.round(film) });
    send();
  };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") leave(); else since = performance.now(); });
  addEventListener("pagehide", () => { if (document.visibilityState !== "hidden") leave(); });
})();
