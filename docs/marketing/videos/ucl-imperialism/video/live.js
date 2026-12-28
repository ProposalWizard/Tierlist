// LIVE 2D (Harry, 17 Dec 2026: "why is it stills + zooms"): every 2D screen is a real animation, drawn frame by
// frame at 30 fps. A segment is built once (window.drawOne with scr "live"); its moving parts are Web Animations,
// all paused, so liveAt(t) seeks every one of them to the same time. Nothing depends on the clock: the same t is
// always the same frame. TICKS are per-frame jobs the animations cannot do (a score counting up).
// Explaining happens ON the map (Pazjor's way): a lower-third caption pill, never a full-screen text card.
let TICKS = [];
const EOC = "cubic-bezier(.215,.61,.355,1)", EIO = "cubic-bezier(.645,.045,.355,1)", BACK = "cubic-bezier(.34,1.56,.64,1)";
const ani = (el, kf, o) => { const a = el.animate(kf, { fill: "both", easing: EOC, ...o }); a.pause(); a.currentTime = 0; return a; };
// a move the eye cannot follow frame by frame (a slow push, the sea): calmAt() leaves these out
const slow = a => { a.slow = true; return a; };
// The second from which only slow drifts are left on this screen: from there the renderer takes fewer pictures (animatic.mjs).
// A job in TICKS says when it is done with .until; without one it counts as quick to the end.
window.calmAt = () => { let t = 0; for (const a of document.getAnimations()) if (!a.slow) t = Math.max(t, a.effect.getComputedTiming().endTime / 1000); for (const f of TICKS) t = Math.max(t, f.until ?? Infinity); return Number.isFinite(t) ? t : 1e6; };
window.liveAt = t => { const ms = t * 1000; for (const a of document.getAnimations()) a.currentTime = ms; for (const f of TICKS) f(t); };

