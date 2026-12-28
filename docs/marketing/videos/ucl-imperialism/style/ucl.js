// Round 3: the 3D island and the wheel in a Champions League look (our own drawing of it: deep blue night,
// stars, light split into colours at the edges, waves of light). No UEFA logo, starball mark or trophy.
// B1 = night pitch under floodlights. B2 = bolder: blue-to-violet colour, big stars, colour-fringed light waves.
const L3SCALE = 0.84;   // the whole island with sea all round (live video, 17 Dec); measured on the frame
const UC = { navy: "#060a3a", deep: "#02041c", royal: "#1226aa", blue: "#2b4bff", cyan: "#19e0ff", violet: "#7a2bff", pink: "#ff2bd6", amber: "#ff9a3c" };
const PRISM = `linear-gradient(90deg,${UC.cyan},${UC.blue} 28%,${UC.violet} 52%,${UC.pink} 78%,${UC.amber})`;
const prismStops = `<stop offset="0" stop-color="${UC.cyan}"/><stop offset=".3" stop-color="${UC.blue}"/><stop offset=".55" stop-color="${UC.violet}"/><stop offset=".8" stop-color="${UC.pink}"/><stop offset="1" stop-color="${UC.amber}"/>`;
const FRINGE = `text-shadow:-2.5px 0 rgba(25,224,255,.85),2.5px 0 rgba(255,43,214,.85)`;
// a star outline with colour split at its edges (our shared motif)
const prismStar = (cx, cy, r, rot = -90, op = 1, w = 3) => `<g opacity="${op}" fill="none" stroke-linejoin="round"><path d="${star(cx - w, cy, r, rot)}" stroke="${UC.cyan}" stroke-width="${w}"/><path d="${star(cx + w, cy, r, rot)}" stroke="${UC.pink}" stroke-width="${w}"/><path d="${star(cx, cy, r, rot)}" stroke="#fff" stroke-width="${w}"/></g>`;
const starRing = (cx, cy, R, r, n = 8, fill = "#eef3ff") => Array.from({ length: n }, (_, i) => { const a = (i * 360 / n - 90) * Math.PI / 180; return `<path d="${star(cx + Math.cos(a) * R, cy + Math.sin(a) * R, r, i * 360 / n - 90)}" fill="${fill}"/>`; }).join("");
// broadcast panel: square-ish navy box, thin light edge, a line of split light along the bottom
const uPanel = (css, inner, o = {}) => `<div class="abs" style="${css};font-family:U;background:linear-gradient(180deg,rgba(18,30,128,.92),rgba(5,8,46,.94));border:1.5px solid rgba(200,215,255,.42);border-radius:8px;box-shadow:0 14px 34px rgba(0,0,10,.55),inset 0 1px 0 rgba(255,255,255,.25);overflow:hidden;display:flex;align-items:center;justify-content:center;gap:${o.gap ?? 16}px">${inner}<div class="abs" style="left:0;bottom:0;width:100%;height:${o.line ?? 5}px;background:${PRISM}"></div></div>`;
const capS = "font-family:U;font-weight:500;letter-spacing:5px;color:#a9c4ff;text-transform:uppercase";

function bgU(stage, v, o = {}) {
  const r = rng(v === "B1" ? 21 : 33); let stars = "";
  for (let i = 0; i < 200; i++) { const x = r() * 1920, y = r() * (v === "B1" ? 520 : 1080), s = r(); stars += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(0.5 + s * 1.5).toFixed(1)}" fill="#dfe9ff" opacity="${(0.12 + s * 0.5).toFixed(2)}"/>`; }
  if (v === "B1") {
    html(stage, `<div class="fill" style="background:radial-gradient(ellipse 80% 70% at 50% 60%, #14249a 0%, #0c1668 30%, #070c40 60%, #02041c 100%)"></div>`);
    html(stage, `<svg class="fill" width="1920" height="1080"><defs><filter id="ub40" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="38"/></filter><filter id="ub8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
      <linearGradient id="ubeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe0ff" stop-opacity=".75"/><stop offset="1" stop-color="#9cc4ff" stop-opacity="0"/></linearGradient></defs>
      ${stars}${o.quiet ? "" : [[220, 150, 26, -20], [1700, 170, 22, 14], [1180, 60, 14, 30], [640, 90, 16, -8]].map(([x, y, s, ro]) => prismStar(x, y, s, ro - 90, 0.35, 2)).join("")}
      <g filter="url(#ub40)" opacity="${o.beams ?? 0.6}">${[[120, 520, 180], [330, 760, 200], [1800, 1400, 180], [1590, 1160, 200]].map(([x0, x1, w]) => `<path d="M${x0 - 40} -60 L${x0 + 40} -60 L${x1 + w} 1100 L${x1 - w} 1100Z" fill="url(#ubeam)"/>`).join("")}</g>
      ${[120, 330, 1590, 1800].map(x => `<ellipse cx="${x}" cy="6" rx="90" ry="20" fill="#fff" filter="url(#ub8)" opacity=".95"/><ellipse cx="${x}" cy="4" rx="30" ry="7" fill="#fff"/>`).join("")}
    </svg>`);
  } else {
    html(stage, `<div class="fill" style="background:radial-gradient(ellipse 60% 55% at 16% 12%, rgba(25,224,255,.5), transparent 70%),radial-gradient(ellipse 55% 60% at 90% 92%, rgba(255,43,214,.55), transparent 70%),radial-gradient(ellipse 50% 45% at 88% 8%, rgba(122,43,255,.6), transparent 70%),linear-gradient(140deg,#1535e0 0%,#1a22b8 38%,#2a149a 66%,#3a0f86 100%)"></div>`);
    const bigs = [[250, 300, 250, -100], [1660, 240, 190, -70], [1560, 860, 300, -95], [420, 930, 160, -60], [980, 110, 110, -90]];
    html(stage, `<svg class="fill" width="1920" height="1080"><defs><radialGradient id="uvig" cx=".5" cy=".5" r=".75"><stop offset=".5" stop-color="#03052a" stop-opacity="0"/><stop offset="1" stop-color="#03052a" stop-opacity=".6"/></radialGradient></defs>
      ${stars}${bigs.map(([x, y, s, ro]) => prismStar(x, y, s, ro, 0.3, 4) + prismStar(x, y, s * 1.22, ro, 0.14, 3) + prismStar(x, y, s * 1.46, ro, 0.07, 3)).join("")}
      <rect width="1920" height="1080" fill="url(#uvig)"/></svg>`);
  }
}

