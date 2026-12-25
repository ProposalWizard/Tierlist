// Screen 2: the wheel. One slice per club still alive; the pointer (right) has just landed on the attacker.
function wheelGeo(cx, cy, R) {
  const ids = S.moment.alive, n = ids.length, step = 360 / n, kc = ids.indexOf(S.moment.att), rot = -Math.min(5, step * 0.18) - (kc + 0.5) * step;   // rests a touch off centre, always inside the slice (a flat 5 degrees was its very edge with 36 clubs)
  const pt = (deg, r) => [cx + Math.cos(deg * Math.PI / 180) * r, cy + Math.sin(deg * Math.PI / 180) * r];
  const slice = (k, r0 = 0, r1 = R, push = 0) => { const a0 = rot + k * step, a1 = a0 + step, mid = (a0 + a1) / 2, o = pt(mid, push), dx = o[0] - cx, dy = o[1] - cy;
    const A1 = pt(a0, r1), B1 = pt(a1, r1), A0 = pt(a0, r0), B0 = pt(a1, r0), f = p => `${(p[0] + dx).toFixed(1)} ${(p[1] + dy).toFixed(1)}`;
    return `M${f(A0)}L${f(A1)}A${r1} ${r1} 0 0 1 ${f(B1)}L${f(B0)}${r0 ? `A${r0} ${r0} 0 0 0 ${f(A0)}` : ""}Z`; };
  const mid = k => rot + (k + 0.5) * step;
  const bsz = Math.min(132, 2 * Math.PI * R * 0.71 / n * 0.74);
  return { ids, n, step, kc, rot, pt, slice, mid, bsz };
}
function drawWheel(stage, opt) { return ({ A: wheelA, B: wheelB, C: wheelC })[opt](stage); }

function wheelA(stage) {
  const m = S.moment, cx = 650, cy = 566, R = 450, g = wheelGeo(cx, cy, R);
  seaA(stage);
  const sl = g.ids.map((id, k) => k === g.kc ? "" : `<path d="${g.slice(k)}" fill="${club(id).col}" stroke="#111" stroke-width="6" stroke-linejoin="round"/>`).join("");
  const med = g.ids.map((id, k) => { const big = k === g.kc, [x, y] = g.pt(g.mid(k), R * 0.71 + (big ? 22 : 0)), r = g.bsz / 2 * (big ? 1.14 : 1), q = r * 0.69;
    return `<g transform="translate(${x} ${y})"><circle r="${r}" cy="6" fill="rgba(0,0,0,.35)"/><circle r="${r}" fill="#fff" stroke="#111" stroke-width="5.5"/><image href="${badge(id)}" x="${-q}" y="${-q}" width="${2 * q}" height="${2 * q}"/></g>`; }).join("");
  html(stage, `<svg class="fill" width="1920" height="1080"><defs><filter id="wb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10"/></filter></defs>
    <circle cx="${cx}" cy="${cy}" r="${R + 30}" fill="#e9f8ff" opacity=".45" filter="url(#wb)"/>
    <circle cx="${cx}" cy="${cy + 12}" r="${R + 4}" fill="#111" opacity=".85"/>
    ${sl}<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#111" stroke-width="9"/>
    <path d="${g.slice(g.kc, 0, R + 4, 22)}" fill="#fff" stroke="#fff" stroke-width="22" stroke-linejoin="round"/>
    <path d="${g.slice(g.kc, 0, R + 4, 22)}" fill="${club(m.att).col}" stroke="#111" stroke-width="7" stroke-linejoin="round"/>
    ${med}
    <circle cx="${cx}" cy="${cy + 6}" r="88" fill="rgba(0,0,0,.35)"/><circle cx="${cx}" cy="${cy}" r="88" fill="#fff" stroke="#111" stroke-width="8"/>
    <g transform="translate(${cx - 48} ${cy - 60})"><svg width="96" height="116">${cup("#f2c230", "#b98200")}</svg></g>
    <g transform="translate(${cx + R + 44} ${cy})"><path d="M-34 0 L44 -44 L44 44Z" fill="#111" transform="translate(0 8)" opacity=".4"/><path d="M-34 0 L44 -44 L44 44Z" fill="#ffd23f" stroke="#111" stroke-width="7" stroke-linejoin="round"/></g>
    ${[-1, 1].map(sn => `<path d="M${cx + R + 120} ${cy + sn * 70} q16 ${sn * 14} 34 ${sn * 34}" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>`).join("")}
  </svg>`);
  const x0 = 1230, w = 620;
  html(stage, `<div class="abs" style="left:${x0}px;top:150px;width:${w}px;display:flex;flex-direction:column;align-items:center;gap:26px">
    <div style="background:#b6ff2e;color:#111;font-size:46px;padding:4px 34px;border-radius:18px;border:6px solid #111;box-shadow:0 8px 0 rgba(0,0,0,.3)">NEXT UP</div>
    <div style="width:380px;height:380px;border-radius:50%;background:#fff;border:10px solid #111;box-shadow:0 12px 0 rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center"><img src="${badge(m.att)}" style="max-width:262px;max-height:262px"></div>
    <div style="background:#0d0d0f;border:6px solid ${club(m.att).col};border-radius:22px;padding:6px 44px;font-size:84px;line-height:1.15;box-shadow:0 8px 0 rgba(0,0,0,.3)">${NAME(m.att)}</div>
    <div style="display:flex;gap:16px">
      <div style="background:#0d0d0f;border:5px solid #8f6bff;border-radius:18px;padding:6px 24px;font-size:36px"><span style="color:#b6ff2e">${m.landsAtt}</span> LANDS</div>
      <div style="background:#0d0d0f;border:5px solid #3b6bff;border-radius:18px;padding:6px 24px;font-size:36px">XI <span style="color:#b6ff2e">${m.sA.toFixed(1)}</span></div>
    </div></div>`);
  html(stage, `<div class="abs" style="left:36px;top:26px;width:268px;height:86px;background:#0d0d0f;border-radius:20px;border:5px solid #8f6bff;box-shadow:0 8px 0 rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center;font-size:50px;letter-spacing:1px">GAME ${m.n}</div>`);
}