// ---------------------------------------------------------------- shared parts
function seaMove(root) {   // the sea is alive: waves drift, foam rings run, the surf on the coast creeps, glints twinkle
  root.querySelectorAll(".sea-w").forEach((g, i) => ani(g, [{ transform: "translate(0px,0px)" }, { transform: `translate(${i % 2 ? -46 : 46}px,-18px)` }], { duration: 2600, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
  root.querySelectorAll(".sea-f path").forEach((p, i) => ani(p, [{ strokeDashoffset: "0px" }, { strokeDashoffset: `${i % 2 ? 240 : -240}px` }], { duration: 2600, iterations: Infinity, easing: "linear" }));
  root.querySelectorAll(".sea-c").forEach(p => ani(p, [{ strokeDashoffset: "0px" }, { strokeDashoffset: "-192px" }], { duration: 4000, iterations: Infinity, easing: "linear" }));
  root.querySelectorAll(".sea-g").forEach(g => ani(g, [{ opacity: 0.35 }, { opacity: 1 }], { duration: 700, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
}
let CUR_DUR = 0, FLATN = 0;
// the PL war's two counts (style/ucl.js countBox): from[i] becomes to[i] at `at` seconds with a small pop, red when a side goes out, green when one comes back
function countTo(stage, from, to, at) {
  const box = stage.querySelector('[data-hud="count"]'); if (!box) return;
  [...box.querySelectorAll(".era")].forEach((el, i) => { const n = el.querySelector(".n"); n.textContent = from[i]; if (from[i] === to[i]) return;
    const hit = to[i] < from[i] ? "#ff5b74" : "#4dff9a"; el.style.opacity = 1;
    TICKS.push(Object.assign(t => { const v = String(t < at ? from[i] : to[i]); if (n.textContent !== v) n.textContent = v; }, { until: at + 0.1 }));
    ani(n, [{ transform: "scale(1)", color: "#ffffff" }, { transform: "scale(1.38)", color: hit, offset: 0.25 }, { transform: "scale(1.2)", color: hit, offset: 0.6 }, { transform: "scale(1)", color: "#ffffff" }], { duration: 620, delay: (at - 0.04) * 1000, easing: "ease-out" }); });
}
// the island in a camera: cam holds the map (it can push in and pull back), the HUD sits on top and never zooms
function mapCam(stage, m, o = {}) {
  useScene(m); if (o.flood) S.flood = o.flood;
  const rig = html(stage, `<div class="fill" style="transform-origin:960px 540px"></div>`);   // a slow constant drift (1.5% a second) under every push: the map is never a dead still
  o.dur ??= CUR_DUR; if (o.dur) slow(ani(rig, [{ transform: "scale(1)" }, { transform: `scale(${(1 + Math.min(0.015 * o.dur, 0.07)).toFixed(4)})` }], { duration: o.dur * 1000, easing: "linear" }));
  const cam = html(rig, `<div class="fill" style="transform-origin:960px 540px"></div>`);
  boardU(cam, "B2", { water: 1 }); S.flood = null;
  const hud = [...cam.children].filter(el => el.dataset.hud);
  hud.forEach(el => stage.appendChild(el));   // (the HUD never zooms)
  if (o.noArrow !== false) [...cam.querySelectorAll("svg")].filter(s => s.querySelector("#arS")).forEach(s => s.remove());
  if (o.hud === false) hud.forEach(el => el.remove());
  else if (o.hud === "game") hud.filter(el => !(el.dataset.hud === "game" || (el.dataset.hud === "count" && hasEras()))).forEach(el => el.remove());   // PAST n · PRESENT n stays in every map shot
  seaMove(cam); bakeable(cam);
  return { cam, hud, pos: id => S.cells[id]?._scr };
}
// a push from the whole island into (x, y) and back out: z at the peak, in by a, out from b (shares of dur)
function push(cam, dur, x, y, z = 1.35, a = 0.35, b = 0.8) {
  const cl = (v, m) => Math.max(-m, Math.min(m, v)); z = Math.min(z, 1.45) / 1.07;   // never pull past the edge of the sea picture
  const T = k => `translate(${cl(-(x - 960) * (k - 1) * 1.6, 960 * (k - 1)).toFixed(1)}px,${cl(-(y - 540) * (k - 1) * 1.6, 540 * (k - 1)).toFixed(1)}px) scale(${k})`;   // zooms toward (x, y) and pulls it a little toward the middle
  ani(cam, [{ transform: T(1), offset: 0 }, { transform: T(z), offset: a, easing: "linear" }, { transform: T(z * 1.07), offset: b, easing: EIO }, { transform: T(1), offset: 1 }], { duration: dur * 1000, easing: EIO });
}
const drift = (cam, dur, dx = 30, z = 1.04) => { const a = ani(cam, [{ transform: "translate(0px,0px) scale(1)" }, { transform: `translate(${dx}px,-10px) scale(${z})` }], { duration: dur * 1000, easing: "ease-in-out" }); return Math.abs(dx) / dur > 20 ? a : slow(a); };
// a tour (the cold open): from the whole island in to each point in turn at z, then back out; the camera never stops
function tour(cam, dur, pts, z = 1.3) {
  const cl = (v, m) => Math.max(-m, Math.min(m, v)), T = (x, y, k) => `translate(${cl(-(x - 960) * (k - 1) * 1.6, 960 * (k - 1)).toFixed(1)}px,${cl(-(y - 540) * (k - 1) * 1.6, 540 * (k - 1)).toFixed(1)}px) scale(${k})`;
  const n = pts.length, kf = [{ transform: T(960, 540, 1), offset: 0 }];
  pts.forEach(([x, y], i) => kf.push({ transform: T(x, y, z), offset: (i + 0.5) / (n + 0.5) }));
  kf.push({ transform: T(960, 540, 1), offset: 1 });
  ani(cam, kf, { duration: dur * 1000, easing: "linear" });
}
function pill(stage, head, body, at = 0.15) {   // the lower-third caption: the map stays, the words come to it
  const tall = head && head.length > 16;   // a long head (the title) sits above its line, not beside it
  const el = html(stage, `<div class="abs" style="left:300px;top:${tall ? 800 : 850}px;width:1000px;display:flex;justify-content:center"><div style="${glassU};position:relative;padding:16px 34px 20px;border-radius:40px;display:flex;${tall ? "flex-direction:column;gap:10px" : "gap:22px"};align-items:center;max-width:1000px;overflow:hidden">
    ${head ? `<span style="font-weight:900;font-size:34px;letter-spacing:4px;color:${UC.deep};background:#ffd84a;padding:2px 18px;border-radius:24px;white-space:nowrap">${head}</span>` : ""}<span class="pb" style="text-wrap:balance;${tall ? "text-align:center;" : ""}font-weight:800;font-size:${(body || "").length > 60 ? 30 : 36}px;line-height:1.15">${body || ""}</span>${prismLine(4)}</div></div>`);
  { const b = el.querySelector(".pb"), r = document.createRange(); r.selectNodeContents(b); const w = Math.max(0, ...[...r.getClientRects()].map(q => q.right)) - b.getBoundingClientRect().left; if (!tall && w > 0) b.style.width = Math.ceil(w) + 2 + "px"; }   // even lines (no single word left over), and the pill closes round them
  ani(el, [{ opacity: 0, transform: "translateY(60px)" }, { opacity: 1, transform: "translateY(0px)" }], { duration: 380, delay: at * 1000, easing: BACK });
  return el;
}
const pop = (el, at, dur = 380, from = 0.2) => ani(el, [{ opacity: 0, transform: `scale(${from})` }, { opacity: 1, transform: "scale(1)" }], { duration: dur, delay: at * 1000, easing: BACK });
const slideIn = (el, at, dx = 0, dy = 80, dur = 420) => ani(el, [{ opacity: 0, transform: `translate(${dx}px,${dy}px)` }, { opacity: 1, transform: "translate(0px,0px)" }], { duration: dur, delay: at * 1000 });
function badgeAt(stage, id, p, sz, extra = "") {
  return html(stage, `<div class="abs" style="left:${p.x - sz / 2}px;top:${p.y - sz / 2}px;width:${sz}px;height:${sz}px;display:flex;align-items:center;justify-content:center;${extra}"><img src="${badge(id)}" style="max-width:100%;max-height:100%;filter:drop-shadow(3px 0 0 #fff) drop-shadow(-3px 0 0 #fff) drop-shadow(0 3px 0 #fff) drop-shadow(0 -3px 0 #fff) drop-shadow(0 12px 10px rgba(0,0,20,.6))"></div>`);
}
function bfs(start, set) {   // order the captured lands border by border, out from the attacker's land
  const adj = BASE.adj || S.adj || {}, depth = {}, q = [];
  for (const l of set) if ((adj[start] || []).includes(l)) { depth[l] = 1; q.push(l); }
  if (!q.length && set.length) { depth[set[0]] = 1; q.push(set[0]); }
  while (q.length) { const l = q.shift(); for (const n of adj[l] || []) if (set.includes(n) && depth[n] == null) { depth[n] = depth[l] + 1; q.push(n); } }
  for (const l of set) if (depth[l] == null) depth[l] = 1 + Math.max(0, ...Object.values(depth));
  return depth;
}

// ---------------------------------------------------------------- the bake (speed)
// The island is ~45 stacked 3D layers with blurs: drawing it fresh each frame costs ~1.7 s. It never changes inside a
// segment (only its colours, during a capture), so the renderer photographs it once per state at 1.5x and the frames
// move flat pictures instead. What still moves live: the waves, foam, glints and surf (one layer), badges, arrows, HUD.
//   A  = the sea floor (gradient, shallows, the island's shadow and glow, the coast lines)
//   B0 = the island as it starts; Bk = the island once the lands at border depth <= k have the winner's colour
let BAKE = null;
//   W  = the little waves (moved as one picture), G = the glints (pulsed as one picture), C = the badges that do not move
// Only the foam rings and the surf on the coast stay live SVG (their dashes crawl).
const BK = ["bk-x", "bk-up", "bk-bg", "bk-sea", "bk-w", "bk-g", "bk-fc", "bk-isl", "bk-c"];
const bakeCss = () => { if (document.getElementById("bkcss")) return; const st = document.createElement("style"); st.id = "bkcss";
  const show = (step, sel) => `html[data-bake="${step}"] ${sel}{visibility:visible!important}`;
  st.textContent = `html[data-bake],html[data-bake] body,html[data-bake] .bk-up{background:transparent!important}html[data-bake] .bk-up,html[data-bake] .bk-up *{visibility:hidden}html[data-bake] :is(mask,clipPath,defs),html[data-bake] :is(mask,clipPath,defs) *{visibility:visible!important}`
    + show("A", ".bk-bg") + show("A", ".bk-bg *") + show("A", ".bk-sea") + show("A", ".bk-sea *") + `html[data-bake="A"] .bk-sea :is(.bk-w,.bk-fc),html[data-bake="A"] .bk-sea :is(.bk-w,.bk-fc) *{visibility:hidden!important}`
    + show("W", ".bk-w") + show("W", ".bk-w *") + show("G", ".bk-g") + show("G", ".bk-g *") + show("C", ".bk-c") + show("C", ".bk-c *") + show("F0", ".bk-fc") + show("F0", ".bk-fc *") + show("F1", ".bk-fc") + show("F1", ".bk-fc *")
    + `html[data-bake^="B"] .bk-isl,html[data-bake^="B"] .bk-isl *{visibility:visible!important}`;
  document.head.appendChild(st); };
function bakeable(cam, o = {}) {
  const persp = [...cam.children].find(el => /perspective:/.test(el.getAttribute("style") || "")); if (!persp) return;
  BAKE = { cam, persp, bg: cam.firstElementChild, flood: o.flood || [], onB: o.onB };
}
// Each picture has a name made from what is in it: the same island in the next screen (wheel, arrow, steal) or the same
// stadium behind the next card is not photographed again. PICS holds them in the page (the sea for good, the last 8 others).
const PICS = new Map(), KEEP = 8, SEAS = ["A", "W", "F0", "F1"];
const nameOf = t => { let a = 0x811c9dc5, b = 0x1000193 ^ t.length; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519); } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + t.length; };
window.bakeCount = () => { const B = BAKE; if (!B) return 0; if (B.flat) return (B.steps = ["F"]).length;
  B.steps = ["A", "W", "C", "F0", "F1", "B0", ...B.flood.map((_, i) => "B" + (i + 1))]; return B.steps.length; };
// after bakePrep(0) has marked the parts: the name of every picture this screen needs, and whether the page has it already
window.bakeNames = () => { const B = BAKE, own = (B.still || []).map(el => el.outerHTML).join(""), dyn = B.still?.some(el => el.tagName === "CANVAS" || el.querySelector("canvas"));
  const isl = B.flat ? "" : B.persp.getAttribute("style") + B.persp.firstElementChild.getAttribute("style") + B.layers.filter(el => el !== B.sea).map(el => el.outerHTML).join("");
  B.names = B.steps.map(st => SEAS.includes(st) ? st : dyn && (B.flat || st === "C") ? st + "?" + Math.random() : st[0] === "B" ? "B" + nameOf(isl + JSON.stringify(B.flood.slice(0, +st.slice(1)))) : (B.flat ? "F" : "C") + nameOf(own));
  return B.steps.map((st, i) => ({ step: st, name: B.names[i], have: PICS.has(B.names[i]) })); };
window.bakeStore = async (name, url) => { const im = new Image(); im.src = url; await im.decode(); PICS.set(name, { url, bm: await createImageBitmap(im) }); };
window.bakePrep = i => { const B = BAKE, step = B.steps[i]; bakeCss();
  if (B.flat) { const stage = B.cam.parentElement; for (let e = stage; e && e !== document.body; e = e.parentElement) e.classList.add("bk-up");
    // only the backdrop goes in the picture: it moves on its own (B.move), so still content (the line-up pitch) stays live with the words
    B.still = [...B.cam.children].filter(el => (!B.move || el.classList.contains("fill")) && !el.getAnimations({ subtree: true }).length && !el.querySelector(".lv") && !el.classList.contains("lv"));
    B.still.forEach(el => el.classList.add("bk-c")); document.documentElement.dataset.bake = "C"; document.documentElement.classList.remove("unseen");
    return step; }
  if (i === 0) { const stage = B.cam.parentElement; stage.classList.add("bk-up");
    B.held = B.cam.getAnimations().map(a => [a, a.effect]); B.held.forEach(([a]) => { a.effect = null; });   // the pictures are taken with the camera at rest (a screen that opens zoomed in was zoomed twice)
    for (let e = stage.parentElement; e && e !== document.body; e = e.parentElement) e.classList.add("bk-up");
    B.bg.classList.add("bk-bg");
    const plane = B.persp.firstElementChild; B.layers = [...plane.children].filter(el => el.tagName === "svg");
    B.sea = B.layers.find(el => /translateZ\(-4px\)/.test(el.getAttribute("style")));
    B.layers.forEach(el => el !== B.sea && el.classList.add("bk-isl")); B.sea?.classList.add("bk-sea");
    B.sea?.querySelectorAll(".sea-w").forEach(el => el.classList.add("bk-w")); B.sea?.querySelectorAll(".sea-g").forEach(el => el.classList.add("bk-g"));
    B.sea?.querySelectorAll(".sea-f,.sea-c").forEach(el => el.classList.add("bk-fc"));
    // badges (and their posts) that nothing animates go into picture C
    B.over = [...B.cam.children].find(el => el !== B.persp && el !== B.bg && el.querySelector("[data-l]"));
    B.still = B.over ? [...B.over.children].filter(el => !el.getAnimations({ subtree: true }).length) : [];
    B.still.forEach(el => el.classList.add("bk-c")); }
  if (step[0] === "F") B.sea?.querySelectorAll(".bk-fc, .bk-fc *").forEach(el => el.getAnimations().forEach(a => { a.currentTime = step === "F1" ? a.effect.getTiming().duration / 2 : 0; }));   // the foam and surf at two phases of their dash crawl
  if (step[0] === "B") { const k = +step.slice(1); B.flood.slice(0, k).flat().forEach(l => B.persp.querySelectorAll(`path[data-l="${l}"][data-to]`).forEach(p => { p.setAttribute("fill", p.dataset.to); p.setAttribute("stroke", p.dataset.to); })); }
  document.documentElement.dataset.bake = step; document.documentElement.classList.remove("unseen");
  return step;   // (no wait: the picture that is taken next draws the page as it is then)
};
// The baked pictures are 2688 px wide and move under the camera in every frame. Left to the browser they cost 0.7 s of processor
// time a frame (measured 25 Dec 2026); one canvas that draws the same pictures in the same places costs a fraction of it. The
// pictures stay in the page, hidden, because their animations are what moves them: each frame reads where they are now.
async function onCanvas(imgs, stage) {
  const plain = async () => { imgs.forEach(i => (i.src = i.pic.url)); await Promise.all(imgs.map(i => i.decode())); };
  if (window.NO_CANVAS) return plain();
  const inked = el => { if (/^(svg|img|canvas)$/i.test(el.tagName)) return true; const c = getComputedStyle(el); return c.backgroundImage !== "none" || !/^(transparent|rgba\(\d+, \d+, \d+, 0\))$/.test(c.backgroundColor) || c.boxShadow !== "none" || parseFloat(c.borderTopWidth) > 0 || [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); };
  const all = [...stage.querySelectorAll("*")], at = imgs.map(i => all.indexOf(i)), set = new Set(imgs);
  // only the pictures at the bottom, with nothing drawn between them (a picture above something live stays with the browser)
  let n = 1; while (n < imgs.length && at[n] > at[n - 1] && !all.slice(at[n - 1] + 1, at[n]).some(el => !set.has(el) && inked(el))) n++;
  const use = imgs.slice(0, n), up = el => { const c = []; for (let e = el.parentElement; e && e !== stage; e = e.parentElement) c.push(e); return c; }, chains = use.map(up);
  const root0 = chains[0].at(-1), first = all.indexOf(root0);   // nor anything under them that they would now stand behind
  if (n < imgs.length || chains.some(c => !c.length || c.some(e => getComputedStyle(e).filter !== "none" || e.offsetLeft || e.offsetTop || inked(e))) || all.slice(first, at[0]).some(inked)) { window.PLAIN = (window.PLAIN || 0) + 1; return plain(); }
  const root = root0, k = window.OUTK || 1, cv = document.createElement("canvas"); cv.width = 1920 * k; cv.height = 1080 * k; cv.className = "abs"; cv.style.cssText = "left:0;top:0;width:1920px;height:1080px";
  const g = cv.getContext("2d", { willReadFrequently: true }), bm = use.map(i => i.pic.bm);
  use.forEach(i => (i.style.visibility = "hidden")); root.before(cv);
  const about = el => { const c = getComputedStyle(el), m = new DOMMatrix(c.transform === "none" ? "" : c.transform), [x, y] = c.transformOrigin.split(" ").map(parseFloat); return { m: new DOMMatrix().translate(x, y).multiply(m).translate(-x, -y), o: +c.opacity }; };
  TICKS.push(Object.assign(() => { const seen = new Map(), of = el => seen.get(el) || (seen.set(el, about(el)), seen.get(el)); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, 1920, 1080);
    use.forEach((im, i) => { let { m, o } = about(im); for (const e of chains[i]) m = of(e).m.multiply(m); if (!o) return; g.globalAlpha = o; g.setTransform(new DOMMatrix().scale(k).multiply(m)); g.drawImage(bm[i], 0, 0, 1920, 1080); });
    cv.style.opacity = chains[0].reduce((a, e) => a * of(e).o, 1); }, { until: 0 }));
}
window.bakeApply = () => { const B = BAKE, urls = B.names; delete document.documentElement.dataset.bake;
  for (const k of [...PICS.keys()]) { if (PICS.size - SEAS.length <= KEEP) break; if (!SEAS.includes(k) && !urls.includes(k)) { PICS.get(k).bm.close(); PICS.delete(k); } }
  for (const k of urls) if (!SEAS.includes(k)) { const v = PICS.get(k); PICS.delete(k); PICS.set(k, v); }   // used now = the last to go
  const img = u => { const el = document.createElement("img"); el.pic = PICS.get(u); el.className = "abs"; el.style.cssText = "left:0;top:0;width:1920px;height:1080px"; return el; };
  if (B.flat) { const f = img(urls[0]); B.cam.prepend(f); B.still.forEach(el => el.remove()); if (B.move) { f.style.transformOrigin = "960px 540px"; slow(ani(f, B.move, { duration: B.dur * 1000, easing: "linear" })); }
    document.querySelectorAll(BK.map(k => "." + k).join(",")).forEach(el => el.classList.remove(...BK)); BAKE = null; return onCanvas([f], document.getElementById("stage")); }
  const [uA, uW, uC, uF0, uF1, ...uB] = urls;
  const a = img(uA), w = img(uW), c = img(uC), f0 = img(uF0), f1 = img(uF1); B.cam.replaceChild(a, B.bg); a.after(w); w.after(f0); f0.after(f1);
  slow(ani(f1, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));   // the foam shimmers between two phases of its crawl (pictures: speed)
  slow(ani(w, [{ transform: "translate(-30px,8px)" }, { transform: "translate(40px,-14px)" }], { duration: 1900, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
  B.layers.forEach(el => el !== B.sea && el.remove());
  if (B.sea) { B.sea.getAnimations({ subtree: true }).forEach(x => x.cancel()); B.sea.remove(); }   // the whole sea is pictures now: A, W, G, F0, F1
  const bs = uB.map(img); let at = B.persp; for (const b of bs) { at.after(b); at = b; }
  if (B.over) { B.still.forEach(el => el.remove()); B.over.prepend(c); }
  document.querySelectorAll(BK.map(k => "." + k).join(",")).forEach(el => el.classList.remove(...BK));
  B.held?.forEach(([a, e]) => { a.effect = e; a.pause(); a.currentTime = 0; });
  B.onB?.(bs); BAKE = null;
  return onCanvas([a, w, f0, f1, ...bs, c], document.getElementById("stage"));
};

// ---------------------------------------------------------------- the screens
const LIVE = {};
// the opening: the whole island, the sea moving, big clubs lighting up in pairs
LIVE.cold = (stage, d) => {
  const { cam, pos } = mapCam(stage, d.snap, { hud: false });
  const per = d.dur / d.pairs.length;
  // stronger than a drift (compare v3: the cold open was 95% near-static): the camera tours each pair as it lights up
  const mids = d.pairs.map(pr => pr.map(pos).filter(Boolean)).filter(ps => ps.length).map(ps => [ps.reduce((a, p) => a + p.x, 0) / ps.length, ps.reduce((a, p) => a + p.y, 0) / ps.length]);
  if (mids.length) tour(cam, d.dur, mids, 1.32); else drift(cam, d.dur, -140, 1.14);
  d.pairs.forEach(([a, b], i) => [a, b].forEach((id, j) => { const p = pos(id); if (!p) return;
    const ring = html(cam, `<div class="abs" style="left:${p.x - 90}px;top:${p.y - 90}px;width:180px;height:180px;border-radius:50%;border:8px solid ${j ? UC.cyan : "#ffd84a"};box-shadow:0 0 40px ${j ? UC.cyan : "#ffd84a"}"></div>`);
    ani(ring, [{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: "scale(1)", offset: 0.25 }, { opacity: 0.9, transform: "scale(1.08)", offset: 0.75 }, { opacity: 0, transform: "scale(1.5)" }], { duration: per * 1000, delay: (i * per + j * 0.12) * 1000 });
    const b0 = cam.querySelector(`div[data-l="${id}"]`); if (b0) ani(b0, [{ transform: "scale(1)" }, { transform: "scale(1.45) translateY(-14px)", offset: 0.3 }, { transform: "scale(1.45) translateY(-14px)", offset: 0.7 }, { transform: "scale(1)" }], { duration: per * 1000, delay: (i * per + j * 0.12) * 1000, easing: BACK }); }));
};
// ---- THE OPENING (24 Dec 2026): four spoken lines, then the wheel. Everything on frame 0 is a finished picture: nothing
// in it fades up from empty. The players are 3D cut-outs (stars.mjs), 36 frames at 15 a second, played there and back.
const GOLD = "#ffd84a";
function man(el, m, x, y, h, z = 1) {   // x = his middle, y = the top of his picture, h = the picture's height
  const w = h * 0.56, box = html(el, `<div class="abs" style="left:${x - w / 2}px;top:${y}px;width:${w}px;height:${h}px;z-index:${z}"></div>`);
  const fr = Array.from({ length: 36 }, (_, i) => { const im = document.createElement("img"); im.src = `${A.stars}/${m.dir}/f${String(i).padStart(2, "0")}.webp`; im.style.cssText = `position:absolute;left:0;top:0;width:100%;height:100%;display:${i ? "none" : "block"}`; box.appendChild(im); return im; });
  let on = 0; TICKS.push(t => { const k = Math.floor(t * 15) % 70, i = k < 36 ? k : 70 - k; if (i !== on) { fr[on].style.display = "none"; fr[i].style.display = "block"; on = i; } });
  return box;
}
const eraOf = id => { const m = /(PAST|PRESENT)$/.exec(NM(id)); return m ? m[1] : null; };
function plate(el, m, x, y, w, col) {   // crest, his name, his side
  const n = m.label || surn(m.name);
  return html(el, `<div class="abs" style="left:${x - w / 2}px;top:${y}px;width:${w}px;height:132px;${glassU};background:#16247c;z-index:5;border-radius:16px;border-bottom:8px solid ${col};display:flex;align-items:center;justify-content:center;gap:20px;padding:0 20px;white-space:nowrap">${bdg(m.id, 96)}<div><div style="font-weight:900;font-size:${n.length > 9 ? 44 : 54}px;line-height:1">${n}</div><div style="font-weight:800;font-size:29px;letter-spacing:2px;color:#fff;margin-top:8px">${asIs(NM(m.id))}</div></div></div>`);
}
// the camera, by hand: [share of the time, x, y, zoom], (x, y) in the middle of the frame as far as the sea picture goes
function camPath(cam, dur, pts, easing = EIO) {
  const cl = (v, m) => Math.max(-m, Math.min(m, v));
  ani(cam, pts.map(([o, x, y, k]) => ({ offset: o, easing, transform: `translate(${cl(-(x - 960) * k, 960 * (k - 1)).toFixed(1)}px,${cl(-(y - 540) * k, 540 * (k - 1)).toFixed(1)}px) scale(${k})` })), { duration: dur * 1000, easing: "linear" });
}
const midOf = (pos, a, b) => { const p = pos(a), q = pos(b); return [(p.x + q.x) / 2, (p.y + q.y) / 2]; };
function lightUp(cam, pos, id, col, at, len) {   // a ring and a jump on one club's land
  const p = pos(id); if (!p) return;
  const r = html(cam, `<div class="abs" style="left:${p.x - 80}px;top:${p.y - 80}px;width:160px;height:160px;border-radius:50%;border:8px solid ${col};box-shadow:0 0 36px ${col}"></div>`);
  ani(r, [{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: "scale(1)", offset: 0.15 }, { opacity: 1, transform: "scale(1.12)", offset: 0.5 }, { opacity: 1, transform: "scale(1)", offset: 0.85 }, { opacity: 0, transform: "scale(1.4)" }], { duration: len * 1000, delay: at * 1000 });
  const b = cam.querySelector(`div[data-l="${id}"]`); if (b) ani(b, [{ transform: "scale(1)" }, { transform: "scale(1.3) translateY(-8px)", offset: 0.15 }, { transform: "scale(1.2) translateY(-4px)", offset: 0.85 }, { transform: "scale(1)" }], { duration: len * 1000, delay: at * 1000 });
}
// one group comes in from its side of the frame, keeps creeping toward the middle, and leaves the same way
function enter(el, side, at, out, total, on0) {
  const s = side ? 1 : -1, len = out - at, T = x => `translateX(${x}px)`, a = 0.32 / len, b = 1 - 0.24 / len, stay = out >= total - 0.01;
  const kf = on0 ? [{ transform: T(s * 34), offset: 0, easing: "linear" }] : [{ transform: T(s * 1100), offset: 0, easing: EOC }, { transform: T(s * 34), offset: a, easing: "linear" }];
  kf.push(...(stay ? [{ transform: T(s * -14), offset: 1 }] : [{ transform: T(s * -14), offset: b, easing: "cubic-bezier(.55,0,1,.45)" }, { transform: T(s * 1100), offset: 1 }]));
  ani(el, kf, { duration: len * 1000, delay: at * 1000, easing: "linear" });
}
const asIs = s => s[0] + "\u2060" + s.slice(1);   // these plates have room and slide out of frame: fitNames (lib.js) must not shrink them
const layerOf = stage => html(stage, `<div class="fill"></div>`);
LIVE.open = (stage, d) => {
  const T = d.dur;
  if (d.line === 2) {   // the wheel is already turning; what a win and a loss mean arrive on their words
    const { cam } = mapCam(stage, { ...d.snap, lit: "none" }, { hud: false }); drift(cam, T, -30, 1.05); LIVE.wheel(stage, { ...d, overMap: cam, noLand: true });
    const row = (y, head, body, col, at) => slideIn(html(stage, `<div class="abs" style="left:1180px;top:${y}px;width:670px;height:158px;${glassU};border-radius:18px;border-left:14px solid ${col};display:flex;flex-direction:column;justify-content:center;padding:0 34px"><div style="font-weight:900;font-size:64px;line-height:1;color:${col}">${head}</div><div style="font-weight:800;font-size:36px;margin-top:10px">${body}</div></div>`), at, 300, 0);
    row(110, "THE WHEEL", "picks who attacks", GOLD, 0.05); row(300, "WIN", "take their land, steal a player", "#4dff9a", T * 0.28); row(490, "LOSE", "and you're gone", "#ff6b7d", T * 0.76);
    return; }
  const snap = { ...d.snap }; if (d.line === 0 || (d.line === 1 && d.sides.length)) { const [a, b] = d.line ? [d.sides[0][0], d.sides[1][0]] : d.duels[0]; Object.assign(snap, { att: a.id, def: b.id, fromLand: a.id, targetLand: b.id }); }
  const { cam, pos } = mapCam(stage, snap, { hud: false });
  if (d.line === 3) {   // the title: the whole island, full colour
    camPath(cam, T, [[0, 960, 500, 1.35], [0.55, 960, 540, 1.02], [1, 960, 540, 1]]);
    html(stage, `<div class="fill" style="background:radial-gradient(ellipse 62% 46% at 50% 46%,rgba(3,10,58,.78),rgba(3,10,58,.35) 62%,rgba(3,10,58,0))"></div>`);
    d.title.forEach((w, i) => ani(html(stage, `<div class="abs" style="left:0;top:${230 + i * 210}px;width:1920px;text-align:center;font-family:U;font-weight:900;font-size:210px;line-height:1;letter-spacing:4px;color:${i ? GOLD : "#fff"};text-shadow:0 10px 0 rgba(3,8,44,.9),0 0 50px rgba(3,8,44,.8)">${w}</div>`), [{ opacity: 0, transform: "scale(1.7)" }, { opacity: 1, transform: "scale(1)" }], { duration: 240, delay: 40 + i * 240, easing: "cubic-bezier(.3,0,.5,1)" }));
    slideIn(html(stage, `<div class="abs" style="left:0;top:690px;width:1920px;text-align:center;font-family:U;font-weight:800;font-size:46px;letter-spacing:7px;color:#fff;text-shadow:0 4px 14px rgba(3,8,44,.95)">${d.sub}</div>`), 0.45, 0, 40, 260);
    return; }
  if (d.line === 0) {   // face to face, big, one pair after another
    const n = d.duels.length, end = d.pairs.length && d.count ? T * 0.5 : T, per = end / n, path = [];
    d.duels.forEach(([a, b], i) => { const [mx, my] = midOf(pos, a.id, b.id), lk = d.duelLook?.[i] || {}, [x, y] = [mx + (lk.at?.[0] || 0), my + (lk.at?.[1] || 0)], t0 = i * per, t1 = t0 + per; if (window.SHOWPOS) console.log("duel", Math.round(mx), Math.round(my), JSON.stringify(S.cells.map((c, q) => [NM(q), Math.round(pos(q).x - mx), Math.round(pos(q).y - my), Math.round(pos(q).r)]).filter(p => Math.hypot(p[1], p[2]) < 330)));
      path.push([t0 / T + (i ? 0.06 : 0), x, y, lk.zoom || 1.75], [t1 / T - 0.02, x, y, (lk.zoom || 1.75) + 0.2]);
      [a, b].forEach((m, j) => { const L = layerOf(stage), x0 = j ? 1430 + (lk.apart || 0) : 490 - (lk.apart || 0), col = eraOf(m.id) ? (j ? UC.cyan : GOLD) : j ? UC.cyan : GOLD; man(L, m, x0, -40, 1440); plate(L, m, x0, 870, 640, col); enter(L, j, i ? t0 - 0.2 : 0, t1, T, i === 0); });
      // the V stands on the map itself, on a plain piece of land or sea (opening duelLook: v = where, from the middle of the two badges, and its size): it can never slide onto a badge
      const [vx, vy, vs] = lk.v || [0, 0, 120], v = html(cam, `<div class="abs" style="left:${mx + vx - 100}px;top:${my + vy - vs * 0.56}px;width:200px;text-align:center;font-family:U;font-weight:900;font-style:italic;font-size:${vs}px;line-height:1;color:#fff;z-index:3;text-shadow:-3px 0 ${UC.cyan},3px 0 ${UC.pink},0 6px 16px rgba(3,8,44,.9)">V</div>`);
      ani(v, [{ opacity: i ? 0 : 1, transform: `scale(${i ? 2.2 : 1})` }, { opacity: 1, transform: "scale(1)", offset: 0.16 }, { opacity: 1, transform: "scale(1.12)", offset: 0.92 }, { opacity: t1 >= T - 0.01 ? 1 : 0, transform: t1 >= T - 0.01 ? "scale(1.13)" : "scale(.3)" }], { duration: per * 1000, delay: t0 * 1000, fill: i ? "both" : "both" }); });
    if (end < T) { path.push([Math.min(0.72, end / T + 0.2), 960, 540, 1], [1, 960, 540, 1]);   // then the whole island, and the count: everyone, down to one
      const box = html(stage, uPanel("left:620px;top:850px;width:680px;height:160px", `<span class="cnt" style="font-weight:900;font-size:130px;line-height:1;min-width:190px;text-align:right">${d.count}</span><span class="cntw" style="font-weight:800;font-size:58px;letter-spacing:4px;width:300px">CLUBS</span>`, { gap: 26, line: 8 }));
      slideIn(box, end + 0.1, 0, 220, 350); const c = box.querySelector(".cnt"), w = box.querySelector(".cntw"), a = T * 0.7, b = T * 0.93;
      TICKS.push(t => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))), v = Math.round(d.count - (d.count - 1) * (1 - (1 - u) ** 2)), s = String(v); if (c.textContent !== s) { c.textContent = s; w.textContent = v === 1 ? "LEFT" : "CLUBS"; c.style.color = v === 1 ? GOLD : "#fff"; } }); }
    camPath(cam, T, path[path.length - 1][0] < 1 ? [...path, [1, ...path[path.length - 1].slice(1)]] : path); return; }
  if (d.sides.length) {   // every club twice: all the Pasts jump, then all the Presents; then one club's two sides and their men
    const t1 = T * 0.38, t2 = T * 0.7, ids = [d.sides[0][0].id, d.sides[1][0].id], [x, y] = midOf(pos, ...ids);
    BASE.cells.forEach((c, id) => { if (ids.includes(id)) return; const e = eraOf(id), b = cam.querySelector(`div[data-l="${id}"]`), p = pos(id); if (!b || !e) return;
      ani(b, [{ transform: "scale(1)" }, { transform: "scale(1.45) translateY(-12px)" }, { transform: "scale(1)" }], { duration: 620, delay: (e === "PAST" ? 0.15 : 1.3) * 1000 + (p.x / 1920) * 480, easing: "ease-in-out" }); });
    const tag = (w, col, at) => { const el = html(stage, `<div class="abs" style="left:${w === "PAST" ? 600 : 980}px;top:880px;width:340px;height:112px;border-radius:18px;background:${col};color:${UC.deep};display:flex;align-items:center;justify-content:center;font-family:U;font-weight:900;font-size:62px;letter-spacing:5px;box-shadow:0 12px 26px rgba(0,0,20,.5)">${w}</div>`);
      ani(el, [{ opacity: 0, transform: "translateY(160px)", offset: 0 }, { opacity: 1, transform: "translateY(0px)", offset: 0.12 }, { opacity: 1, transform: "translateY(0px)", offset: 0.9 }, { opacity: 0, transform: "translateY(200px)", offset: 1 }], { duration: (t1 - at + 0.15) * 1000, delay: at * 1000 }); };
    tag("PAST", GOLD, 0.1); tag("PRESENT", UC.cyan, 1.25);
    camPath(cam, T, [[0, 960, 540, 1.12], [t1 / T, 960, 540, 1], [t1 / T + 0.12, x, y + 40, 1.7], [1, x, y + 40, 1.85]]);
    d.sides.forEach((ms, j) => { const at = j ? t2 : t1, L = layerOf(stage), col = j ? UC.cyan : GOLD, x0 = j ? 1560 : 360; lightUp(cam, pos, ms[0].id, col, at + 0.1, T - at + 0.3);
      ms.forEach((m, i) => man(L, m, x0 + (i ? 1 : -1) * 150, 90 + (i ? 0 : 30), 960, i ? 1 : 2));
      ms.forEach((m, i) => html(L, `<div class="abs" style="left:${x0 + (i ? 10 : -310)}px;top:830px;width:300px;height:76px;${glassU};background:#16247c;z-index:4;border-radius:12px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:42px">${m.label || surn(m.name)}</div>`));
      html(L, `<div class="abs" style="left:${x0 - 310}px;top:916px;width:620px;height:100px;z-index:4;border-radius:14px;background:${col};color:${UC.deep};display:flex;align-items:center;justify-content:center;gap:20px;font-family:U;font-weight:900;font-size:46px;letter-spacing:2px">${bdg(ms[0].id, 84)}<span>${asIs(NM(ms[0].id))}</span></div>`);
      enter(L, j, at, T, T, false); });
    return; }
  // neighbours: the camera goes to each border in turn, the two clubs light up, their men stand either side
  const n = d.pairs.length, per = T / n, path = [];
  d.pairs.forEach(([a, b], i) => { const [x, y] = midOf(pos, a.id, b.id), t0 = i * per, t1 = t0 + per; path.push([t0 / T + (i ? 0.08 : 0), x, y - 30, 1.7], [Math.min(1, t1 / T - (i < n - 1 ? 0.02 : 0)), x, y - 30, 1.9]);
    [a, b].forEach((m, j) => { const col = j ? UC.cyan : GOLD, L = layerOf(stage), x0 = j ? 1600 : 320; lightUp(cam, pos, m.id, col, t0 + 0.1 + j * 0.45, per - 0.2 - j * 0.45); man(L, m, x0, 30, 1060); plate(L, m, x0, 870, 560, col); enter(L, j, i ? t0 - 0.2 + j * 0.2 : 0, t1, T, i === 0); });
  });
  camPath(cam, T, path);
};
// the rules: on the map, a caption each; THE WHEEL spins the wheel over the map
LIVE.rule = (stage, d) => {
  const { cam, pos } = mapCam(stage, d.snap, { hud: false });
  if (/WHEEL/.test(d.head)) { LIVE.wheel(stage, { ...d, overMap: cam, noLand: true }); }
  else { const f = pos(d.snap.fromLand), t = pos(d.snap.targetLand); if (f && t) push(cam, d.dur, (f.x + t.x) / 2, (f.y + t.y) / 2, 1.3, 0.4, 0.8); else drift(cam, d.dur); }
  pill(stage, d.head, d.body, 0.2);
};
// the wheel spins over the map, slows, lands; NEXT UP comes in when it stops
const WHEEL_STOP = 0.62;   // the share of the segment the wheel turns for (animatic.mjs cuts its two parts here)
// the wheel is one drawing, and turning the disc inside it drew all of it again every frame, two big blurs included. The disc
// and what lies over it get a sheet each: the disc turns as one picture, the rest stands still
function discSheet(W) {
  const g = W.querySelector("svg .wrot"), sv = g?.closest("svg");
  if (sv) { const all = [...sv.children], sheet = els => { const c = sv.cloneNode(false); c.append(...els); return c; }, front = sheet(all.slice(all.indexOf(g) + 1)), o = g.style.transformOrigin;
    g.classList.remove("wrot"); g.removeAttribute("style"); const disc = sheet([g]); disc.classList.add("wrot"); disc.style.transformOrigin = o; sv.after(disc, front); }
  W.querySelectorAll(".wrot,.wrot-b").forEach(el => { el.style.willChange = "transform"; });
}
LIVE.wheel = (stage, d) => {
  if (d.group?.length > 1) return wheelGroup(stage, d);
  const lit = !d.noLand && d.lit !== false;   // turning: every slice and every land the same. Stopped (its own part of the segment, same clock): the winner's slice and land light up
  let hud = [];
  if (!d.overMap) { const M = mapCam(stage, { ...d.snap, lit: lit ? "att" : "none" }, { hud: "game" }); hud = M.hud; drift(M.cam, d.dur, 30, 1.05); }
  else useScene(d.snap);
  html(stage, `<div class="fill" style="background:radial-gradient(ellipse 60% 75% at 34% 50%,rgba(3,12,60,.55),rgba(3,12,60,.15))"></div>`);
  const W = html(stage, `<div class="fill"></div>`);
  wheelU(W, "B2", { noBg: true, unlit: !lit });
  discSheet(W);
  [...W.children].filter(el => /left:1300px;top:858px|left:36px;top:28px/.test(el.getAttribute("style") || "")).forEach(el => el.remove());
  if (hasEras()) hud.filter(el => el.isConnected).forEach(el => stage.appendChild(el));   // the count stays clear of the shade under the wheel
  const land = d.noLand ? 1 : d.stop ?? WHEEL_STOP, T = d.dur * 1000;
  const turn = d.noLand ? [{ transform: "rotate(0deg)" }, { transform: `rotate(${-140 * d.dur}deg)` }] : [{ transform: "rotate(-1260deg)" }, { transform: "rotate(0deg)" }];
  W.querySelectorAll(".wrot,.wrot-b").forEach(el => ani(el, turn, { duration: T * land, easing: d.noLand ? "linear" : EOC }));
  const next = [...W.children].filter(el => /left:1200px|left:1210px/.test(el.getAttribute("style") || ""));
  if (!d.noLand) next.forEach(el => { el.style.top = `${parseFloat(el.style.top) - 34}px`; });   // NEXT UP sits clear of the face box (its top edge is y 690)
  if (!lit) next.forEach(el => el.remove());
  else next.forEach((el, i) => ani(el, [{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }], { duration: Math.min(420, T * (1 - land) * 0.45), delay: T * land + i * Math.min(60, T * 0.02), easing: BACK }));   // a short wheel (after game 5) still leaves the name time to be read
  if (!d.noLand) ani(W, [{ transform: "scale(1)" }, { transform: "scale(1.06)" }], { duration: T * (1 - land), delay: T * land, easing: "ease-out" });   // a slow push once it lands
  if (d.wild && lit) pill(stage, "WILDCARD", `${NM(d.snap.att)} are back for one match`, land * d.dur);
};
// the attack: the arrow draws itself from the attacker's badge
LIVE.arrow = (stage, d) => {
  const wc = d.snap.wildcard;   // a wildcard has no land to attack from: the arrow started at whichever club lives next door (25 Dec 2026). Its badge drops onto its old home instead
  const { cam, pos } = mapCam(stage, d.snap, { noArrow: wc });
  const f = pos(d.snap.fromLand), t = pos(d.snap.targetLand);
  if (wc && t) { push(cam, d.dur, t.x, t.y, 1.25, 0.45, 0.92);
    const ring = html(cam, `<div class="abs" style="left:${t.x - 100}px;top:${t.y - 100}px;width:200px;height:200px;border-radius:50%;border:8px solid #ffd84a;box-shadow:0 0 40px #ff9a3c"></div>`);
    ani(ring, [{ opacity: 0.9, transform: "scale(.5)" }, { opacity: 0, transform: "scale(1.5)" }], { duration: 800, delay: 650, iterations: Infinity, easing: "ease-out" });
    ani(badgeAt(cam, d.snap.att, { x: t.x, y: t.y - 90 }, 140), [{ opacity: 0, transform: "translateY(-420px) scale(1.5)" }, { opacity: 1, transform: "translateY(0px) scale(1)" }], { duration: 520, delay: 150, easing: "cubic-bezier(.5,0,.75,0)" }); }
  const svg = [...cam.querySelectorAll("svg")].find(s => s.querySelector("#arS"));
  if (svg && f && t) { const R = Math.hypot(t.x - f.x, t.y - f.y) + 260;
    ani(svg, [{ clipPath: `circle(0px at ${f.x}px ${f.y}px)` }, { clipPath: `circle(${R}px at ${f.x}px ${f.y}px)` }], { duration: 650, delay: 250, easing: EOC });
    [d.snap.fromLand, d.snap.targetLand].forEach((id, j) => { const b = cam.querySelector(`div[data-l="${id}"]`); if (b) ani(b, [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 500, delay: j ? 900 : 100 }); });
    push(cam, d.dur, (f.x + t.x) / 2, (f.y + t.y) / 2, 1.22, 0.45, 0.92); }
  if (d.tip) { [...stage.children].filter(el => /left:36px;top:846px/.test(el.getAttribute("style") || "")).forEach(el => el.remove()); pill(stage, d.tip.head, d.tip.body, 0.5); }   // a rule, the first time it applies (the empires list makes room)
};
// ---------------------------------------------------------------- two or three games on one card (video/uneven.mjs)
// a side on two lines: its club, then PAST or PRESENT in its own colour (a war without the two: its name)
const sideName = (id, sz, al = "center", w = 540) => { const e = eraOf(id), c = e ? NM(id).slice(0, -e.length - 1) : NM(id);
  return `<div style="text-align:${al};white-space:nowrap;line-height:1.02;font-family:U"><div style="font-weight:900;font-size:${fitPx(c, sz, w, 900, 1)}px;letter-spacing:1px">${c}</div>${e ? `<div style="font-weight:800;font-size:${Math.round(sz * 0.62)}px;letter-spacing:4px;margin-top:4px;color:${e === "PAST" ? GOLD : UC.cyan}">${e}</div>` : ""}</div>`; };
const PLATE = (t, bg = "#fff", sz = 34) => `<span style="font-weight:900;font-size:${sz}px;line-height:1.15;color:${UC.deep};background:${bg};border-radius:6px;padding:0 ${Math.round(sz * 0.36)}px;white-space:nowrap">${t}</span>`;
// the wheel stops at each attacker of the card in turn; each one drops into the list on the right
function wheelGroup(stage, d) {
  const M = mapCam(stage, { ...d.snap, lit: "none" }, { hud: "game" }), n = d.group.length, T = d.dur, U1 = T / (0.55 + 0.72 * n), at = d.group.map((_, i) => (0.62 + 0.72 * i) * U1); drift(M.cam, T, 30, 1.05);
  html(stage, `<div class="fill" style="background:radial-gradient(ellipse 60% 75% at 34% 50%,rgba(3,12,60,.55),rgba(3,12,60,.15))"></div>`);
  const W = html(stage, `<div class="fill"></div>`); wheelU(W, "B2", { noBg: true, unlit: true }); discSheet(W);
  [...W.children].filter(el => /left:1300px;top:858px|left:36px;top:28px|left:1200px|left:1210px/.test(el.getAttribute("style") || "")).forEach(el => el.remove());
  M.hud.filter(el => el.isConnected).forEach(el => stage.appendChild(el));
  const g = wheelGeo(650, 548, 440), k = d.group.map(id => g.ids.indexOf(id)), kf = [{ transform: "rotate(-1080deg)", offset: 0, easing: EOC }]; let r = 0;
  at.forEach((t, i) => { if (i) { const hop = ((((k[i - 1] - k[i]) * g.step) % 360) + 360) % 360; r += hop < 60 ? hop + 360 : hop; } kf.push({ transform: `rotate(${r}deg)`, offset: t / T, easing: "linear" }, { transform: `rotate(${r}deg)`, offset: Math.min(1, (t + (i < n - 1 ? 0.2 * U1 : 9)) / T), easing: EIO }); });
  W.querySelectorAll(".wrot,.wrot-b").forEach(el => ani(el, kf, { duration: T * 1000, easing: "linear" }));
  d.group.forEach((id, i) => pop(html(stage, uPanel(`left:1216px;top:${(n === 2 ? 200 : 150) + i * (n === 2 ? 200 : 176)}px;width:650px;height:160px;justify-content:flex-start;padding:0 30px`, `${bdg(id, 128)}${sideName(id, 58, "left", 425)}`, { gap: 30 })), at[i] - 0.03, 260, 0.5));
}
// the map of a card: each attack jumps from its own land to the next one, one after the other
function arcArrow(cam, f, t, at) {
  const L = Math.hypot(t.x - f.x, t.y - f.y) || 1, c = { x: (f.x + t.x) / 2 + (t.y - f.y) * 0.18, y: (f.y + t.y) / 2 - Math.max(70, L * 0.42) }, u = (a, b, r) => { const q = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: a.x + ((b.x - a.x) / q) * r, y: a.y + ((b.y - a.y) / q) * r }; };
  const s = u(f, c, 34), e = u(t, c, 74), h = u(t, c, 34), A = Math.atan2(h.y - e.y, h.x - e.x), w = a => `${(e.x + Math.cos(A + a) * 34).toFixed(1)} ${(e.y + Math.sin(A + a) * 34).toFixed(1)}`, D = `M${s.x.toFixed(1)} ${s.y.toFixed(1)}Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${e.x.toFixed(1)} ${e.y.toFixed(1)}`;
  const sv = html(cam, `<svg class="fill" width="1920" height="1080" style="overflow:visible"><path class="ln" d="${D}" fill="none" stroke="${UC.deep}" stroke-width="30" stroke-linecap="round"/><path class="ln" d="${D}" fill="none" stroke="${GOLD}" stroke-width="18" stroke-linecap="round"/><path class="hd" d="M${w(Math.PI / 2)}L${h.x.toFixed(1)} ${h.y.toFixed(1)}L${w(-Math.PI / 2)}Z" fill="${GOLD}" stroke="${UC.deep}" stroke-width="7" stroke-linejoin="round" style="paint-order:stroke"/></svg>`);
  sv.querySelectorAll(".ln").forEach(p => { const n = p.getTotalLength() + 40; p.style.strokeDasharray = `${n} ${n}`; ani(p, [{ strokeDashoffset: `${n}px`, opacity: 0 }, { opacity: 1, offset: 0.05 }, { strokeDashoffset: "0px", opacity: 1 }], { duration: 300, delay: at * 1000, easing: EOC }); });
  ani(sv.querySelector(".hd"), [{ opacity: 0 }, { opacity: 1 }], { duration: 90, delay: at * 1000 + 230 });
}
LIVE.arrows = (stage, d) => {
  const { cam, pos } = mapCam(stage, d.snap, { hud: "game" }), n = d.pairs.length, T = d.dur; drift(cam, T, 26, 1.06);
  d.pairs.forEach((p, i) => { const f = pos(p.from), t = pos(p.to), at = 0.12 + i * Math.min(0.75, (T - 0.7) / n); if (!f || !t) return; arcArrow(cam, f, t, at + 0.08);
    [p.from, p.to].forEach((id, j) => { const b = cam.querySelector(`div[data-l="${id}"]`); if (b) ani(b, [{ transform: "scale(1)" }, { transform: "scale(1.25)", offset: 0.4 }, { transform: "scale(1.08)" }], { duration: 420, delay: (at + j * 0.26) * 1000 }); }); });
  if (d.tip) pill(stage, d.tip.head, d.tip.body, 0.5);
};
// GAME 12 / GAMES 5-7 and the two counts in one line over a card
const eraHead = (stage, head, ids) => { if (!hasEras()) return topLine(stage, `${head} &nbsp;·&nbsp; ${ids.length} CLUBS LEFT`);
  const [p, q] = eraLeft(ids), n = (w, v, c) => `<span style="color:${c}">${w}</span> <span style="font-weight:900;font-size:56px;letter-spacing:0;color:#fff">${v}</span>`;
  html(stage, `<div class="abs" data-hud="score" style="left:0;top:14px;width:1920px;height:76px;line-height:76px;text-align:center;font-family:U;font-weight:800;font-size:40px;letter-spacing:4px;white-space:nowrap;color:#dfe9ff;text-shadow:0 4px 12px rgba(2,4,28,.8)">${head}<span style="margin:0 20px">·</span>${n("PAST", p, GOLD)}<span style="margin:0 20px">·</span>${n("PRESENT", q, UC.cyan)}</div>`); };
const glows = (a, b) => `<div class="abs" style="left:-160px;top:-200px;width:760px;height:560px;background:radial-gradient(closest-side,${rgba(COL(a), 0.6)},transparent)"></div><div class="abs" style="right:-160px;top:-200px;width:760px;height:560px;background:radial-gradient(closest-side,${rgba(COL(b), 0.45)},transparent)"></div>`;
LIVE.gcard = (stage, d) => {
  const n = d.rows.length, h = n === 2 ? 214 : 178, y0 = n === 2 ? 150 : 112, gap = n === 2 ? 26 : 14;
  const { content } = flat(stage, d, c => { useScene(d.snap); stad(c, 0.4); eraHead(c, `GAMES ${d.head}`, d.snap.left || d.snap.alive);
    d.rows.forEach((r, i) => html(c, `<div class="abs row" style="left:110px;top:${y0 + i * (h + gap)}px;width:1700px;height:${h}px;${glassU}">${glows(r.att, r.def)}<div style="position:relative;height:100%;display:flex;align-items:center;justify-content:center;gap:30px">
      <div style="width:540px">${sideName(r.att, 66, "right")}</div>${bdg(r.att, h - 36)}<span style="font-weight:900;font-style:italic;font-size:${h * 0.52}px;line-height:1;width:100px;text-align:center;${FRINGE}">V</span>${bdg(r.def, h - 36)}<div style="width:540px">${sideName(r.def, 66, "left")}</div></div>${prismLine(4)}</div>`)); });
  const rows = content.filter(el => el.classList.contains("row")); stagger(content.filter(el => !rows.includes(el)), 0.02, 0.05);
  rows.forEach((el, i) => slideIn(el, 0.05 + i * Math.min(0.3, d.dur * 0.12), i % 2 ? 500 : -500, 0, 300));
};
// the result and the steal on one card. The final score is there from the first frame; then OUT slams on, the count drops, and
// the man who is taken comes with a row of badges: every side he has had, the new one last and lit
const wayRow = (way, sz) => { const w = way.length > 8 ? [way[0], null, ...way.slice(-6)] : way;
  return `<div style="display:flex;align-items:center;gap:${Math.round(sz * 0.14)}px">${w.map((id, i) => `${i ? `<svg width="${sz * 0.3}" height="${sz * 0.4}" viewBox="0 0 30 40"><path d="M5 4L25 20L5 36" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/></svg>` : ""}${id == null ? `<span style="font-weight:900;font-size:${sz * 0.6}px">…</span>` : i === w.length - 1
    ? `<span class="new" style="display:inline-flex;border-radius:18px;padding:${Math.round(sz * 0.07)}px;background:rgba(255,216,74,.24);box-shadow:0 0 0 4px ${GOLD},0 0 30px rgba(255,216,74,.7)">${bdg(id, sz * 1.12)}</span>` : bdg(id, sz * 0.94)}`).join("")}</div>`; };
function countSteps(stage, steps) {   // steps = [[seconds, [past, present]], ...], the first one from the start
  const box = stage.querySelector('[data-hud="count"]'); if (!box) return;
  [...box.querySelectorAll(".era")].forEach((el, i) => { const n = el.querySelector(".n"), v = t => { let x = steps[0][1][i]; for (const [a, c] of steps) if (t >= a) x = c[i]; return String(x); }; n.textContent = v(0); el.style.opacity = 1;
    TICKS.push(Object.assign(t => { const x = v(t); if (n.textContent !== x) n.textContent = x; }, { until: steps.at(-1)[0] + 0.1 }));
    steps.slice(1).forEach(([a, c], j) => { const was = steps[j][1][i]; if (c[i] === was) return; const hit = c[i] < was ? "#ff5b74" : "#4dff9a";
      ani(n, [{ transform: "scale(1)", color: "#ffffff" }, { transform: "scale(1.42)", color: hit, offset: 0.25 }, { transform: "scale(1.2)", color: hit, offset: 0.6 }, { transform: "scale(1)", color: "#ffffff" }], { duration: 620, delay: (a - 0.04) * 1000, easing: "ease-out", fill: "none" }); }); });
}
LIVE.verdict = (stage, d) => {
  const n = d.rows.length, T = d.dur, one = n === 1, step = one ? 0 : Math.min(0.85, (T - 1.5) / n), sc = r => `${r.score[0]}-${r.score[1]}`, off = (r, id) => (r.winner === id ? "" : "opacity:.42;filter:grayscale(1)");
  const stamp = (sz, x, y) => `<div class="out abs" style="left:${x}px;top:${y}px;transform:translate(-50%,-50%) rotate(-8deg);font-weight:900;font-size:${sz}px;line-height:1.1;letter-spacing:3px;color:#fff;background:#ff2b4a;border:${Math.max(3, Math.round(sz / 14))}px solid #fff;border-radius:10px;padding:0 ${Math.round(sz * 0.2)}px;box-shadow:0 10px 26px rgba(0,0,0,.5)">OUT</div>`;
  const side = (r, id, bz) => `<div style="position:relative;width:${bz}px;height:${bz}px;flex-shrink:0"><div style="${off(r, id)}">${bdg(id, bz)}</div>${r.out === id ? stamp(bz * 0.36, bz / 2, bz * 0.52) : ""}</div>`;
  const man = (s, f, b) => `<div class="st"><div style="display:flex;align-items:center;gap:${Math.round(f * 0.28)}px;white-space:nowrap;margin-bottom:${Math.round(f * 0.2)}px"><span class="who" style="font-weight:900;font-size:${f}px;line-height:1">${surn(s.name)}</span>${PLATE(s.ovr, "#fff", Math.round(f * 0.6))}<span style="${capS};font-size:${Math.round(f * 0.42)}px;letter-spacing:2px;color:#fff">${s.pos}</span></div>${wayRow(s.way, b)}</div>`;
  const last = r => (r.out != null ? null : r.back ? `${NM(r.winner)} ARE BACK` : `${NM(r.winner)} HOLD ON`);
  const { content } = flat(stage, d, c => { useScene(d.snap); bgU(c, "B2");
    html(c, uPanel("left:62px;top:24px;width:430px;height:96px", `<span style="font-weight:800;font-size:${String(d.head).length > 2 ? 40 : 46}px;letter-spacing:3px;white-space:nowrap">GAME${one ? "" : "S"} ${d.head}</span>`));
    html(c, hasEras() ? countBox(d.was).replace("left:1344px", "left:1318px") : uPanel("left:1568px;top:28px;width:290px;height:88px", `<span class="n" style="font-weight:800;font-size:56px">${d.was.length}</span><span style="${capS};font-size:19px;letter-spacing:4px;line-height:1.15">Clubs<br>left</span>`)).dataset.hud = "count";
    if (one) { const r = d.rows[0], two = r.steals.length > 1;
      html(c, `<div class="abs row" style="left:70px;top:142px;width:1780px;height:${r.steals.length ? 268 : 360}px;${glassU}">${glows(r.att, r.def)}<div style="position:relative;height:100%;display:flex;align-items:center;justify-content:center;gap:26px">
        <div style="width:400px;${off(r, r.att)}">${sideName(r.att, 58, "right", 396)}</div>${side(r, r.att, 206)}<div style="min-width:330px;text-align:center"><div class="sc" style="font-weight:900;font-size:150px;line-height:1;white-space:nowrap;${FRINGE}">${sc(r)}</div>${r.pens ? `<div style="font-weight:800;font-size:34px;letter-spacing:2px;color:${GOLD};margin-top:4px;white-space:nowrap">${r.pens[0]}-${r.pens[1]} ON PENALTIES</div>` : r.goals ? `<div style="font-weight:700;font-size:28px;line-height:1.14;margin:6px auto 0;max-width:430px;text-wrap:balance">${r.goals}</div>` : ""}</div>${side(r, r.def, 206)}<div style="width:400px;${off(r, r.def)}">${sideName(r.def, 58, "left", 396)}</div></div>${prismLine(5)}</div>`);
      if (r.steals.length) html(c, `<div class="abs row2" style="left:70px;top:430px;width:1780px;height:248px;${glassU};border-left:12px solid ${GOLD};display:flex;align-items:center;gap:${two ? 50 : 56}px;padding:0 40px"><div style="text-align:center;flex-shrink:0"><div style="font-weight:900;font-size:46px;letter-spacing:4px;color:${UC.deep};background:${GOLD};border-radius:8px;padding:4px 20px;transform:rotate(-4deg)">STOLEN</div></div>${r.steals.map(s => man(s, two ? 50 : 74, two ? 66 : 100)).join(`<span style="width:2px;height:170px;background:rgba(200,215,255,.35)"></span>`)}</div>`);
      const l = r.out != null ? `${NM(r.out)} ARE <span style="color:#ff5b74">OUT</span>` : last(r);
      if (!d.tip) html(c, `<div class="abs line" style="left:70px;top:${r.steals.length ? 716 : 540}px;width:1240px;font-weight:900;font-size:56px;letter-spacing:2px;white-space:nowrap">${l}</div>`);
    } else d.rows.forEach((r, i) => { const h = n === 2 ? 226 : 172, y = (n === 2 ? 160 : 140) + i * (h + (n === 2 ? 26 : 12)), b = n === 2 ? 142 : 116;
      html(c, `<div class="abs row" style="left:62px;top:${y}px;width:1796px;height:${h}px;${glassU}">${glows(r.att, r.def)}<div style="position:relative;height:100%;display:flex;align-items:center;gap:18px;padding:0 26px">
        <div style="width:244px;${off(r, r.att)}">${sideName(r.att, 38, "right", 242)}</div>${side(r, r.att, b)}<div style="width:190px;text-align:center"><div class="sc" style="font-weight:900;font-size:${n === 2 ? 100 : 84}px;line-height:1;white-space:nowrap;${FRINGE}">${sc(r)}</div>${r.pens ? `<div style="font-weight:800;font-size:25px;color:${GOLD};margin-top:4px;white-space:nowrap">${r.pens[0]}-${r.pens[1]} PENS</div>` : ""}</div>${side(r, r.def, b)}<div style="width:244px;${off(r, r.def)}">${sideName(r.def, 38, "left", 242)}</div>
        <span style="width:2px;height:${h - 44}px;background:rgba(200,215,255,.35);margin:0 8px;flex-shrink:0"></span>
        <div style="display:flex;align-items:center;gap:26px;min-width:0">${r.steals.length ? r.steals.map(s => man(s, r.steals.length > 1 ? 36 : n === 2 ? 58 : 48, r.steals.length > 1 ? 46 : n === 2 ? 76 : 62)).join("") : `<span style="font-weight:900;font-size:44px">${last(r) || ""}</span>`}</div></div>${prismLine(4)}</div>`); }); });
  // a long name or many sides: the taken men's half shrinks until it fits its panel
  stage.querySelectorAll(".row,.row2").forEach(p => { const st = [...p.querySelectorAll(".st")]; if (!st.length) return; const box = st[0].parentElement, end = () => Math.max(...st.map(e => e.getBoundingClientRect().right)), lim = p.getBoundingClientRect().right - 26 * (window.OUTK || 1); for (let z = 1; z > 0.5 && end() > lim; z -= 0.04) st.forEach(e => { e.style.zoom = z.toFixed(2); }); void box; });
  const rows = content.filter(el => el.classList.contains("row"));
  stagger(content.filter(el => !el.matches(".row,.row2,.line")), 0, 0.03, 0);
  const steps = [[-1, d.was]]; const slam = (el, at) => ani(el, [{ opacity: 0, scale: "2.6" }, { opacity: 1, scale: "1" }], { duration: 220, delay: at * 1000, easing: "cubic-bezier(.5,0,.75,0)" });
  rows.forEach((el, i) => { const at = 0.02 + i * step; if (i) slideIn(el, at, 0, 60, 260); el.querySelectorAll(".out").forEach(o => slam(o, at + 0.42)); steps.push([at + 0.6, d.after[i]]);
    el.querySelectorAll(".st").forEach((x, j) => { ani(x, [{ opacity: 0, transform: "translateX(90px)" }, { opacity: 1, transform: "translateX(0px)" }], { duration: 240, delay: (at + 0.62 + j * 0.12) * 1000 }); const b = x.querySelector(".new"); if (b) pop(b, at + 0.86 + j * 0.12, 300, 0.1); }); });
  content.filter(el => el.matches(".row2")).forEach(el => { slideIn(el, 0.66, 0, 70, 260); el.querySelectorAll(".new").forEach((b, j) => pop(b, 0.98 + j * 0.14, 320, 0.1)); });
  content.filter(el => el.matches(".line")).forEach(el => slideIn(el, 0.5, -60, 0, 260));
  if (hasEras()) countSteps(stage, steps.map(([t, ids]) => [t, eraLeft(ids)]));
  else { const nEl = stage.querySelector('[data-hud="count"] .n'); TICKS.push(Object.assign(t => { let x = d.was.length; for (const [a, ids] of steps) if (t >= a) x = ids.length; if (nEl.textContent !== String(x)) nEl.textContent = x; }, { until: steps.at(-1)[0] + 0.1 })); }
  if (d.tip) pill(stage, d.tip.head, d.tip.body, 0.9);
};
// the capture: the winner's colour floods the lands border by border, the badge slides into each new land
LIVE.after = (stage, d) => {
  const sn = d.snap, m = { ...sn, alive: sn.aliveAfter, boardOwner: sn.ownerAfter };   // the clubs-left number and the empires list are the ones AFTER the game (they lagged one game behind until 25 Dec 2026)
  const won = sn.owner.map((o, l) => (o !== sn.ownerAfter[l] ? l : -1)).filter(l => l >= 0);
  const { cam, pos, hud } = mapCam(stage, m, { flood: sn.ownerAfter });
  const src = d.winner === sn.att && !sn.wildcard ? sn.fromLand : sn.targetLand, depth = bfs(src, won), sp = pos(src);
  const step = Math.min(0.32, (d.dur * 0.55) / Math.max(1, Math.max(0, ...Object.values(depth)))), t0 = 0.35;
  const D = Math.max(0, ...Object.values(depth)), lv = Array.from({ length: D }, (_, i) => won.filter(l => depth[l] === i + 1));
  bakeable(cam, { flood: lv, onB: bs => bs.slice(1).forEach((b, i) => ani(b, [{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: (t0 + i * step) * 1000, easing: "ease-in-out" })) });
  for (const l of won) { const at = (t0 + (depth[l] - 1) * step) * 1000;
    const old = cam.querySelector(`div[data-l="${l}"]`), p = pos(l);
    if (old) ani(old, [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(.2) rotate(-25deg)" }], { duration: 300, delay: at });
    if (p && sp) { const sz = old ? old.getBoundingClientRect().width || 84 : 84, b = badgeAt(cam, d.winner, p, sz);
      ani(b, [{ opacity: 0, transform: `translate(${sp.x - p.x}px,${sp.y - p.y}px) scale(.5)` }, { opacity: 1, transform: `translate(${(sp.x - p.x) / 2}px,${(sp.y - p.y) / 2 - 90}px) scale(.9)`, offset: 0.5 }, { opacity: 1, transform: "translate(0px,0px) scale(1)" }], { duration: 520, delay: at - 300, easing: EIO }); } }
  if (won.length) { const cx = won.reduce((a, l) => a + (pos(l)?.x ?? 960), 0) / won.length, cy = won.reduce((a, l) => a + (pos(l)?.y ?? 540), 0) / won.length;
    push(cam, d.dur, (cx + (sp?.x ?? cx)) / 2, (cy + (sp?.y ?? cy)) / 2, won.length > 6 ? 1.15 : 1.3, 0.3, 0.78); }
  hud.filter(el => el.dataset.hud === "bar").forEach(el => el.remove());
  if (hasEras() && sn.left) countTo(stage, eraLeft(sn.left), eraLeft(sn.aliveAfter), t0 + 0.15);   // the number drops as the beaten side's badge goes
  const bar = html(stage, uPanel(hasEras() ? "left:300px;top:24px;width:1030px;height:96px" : "left:460px;top:24px;width:1000px;height:96px", `${bdg(d.winner, 60)}<span style="font-weight:800;font-size:40px;letter-spacing:1px">${d.taken ? `${NM(d.winner)} TAKE ${d.taken} LAND${d.taken === 1 ? "" : "S"}` : `${NM(d.winner)} HOLD ON`}</span>`, { gap: 20 }));
  slideIn(bar, 0.2, 0, -120);
};
// the wildcard: the knocked-out club's badge comes back at its home land, pulsing, pointing at the club that holds it
LIVE.wild = (stage, d) => {
  const { cam, pos } = mapCam(stage, d.snap, { hud: "game" });
  const home = pos(d.club), hold = pos(d.holder);
  if (home) { push(cam, d.dur, home.x, home.y, 1.25, 0.35, 0.85);
    const b = badgeAt(cam, d.club, { x: home.x, y: home.y - 70 }, 150);
    ani(b, [{ opacity: 0, transform: "scale(.2)" }, { opacity: 1, transform: "scale(1.15)", offset: 0.2 }, { opacity: 1, transform: "scale(1)", offset: 0.35 }, { opacity: 1, transform: "scale(1.15)", offset: 0.55 }, { opacity: 1, transform: "scale(1)", offset: 0.75 }, { opacity: 1, transform: "scale(1.15)" }], { duration: d.dur * 1000, easing: "ease-in-out" });
    const ring = html(cam, `<div class="abs" style="left:${home.x - 110}px;top:${home.y - 180}px;width:220px;height:220px;border-radius:50%;border:8px solid #ffd84a;box-shadow:0 0 40px #ff9a3c"></div>`);
    ani(ring, [{ opacity: 0.9, transform: "scale(.6)" }, { opacity: 0, transform: "scale(1.5)" }], { duration: 900, iterations: Infinity, easing: "ease-out" });
    if (hold && d.holder !== d.club) { const ar = html(cam, `<svg class="fill" width="1920" height="1080" style="overflow:visible"><defs><marker id="wcm" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#ffd84a"/></marker></defs>
      <path d="M${home.x} ${home.y - 70}Q${(home.x + hold.x) / 2} ${Math.min(home.y, hold.y) - 200} ${hold.x} ${hold.y - 40}" fill="none" stroke="#ffd84a" stroke-width="12" stroke-dasharray="26 18" stroke-linecap="round" marker-end="url(#wcm)"/></svg>`);
      const path = ar.querySelector("path"); ani(ar, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 600 }); ani(path, [{ strokeDashoffset: "0px" }, { strokeDashoffset: "-176px" }], { duration: 1000, iterations: Infinity, easing: "linear" }); } }
  pill(stage, "WILDCARD", d.body, 0.25);
};
// the steal: the player's card flies from the losing club's land to the winner's, on the map
LIVE.steal = (stage, d) => {
  const { cam, pos } = mapCam(stage, d.snap, { hud: "game" });
  const a = pos(d.fromLand), b = pos(d.toLand); drift(cam, d.dur, 24, 1.05);
  if (!a || !b) return;
  const card = html(stage, `<div class="abs" style="left:${a.x - 230}px;top:${a.y - 190}px;width:460px;height:150px;${glassU};border-radius:16px;display:flex;align-items:center;gap:18px;padding:0 22px;border-left:10px solid ${UC.cyan}">
    ${bdg(d.loser, 90)}<div><div style="font-weight:900;font-size:${d.name.length > 14 ? 38 : 46}px;line-height:1">${surn(d.name)}</div><div style="display:flex;gap:12px;align-items:center;margin-top:10px"><span style="font-weight:900;font-size:30px;color:${UC.deep};background:#fff;border-radius:6px;padding:0 10px">${d.ovr}</span><span style="${capS};font-size:22px;color:#fff">${d.pos}</span></div></div>${prismLine(4)}</div>`);
  // the card stays in the picture: a land at the top or the edge used to push it out of frame (25 Dec 2026)
  const inX = x => Math.max(20, Math.min(1440, x)), inY = y => Math.max(hasEras() ? 136 : 30, Math.min(640, y)), x0 = inX(a.x - 230), y0 = inY(a.y - 190);
  card.style.left = x0 + "px"; card.style.top = y0 + "px";
  const dx = inX(b.x - 230) - x0, dy = inY(b.y - 190) - y0, up = Math.max((hasEras() ? 136 : 30) - y0, dy / 2 - 160), T = d.dur * 1000;
  ani(card, [{ opacity: 0, transform: "translate(0px,40px) scale(.3)", offset: 0 }, { opacity: 1, transform: "translate(0px,0px) scale(1)", offset: 0.16, easing: EIO },
    { opacity: 1, transform: "translate(0px,0px) scale(1)", offset: 0.34, easing: EIO }, { opacity: 1, transform: `translate(${dx / 2}px,${up}px) scale(1.06)`, offset: 0.58, easing: EIO },
    { opacity: 1, transform: `translate(${dx}px,${dy}px) scale(.9)`, offset: 0.8 }, { opacity: 0, transform: `translate(${dx}px,${dy + 120}px) scale(.15)`, offset: 0.92 }, { opacity: 0, transform: `translate(${dx}px,${dy + 120}px) scale(.15)`, offset: 1 }], { duration: T, easing: "linear" });
  const tb = cam.querySelector(`div[data-l="${d.toLand}"]`); if (tb) ani(tb, [{ transform: "scale(1)" }, { transform: "scale(1.4)" }, { transform: "scale(1)" }], { duration: 500, delay: T * 0.86, easing: BACK });
  if (d.tip) pill(stage, d.tip.head, d.tip.body, 0.1); else pill(stage, "STEAL", `${NM(d.winner)} take ${surn(d.name)} from ${NM(d.loser)}`, 0.1);
};
// ---------------------------------------------------------------- the rest of the film (17 Dec, the full live build)
// an explainer beat ON the map: a push to the land it is about (or a slow drift), a caption pill, a badge that pulses
LIVE.note = (stage, d) => {
  const { cam, pos } = mapCam(stage, d.snap, { hud: d.hud ?? false });
  if (d.was && hasEras()) countTo(stage, eraLeft(d.was), eraLeft(d.snap.left || d.snap.alive), 0.7);   // a rebellion: its side's number goes back up
  const f = d.focus != null ? pos(d.focus) : null;
  if (f) push(cam, d.dur, f.x, f.y, d.zoom || 1.3, 0.35, 0.85); else drift(cam, d.dur, d.dx ?? -30, 1.05);
  if (d.pulse != null && pos(d.pulse)) { const p = pos(d.pulse), b = cam.querySelector(`div[data-l="${d.pulse}"]`);
    if (b) ani(b, [{ transform: "scale(1)" }, { transform: "scale(1.35) translateY(-10px)", offset: 0.5 }, { transform: "scale(1)" }], { duration: 900, iterations: Infinity, easing: "ease-in-out" });
    const ring = html(cam, `<div class="abs" style="left:${p.x - 100}px;top:${p.y - 100}px;width:200px;height:200px;border-radius:50%;border:8px solid #ffd84a;box-shadow:0 0 40px #ff9a3c"></div>`);
    ani(ring, [{ opacity: 0.9, transform: "scale(.6)" }, { opacity: 0, transform: "scale(1.5)" }], { duration: 900, iterations: Infinity, easing: "ease-out" }); }
  if (d.big != null) { const b = html(stage, `<div class="abs" style="left:660px;top:${d.bigTop ?? 150}px;width:600px;height:600px;display:flex;align-items:center;justify-content:center">${big(d.big, 520)}</div>`);
    ani(b, [{ opacity: 0, transform: "scale(.2) rotate(-20deg)" }, { opacity: 1, transform: "scale(1.08) rotate(3deg)", offset: 0.6 }, { opacity: 1, transform: "scale(1) rotate(0deg)" }], { duration: 700, delay: 300, easing: EOC }); }
  if (d.head || d.body) pill(stage, d.head, d.body, d.pillAt ?? 0.2);
};
// the rules: on the map, a caption each; THE WHEEL spins the wheel over the map (never lands: no spoiler)
LIVE.rule = (stage, d) => {
  if (/WHEEL/.test(d.head)) { const { cam } = mapCam(stage, { ...d.snap, lit: "none" }, { hud: false }); drift(cam, d.dur, -30, 1.05); LIVE.wheel(stage, { ...d, overMap: cam, noLand: true }); pill(stage, d.head, d.body, 0.2); return; }
  LIVE.note(stage, { ...d, focus: d.snap.targetLand, pulse: d.snap.fromLand });
};
// the recap: one picture of the island per milestone, each with its own small push
LIVE.recap = (stage, d) => { const { cam } = mapCam(stage, d.snap, { hud: "game" }); drift(cam, d.dur, d.dx ?? 30, 1.08); };
// the champion: the island in one colour, the badge lands on it
LIVE.winner = (stage, d) => LIVE.note(stage, { ...d, big: d.champion, head: d.head, body: d.body, pillAt: 0.9 });

// ---- flat screens (the match card, the line-ups, the result, the window, the boot, YOUR CALL / REACT): the agreed
// stills, made live: the backdrop is baked once and pushes in slowly; each block of content comes in on its own.
// d.backdrop === "map": the same card over the island instead of the stadium (Harry may want that; no rebuild needed)
function flat(stage, d, draw) {
  const rig = html(stage, `<div class="fill" style="transform-origin:960px 540px"></div>`);
  let cam = rig;
  if (d.backdrop === "map" && d.snap) {
    const m = mapCam(rig, d.snap, { hud: false }); drift(m.cam, d.dur, 20, 1.04);
    html(rig, `<div class="fill" style="background:rgba(3,12,60,.45)"></div>`);
    cam = html(rig, `<div class="fill"></div>`); draw(cam);
    [...cam.children].filter(el => el.classList.contains("fill")).forEach(el => el.remove());   // the card's own backdrop goes; the island shows through
  } else { draw(cam);
    // a constant drift that never stops, like the map (compare v3: these screens were 48-100% near-static): the backdrop
    // picture pushes and pans (bakeApply moves it), the content creeps in gently so no words leave the frame, and a
    // soft light sweep crosses the backdrop under the content
    const k = 1 + Math.min(0.18, 0.035 * d.dur), dx = Math.min(110, 16 * d.dur) * (FLATN++ % 2 ? 1 : -1);
    BAKE = { flat: true, cam, move: [{ transform: "translate(0px,0px) scale(1)" }, { transform: `translate(${dx}px,${-dx / 4}px) scale(${k.toFixed(4)})` }], dur: d.dur };
    slow(ani(rig, [{ transform: "scale(1)" }, { transform: `scale(${(1 + Math.min(0.04, 0.01 * d.dur)).toFixed(4)})` }], { duration: d.dur * 1000, easing: "linear" }));
    const fills = [...cam.children].filter(el => el.classList.contains("fill")), last = fills[fills.length - 1];
    const sw = document.createElement("div"); sw.className = "fill sweep"; sw.style.cssText = "overflow:hidden;pointer-events:none";
    sw.innerHTML = `<div style="position:absolute;top:-300px;left:-900px;width:700px;height:1700px;transform:rotate(18deg);background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.24),rgba(255,255,255,0))"></div>`;
    if (last) last.after(sw); else cam.prepend(sw);
    ani(sw.firstChild, [{ transform: "translateX(0px) rotate(18deg)" }, { transform: "translateX(3600px) rotate(18deg)" }], { duration: 2600, iterations: Infinity, easing: "linear" }); }
  const content = [...cam.children].filter(el => !el.classList.contains("fill"));
  content.forEach(el => { el.style.willChange = "transform"; });   // each block is one picture that moves: the words glide with the push instead of stepping a whole dot at a time, and are not drawn again every frame
  return { rig, cam, content };
}
function stagger(els, at = 0.15, gap = 0.12, dy = 50) { els.forEach((el, i) => slideIn(el, at + i * gap, 0, dy, 420)); }
LIVE.card = (stage, d) => { const { content } = flat(stage, d, c => scrCard(c, d)); stagger(content, 0.1, 0.1);
  stage.querySelectorAll(".fact").forEach((el, i) => ani(el, [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "translateY(0px)" }], { duration: 300, delay: 420 + i * 260 })); };
// the shirts sit in their own full-screen layer. flat() takes every full-screen layer for backdrop, so they were baked into
// the stadium picture and slid along UNDER the pitch (until 25 Dec 2026): they are content, and they land one by one
LIVE.lineup = (stage, d) => { const { content } = flat(stage, d, c => { scrLineup(c, d);
    const sh = [...c.children].find(el => el.classList.contains("fill") && el.querySelector('path[d^="M30 6"]')); if (sh) { sh.classList.remove("fill"); sh.classList.add("abs", "shirts"); sh.style.cssText += ";left:0;top:0;width:1920px;height:1080px"; } });
  const sh = content.find(el => el.classList.contains("shirts")); stagger(content.filter(el => el !== sh), 0.1, 0.08);
  if (sh) [...sh.children].reverse().forEach((el, i) => ani(el, [{ opacity: 0, translate: "0px -90px" }, { opacity: 1, translate: "0px 0px" }], { duration: 260, delay: 450 + i * Math.min(90, d.dur * 25), easing: EOC })); };
LIVE.window = (stage, d) => { const { content } = flat(stage, d, c => scrWindow(c, d));
  content.forEach(el => { const rows = [...el.children].filter(r => r.tagName === "DIV"); if (rows.length > 2) stagger(rows, 0.3, Math.min(0.5, (d.dur * 0.5) / rows.length), 0); else slideIn(el, 0.1); });
  content.forEach(el => [...el.children].filter(r => r.tagName === "DIV").forEach(r => { r.style.transform = "translateX(0)"; r.getAnimations().forEach(a => a.effect.setKeyframes([{ opacity: 0, transform: "translateX(-120px)" }, { opacity: 1, transform: "translateX(0px)" }])); })); };
LIVE.boot = (stage, d) => { const { content } = flat(stage, d, c => scrBoot(c, d));
  content.forEach(el => { const rows = [...el.children].filter(r => r.tagName === "DIV"); if (rows.length > 1) rows.reverse().forEach((r, i) => slideIn(r, 0.3 + i * 0.45, 160, 0, 450)); else slideIn(el, 0.1); }); };
// the result: the final score is there from the first frame (24 Dec 2026: it counted up goal by goal, so a 1-2 read
// "1-0" for a moment: a wrong result on screen). It lands with one bump, then OUT slams on.
LIVE.result = (stage, d) => {
  const { content } = flat(stage, d, c => scrResult(c, d)); stagger(content.filter(el => !/OUT<\/div>|ARE|HOLD ON/.test(el.outerHTML.slice(0, 600)) || el.querySelector("[style*='font-size:170px']")), 0.05, 0.12);
  const sc = [...stage.querySelectorAll("div")].find(el => /font-size:170px/.test(el.getAttribute("style") || ""));
  if (sc) { sc.classList.add("lv"); ani(sc, [{ transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 320, delay: 300, easing: "ease-out" }); }
  const T = Math.min(0.85, d.dur * 0.42) * 1000;
  [...stage.querySelectorAll("div")].filter(el => /font-size:92px/.test(el.getAttribute("style") || "")).forEach(el => ani(el, [{ opacity: 0, transform: "rotate(-6deg) scale(2.4)" }, { opacity: 1, transform: "rotate(-6deg) scale(1)" }], { duration: 260, delay: T, easing: "cubic-bezier(.5,0,.75,0)" }));
  [...stage.querySelectorAll("div")].filter(el => /font-size:46px;letter-spacing:4px/.test(el.getAttribute("style") || "")).forEach(el => slideIn(el, T / 1000 + 0.2, 0, 40));
};
// YOUR CALL / REACT / OUTRO: Harry's face is the screen; the placeholder breathes, the label slams, the prompt slides up
LIVE.call = (stage, d) => {
  const { rig } = flat(stage, d, c => scrCall(c, d)); BAKE = null; rig.querySelector(".sweep")?.remove();   // Harry's face is the screen: no light sweep
  rig.getAnimations().forEach(a => a.effect.setKeyframes([{ transform: "scale(1)" }, { transform: "scale(1.015)" }]));   // the words start 40 px from the edge: the usual 4% push put them on it by the end of a long call
  const kids = [...rig.children];
  if (kids[0]) slow(ani(kids[0], [{ transform: "scale(1)" }, { transform: "scale(1.06)" }], { duration: d.dur * 1000, easing: "linear" }));
  if (d.label) kids.forEach(el => { const s = el.querySelector("div"); if (s && /^(REACT|YOUR CALL)$/.test(s.textContent)) s.textContent = d.label; });
  if (d.label === "OUTRO") { const ring = [...stage.querySelectorAll("div")].filter(el => el.style.borderRadius === "50%" && el.style.width === "180px"); if (!ring.length) throw new Error("outro: no countdown ring found"); ring.forEach(el => el.remove()); }   // no countdown here: the ring stood empty for 40 seconds
  kids.slice(1).forEach((el, i) => { const st = el.getAttribute("style") || "";
    if (/top:96px/.test(st)) ani(el, [{ opacity: 0, transform: "scale(2)" }, { opacity: 1, transform: "scale(1)" }], { duration: 300, delay: 150, easing: "cubic-bezier(.5,0,.75,0)" });
    else if (/top:830px/.test(st)) slideIn(el, 0.4, 0, 80);
    else if (/right:40px/.test(st)) slideIn(el, 0.3, 80, 0);
    else if (/border-radius:50%/.test(st)) slow(ani(el, [{ transform: "scale(1)" }, { transform: "scale(1.08)" }], { duration: 500, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
    else slideIn(el, 0.1, 0, 20); });
};

window.LIVE = LIVE;
// the glass panels' backdrop blur is redrawn every frame the picture under them moves: in the live video they go
// without it (their own colour is 62-85% solid, so they read the same) - the biggest single cost per frame
const noBlur = () => { if (document.getElementById("nobl")) return; const st = document.createElement("style"); st.id = "nobl"; st.textContent = `[style*="backdrop-filter"]{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}`; document.head.appendChild(st); };
SCR.live = (stage, d) => { noBlur(); document.getAnimations().forEach(a => a.cancel()); TICKS = []; BAKE = null; CUR_DUR = d.dur || 0; window.LOOK3 = true; LIVE[d.kind](stage, d); };