// ---------------------------------------------------------------- the 3D island
function boardU(stage, v, o = {}) {
  const m = S.moment, Hh = 46, Rr = 40, step = 2, B2 = v === "B2", W4 = !!o.water;
  const L3 = W4 && window.LOOK3;   // 17 Dec (Harry: "the island feels a bit too zoomed and the water isn't obvious enough")
  if (L3) html(stage, `<div class="fill" style="background:radial-gradient(ellipse 75% 70% at 50% 55%,#1f8ff5 0%,#1170e0 45%,#0a4fb8 80%,#073a92 100%)"></div>`); else bgU(stage, v);
  const dark = B2 ? "#0a0a52" : "#030620";
  const base = land => { const c = club(ownerOf(land)).col;
    if (m.bright && !isActive(land)) return desat(c, 0.08);   // the opening: the whole island in full colour, nobody picked out
    if (window.LOOK2) return isActive(land) ? desat(c, -0.15) : mix(desat(c, 0.65), "#0a1250", 0.2);   // 17 Dec: in play at full strength +15%, the rest 35% colour, 20% darker
    return isActive(land) ? c : mix(desat(c, W4 ? 0.1 : 0.3), B2 ? "#1a1f9c" : "#0b1458", W4 ? 0.2 : B2 ? 0.34 : 0.4); };
  const shade = (c, f) => mix(c, dark, 1 - f);
  const persp = html(stage, `<div class="fill" style="perspective:2300px;perspective-origin:960px 250px"></div>`);
  const plane = html(persp, `<div class="abs" style="left:${960 - S.bbox.cx - (L3 ? 60 : 0)}px;top:${L3 ? 92 : 132}px;width:1600px;height:900px;transform-style:preserve-3d;transform-origin:${S.bbox.cx}px ${S.bbox.cy}px;transform:rotateX(${W4 ? o.tilt ?? 30 : 43}deg) scale(${W4 ? o.scale ?? (L3 ? L3SCALE : 0.9) : 1.03})"></div>`);
  const layer = (z, inner) => { const k = Math.round(z * 10) + 1000; return html(plane, `<svg class="abs" width="1600" height="900" style="left:0;top:0;overflow:visible;transform:translateZ(${z}px)"><defs><clipPath id="c${k}"><path d="${cD()}"/></clipPath>
    <filter id="g${k}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter><filter id="s${k}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter><filter id="w${k}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="34"/></filter>
    <linearGradient id="lg${k}" gradientUnits="userSpaceOnUse" gradientTransform="scale(1600 900)" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${B2 ? 0.3 : 0.2}"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
    <linearGradient id="pr${k}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1600" y2="900">${prismStops}</linearGradient>
    <radialGradient id="pf${k}" gradientUnits="userSpaceOnUse" cx="800" cy="450" r="1500"><stop offset="${W4 ? 0.55 : 0.3}" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="${L3 ? 1 : W4 ? 0.25 : 0}"/></radialGradient><mask id="pm${k}"><rect x="-1400" y="-1200" width="4400" height="3300" fill="url(#pf${k})"/></mask></defs>${inner(k)}</svg>`); };
  const N = S.coast.length, smooth = w => P(S.coast.map((_, i) => { let x = 0, y = 0; for (let j = -w; j <= w; j++) { const q = S.coast[(i + j + N) % N]; x += q[0]; y += q[1]; } return [+(x / (2 * w + 1)).toFixed(1), +(y / (2 * w + 1)).toFixed(1)]; }), true);
  const round = smooth(o.round ?? 7), cD = () => (W4 ? round : coastD());
  const softCoast = [smooth(14), smooth(26), smooth(40), smooth(56), smooth(70)];
  const ring = (sc, stroke, w, op, dash = "", i = 0) => `<g transform="translate(${S.bbox.cx} ${S.bbox.cy}) scale(${sc}) translate(${-S.bbox.cx} ${-S.bbox.cy})"><path d="${softCoast[Math.min(i, 4)]}" fill="none" stroke="${stroke}" stroke-width="${w / sc}" stroke-linejoin="round" opacity="${op}" ${dash}/></g>`;
  // the floor: pitch (B1) or waves of light (B2), the island's shadow and glow
  // the sea (round 4): depth colour, stepped shallows, surf on the coast, little waves and glints
  const blob = (sc, i, fill, op) => `<g transform="translate(${S.bbox.cx} ${S.bbox.cy}) scale(${sc}) translate(${-S.bbox.cx} ${-S.bbox.cy})"><path d="${softCoast[i]}" fill="${fill}" opacity="${op}"/></g>`;
  const sea = k => { const r = rng(77); let wv = "", gl = "";
    for (let i = 0; i < 230; i++) { const x = -1000 + r() * 3600, y = -800 + r() * 2500, q = 1.1 + r() * 1.3; wv += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}q${(13 * q).toFixed(0)} ${(-10 * q).toFixed(0)} ${(26 * q).toFixed(0)} 0q${(13 * q).toFixed(0)} ${(10 * q).toFixed(0)} ${(26 * q).toFixed(0)} 0" opacity="${(0.25 + r() * 0.45).toFixed(2)}"/>`; }
    for (let i = 0; i < 70; i++) { const x = -900 + r() * 3400, y = -700 + r() * 2300, q = 7 + r() * 12; gl += `<path d="M${x} ${y - q}L${x + q * 0.22} ${y - q * 0.22}L${x + q} ${y}L${x + q * 0.22} ${y + q * 0.22}L${x} ${y + q}L${x - q * 0.22} ${y + q * 0.22}L${x - q} ${y}L${x - q * 0.22} ${y - q * 0.22}Z" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`.replace(/(\d+\.\d)\d+/g, "$1"); }
    return `<defs><radialGradient id="sea${k}" gradientUnits="userSpaceOnUse" cx="${S.bbox.cx}" cy="${S.bbox.cy}" r="1700">${L3 ? `<stop offset="0" stop-color="#2aa0ff"/><stop offset=".4" stop-color="#1580ee"/><stop offset=".72" stop-color="#0c5fcc"/><stop offset="1" stop-color="#073a92"/>` : `<stop offset="0" stop-color="#2f9dff"/><stop offset=".4" stop-color="#2a66f6"/><stop offset=".72" stop-color="#3230c8"/><stop offset="1" stop-color="#3a169a"/>`}</radialGradient></defs>
      <g mask="url(#pm${k})"><rect x="-1400" y="-1200" width="4400" height="3300" fill="url(#sea${k})"/>
      ${blob(1.52, 4, "#3f86ff", 0.45)}${blob(1.34, 3, "#3fa8ff", 0.6)}${blob(1.2, 2, "#4fd2ff", 0.75)}${blob(1.1, 1, "#96f4ff", 0.92)}
      <g class="sea-w" fill="none" stroke="#eaf6ff" stroke-width="6.5" stroke-linecap="round">${wv}</g><g class="sea-g" fill="#fff">${gl}</g>
      <g class="sea-f">${ring(1.2, "#fff", 5, 0.5, 'stroke-dasharray="70 50" stroke-linecap="round"', 2)}${ring(1.1, "#fff", 7, 0.7, 'stroke-dasharray="110 44" stroke-linecap="round"', 1)}</g></g>
      <path d="${cD()}" fill="#0b1a8c" opacity=".55" transform="translate(0 40)" filter="url(#g${k})"/>
      <path d="${cD()}" fill="none" stroke="#fff" stroke-width="40" opacity=".55" filter="url(#s${k})"/>
      <path class="sea-c" d="${cD()}" fill="none" stroke="#fff" stroke-width="26" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="46 16 22 12" opacity=".95"/>
      <g transform="translate(-4 0)"><path d="${cD()}" fill="none" stroke="${UC.cyan}" stroke-width="20" opacity=".5"/></g><g transform="translate(4 0)"><path d="${cD()}" fill="none" stroke="${UC.pink}" stroke-width="20" opacity=".4"/></g>
      <path d="${cD()}" fill="none" stroke="#fff" stroke-width="14"/>`; };
  if (W4) layer(-4, sea); else
  layer(-4, k => (B2
    ? [1.1, 1.24, 1.42, 1.64].map((sc, i) => `<g transform="translate(${-6 / sc} 0)">${ring(sc, UC.cyan, 5, 0.42 - i * 0.1, "", i)}</g><g transform="translate(${6 / sc} 0)">${ring(sc, UC.pink, 5, 0.42 - i * 0.1, "", i)}</g>${ring(sc, "#fff", 4, 0.6 - i * 0.15, "", i)}`).join("")
    : `<g mask="url(#pm${k})"><g opacity=".5">${Array.from({ length: 22 }, (_, i) => `<rect x="${-1400 + i * 200}" y="-1200" width="100" height="3300" fill="#3558f0" opacity=".3"/>`).join("")}</g>
       <g fill="none" stroke="#dfe9ff" stroke-width="7" opacity=".55"><path d="M800 -1200 V2100"/><circle cx="800" cy="450" r="760"/><rect x="-900" y="-560" width="3400" height="2020"/></g></g>
       ${[1.09, 1.2].map((sc, i) => ring(sc, "#cfe0ff", 3.5, 0.32 - i * 0.14, "", i)).join("")}`)
    + `<path d="${cD()}" fill="${B2 ? "#06073c" : "#01020e"}" opacity=".7" transform="translate(0 46)" filter="url(#g${k})"/>
       <path d="${cD()}" fill="none" stroke="${B2 ? "#ffffff" : "#8fb6ff"}" stroke-width="34" opacity="${B2 ? 0.55 : 0.5}" filter="url(#w${k})"/>`);
  for (let z = 0; z < Hh; z += step) layer(z, k => `<g clip-path="url(#c${k})">${fillsSvg(l => shade(base(l), 0.3 + 0.32 * z / Hh))}</g>${z === 0 ? `<path d="${cD()}" fill="none" stroke="${B2 ? `url(#pr${k})` : "#9cc0ff"}" stroke-width="5" opacity=".9"/>` : ""}`);
  const groove = pred => edgesSvg(pred, `stroke="rgba(2,4,28,.82)" stroke-width="${W4 ? 8 : 5.5}"`) + `<g transform="translate(0 2.6)">${edgesSvg(pred, 'stroke="rgba(255,255,255,.3)" stroke-width="1.6"')}</g>`;
  const shadows = pred => S.cells.filter(c => pred(c.id)).map(c => `<ellipse cx="${c.bx}" cy="${c.by + 6}" rx="${rOf(c.id) * 0.74}" ry="${rOf(c.id) * 0.5}" fill="#01020e" opacity=".45" filter="url(#s%K)"/>`).join("");
  layer(Hh, k => `<g clip-path="url(#c${k})">${fillsSvg(base)}<rect x="-400" y="-300" width="2400" height="1500" fill="url(#lg${k})"/>
      ${edgesSvg(d => !d, 'stroke="rgba(2,4,28,.22)" stroke-width="2"')}${groove(d => d)}
      <path d="${cD()}" fill="none" stroke="${B2 ? `url(#pr${k})` : "rgba(220,232,255,.75)"}" stroke-width="${B2 ? 11 : 8}"/>
      <g fill="none" stroke-linejoin="round" filter="url(#g${k})">${S.cells.filter(c => isActive(c.id)).map(c => `<path d="${P(c.poly, true)}" stroke="${(m.litAtt ? m.litAtt.includes(ownerOf(c.id)) : ownerOf(c.id) === m.att) ? UC.cyan : "#ffffff"}" stroke-width="30" opacity=".8"/>`).join("")}</g>
      ${shadows(l => !isActive(l)).replaceAll("%K", k)}
    </g>`);
  for (let z = Hh + step; z < Hh + Rr; z += step) layer(z, k => `<g clip-path="url(#c${k})">${fillsSvg(l => shade(base(l), 0.36 + 0.3 * (z - Hh) / Rr), isActive)}</g>`);
  const top = Hh + Rr;
  layer(top, k => `<g clip-path="url(#c${k})">${fillsSvg(base, isActive)}
      <g clip-path="url(#a${k})"><rect x="-400" y="-300" width="2400" height="1500" fill="url(#lg${k})"/></g>
      ${edgesSvg((d, e) => !d && isActive(e.a), 'stroke="rgba(2,4,28,.2)" stroke-width="2"')}${groove((d, e) => d && isActive(e.a) && isActive(e.b))}
      <g fill="none" stroke-linejoin="round" stroke="${B2 ? `url(#pr${k})` : "rgba(255,255,255,.75)"}" stroke-width="${B2 ? 7 : 5}">${edgesSvg((d, e) => d && (isActive(e.a) !== isActive(e.b)), "")}</g>
      <g clip-path="url(#a${k})"><path d="${cD()}" fill="none" stroke="${B2 ? `url(#pr${k})` : "rgba(255,255,255,.75)"}" stroke-width="${B2 ? 12 : 9}"/></g>
      ${shadows(isActive).replaceAll("%K", k)}
    </g><defs><clipPath id="a${k}">${S.cells.filter(c => isActive(c.id)).map(c => `<path d="${P(c.poly, true)}"/>`).join("")}</clipPath></defs>`);
  // badges stand on the land
  const marks = S.cells.map(c => html(plane, `<div class="abs" style="left:${c.bx - 50}px;top:${c.by}px;width:100px;height:1px;transform:translateZ(${isActive(c.id) ? top : Hh}px)"></div>`));
  const over = html(stage, `<div class="fill"></div>`);
  const sticker = w => `drop-shadow(${w}px 0 0 #fff) drop-shadow(-${w}px 0 0 #fff) drop-shadow(0 ${w}px 0 #fff) drop-shadow(0 -${w}px 0 #fff)`;
  const fringe = B2 ? ` drop-shadow(-3px 0 0 ${UC.cyan}) drop-shadow(3px 0 0 ${UC.pink})` : "";
  const list = S.cells.map((c, i) => { const r = marks[i].getBoundingClientRect(); return { c, x: r.left + r.width / 2, y: r.top, k: r.width / 100 }; }).sort((a, b) => a.y - b.y);
  for (const { c, x, y, k } of list) {
    const big = m.bigLands ? m.bigLands.includes(c.id) : m.lit !== "none" && (c.id === m.fromLand || (m.lit !== "att" && c.id === m.targetLand)), act = isActive(c.id), sz = (big ? 146 : ownerOf(c.id) === c.id ? 110 : 84) * k, lift = big ? 26 : 0;
    if (big) html(over, `<div class="abs" style="left:${x - 4}px;top:${y - lift - 6}px;width:8px;height:${lift + 6}px;background:linear-gradient(#fff,rgba(255,255,255,.2));border-radius:4px"></div>`);
    html(over, `<div class="abs" data-l="${c.id}" style="left:${x - sz / 2}px;top:${y - sz * 0.8 - lift}px;width:${sz}px;height:${sz}px;display:flex;align-items:flex-end;justify-content:center">
      <img src="${badge(ownerOf(c.id))}" style="max-width:100%;max-height:100%;filter:${sticker(big ? 3 : 2)}${big ? fringe : ""} drop-shadow(0 ${big ? 12 : 6}px ${big ? 10 : 5}px rgba(0,0,20,.6))${act || m.bright ? "" : " saturate(.55) brightness(.85)"}"></div>`);
    c._scr = { x, y: y - sz * 0.8 - lift + sz / 2, r: sz / 2 };
  }
  { // the attack arrow swoops round the side
    const f = club(m.fromLand)._scr, t = club(m.targetLand)._scr, L = Math.hypot(t.x - f.x, t.y - f.y), ux = (t.x - f.x) / L, uy = (t.y - f.y) / L;
    const mine = S.cells.filter(c => ownerOf(c.id) === m.att && c.id !== m.fromLand), gx = mine.reduce((a, c) => a + c._scr.x, 0) / (mine.length || 1), gy = mine.reduce((a, c) => a + c._scr.y, 0) / (mine.length || 1);
    let nx = -uy, ny = ux; if (mine.length && (gx - f.x) * nx + (gy - f.y) * ny < 0) { nx = -nx; ny = -ny; }
    // between two lands at the top of the island it arced up behind the header bar (25 Dec 2026): there it bends the other way
    const topY = n => (f.y + n * f.r * 0.9 + t.y + n * t.r * 0.86) / 2 + n * 75; if (topY(ny) < 185 && topY(-ny) > topY(ny)) { nx = -nx; ny = -ny; }
    const P0 = [f.x + nx * f.r * 0.9 + ux * f.r * 0.25, f.y + ny * f.r * 0.9 + uy * f.r * 0.25], P2 = [t.x + nx * t.r * 0.86 - ux * t.r * 0.2, t.y + ny * t.r * 0.86 - uy * t.r * 0.2];
    const P1 = [(P0[0] + P2[0]) / 2 + nx * 150, (P0[1] + P2[1]) / 2 + ny * 150];
    const q = k => [(1 - k) * (1 - k) * P0[0] + 2 * k * (1 - k) * P1[0] + k * k * P2[0], (1 - k) * (1 - k) * P0[1] + 2 * k * (1 - k) * P1[1] + k * k * P2[1]];
    const dq = k => { const x = 2 * (1 - k) * (P1[0] - P0[0]) + 2 * k * (P2[0] - P1[0]), y = 2 * (1 - k) * (P1[1] - P0[1]) + 2 * k * (P2[1] - P1[1]), l = Math.hypot(x, y); return [x / l, y / l]; };
    const Lh = [], Rh = [], K = 0.72;
    for (let i = 0; i <= 22; i++) { const k = i / 22 * K, p = q(k), d = dq(k), w = 7 + 13 * (k / K); Lh.push([p[0] - d[1] * w, p[1] + d[0] * w]); Rh.push([p[0] + d[1] * w, p[1] - d[0] * w]); }
    const pk = q(K), dk = dq(K), hw = 46, shape = [...Lh, [pk[0] - dk[1] * hw, pk[1] + dk[0] * hw], P2, [pk[0] + dk[1] * hw, pk[1] - dk[0] * hw], ...Rh.slice().reverse()].map(p => [+p[0].toFixed(1), +p[1].toFixed(1)]);
    html(stage, `<svg class="fill" width="1920" height="1080"><defs><filter id="arS" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
      <linearGradient id="arG" gradientUnits="userSpaceOnUse" x1="${P0[0]}" y1="${P0[1]}" x2="${P2[0]}" y2="${P2[1]}">${B2 ? prismStops : `<stop offset="0" stop-color="#bcd4ff"/><stop offset="1" stop-color="#ffffff"/>`}</linearGradient></defs>
      <path d="${P(shape, true)}" fill="${B2 ? UC.pink : UC.cyan}" opacity=".7" filter="url(#arS)"/>
      <path d="${P(shape, true)}" fill="#0a1050" stroke="${UC.deep}" stroke-width="9" stroke-linejoin="round" transform="translate(0 8)"/>
      <path d="${P(shape, true)}" fill="url(#arG)" stroke="${UC.deep}" stroke-width="8" stroke-linejoin="round"/>
      <path d="${P(Lh.slice(3, 20))}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85" transform="translate(${(dk[1] * 5).toFixed(1)} ${(-dk[0] * 5).toFixed(1)})"/></svg>`);
  }
  hudU(stage);
}
// THE COUNT (PL Past & Present, 25 Dec 2026): sides left on each side of the title's own question, in every map shot and on
// the match card. m.left = who is in it (a wildcard side is not, until it wins); a war without Past and Present sides (UCL)
// keeps its one "clubs left" number.
const ERA = [["PAST", "#ffd84a"], ["PRESENT", "#19e0ff"]];
const eraAt = id => (/(PAST|PRESENT)$/.exec(NAME(id)) || [])[1] || null;
const hasEras = () => S.cells.every(c => /(past|present)$/i.test(c.short));
const eraLeft = ids => ERA.map(([e]) => ids.filter(i => eraAt(i) === e).length);
const countBox = ids => uPanel("left:1344px;top:24px;width:540px;height:96px", eraLeft(ids).map((n, i) => `<div class="era" style="display:flex;align-items:center;gap:12px${n ? "" : ";opacity:.45"}"><span style="font-weight:800;font-size:36px;letter-spacing:2px;color:${ERA[i][1]}">${ERA[i][0]}</span><span class="n" style="display:inline-block;font-weight:900;font-size:68px;line-height:1;min-width:${n > 9 ? 78 : 44}px;text-align:center">${n}</span></div>`).join(`<span style="width:2px;height:56px;background:rgba(200,215,255,.35)"></span>`), { gap: 20 });
function hudU(stage) {
  const m = S.moment, two = hasEras(), put = (k, h) => { const el = html(stage, h); el.dataset.hud = k; return el; };
  put("game", uPanel("left:36px;top:28px;width:250px;height:88px", `<span style="${capS};font-size:20px${String(m.n).length > 2 ? ";letter-spacing:2px" : ""}">Game${String(m.n).length > 2 ? "s" : ""}</span><span style="font-weight:800;font-size:${String(m.n).length > 2 ? 40 : 56}px;white-space:nowrap">${m.n}</span>`));
  put("count", two ? countBox(m.left || m.alive) : uPanel("left:1594px;top:28px;width:290px;height:88px", `<span style="font-weight:800;font-size:56px">${m.alive.length}</span><span style="${capS};font-size:19px;letter-spacing:4px;line-height:1.15">${m.alive.length === 1 ? "Club" : "Clubs"}<br>left</span>`));
  const mini = id => `<img src="${badge(id)}" style="flex-shrink:0;max-width:60px;max-height:60px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.6))">`, W = two ? 1030 : 920;
  const bar = put("bar", uPanel(`left:${two ? 300 : 500}px;top:24px;width:${W}px;height:96px`, `${mini(m.att)}<span class="nm" style="font-weight:800;font-size:44px;letter-spacing:1px;white-space:nowrap">${NAME(m.att)}</span><span style="font-weight:800;font-size:20px;letter-spacing:5px;color:${UC.deep};background:#fff;padding:5px 14px;border-radius:4px">ATTACK</span><span class="nm" style="font-weight:800;font-size:44px;letter-spacing:1px;white-space:nowrap">${NAME(m.def)}</span>${mini(m.def)}`, { gap: 20 }));
  // two long names (PL Past & Present) pushed both badges out of the bar: the two names step down together until badges, names and gaps fit (short names are untouched)
  { const w = e => e.getBoundingClientRect().width, nm = [...bar.querySelectorAll(".nm")], mid = nm[0].nextElementSibling; for (let f = 44; f > 24 && w(nm[0]) + w(mid) + w(nm[1]) + 120 + 80 > W - 30; f--) nm.forEach(e => { e.style.fontSize = f - 1 + "px"; }); }
  const rows = topEmpires().map(e => `<div style="display:flex;align-items:center;gap:12px;height:44px;width:100%"><span style="width:40px;height:40px;display:flex;align-items:center;justify-content:center"><img src="${badge(e.id)}" style="max-width:40px;max-height:40px"></span><span style="flex:1;min-width:0;font-weight:700;font-size:24px;white-space:nowrap">${NAME(e.id)}</span><span style="font-weight:800;font-size:26px;min-width:42px;text-align:center;border-radius:4px;background:rgba(255,255,255,.16)">${e.lands}</span></div>`).join("");
  put("empires", uPanel(`left:36px;top:846px;width:${topEmpires().some(e => NAME(e.id).length > 12) ? 380 : 300}px;height:206px;flex-direction:column;align-items:flex-start;padding:10px 18px 16px;gap:2px`, `<div style="${capS};font-size:17px;letter-spacing:4px;margin-bottom:4px">Biggest empires</div>${rows}`, { gap: 2 }));
}

// ---------------------------------------------------------------- the wheel
// the biggest size, up to px, at which a line of text is no wider than w
const fitPx = (t, px, w, wt = 900, ls = 0) => { const c = (fitPx.c ||= document.createElement("canvas").getContext("2d")); c.font = `${wt} ${px}px U`; const m = c.measureText(t).width + ls * t.length; return m > w ? Math.floor((px * w) / m) : px; };
function wheelU(stage, v, o = {}) {
  const m = S.moment, cx = 650, cy = 548, R = 440, g = wheelGeo(cx, cy, R), won = o.unlit ? -1 : g.kc,   // o.unlit: still turning, so no slice may look different (24 Dec: it gave the attacker away)
    T = 40, B2 = v === "B2";
  if (!o.noBg) bgU(stage, v, { beams: 0.5 });
  const sticker = w => `drop-shadow(${w}px 0 0 #fff) drop-shadow(-${w}px 0 0 #fff) drop-shadow(0 ${w}px 0 #fff) drop-shadow(0 -${w}px 0 #fff)`;
  let depth = ""; for (let i = T; i > 0; i -= 2) depth += `<circle cx="${cx}" cy="${cy + i}" r="${R + 16}" fill="${mix(B2 ? "#0a0a52" : "#02041c", B2 ? "#3a2bd0" : "#1a2a9a", 1 - i / T)}"/>`;
  const sl = g.ids.map((id, k) => `<path d="${g.slice(k)}" fill="${k === won ? club(id).col : mix(club(id).col, B2 ? "#1a1f9c" : "#060a3a", B2 ? 0.2 : 0.3)}"/>`).join("");
  const lines = g.ids.map((_, k) => { const a = g.pt(g.rot + k * g.step, 104), b = g.pt(g.rot + k * g.step, R); return `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`; }).join("");
  const pegs = g.ids.map((_, k) => { const p = g.pt(g.rot + k * g.step, R + 2); return `<path d="${star(p[0], p[1], 15, g.rot + k * g.step)}" fill="#fff" stroke="${UC.deep}" stroke-width="2.5" stroke-linejoin="round"/>`; }).join("");
  const waves = [1.1, 1.2, 1.31, 1.43].map((sc, i) => B2
    ? `<circle cx="${cx - 5}" cy="${cy}" r="${R * sc}" fill="none" stroke="${UC.cyan}" stroke-width="5" opacity="${0.5 - i * 0.11}"/><circle cx="${cx + 5}" cy="${cy}" r="${R * sc}" fill="none" stroke="${UC.pink}" stroke-width="5" opacity="${0.5 - i * 0.11}"/><circle cx="${cx}" cy="${cy}" r="${R * sc}" fill="none" stroke="#fff" stroke-width="3.5" opacity="${0.7 - i * 0.16}"/>`
    : `<circle cx="${cx}" cy="${cy}" r="${R * sc}" fill="none" stroke="#cfe0ff" stroke-width="3" opacity="${0.34 - i * 0.08}"/>`).join("");
  const sweep = [[R + 70, 196, 238, 0.6], [R + 100, 205, 232, 0.35], [R + 70, 108, 150, 0.6], [R + 100, 116, 142, 0.35]].map(([r, a0, a1, op]) => { const A0 = g.pt(a0, r), A1 = g.pt(a1, r); return `<path d="M${A0[0]} ${A0[1]}A${r} ${r} 0 0 1 ${A1[0]} ${A1[1]}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity="${op}"/>`; }).join("");
  html(stage, `<svg class="fill" width="1920" height="1080"><defs><filter id="wbb" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="24"/></filter><filter id="wg8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
    <radialGradient id="wl" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></radialGradient>
    <linearGradient id="wpr" x1="0" y1="0" x2="1" y2="1">${prismStops}</linearGradient><linearGradient id="wsil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9fb4e8"/></linearGradient>
    <radialGradient id="hubU" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#2a48e0"/><stop offset="1" stop-color="#050836"/></radialGradient>
    <clipPath id="wc"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath></defs>
    ${waves}
    <ellipse cx="${cx + 20}" cy="${cy + T + 50}" rx="${R + 40}" ry="${R * 0.94}" fill="#01020e" opacity=".6" filter="url(#wbb)"/>
    <circle cx="${cx}" cy="${cy}" r="${R + 30}" fill="${B2 ? "#fff" : "#6fa0ff"}" opacity=".5" filter="url(#wbb)"/>
    ${sweep}${depth}
    <circle cx="${cx}" cy="${cy}" r="${R + 16}" fill="url(#${B2 ? "wpr" : "wsil"})"/><circle cx="${cx}" cy="${cy}" r="${R + 16}" fill="none" stroke="${UC.deep}" stroke-width="4"/>
    <g class="wrot" style="transform-origin:${cx}px ${cy}px"><g clip-path="url(#wc)">${sl}${o.unlit ? "" : `<path d="${g.slice(g.kc)}" fill="none" stroke="#fff" stroke-width="26"/>`}
      <path d="${lines}" stroke="rgba(2,4,28,.85)" stroke-width="6"/><path d="${lines}" stroke="rgba(255,255,255,.3)" stroke-width="1.6" transform="translate(0 2.5)"/></g>
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${UC.deep}" stroke-width="5"/>${pegs}</g><rect x="${cx - R}" y="${cy - R}" width="${2 * R}" height="${2 * R}" fill="url(#wl)" clip-path="url(#wc)"/>
    <circle cx="${cx}" cy="${cy + 10}" r="106" fill="${UC.deep}"/><circle cx="${cx}" cy="${cy}" r="104" fill="url(#hubU)" stroke="url(#${B2 ? "wpr" : "wsil"})" stroke-width="7"/>
    ${starRing(cx, cy, 60, 13)}<path d="${star(cx, cy, 30)}" fill="#fff"/>
    <g transform="translate(${cx + R + 34} ${cy})"><path d="M-52 0 L46 -52 L46 52Z" fill="${B2 ? UC.pink : UC.cyan}" filter="url(#wg8)" opacity=".8"/>${[12, 8, 4].map(i => `<path d="M-52 0 L46 -52 L46 52Z" fill="#1a2a9a" stroke="${UC.deep}" stroke-width="7" stroke-linejoin="round" transform="translate(0 ${i})"/>`).join("")}<path d="M-52 0 L46 -52 L46 52Z" fill="url(#${B2 ? "wpr" : "wsil"})" stroke="${UC.deep}" stroke-width="7" stroke-linejoin="round"/></g>
  </svg>`);
  const over = html(stage, `<div class="fill wrot-b" style="transform-origin:${cx}px ${cy}px"></div>`);
  g.ids.map((id, k) => ({ id, k, p: g.pt(g.mid(k), R * 0.7) })).sort((a, b) => a.p[1] - b.p[1]).forEach(({ id, k, p }) => { const big = k === won, sz = g.bsz * (big ? 1.3 : 1);
    html(over, `<div class="abs" style="left:${p[0] - sz / 2}px;top:${p[1] - sz / 2 - (big ? 8 : 0)}px;width:${sz}px;height:${sz}px;display:flex;align-items:center;justify-content:center"><img src="${badge(id)}" style="max-width:100%;max-height:100%;filter:${sticker(2.5)} drop-shadow(0 ${big ? 12 : 7}px ${big ? 8 : 5}px rgba(0,0,20,.55))${big ? "" : " saturate(.85)"}"></div>`); });
  // next up
  const c = club(m.att), glow = luma(c.col) < 0.22 ? mix(c.col, "#7f8cff", 0.35) : c.col;
  html(stage, `<div class="abs" style="left:1200px;top:110px;width:680px;height:560px;background:radial-gradient(closest-side,${rgba(glow, 0.75)},transparent)"></div>`);
  const two = hasEras();   // the count sits top right (hudU): NEXT UP moves under it, a little smaller
  html(stage, `<div class="abs" style="left:1210px;top:${two ? 184 : 104}px;width:660px;display:flex;flex-direction:column;align-items:center;font-family:U">
    <div style="position:relative;font-weight:800;font-size:34px;letter-spacing:12px;padding:6px 26px 6px 38px;color:${UC.deep};background:#fff;border-radius:4px">NEXT UP<div class="abs" style="left:0;bottom:-6px;width:100%;height:6px;background:${PRISM}"></div></div>
    <div style="height:${two ? 300 : 390}px;width:${two ? 300 : 390}px;margin-top:${two ? 28 : 46}px;display:flex;align-items:center;justify-content:center"><img src="${badge(m.att)}" style="max-width:100%;max-height:100%;filter:${sticker(5)}${B2 ? ` drop-shadow(-5px 0 0 ${UC.cyan}) drop-shadow(5px 0 0 ${UC.pink})` : ""} drop-shadow(0 26px 22px rgba(0,0,20,.6))"></div>
    <div style="font-weight:800;font-size:${two ? fitPx(NAME(m.att), 84, 600, 800, 2) : NAME(m.att).length > 9 ? 88 : 124}px;white-space:nowrap;line-height:1.08;margin-top:${two ? 12 : 22}px;letter-spacing:2px;${FRINGE}">${NAME(m.att)}</div></div>`);
  html(stage, uPanel("left:1300px;top:858px;width:480px;height:140px;gap:0", [[m.landsAtt, "Lands"], [m.sA.toFixed(1), "XI rating"]].map(([val, l], i) => `<div style="flex:1;text-align:center;${i ? "border-left:1.5px solid rgba(200,215,255,.3)" : ""}"><div style="font-weight:800;font-size:60px;line-height:1.05">${val}</div><div style="${capS};font-size:17px">${l}</div></div>`).join(""), { gap: 0 }));
  html(stage, uPanel("left:36px;top:28px;width:250px;height:88px", `<span style="${capS};font-size:20px">Game</span><span style="font-weight:800;font-size:56px">${m.n}</span>`));
}

window.V3 = Object.assign(window.V3 || {}, { "board-B1": s => boardU(s, "B1"), "board-B2": s => boardU(s, "B2"), "wheel-B1": s => wheelU(s, "B1"), "wheel-B2": s => wheelU(s, "B2"), "board-B2w": s => boardU(s, "B2", { water: 1 }) });
