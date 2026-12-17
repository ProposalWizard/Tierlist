// Screen 1: the island board. A = close to the reference, B = our 3D island, C = night broadcast.
const FX = { s: 1, tx: 0, ty: 0 }; // set by prep()
const rOf = land => (land === S.moment.fromLand || land === S.moment.targetLand) ? 58 : ownerOf(land) === land ? 54 : 43;
// S.flood (live video, 17 Dec): the owners after a capture. A land that changes hands carries its after-colour in
// data-to, so the live renderer can flood it across every layer. Unset, the paths are as before (plus data-l).
const floodCol = (colFn, l) => { const o = S.moment.owner; S.moment.owner = S.flood; try { return colFn(l); } finally { S.moment.owner = o; } };
const fillsSvg = (colFn, only) => S.cells.filter(c => !only || only(c.id)).map(c => { const col = colFn(c.id), to = S.flood && S.flood[c.id] !== ownerOf(c.id) ? floodCol(colFn, c.id) : null;
  return `<path data-l="${c.id}"${to ? ` data-to="${to}"` : ""} d="${P(c.poly, true)}" fill="${col}" stroke="${col}" stroke-width="1.6" stroke-linejoin="round"/>`; }).join("");
const edgesSvg = (pred, style) => S.edges.filter(e => pred(ownerOf(e.a) !== ownerOf(e.b), e)).map(e => `<path d="${P(e.pts)}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${style}/>`).join("");
const coastD = () => P(S.coast, true);
const topEmpires = () => S.board.slice(0, 3);

function drawBoard(stage, opt) { return ({ A: boardA, B: boardB, C: boardC })[opt](stage); }