function wheelB(stage) {
  const m = S.moment, cx = 650, cy = 548, R = 440, g = wheelGeo(cx, cy, R), T = 40;
  seaB(stage);
  const sticker = w => `drop-shadow(${w}px 0 0 #fff) drop-shadow(-${w}px 0 0 #fff) drop-shadow(0 ${w}px 0 #fff) drop-shadow(0 -${w}px 0 #fff)`;
  let depth = ""; for (let i = T; i > 0; i -= 2) depth += `<circle cx="${cx}" cy="${cy + i}" r="${R + 14}" fill="${mix("#0c1210", "#1f5d42", 1 - i / T)}"/>`;
  const sl = g.ids.map((id, k) => `<path d="${g.slice(k)}" fill="${k === g.kc ? club(id).col : mix(club(id).col, "#0c1210", 0.16)}"/>`).join("");
  const lines = g.ids.map((_, k) => { const a = g.pt(g.rot + k * g.step, 96), b = g.pt(g.rot + k * g.step, R); return `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="rgba(4,22,15,.8)" stroke-width="6"/><path d="M${a[0]} ${a[1] + 2.5}L${b[0]} ${b[1] + 2.5}" stroke="rgba(255,255,255,.25)" stroke-width="1.6"/>`; }).join("");
  const pegs = g.ids.map((_, k) => { const p = g.pt(g.rot + k * g.step, R + 1); return `<circle cx="${p[0]}" cy="${p[1] + 3}" r="11" fill="#0c1210" opacity=".5"/><circle cx="${p[0]}" cy="${p[1]}" r="10" fill="#f4efdc" stroke="#0c1210" stroke-width="3"/>`; }).join("");
  const arcs = [[R + 54, 196, 238, 0.5], [R + 82, 205, 232, 0.3], [R + 54, 108, 150, 0.5], [R + 82, 116, 142, 0.3], [R + 110, 212, 226, 0.18]].map(([r, a0, a1, op]) => { const A0 = g.pt(a0, r), A1 = g.pt(a1, r); return `<path d="M${A0[0]} ${A0[1]}A${r} ${r} 0 0 1 ${A1[0]} ${A1[1]}" fill="none" stroke="#f4efdc" stroke-width="9" stroke-linecap="round" opacity="${op}"/>`; }).join("");
  html(stage, `<svg class="fill" width="1920" height="1080"><defs><filter id="wbb" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter>
    <radialGradient id="wl" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></radialGradient>
    <clipPath id="wc"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath></defs>
    <ellipse cx="${cx + 20}" cy="${cy + T + 50}" rx="${R + 40}" ry="${R * 0.94}" fill="#02140e" opacity=".6" filter="url(#wbb)"/>
    ${arcs}${depth}
    <circle cx="${cx}" cy="${cy}" r="${R + 14}" fill="#f4efdc"/><circle cx="${cx}" cy="${cy}" r="${R + 14}" fill="none" stroke="#0c1210" stroke-width="5"/>
    <g clip-path="url(#wc)">${sl}
      <path d="${g.slice(g.kc)}" fill="none" stroke="#ffd23f" stroke-width="26" opacity=".95"/>${lines}<rect x="${cx - R}" y="${cy - R}" width="${2 * R}" height="${2 * R}" fill="url(#wl)"/></g>
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#0c1210" stroke-width="6"/>${pegs}
    <g transform="translate(${cx + R + 30} ${cy})">${[14, 10, 6, 2].map(i => `<path d="M-52 0 L46 -52 L46 52Z" fill="#8a5d00" stroke="#0c1210" stroke-width="7" stroke-linejoin="round" transform="translate(0 ${i})"/>`).join("")}<path d="M-52 0 L46 -52 L46 52Z" fill="#ffd23f" stroke="#0c1210" stroke-width="7" stroke-linejoin="round"/><path d="M-26 -4 L30 -34 L30 -14Z" fill="#fff6c9" opacity=".8"/></g>
  </svg>`);
  const over = html(stage, `<div class="fill"></div>`);
  g.ids.map((id, k) => ({ id, k, p: g.pt(g.mid(k), R * 0.7) })).sort((a, b) => a.p[1] - b.p[1]).forEach(({ id, k, p }) => { const big = k === g.kc, sz = g.bsz * (big ? 1.3 : 1);
    html(over, `<div class="abs" style="left:${p[0] - sz / 2}px;top:${p[1] - sz / 2 - (big ? 8 : 0)}px;width:${sz}px;height:${sz}px;display:flex;align-items:center;justify-content:center"><img src="${badge(id)}" style="max-width:100%;max-height:100%;filter:${sticker(2.5)} drop-shadow(0 ${big ? 12 : 7}px ${big ? 8 : 5}px rgba(0,0,0,.5))${big ? "" : " saturate(.85)"}"></div>`); });
  html(over, `<div class="abs" style="left:${cx - 96}px;top:${cy - 96}px;width:192px;height:192px;border-radius:50%;background:#0c1210;box-shadow:0 10px 0 #04140e, 0 18px 26px rgba(0,0,0,.5)"></div>
    <div class="abs" style="left:${cx - 86}px;top:${cy - 86}px;width:172px;height:172px;border-radius:50%;border:7px solid #f4efdc;background:url(${A.brand}/profile-1080.png) center/cover"></div>`);
  const col = html(stage, `<div class="abs" style="left:1210px;top:118px;width:660px;display:flex;flex-direction:column;align-items:center"></div>`);
  html(col, `<div style="background:#34d058;color:#0c1210;font-size:62px;font-style:italic;font-weight:900;padding:0 30px;transform:rotate(-3deg);box-shadow:9px 9px 0 #0c1210">NEXT UP</div>`);
  html(col, `<div style="height:400px;width:400px;margin-top:34px;display:flex;align-items:center;justify-content:center"><img src="${badge(m.att)}" style="max-width:100%;max-height:100%;filter:${sticker(5)} drop-shadow(0 26px 18px rgba(0,0,0,.55))"></div>`);
  html(col, `<div style="background:#0c1210;color:#fff;font-size:104px;line-height:1.12;font-style:italic;font-weight:900;padding:0 36px;margin-top:26px;transform:rotate(2deg);box-shadow:10px 10px 0 #ffd23f">${NAME(m.att)}</div>`);
  html(col, `<div style="display:flex;gap:22px;margin-top:34px;transform:rotate(-1.5deg)"><div style="background:#f4efdc;color:#0c1210;font-size:40px;font-style:italic;font-weight:900;padding:0 22px;box-shadow:6px 6px 0 #0c1210">${m.landsAtt} LANDS</div><div style="background:#f4efdc;color:#0c1210;font-size:40px;font-style:italic;font-weight:900;padding:0 22px;box-shadow:6px 6px 0 #0c1210">XI ${m.sA.toFixed(1)}</div></div>`);
  html(stage, `<div class="abs" style="left:40px;top:30px;padding:2px 20px;background:#f4efdc;color:#0c1210;font-size:60px;font-style:italic;font-weight:900;transform:rotate(-2deg);transform-origin:0 50%;box-shadow:8px 8px 0 #0c1210">GAME ${m.n}</div>`);
}

