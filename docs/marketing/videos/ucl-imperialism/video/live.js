// LIVE 2D (Harry, 17 Dec 2026: "why is it stills + zooms"): every 2D screen is a real animation, drawn frame by
// frame at 30 fps. A segment is built once (window.drawOne with scr "live"); its moving parts are Web Animations,
// all paused, so liveAt(t) seeks every one of them to the same time. Nothing depends on the clock: the same t is
// always the same frame. TICKS are per-frame jobs the animations cannot do (a score counting up).
// Explaining happens ON the map (Pazjor's way): a lower-third caption pill, never a full-screen text card.
let TICKS = [];
const EOC = "cubic-bezier(.215,.61,.355,1)", EIO = "cubic-bezier(.645,.045,.355,1)", BACK = "cubic-bezier(.34,1.56,.64,1)";
const ani = (el, kf, o) => { const a = el.animate(kf, { fill: "both", easing: EOC, ...o }); a.pause(); a.currentTime = 0; return a; };
window.liveAt = t => { const ms = t * 1000; for (const a of document.getAnimations()) a.currentTime = ms; for (const f of TICKS) f(t); };

// ---------------------------------------------------------------- shared parts
function seaMove(root) {   // the sea is alive: waves drift, foam rings run, the surf on the coast creeps, glints twinkle
  root.querySelectorAll(".sea-w").forEach((g, i) => ani(g, [{ transform: "translate(0px,0px)" }, { transform: `translate(${i % 2 ? -46 : 46}px,-18px)` }], { duration: 2600, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
  root.querySelectorAll(".sea-f path").forEach((p, i) => ani(p, [{ strokeDashoffset: "0px" }, { strokeDashoffset: `${i % 2 ? 240 : -240}px` }], { duration: 2600, iterations: Infinity, easing: "linear" }));
  root.querySelectorAll(".sea-c").forEach(p => ani(p, [{ strokeDashoffset: "0px" }, { strokeDashoffset: "-192px" }], { duration: 4000, iterations: Infinity, easing: "linear" }));
  root.querySelectorAll(".sea-g").forEach(g => ani(g, [{ opacity: 0.35 }, { opacity: 1 }], { duration: 700, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
}
let CUR_DUR = 0, FLATN = 0;
const HUDRE = /left:(36px;top:(28|846)px|500px;top:24px|460px;top:24px|1594px;top:28px)/;
// the island in a camera: cam holds the map (it can push in and pull back), the HUD sits on top and never zooms
function mapCam(stage, m, o = {}) {
  useScene(m); if (o.flood) S.flood = o.flood;
  const rig = html(stage, `<div class="fill" style="transform-origin:960px 540px"></div>`);   // a slow constant drift (1.5% a second) under every push: the map is never a dead still
  o.dur ??= CUR_DUR; if (o.dur) ani(rig, [{ transform: "scale(1)" }, { transform: `scale(${(1 + Math.min(0.015 * o.dur, 0.07)).toFixed(4)})` }], { duration: o.dur * 1000, easing: "linear" });
  const cam = html(rig, `<div class="fill" style="transform-origin:960px 540px"></div>`);
  boardU(cam, "B2", { water: 1 }); S.flood = null;
  const hud = [...cam.children].filter(el => HUDRE.test(el.getAttribute("style") || ""));
  hud.forEach(el => stage.appendChild(el));   // (the HUD never zooms)
  if (o.noArrow !== false) [...cam.querySelectorAll("svg")].filter(s => s.querySelector("#arS")).forEach(s => s.remove());
  if (o.hud === false) hud.forEach(el => el.remove());
  else if (o.hud === "game") hud.filter(el => !/left:36px;top:28px/.test(el.getAttribute("style"))).forEach(el => el.remove());
  seaMove(cam); bakeable(cam);
  return { cam, hud, pos: id => S.cells[id]?._scr };
}
// a push from the whole island into (x, y) and back out: z at the peak, in by a, out from b (shares of dur)
function push(cam, dur, x, y, z = 1.35, a = 0.35, b = 0.8) {
  const cl = (v, m) => Math.max(-m, Math.min(m, v)); z = Math.min(z, 1.45) / 1.07;   // never pull past the edge of the sea picture
  const T = k => `translate(${cl(-(x - 960) * (k - 1) * 1.6, 960 * (k - 1)).toFixed(1)}px,${cl(-(y - 540) * (k - 1) * 1.6, 540 * (k - 1)).toFixed(1)}px) scale(${k})`;   // zooms toward (x, y) and pulls it a little toward the middle
  ani(cam, [{ transform: T(1), offset: 0 }, { transform: T(z), offset: a, easing: "linear" }, { transform: T(z * 1.07), offset: b, easing: EIO }, { transform: T(1), offset: 1 }], { duration: dur * 1000, easing: EIO });
}
const drift = (cam, dur, dx = 30, z = 1.04) => ani(cam, [{ transform: "translate(0px,0px) scale(1)" }, { transform: `translate(${dx}px,-10px) scale(${z})` }], { duration: dur * 1000, easing: "ease-in-out" });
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
    ${head ? `<span style="font-weight:900;font-size:34px;letter-spacing:4px;color:${UC.deep};background:#ffd84a;padding:2px 18px;border-radius:24px;white-space:nowrap">${head}</span>` : ""}<span style="font-weight:800;font-size:${(body || "").length > 60 ? 30 : 36}px;line-height:1.15">${body || ""}</span>${prismLine(4)}</div></div>`);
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
window.bakeSteps = () => BAKE?.steps || [];
window.bakeCount = () => { const B = BAKE; if (!B) return 0; if (B.flat) return (B.steps = ["F"]).length;
  B.steps = ["A", "W", "C", "F0", "F1", "B0", ...B.flood.map((_, i) => "B" + (i + 1))]; return B.steps.length; };
window.bakePrep = i => { const B = BAKE, step = B.steps[i]; bakeCss();
  if (B.flat) { const stage = B.cam.parentElement; for (let e = stage; e && e !== document.body; e = e.parentElement) e.classList.add("bk-up");
    // only the backdrop goes in the picture: it moves on its own (B.move), so still content (the line-up pitch) stays live with the words
    B.still = [...B.cam.children].filter(el => (!B.move || el.classList.contains("fill")) && !el.getAnimations({ subtree: true }).length && !el.querySelector(".lv") && !el.classList.contains("lv"));
    B.still.forEach(el => el.classList.add("bk-c")); document.documentElement.dataset.bake = "C";
    return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(step)))); }
  if (i === 0) { const stage = B.cam.parentElement; stage.classList.add("bk-up");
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
  document.documentElement.dataset.bake = step;
  return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(step))));
};
window.bakeApply = urls => { const B = BAKE; delete document.documentElement.dataset.bake;
  const img = u => { const el = document.createElement("img"); el.src = u; el.className = "abs"; el.style.cssText = "left:0;top:0;width:1920px;height:1080px"; return el; };
  if (B.flat) { const f = img(urls[0]); B.cam.prepend(f); B.still.forEach(el => el.remove()); if (B.move) { f.style.transformOrigin = "960px 540px"; ani(f, B.move, { duration: B.dur * 1000, easing: "linear" }); }
    document.querySelectorAll(BK.map(k => "." + k).join(",")).forEach(el => el.classList.remove(...BK)); BAKE = null; return f.decode(); }
  const [uA, uW, uC, uF0, uF1, ...uB] = urls;
  const a = img(uA), w = img(uW), c = img(uC), f0 = img(uF0), f1 = img(uF1); B.cam.replaceChild(a, B.bg); a.after(w); w.after(f0); f0.after(f1);
  ani(f1, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });   // the foam shimmers between two phases of its crawl (pictures: speed)
  ani(w, [{ transform: "translate(-30px,8px)" }, { transform: "translate(40px,-14px)" }], { duration: 1900, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
  B.layers.forEach(el => el !== B.sea && el.remove());
  if (B.sea) { B.sea.getAnimations({ subtree: true }).forEach(x => x.cancel()); B.sea.remove(); }   // the whole sea is pictures now: A, W, G, F0, F1
  const bs = uB.map(img); let at = B.persp; for (const b of bs) { at.after(b); at = b; }
  if (B.over) { B.still.forEach(el => el.remove()); B.over.prepend(c); }
  document.querySelectorAll(BK.map(k => "." + k).join(",")).forEach(el => el.classList.remove(...BK));
  B.onB?.(bs); BAKE = null;
  return Promise.all([a, w, c, f0, f1, ...bs].map(i => i.decode()));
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
// the rules: on the map, a caption each; THE WHEEL spins the wheel over the map
LIVE.rule = (stage, d) => {
  const { cam, pos } = mapCam(stage, d.snap, { hud: false });
  if (/WHEEL/.test(d.head)) { LIVE.wheel(stage, { ...d, overMap: cam, noLand: true }); }
  else { const f = pos(d.snap.fromLand), t = pos(d.snap.targetLand); if (f && t) push(cam, d.dur, (f.x + t.x) / 2, (f.y + t.y) / 2, 1.3, 0.4, 0.8); else drift(cam, d.dur); }
  pill(stage, d.head, d.body, 0.2);
};
// the wheel spins over the map, slows, lands; NEXT UP comes in when it stops
LIVE.wheel = (stage, d) => {
  if (!d.overMap) drift(mapCam(stage, d.snap, { hud: "game" }).cam, d.dur, 30, 1.05);
  else useScene(d.snap);
  html(stage, `<div class="fill" style="background:radial-gradient(ellipse 60% 75% at 34% 50%,rgba(3,12,60,.55),rgba(3,12,60,.15))"></div>`);
  const W = html(stage, `<div class="fill"></div>`);
  wheelU(W, "B2", { noBg: true });
  [...W.children].filter(el => /left:1300px;top:858px|left:36px;top:28px/.test(el.getAttribute("style") || "")).forEach(el => el.remove());
  const land = d.noLand ? 1 : 0.62, T = d.dur * 1000;
  const turn = d.noLand ? [{ transform: "rotate(0deg)" }, { transform: `rotate(${-140 * d.dur}deg)` }] : [{ transform: "rotate(-1260deg)" }, { transform: "rotate(0deg)" }];
  W.querySelectorAll(".wrot,.wrot-b").forEach(el => ani(el, turn, { duration: T * land, easing: d.noLand ? "linear" : EOC }));
  const next = [...W.children].filter(el => /left:1200px|left:1210px/.test(el.getAttribute("style") || ""));
  if (d.noLand) next.forEach(el => el.remove());
  else next.forEach((el, i) => ani(el, [{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }], { duration: 420, delay: T * land + i * 60, easing: BACK }));
  if (!d.noLand) ani(W, [{ transform: "scale(1)" }, { transform: "scale(1.06)" }], { duration: T * (1 - land), delay: T * land, easing: "ease-out" });   // a slow push once it lands
  if (d.wild && !d.noLand) pill(stage, "WILDCARD", `${NM(d.snap.att)} are back for one match`, land * d.dur);
};
// the attack: the arrow draws itself from the attacker's badge
LIVE.arrow = (stage, d) => {
  const { cam, pos } = mapCam(stage, d.snap, { noArrow: false });
  const f = pos(d.snap.fromLand), t = pos(d.snap.targetLand);
  const svg = [...cam.querySelectorAll("svg")].find(s => s.querySelector("#arS"));
  if (svg && f && t) { const R = Math.hypot(t.x - f.x, t.y - f.y) + 260;
    ani(svg, [{ clipPath: `circle(0px at ${f.x}px ${f.y}px)` }, { clipPath: `circle(${R}px at ${f.x}px ${f.y}px)` }], { duration: 650, delay: 250, easing: EOC });
    [d.snap.fromLand, d.snap.targetLand].forEach((id, j) => { const b = cam.querySelector(`div[data-l="${id}"]`); if (b) ani(b, [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 500, delay: j ? 900 : 100 }); });
    push(cam, d.dur, (f.x + t.x) / 2, (f.y + t.y) / 2, 1.22, 0.45, 0.92); }
};
// the capture: the winner's colour floods the lands border by border, the badge slides into each new land
LIVE.after = (stage, d) => {
  const sn = d.snap, m = { ...sn };
  const won = sn.owner.map((o, l) => (o !== sn.ownerAfter[l] ? l : -1)).filter(l => l >= 0);
  const { cam, pos, hud } = mapCam(stage, m, { flood: sn.ownerAfter });
  const src = d.winner === sn.att ? sn.fromLand : sn.targetLand, depth = bfs(src, won), sp = pos(src);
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
  hud.filter(el => /top:24px/.test(el.getAttribute("style"))).forEach(el => el.remove());
  const bar = html(stage, uPanel("left:460px;top:24px;width:1000px;height:96px", `${bdg(d.winner, 60)}<span style="font-weight:800;font-size:40px;letter-spacing:1px">${d.taken ? `${NM(d.winner)} TAKE ${d.taken} LAND${d.taken === 1 ? "" : "S"}` : `${NM(d.winner)} HOLD ON`}</span>`, { gap: 20 }));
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
  const dx = b.x - a.x, dy = b.y - a.y, T = d.dur * 1000;
  ani(card, [{ opacity: 0, transform: "translate(0px,40px) scale(.3)", offset: 0 }, { opacity: 1, transform: "translate(0px,0px) scale(1)", offset: 0.16, easing: EIO },
    { opacity: 1, transform: "translate(0px,0px) scale(1)", offset: 0.34, easing: EIO }, { opacity: 1, transform: `translate(${dx / 2}px,${dy / 2 - 160}px) scale(1.06)`, offset: 0.58, easing: EIO },
    { opacity: 1, transform: `translate(${dx}px,${dy}px) scale(.9)`, offset: 0.8 }, { opacity: 0, transform: `translate(${dx}px,${dy + 120}px) scale(.15)`, offset: 0.92 }, { opacity: 0, transform: `translate(${dx}px,${dy + 120}px) scale(.15)`, offset: 1 }], { duration: T, easing: "linear" });
  const tb = cam.querySelector(`div[data-l="${d.toLand}"]`); if (tb) ani(tb, [{ transform: "scale(1)" }, { transform: "scale(1.4)" }, { transform: "scale(1)" }], { duration: 500, delay: T * 0.86, easing: BACK });
  pill(stage, "STEAL", `${NM(d.winner)} take ${surn(d.name)} from ${NM(d.loser)}`, 0.1);
};
// ---------------------------------------------------------------- the rest of the film (17 Dec, the full live build)
// an explainer beat ON the map: a push to the land it is about (or a slow drift), a caption pill, a badge that pulses
LIVE.note = (stage, d) => {
  const { cam, pos } = mapCam(stage, d.snap, { hud: d.hud ?? false });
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
  if (/WHEEL/.test(d.head)) { const { cam } = mapCam(stage, d.snap, { hud: false }); drift(cam, d.dur, -30, 1.05); LIVE.wheel(stage, { ...d, overMap: cam, noLand: true }); pill(stage, d.head, d.body, 0.2); return; }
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
    ani(rig, [{ transform: "scale(1)" }, { transform: `scale(${(1 + Math.min(0.04, 0.01 * d.dur)).toFixed(4)})` }], { duration: d.dur * 1000, easing: "linear" });
    const fills = [...cam.children].filter(el => el.classList.contains("fill")), last = fills[fills.length - 1];
    const sw = document.createElement("div"); sw.className = "fill sweep"; sw.style.cssText = "overflow:hidden;pointer-events:none";
    sw.innerHTML = `<div style="position:absolute;top:-300px;left:-900px;width:700px;height:1700px;transform:rotate(18deg);background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.24),rgba(255,255,255,0))"></div>`;
    if (last) last.after(sw); else cam.prepend(sw);
    ani(sw.firstChild, [{ transform: "translateX(0px) rotate(18deg)" }, { transform: "translateX(3600px) rotate(18deg)" }], { duration: 2600, iterations: Infinity, easing: "linear" }); }
  const content = [...cam.children].filter(el => !el.classList.contains("fill"));
  return { rig, cam, content };
}
function stagger(els, at = 0.15, gap = 0.12, dy = 50) { els.forEach((el, i) => slideIn(el, at + i * gap, 0, dy, 420)); }
LIVE.card = (stage, d) => { const { content } = flat(stage, d, c => scrCard(c, d)); stagger(content, 0.1, 0.1); };
LIVE.lineup = (stage, d) => { const { content } = flat(stage, d, c => scrLineup(c, d)); stagger(content, 0.1, 0.08); };
LIVE.window = (stage, d) => { const { content } = flat(stage, d, c => scrWindow(c, d));
  content.forEach(el => { const rows = [...el.children].filter(r => r.tagName === "DIV"); if (rows.length > 2) stagger(rows, 0.3, Math.min(0.5, (d.dur * 0.5) / rows.length), 0); else slideIn(el, 0.1); });
  content.forEach(el => [...el.children].filter(r => r.tagName === "DIV").forEach(r => { r.style.transform = "translateX(0)"; r.getAnimations().forEach(a => a.effect.setKeyframes([{ opacity: 0, transform: "translateX(-120px)" }, { opacity: 1, transform: "translateX(0px)" }])); })); };
LIVE.boot = (stage, d) => { const { content } = flat(stage, d, c => scrBoot(c, d));
  content.forEach(el => { const rows = [...el.children].filter(r => r.tagName === "DIV"); if (rows.length > 1) rows.reverse().forEach((r, i) => slideIn(r, 0.3 + i * 0.45, 160, 0, 450)); else slideIn(el, 0.1); }); };
// the result: the panels come in, the score counts up goal by goal in minute order, OUT slams on
LIVE.result = (stage, d) => {
  const { content } = flat(stage, d, c => scrResult(c, d)); stagger(content.filter(el => !/OUT<\/div>|ARE|HOLD ON/.test(el.outerHTML.slice(0, 600)) || el.querySelector("[style*='font-size:170px']")), 0.05, 0.12);
  const sc = [...stage.querySelectorAll("div")].find(el => /font-size:170px/.test(el.getAttribute("style") || ""));
  const goals = (d.scorers || []).slice().sort((a, b) => a.min - b.min), G = goals.length, t0 = 0.6, gap = Math.min(0.55, (d.dur * 0.45) / Math.max(1, G));
  if (sc) { sc.classList.add("lv"); let last = "";
    TICKS.push(t => { let a = 0, b = 0; goals.forEach((g, i) => { if (t >= t0 + i * gap) g.side === "att" ? a++ : b++; }); const txt = t >= t0 + G * gap ? `${d.score[0]}-${d.score[1]}` : `${a}-${b}`; if (txt !== last) { sc.textContent = txt; last = txt; } });
    goals.forEach((g, i) => ani(sc, [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 260, delay: (t0 + i * gap) * 1000, easing: "ease-out", composite: "add" })); }
  const T = (t0 + G * gap + 0.25) * 1000;
  [...stage.querySelectorAll("div")].filter(el => /font-size:92px/.test(el.getAttribute("style") || "")).forEach(el => ani(el, [{ opacity: 0, transform: "rotate(-6deg) scale(2.4)" }, { opacity: 1, transform: "rotate(-6deg) scale(1)" }], { duration: 260, delay: T, easing: "cubic-bezier(.5,0,.75,0)" }));
  [...stage.querySelectorAll("div")].filter(el => /font-size:46px;letter-spacing:4px/.test(el.getAttribute("style") || "")).forEach(el => slideIn(el, T / 1000 + 0.2, 0, 40));
};
// YOUR CALL / REACT / OUTRO: Harry's face is the screen; the placeholder breathes, the label slams, the prompt slides up
LIVE.call = (stage, d) => {
  const { rig } = flat(stage, d, c => scrCall(c, d)); BAKE = null; rig.querySelector(".sweep")?.remove();   // Harry's face is the screen: no light sweep
  const kids = [...rig.children];
  if (kids[0]) ani(kids[0], [{ transform: "scale(1)" }, { transform: "scale(1.06)" }], { duration: d.dur * 1000, easing: "linear" });
  if (d.label) kids.forEach(el => { const s = el.querySelector("div"); if (s && /^(REACT|YOUR CALL)$/.test(s.textContent)) s.textContent = d.label; });
  kids.slice(1).forEach((el, i) => { const st = el.getAttribute("style") || "";
    if (/top:96px/.test(st)) ani(el, [{ opacity: 0, transform: "scale(2)" }, { opacity: 1, transform: "scale(1)" }], { duration: 300, delay: 150, easing: "cubic-bezier(.5,0,.75,0)" });
    else if (/top:830px/.test(st)) slideIn(el, 0.4, 0, 80);
    else if (/right:40px/.test(st)) slideIn(el, 0.3, 80, 0);
    else if (/border-radius:50%/.test(st)) ani(el, [{ transform: "scale(1)" }, { transform: "scale(1.08)" }], { duration: 500, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    else slideIn(el, 0.1, 0, 20); });
};

window.LIVE = LIVE;
// the glass panels' backdrop blur is redrawn every frame the picture under them moves: in the live video they go
// without it (their own colour is 62-85% solid, so they read the same) - the biggest single cost per frame
const noBlur = () => { if (document.getElementById("nobl")) return; const st = document.createElement("style"); st.id = "nobl"; st.textContent = `[style*="backdrop-filter"]{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}`; document.head.appendChild(st); };
SCR.live = (stage, d) => { noBlur(); document.getAnimations().forEach(a => a.cancel()); TICKS = []; BAKE = null; CUR_DUR = d.dur || 0; window.LOOK3 = true; LIVE[d.kind](stage, d); };