// ------------------------------------------------------------------ A: close to the reference
function seaA(stage, dim = 0) {
  const r = rng(7); let ticks = "";
  for (let i = 0; i < 46; i++) { const x = 30 + r() * 1860, y = 30 + r() * 1020, dx = (x - 960) / 860, dy = (y - 596) / 480; if (dx * dx + dy * dy < 1.05) continue;
    ticks += `<path d="M${x} ${y} q7 -7 14 0 t14 0" fill="none" stroke="#dff2ff" stroke-width="3" stroke-linecap="round" opacity=".55"/>`; }
  html(stage, `<div class="fill" style="background:radial-gradient(ellipse 75% 70% at 50% 54%, #56b4f2 0%, #3d9be6 40%, #2a7fd3 75%, #1f6cc2 100%)"></div>`);
  html(stage, `<svg class="fill" width="1920" height="1080"><defs><filter id="seaN" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0035 0.006" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.5 -0.62"/></filter></defs>
    <rect width="1920" height="1080" filter="url(#seaN)" opacity=".2"/>${ticks}</svg>`);
}
function boardA(stage, o = {}) {
  const m = S.moment, { s, tx, ty } = FX;
  const col = land => { const c = club(ownerOf(land)).col; return isActive(land) ? c : mix(desat(c, 0.62), "#d2d2d2", 0.36); };
  seaA(stage);
  const med = S.cells.map(c => { const R = rOf(c.id), act = isActive(c.id), k = R * 0.69;
    return `<g transform="translate(${c.bx} ${c.by})"><circle r="${R}" cy="6" fill="rgba(0,0,0,.38)"/><circle r="${R}" fill="${act ? "#fff" : "#ececec"}" stroke="#111" stroke-width="5.5"/>
      <image href="${badge(ownerOf(c.id))}" x="${-k}" y="${-k}" width="${2 * k}" height="${2 * k}" ${act ? "" : 'style="filter:grayscale(1) contrast(1.15)"'}/></g>`; });
  const order = S.cells.map(c => c.id).sort((a, b) => (isActive(a) - isActive(b)) || rOf(a) - rOf(b));
  const al = attackLine(58, 58, 3, 0), ar = arrowPts(al.a, al.b, 30, 76);
  html(stage, `<svg class="fill" width="1920" height="1080"><defs><clipPath id="cc"><path d="${coastD()}"/></clipPath>
    <filter id="b10" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter><filter id="b3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter></defs>
    <g transform="translate(${tx} ${ty}) scale(${s})">
      <path d="${coastD()}" fill="none" stroke="#e9f8ff" stroke-width="54" stroke-linejoin="round" opacity=".5" filter="url(#b10)"/>
      <path d="${coastD()}" fill="none" stroke="#c9f0ff" stroke-width="24" stroke-linejoin="round" opacity=".9" filter="url(#b3)"/>
      <path d="${coastD()}" fill="#111" transform="translate(0 7)"/>
      <g clip-path="url(#cc)">${fillsSvg(col)}
        <g stroke="#fff" stroke-width="24" stroke-linejoin="round" fill="none">${S.cells.filter(c => isActive(c.id)).map(c => `<path d="${P(c.poly, true)}"/>`).join("")}</g>
        ${fillsSvg(col, isActive)}
        ${edgesSvg(d => !d, 'stroke="rgba(0,0,0,.13)" stroke-width="2.2"')}
        ${edgesSvg(d => d, 'stroke="#111" stroke-width="6.5"')}
      </g>
      <path d="${coastD()}" fill="none" stroke="#111" stroke-width="8" stroke-linejoin="round"/>
      ${order.map(i => med[i]).join("")}
      <path d="${P(ar, true)}" fill="#111" transform="translate(0 6)" opacity=".4"/>
      <path d="${P(ar, true)}" fill="#fff" stroke="#111" stroke-width="6" stroke-linejoin="round"/>
    </g></svg>`);
  if (o.bare) return;
  // HUD: black bars like his match card
  const bar = (x, y, w, h, inner, frame = "#b6ff2e") => html(stage, `<div class="abs" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:#0d0d0f;border-radius:20px;border:5px solid ${frame};box-shadow:0 8px 0 rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center;gap:18px">${inner}</div>`);
  bar(36, 26, 268, 86, `<span style="font-size:50px;letter-spacing:1px">GAME ${m.n}</span>`, "#8f6bff");
  bar(1556, 26, 328, 86, `<span style="font-size:50px;color:#b6ff2e">${m.alive.length}</span><span style="font-size:27px;line-height:1.02">CLUBS<br>LEFT</span>`, "#3b6bff");
  const mini = id => `<span style="width:66px;height:66px;border-radius:50%;background:#fff;border:4px solid #111;outline:3px solid #fff;display:flex;align-items:center;justify-content:center"><img src="${badge(id)}" style="max-width:44px;max-height:44px"></span>`;
  bar(486, 22, 948, 94, `${mini(m.att)}<span style="font-size:44px">${NAME(m.att)}</span><span style="font-size:27px;background:#b6ff2e;color:#111;padding:5px 15px;border-radius:10px">ATTACK</span><span style="font-size:44px">${NAME(m.def)}</span>${mini(m.def)}`);
  empiresPanel(stage, "A");
}
function empiresPanel(stage, opt) {
  const rows = topEmpires().map((e, i) => { const c = club(e.id);
    return `<div style="display:flex;align-items:center;gap:12px;height:44px"><span style="width:40px;height:40px;display:flex;align-items:center;justify-content:center"><img src="${badge(e.id)}" style="max-width:40px;max-height:40px"></span>
      <span style="flex:1;font-size:23px;white-space:nowrap">${NAME(e.id)}</span><span style="font-size:26px;min-width:42px;text-align:center;padding:1px 8px;border-radius:8px;background:${opt === "C" ? "rgba(255,255,255,.14)" : c.col};color:${opt === "C" ? "#fff" : ink(c.col)}">${e.lands}</span></div>`; }).join("");
  const sk = { A: "background:#0d0d0f;border:5px solid #ff5a1f;border-radius:20px;box-shadow:0 8px 0 rgba(0,0,0,.28)", B: "background:#0c1210;border-radius:14px;box-shadow:8px 8px 0 #34d058;transform:rotate(-1.5deg)", C: "background:linear-gradient(160deg,rgba(40,62,140,.62),rgba(10,18,56,.72));border:1.5px solid rgba(190,215,255,.38);border-radius:18px;box-shadow:0 16px 40px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.25)" }[opt];
  const head = { A: "color:#ff5a1f", B: "color:#34d058", C: "color:#9fd0ff;letter-spacing:3px" }[opt];
  html(stage, `<div class="abs" style="left:36px;top:${opt === "B" ? 846 : 852}px;width:292px;padding:14px 18px 14px;${sk}"><div style="font-size:19px;letter-spacing:2px;margin-bottom:6px;${head}">BIGGEST EMPIRES</div>${rows}</div>`);
}