function wheelC(stage) {
  const m = S.moment, cx = 650, cy = 560, R = 440, g = wheelGeo(cx, cy, R);
  nightC(stage, { beams: 0.4 });
  const bright = c => luma(c) < 0.22 ? mix(c, "#7f8cff", 0.35) : c;
  const sl = g.ids.map((id, k) => `<path d="${g.slice(k, 104, R)}" fill="${k === g.kc ? bright(club(id).col) : mix("#0a1342", bright(club(id).col), 0.42)}"/>`).join("");
  const lines = g.ids.map((_, k) => { const a = g.pt(g.rot + k * g.step, 104), b = g.pt(g.rot + k * g.step, R); return `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`; }).join("");
  let ticks = ""; for (let i = 0; i < 120; i++) { const a = g.pt(i * 3, R + 16), b = g.pt(i * 3, R + (i % 5 ? 24 : 34)); ticks += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`; }
  const med = g.ids.map((id, k) => { const big = k === g.kc, [x, y] = g.pt(g.mid(k), R * 0.72), r = g.bsz / 2 * (big ? 1.12 : 0.98), q = r * 0.66;
    return `<g transform="translate(${x} ${y})">${big ? `<circle r="${r + 14}" fill="#ffd76a" opacity=".55" filter="url(#wg12)"/>` : ""}<circle r="${r}" fill="url(#medC)" stroke="url(#${big ? "rimG" : "rimS"})" stroke-width="${big ? 5 : 3}"/><image href="${badge(id)}" x="${-q}" y="${-q}" width="${2 * q}" height="${2 * q}" ${big ? "" : 'style="opacity:.9"'}/></g>`; }).join("");
  const hubStars = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const p = g.pt(i * 45 - 90, 56); return `<path d="${star(p[0], p[1], 13)}" fill="#e9f2ff"/>`; }).join("");
  const sweep = [[R + 58, 150, 200, 0.5], [R + 58, 215, 250, 0.3], [R + 80, 160, 185, 0.25]].map(([r, a0, a1, op]) => { const A0 = g.pt(a0, r), A1 = g.pt(a1, r); return `<path d="M${A0[0]} ${A0[1]}A${r} ${r} 0 0 1 ${A1[0]} ${A1[1]}" fill="none" stroke="#9fd0ff" stroke-width="4" stroke-linecap="round" opacity="${op}"/>`; }).join("");
  html(stage, `<svg class="fill" width="1920" height="1080"><defs><filter id="wg12" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter><filter id="wg4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter><filter id="wg40" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
    <radialGradient id="medC" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#27397f"/><stop offset="1" stop-color="#060b25"/></radialGradient>
    <linearGradient id="rimS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6efff"/><stop offset="1" stop-color="#5d6fa8"/></linearGradient>
    <linearGradient id="rimG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c2"/><stop offset="1" stop-color="#d79a1e"/></linearGradient>
    <radialGradient id="wsh" cx=".5" cy=".5" r=".5"><stop offset=".25" stop-color="#000" stop-opacity=".4"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></radialGradient>
    <radialGradient id="hub" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#3252c4"/><stop offset="1" stop-color="#070d2e"/></radialGradient></defs>
    <circle cx="${cx}" cy="${cy}" r="${R + 30}" fill="#3f7bff" opacity=".55" filter="url(#wg40)"/>
    <circle cx="${cx}" cy="${cy + 16}" r="${R + 8}" fill="#030718"/>
    ${sl}<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#wsh)"/>
    <path d="${g.slice(g.kc, 104, R)}" fill="none" stroke="#ffe9a8" stroke-width="16" filter="url(#wg12)"/>
    <path d="${lines}" stroke="#6fb4ff" stroke-width="6" filter="url(#wg4)" opacity=".9"/><path d="${lines}" stroke="#e8f4ff" stroke-width="2.2"/>
    <path d="${g.slice(g.kc, 104, R)}" fill="none" stroke="#fff3c2" stroke-width="4"/>
    <circle cx="${cx}" cy="${cy}" r="${R + 4}" fill="none" stroke="#6fb4ff" stroke-width="12" filter="url(#wg4)"/><circle cx="${cx}" cy="${cy}" r="${R + 4}" fill="none" stroke="#f2f8ff" stroke-width="4"/>
    <path d="${ticks}" stroke="#9fc4ff" stroke-width="2" opacity=".6"/>${sweep}
    ${med}
    <circle cx="${cx}" cy="${cy}" r="104" fill="url(#hub)" stroke="#f2f8ff" stroke-width="3.5"/><circle cx="${cx}" cy="${cy}" r="104" fill="none" stroke="#6fb4ff" stroke-width="10" filter="url(#wg4)" opacity=".8"/>
    ${hubStars}<path d="${star(cx, cy, 30)}" fill="#ffd76a"/>
    <g transform="translate(${cx + R + 44} ${cy})"><path d="M-34 0 L40 -40 L40 40Z" fill="#ffd76a" filter="url(#wg12)" opacity=".9"/><path d="M-34 0 L40 -40 L40 40Z" fill="url(#rimG)" stroke="#fff8dc" stroke-width="2.5" stroke-linejoin="round"/></g>
  </svg>`);
  const c = club(m.att);
  html(stage, `<div class="abs" style="left:1236px;top:150px;width:610px;height:800px;${glassC};border-radius:28px;display:flex;flex-direction:column;align-items:center;overflow:hidden">
    <div class="abs" style="left:-60px;top:60px;width:730px;height:480px;background:radial-gradient(closest-side,${rgba(bright(c.col), 0.6)},transparent)"></div>
    <div style="position:relative;margin-top:40px;font-size:26px;font-weight:600;letter-spacing:12px;color:#9fd0ff">NEXT UP</div>
    <div style="position:relative;width:340px;height:340px;margin-top:34px;display:flex;align-items:center;justify-content:center"><img src="${badge(m.att)}" style="max-width:100%;max-height:100%;filter:drop-shadow(0 18px 26px rgba(0,0,0,.6))"></div>
    <div style="position:relative;font-size:96px;line-height:1.1;margin-top:26px;text-shadow:0 4px 20px rgba(0,0,0,.5)">${NAME(m.att)}</div>
    <div style="position:relative;display:flex;width:100%;margin-top:auto;border-top:1.5px solid rgba(190,215,255,.3)">
      ${[[m.landsAtt, "LANDS"], [m.sA.toFixed(1), "XI RATING"]].map(([v, l], i) => `<div style="flex:1;padding:22px 0 26px;text-align:center;${i ? "border-left:1.5px solid rgba(190,215,255,.3)" : ""}"><div style="font-size:66px;line-height:1.05">${v}</div><div style="font-size:19px;font-weight:600;letter-spacing:5px;color:#9fd0ff">${l}</div></div>`).join("")}
    </div></div>`);
  html(stage, `<div class="abs" style="left:36px;top:26px;width:250px;height:88px;${glassC};display:flex;align-items:center;justify-content:center;gap:16px"><span style="font-size:20px;font-weight:600;letter-spacing:4px;color:#9fd0ff">GAME</span><span style="font-size:54px">${m.n}</span></div>`);
}