// ------------------------------------------------------------------ B: our 3D island
function seaB(stage) {
  html(stage, `<div class="fill" style="background:radial-gradient(ellipse 70% 62% at 50% 58%, #25a06c 0%, #17805a 30%, #0d5a41 60%, #07382b 85%, #052a21 100%)"></div>`);
  html(stage, `<svg class="fill" width="1920" height="1080"><defs><filter id="seaB" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.012" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .8  0 0 0 0 1  0 0 0 0 .85  0 0 0 1.6 -0.7"/></filter>
    <radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient></defs>
    <rect width="1920" height="1080" filter="url(#seaB)" opacity=".1"/><rect width="1920" height="1080" fill="url(#vig)"/></svg>`);
}
function boardB(stage, o = {}) {
  const m = S.moment, Hh = 46, Rr = 40, step = 2;
  seaB(stage);
  const base = land => { const c = club(ownerOf(land)).col; return isActive(land) ? c : mix(desat(c, 0.36), "#1c3a2e", 0.2); };
  const shade = (c, f) => mix(c, "#04140e", 1 - f);
  const persp = html(stage, `<div class="fill" style="perspective:2300px;perspective-origin:960px 250px"></div>`);
  const plane = html(persp, `<div class="abs" style="left:${960 - S.bbox.cx}px;top:${(o.top ?? 132) }px;width:1600px;height:900px;transform-style:preserve-3d;transform-origin:${S.bbox.cx}px ${S.bbox.cy}px;transform:rotateX(43deg) scale(${o.scale ?? 1.03})"></div>`);
  const layer = (z, inner, extra = "") => html(plane, `<svg class="abs" width="1600" height="900" style="left:0;top:0;overflow:visible;transform:translateZ(${z}px);${extra}"><defs><clipPath id="c${Math.round(z * 10)}"><path d="${coastD()}"/></clipPath>
    <filter id="g${Math.round(z * 10)}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter><filter id="s${Math.round(z * 10)}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
    <linearGradient id="lg${Math.round(z * 10)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient></defs>${inner(Math.round(z * 10))}</svg>`);
  // sea shadow, foam, wave rings
  layer(-3, k => `<path d="${coastD()}" fill="#02140e" opacity=".6" transform="translate(0 46)" filter="url(#g${k})"/>
    <g transform="translate(800 450)"><path d="${coastD()}" transform="scale(1.09) translate(-800 -450)" fill="none" stroke="#c9ffe2" stroke-width="3" stroke-dasharray="160 110" stroke-linecap="round" opacity=".16"/></g>
    <path d="${coastD()}" fill="none" stroke="#dcfff0" stroke-width="30" opacity=".55" filter="url(#s${k})"/>`);
  for (let z = 0; z < Hh; z += step) layer(z, k => `<g clip-path="url(#c${k})">${fillsSvg(l => shade(base(l), 0.34 + 0.3 * z / Hh))}</g>`);
  // the top of the island
  const groove = pred => edgesSvg(pred, 'stroke="rgba(4,22,15,.78)" stroke-width="5.5"') + `<g transform="translate(0 2.6)">${edgesSvg(pred, 'stroke="rgba(255,255,255,.22)" stroke-width="1.6"')}</g>`;
  const al = attackLine(0, 0, 44, 44), ar = arrowPts(al.a, al.b, 30, 74, 0.3);
  layer(Hh, k => `<g clip-path="url(#c${k})">${fillsSvg(base)}<rect width="1600" height="900" fill="url(#lg${k})"/>
      ${edgesSvg(d => !d, 'stroke="rgba(4,22,15,.2)" stroke-width="2"')}${groove(d => d)}
      <path d="${coastD()}" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="7"/>
      <g fill="none" stroke-linejoin="round" filter="url(#g${k})">${S.cells.filter(c => isActive(c.id)).map(c => `<path d="${P(c.poly, true)}" stroke="${ownerOf(c.id) === m.att ? "#ffe14a" : "#ffffff"}" stroke-width="30" opacity=".75"/>`).join("")}</g>
      ${S.cells.filter(c => !isActive(c.id)).map(c => `<ellipse cx="${c.bx}" cy="${c.by + 6}" rx="${rOf(c.id) * 0.74}" ry="${rOf(c.id) * 0.5}" fill="#04140e" opacity=".42" filter="url(#s${k})"/>`).join("")}
    </g>`);
  // the two fighting empires rise
  for (let z = Hh + step; z < Hh + Rr; z += step) layer(z, k => `<g clip-path="url(#c${k})">${fillsSvg(l => shade(base(l), 0.36 + 0.3 * (z - Hh) / Rr), isActive)}</g>`);
  const top = Hh + Rr;
  layer(top, k => `<g clip-path="url(#c${k})">${fillsSvg(base, isActive)}
      <g clip-path="url(#a${k})"><rect width="1600" height="900" fill="url(#lg${k})"/></g>
      ${edgesSvg((d, e) => !d && isActive(e.a), 'stroke="rgba(4,22,15,.2)" stroke-width="2"')}${groove((d, e) => d && isActive(e.a) && isActive(e.b))}
      <g fill="none" stroke-linejoin="round" stroke="rgba(255,255,255,.55)" stroke-width="5">${edgesSvg((d, e) => d && (isActive(e.a) !== isActive(e.b)), "")}</g>
      ${S.cells.filter(c => isActive(c.id)).map(c => `<ellipse cx="${c.bx}" cy="${c.by + 6}" rx="${rOf(c.id) * 0.74}" ry="${rOf(c.id) * 0.5}" fill="#04140e" opacity=".42" filter="url(#s${k})"/>`).join("")}
    </g><defs><clipPath id="a${k}">${S.cells.filter(c => isActive(c.id)).map(c => `<path d="${P(c.poly, true)}"/>`).join("")}</clipPath></defs>`);
  // badges stand up on the land (screen-space, sized by depth)
  const marks = S.cells.map(c => html(plane, `<div class="abs" style="left:${c.bx - 50}px;top:${c.by}px;width:100px;height:1px;transform:translateZ(${isActive(c.id) ? top : Hh}px)"></div>`));
  const over = html(stage, `<div class="fill"></div>`);
  const sticker = w => `drop-shadow(${w}px 0 0 #fff) drop-shadow(-${w}px 0 0 #fff) drop-shadow(0 ${w}px 0 #fff) drop-shadow(0 -${w}px 0 #fff)`;
  const list = S.cells.map((c, i) => { const r = marks[i].getBoundingClientRect(); return { c, x: r.left + r.width / 2, y: r.top, k: r.width / 100 }; }).sort((a, b) => a.y - b.y);
  for (const { c, x, y, k } of list) {
    const big = c.id === m.fromLand || c.id === m.targetLand, act = isActive(c.id), sz = (big ? 146 : ownerOf(c.id) === c.id ? 110 : 84) * k * (o.badge ?? 1), lift = big ? 26 : 0;
    if (big) html(over, `<div class="abs" style="left:${x - 4}px;top:${y - lift - 6}px;width:8px;height:${lift + 6}px;background:linear-gradient(#fff,rgba(255,255,255,.2));border-radius:4px"></div>`);
    html(over, `<div class="abs" style="left:${x - sz / 2}px;top:${y - sz * 0.8 - lift}px;width:${sz}px;height:${sz}px;display:flex;align-items:flex-end;justify-content:center">
      <img src="${badge(ownerOf(c.id))}" style="max-width:100%;max-height:100%;filter:${sticker(big ? 3 : 2)} drop-shadow(0 ${big ? 12 : 6}px ${big ? 10 : 5}px rgba(0,0,0,.55))${act ? "" : " saturate(.5) brightness(.86)"}"></div>`);
    c._scr = { x, y: y - sz * 0.8 - lift + sz / 2, r: sz / 2 };
  }
  { // the attack arrow swoops round the side, on top of everything
    const f = club(m.fromLand)._scr, t = club(m.targetLand)._scr, L = Math.hypot(t.x - f.x, t.y - f.y), ux = (t.x - f.x) / L, uy = (t.y - f.y) / L;
    const mine = S.cells.filter(c => ownerOf(c.id) === m.att && c.id !== m.fromLand), gx = mine.reduce((a, c) => a + c._scr.x, 0) / (mine.length || 1), gy = mine.reduce((a, c) => a + c._scr.y, 0) / (mine.length || 1);
    let nx = -uy, ny = ux; if (mine.length && (gx - f.x) * nx + (gy - f.y) * ny < 0) { nx = -nx; ny = -ny; }
    const P0 = [f.x + nx * f.r * 0.9 + ux * f.r * 0.25, f.y + ny * f.r * 0.9 + uy * f.r * 0.25], P2 = [t.x + nx * t.r * 0.86 - ux * t.r * 0.2, t.y + ny * t.r * 0.86 - uy * t.r * 0.2];
    const P1 = [(P0[0] + P2[0]) / 2 + nx * 150, (P0[1] + P2[1]) / 2 + ny * 150];
    const q = k => [(1 - k) * (1 - k) * P0[0] + 2 * k * (1 - k) * P1[0] + k * k * P2[0], (1 - k) * (1 - k) * P0[1] + 2 * k * (1 - k) * P1[1] + k * k * P2[1]];
    const dq = k => { const x = 2 * (1 - k) * (P1[0] - P0[0]) + 2 * k * (P2[0] - P1[0]), y = 2 * (1 - k) * (P1[1] - P0[1]) + 2 * k * (P2[1] - P1[1]), l = Math.hypot(x, y); return [x / l, y / l]; };
    const Lh = [], Rh = [], K = 0.72;
    for (let i = 0; i <= 22; i++) { const k = i / 22 * K, p = q(k), d = dq(k), w = 7 + 13 * (k / K); Lh.push([p[0] - d[1] * w, p[1] + d[0] * w]); Rh.push([p[0] + d[1] * w, p[1] - d[0] * w]); }
    const pk = q(K), dk = dq(K), hw = 46, tip = P2, shape = [...Lh, [pk[0] - dk[1] * hw, pk[1] + dk[0] * hw], tip, [pk[0] + dk[1] * hw, pk[1] - dk[0] * hw], ...Rh.reverse()].map(p => [+p[0].toFixed(1), +p[1].toFixed(1)]);
    html(stage, `<svg class="fill" width="1920" height="1080"><defs><filter id="arS" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter><linearGradient id="arG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe76a"/><stop offset="1" stop-color="#ffb800"/></linearGradient></defs>
      <path d="${P(shape, true)}" fill="#02140e" opacity=".55" filter="url(#arS)" transform="translate(6 16)"/>
      <path d="${P(shape, true)}" fill="#a87400" stroke="#0c1210" stroke-width="9" stroke-linejoin="round" transform="translate(0 8)"/>
      <path d="${P(shape, true)}" fill="url(#arG)" stroke="#0c1210" stroke-width="9" stroke-linejoin="round"/>
      <path d="${P(Lh.slice(3, 20))}" fill="none" stroke="#fffbe0" stroke-width="4" stroke-linecap="round" opacity=".85" transform="translate(${(dk[1] * 5).toFixed(1)} ${(-dk[0] * 5).toFixed(1)})"/></svg>`);
  }
  if (o.bare) return;
  // HUD: tilted label boxes
  const box = (x, y, t, bg, fg, sz, rot, sh = "") => html(stage, `<div class="abs" style="left:${x}px;top:${y}px;padding:2px 20px;background:${bg};color:${fg};font-size:${sz}px;font-style:italic;font-weight:900;white-space:nowrap;transform:rotate(${rot}deg);transform-origin:0 50%;${sh}">${t}</div>`);
  box(40, 30, `GAME ${m.n}`, "#f4efdc", "#0c1210", 60, -2, "box-shadow:8px 8px 0 #0c1210");
  box(46, 122, `${m.alive.length} CLUBS LEFT`, "#34d058", "#0c1210", 36, -2, "box-shadow:6px 6px 0 #0c1210");
  const tw = html(stage, `<div class="abs" style="right:44px;top:30px;display:flex;flex-direction:column;align-items:flex-end;gap:2px"></div>`);
  html(tw, `<div style="padding:2px 22px;background:#0c1210;color:#fff;font-size:56px;font-style:italic;font-weight:900;transform:rotate(1.5deg);box-shadow:8px 8px 0 #ffd23f">${NAME(m.att)} ATTACK</div>`);
  html(tw, `<div style="padding:2px 22px;background:#ffd23f;color:#0c1210;font-size:56px;font-style:italic;font-weight:900;transform:rotate(-1deg) translateX(-18px);box-shadow:8px 8px 0 #0c1210">${NAME(m.def)}</div>`);
  empiresPanel(stage, "B");
}

// ------------------------------------------------------------------ C: night broadcast
function nightC(stage, o = {}) {
  const r = rng(11); let stars = "";
  for (let i = 0; i < 230; i++) { const x = r() * 1920, y = r() * 1080, s = r(); stars += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(0.5 + s * 1.5).toFixed(1)}" fill="#cfe2ff" opacity="${(0.12 + s * 0.5).toFixed(2)}"/>`; }
  let big = ""; for (let i = 0; i < 9; i++) { const x = 140 + r() * 1640, y = 60 + r() * 960; big += `<path d="${star(x, y, 14 + r() * 26, r() * 72)}" fill="#8fb4ff" opacity="${(0.05 + r() * 0.09).toFixed(2)}"/>`; }
  html(stage, `<div class="fill" style="background:radial-gradient(ellipse 70% 65% at 50% 52%, #1a2f8f 0%, #111f6a 30%, #0a1244 62%, #050824 100%)"></div>`);
  html(stage, `<svg class="fill" width="1920" height="1080"><defs><filter id="cb40" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
    <linearGradient id="beamL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9cc4ff" stop-opacity=".55"/><stop offset="1" stop-color="#9cc4ff" stop-opacity="0"/></linearGradient></defs>
    ${stars}${big}
    <g fill="none" stroke="#7fa6ff" opacity=".1" stroke-width="2"><circle cx="960" cy="560" r="640"/><circle cx="960" cy="560" r="820"/><circle cx="960" cy="560" r="1010"/><path d="M-100 300 Q960 -180 2020 300"/><path d="M-100 860 Q960 1340 2020 860"/></g>
    <g filter="url(#cb40)" opacity="${o.beams ?? 0.55}"><path d="M250 -80 L470 -80 L900 1100 L380 1100Z" fill="url(#beamL)"/><path d="M1670 -80 L1450 -80 L1020 1100 L1540 1100Z" fill="url(#beamL)"/></g></svg>`);
}
const glassC = "background:linear-gradient(160deg,rgba(46,70,160,.6),rgba(10,18,56,.74));border:1.5px solid rgba(190,215,255,.4);box-shadow:0 16px 40px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.28);border-radius:18px";
function boardC(stage, o = {}) {
  const m = S.moment, { s, tx, ty } = FX;
  nightC(stage);
  const bright = c => luma(c) < 0.22 ? mix(c, "#7f8cff", 0.35) : c;
  const col = land => { const c = bright(club(ownerOf(land)).col); return isActive(land) ? mix(c, "#ffffff", 0.04) : mix("#0b1545", c, 0.3); };
  const glowCol = id => mix(bright(club(id).col), "#ffffff", 0.45);
  const med = S.cells.map(c => { const R = rOf(c.id) - 1, act = isActive(c.id), k = R * 0.66, big = c.id === m.fromLand || c.id === m.targetLand;
    return `<g transform="translate(${c.bx} ${c.by})">${big ? `<circle r="${R + 16}" fill="none" stroke="${c.id === m.targetLand ? "#ff5d73" : "#ffd76a"}" stroke-width="3" opacity=".8"/><circle r="${R + 30}" fill="none" stroke="${c.id === m.targetLand ? "#ff5d73" : "#ffd76a"}" stroke-width="2" opacity=".35"/>` : ""}
      <circle r="${R + 2}" cy="5" fill="rgba(0,0,10,.55)" filter="url(#cb4)"/><circle r="${R}" fill="url(#medC)" stroke="url(#${act ? "rimG" : "rimS"})" stroke-width="${act ? 4.5 : 3}"/>
      <path d="M${-R * 0.78} ${-R * 0.42} A${R * 0.9} ${R * 0.9} 0 0 1 ${R * 0.78} ${-R * 0.42}" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="2"/>
      <image href="${badge(ownerOf(c.id))}" x="${-k}" y="${-k}" width="${2 * k}" height="${2 * k}" ${act ? "" : 'style="opacity:.82;filter:saturate(.6)"'}/></g>`; });
  const order = S.cells.map(c => c.id).sort((a, b) => (isActive(a) - isActive(b)) || rOf(a) - rOf(b));
  const al = attackLine(58, 58, 8, 6), ar = arrowPts(al.a, al.b, 22, 62, 0.2);
  html(stage, `<svg class="fill" width="1920" height="1080"><defs><clipPath id="cc"><path d="${coastD()}"/></clipPath>
    <filter id="cb4" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter><filter id="cb12" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="12"/></filter><filter id="cb30" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="30"/></filter>
    <radialGradient id="medC" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#27397f"/><stop offset="1" stop-color="#060b25"/></radialGradient>
    <linearGradient id="rimS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6efff"/><stop offset="1" stop-color="#5d6fa8"/></linearGradient>
    <linearGradient id="rimG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c2"/><stop offset="1" stop-color="#d79a1e"/></linearGradient>
    <linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
    <linearGradient id="beamA" gradientUnits="userSpaceOnUse" x1="${al.a[0]}" y1="${al.a[1]}" x2="${al.b[0]}" y2="${al.b[1]}"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>
    <g transform="translate(${tx} ${ty}) scale(${s})">
      <path d="${coastD()}" fill="#4f8dff" opacity=".5" filter="url(#cb30)" transform="translate(0 26)"/>
      <path d="${coastD()}" fill="#030718" transform="translate(0 20)"/><path d="${coastD()}" fill="none" stroke="#3b63c9" stroke-width="2" transform="translate(0 20)" opacity=".8"/>
      <g clip-path="url(#cc)">${fillsSvg(col)}
        <g fill="none" stroke-linejoin="round" filter="url(#cb12)">${S.cells.filter(c => isActive(c.id)).map(c => `<path d="${P(c.poly, true)}" stroke="${glowCol(ownerOf(c.id))}" stroke-width="34" opacity=".9"/>`).join("")}</g>
        ${fillsSvg(col, isActive)}<rect width="1600" height="900" fill="url(#sheen)"/>
        ${edgesSvg(d => !d, 'stroke="rgba(255,255,255,.16)" stroke-width="1.4"')}
        <g filter="url(#cb4)" opacity=".9">${edgesSvg(d => d, 'stroke="#6fb4ff" stroke-width="7"')}</g>
        ${edgesSvg(d => d, 'stroke="#e8f4ff" stroke-width="2.6"')}
      </g>
      <path d="${coastD()}" fill="none" stroke="#6fb4ff" stroke-width="12" stroke-linejoin="round" filter="url(#cb4)"/>
      <path d="${coastD()}" fill="none" stroke="#f2f8ff" stroke-width="3.4" stroke-linejoin="round"/>
      ${order.map(i => med[i]).join("")}
      <path d="${P(ar, true)}" fill="#fff" filter="url(#cb12)" opacity=".9"/><path d="${P(ar, true)}" fill="url(#beamA)" stroke="#fff" stroke-width="2"/>
    </g></svg>`);
  if (o.bare) return;
  const panel = (css, inner) => html(stage, `<div class="abs" style="${css};${glassC};display:flex;align-items:center;justify-content:center;gap:16px">${inner}</div>`);
  panel("left:36px;top:26px;width:250px;height:88px", `<span style="font-size:20px;font-weight:600;letter-spacing:4px;color:#9fd0ff">GAME</span><span style="font-size:54px">${m.n}</span>`);
  panel("left:1594px;top:26px;width:290px;height:88px", `<span style="font-size:54px">${m.alive.length}</span><span style="font-size:20px;font-weight:600;letter-spacing:3px;color:#9fd0ff;line-height:1.15">CLUBS<br>LEFT</span>`);
  const mini = id => `<img src="${badge(id)}" style="max-width:62px;max-height:62px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.6))">`;
  panel("left:510px;top:22px;width:900px;height:96px;gap:20px", `${mini(m.att)}<span style="font-size:42px">${NAME(m.att)}</span><span style="font-size:19px;font-weight:600;letter-spacing:4px;color:#061033;background:linear-gradient(#fff3c2,#e0a52a);padding:6px 14px;border-radius:8px">ATTACKS</span><span style="font-size:42px">${NAME(m.def)}</span>${mini(m.def)}`);
  empiresPanel(stage, "C");
}
