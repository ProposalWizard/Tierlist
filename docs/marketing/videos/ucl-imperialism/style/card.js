// Screen 3: the match card. Club v club, each XI's rating, what is at stake.
function cardData() {
  const m = S.moment, a = club(m.att), d = club(m.def), base = m.sD - (m.homeLand ? 2 : 0);
  return { m, a, d, total: m.landsAtt + m.landsDef, defBase: base.toFixed(1), attR: m.sA.toFixed(1),
    stealIfAttWins: m.sD - m.sA >= 4 ? 2 : 1, stealIfDefWins: m.sA - m.sD >= 4 ? 2 : 1 };
}
const plural = n => n === 1 ? "1 PLAYER" : n + " PLAYERS";
const fromId = p => S.cells.findIndex(c => c.key === p.from);
function drawCard(stage, opt) { return ({ A: cardA, B: cardB, C: cardC })[opt](stage); }

function cardA(stage) {
  const D = cardData(), { m, a, d } = D;
  const bg = html(stage, `<div class="fill" style="filter:blur(9px) brightness(.5) saturate(1.15);transform:scale(1.06)"></div>`); boardA(bg, { bare: true });
  const side = (id, rating, lands, home) => `<div style="width:420px;display:flex;flex-direction:column;align-items:center;gap:16px">
      <div style="width:300px;height:300px;border-radius:36px;background:#fff;border:7px solid #fff;outline:6px solid #111;box-shadow:0 10px 0 rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center"><img src="${badge(id)}" style="max-width:236px;max-height:236px"></div>
      <div style="display:flex;gap:10px;align-items:center;white-space:nowrap"><span style="background:#fff;color:#111;font-size:34px;padding:2px 16px;border-radius:12px">XI <b style="font-size:42px">${rating}</b></span>${home ? `<span style="background:#b6ff2e;color:#111;font-size:24px;padding:6px 12px;border-radius:10px">+2 HOME</span>` : ""}</div>
      <div style="font-size:28px;color:#cfcfd6;letter-spacing:1px">${lands} LANDS</div></div>`;
  const risk = (id, list, other, n) => `<div style="flex:1;padding:14px 26px"><div style="font-size:22px;letter-spacing:1px;color:#b6ff2e;margin-bottom:6px;white-space:nowrap">IF ${NAME(id)} LOSE, ${NAME(other)} STEAL ${n === 2 ? "2" : "1"} OF:</div>
      ${list.map(p => `<div style="display:flex;align-items:center;gap:12px;height:42px"><span style="background:#fff;color:#111;font-size:25px;width:52px;text-align:center;border-radius:8px">${p.ovr}</span><span style="width:36px;height:36px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center"><img src="${badge(fromId(p))}" style="max-width:25px;max-height:25px"></span><span style="font-size:27px;white-space:nowrap">${p.name.toUpperCase()}</span><span style="font-size:19px;color:#9a9aa6">${p.pos}</span></div>`).join("")}</div>`;
  html(stage, `<div class="abs" style="left:200px;top:44px;width:1520px;height:992px;border-radius:40px;padding:13px;display:flex;flex-direction:column;gap:13px;box-shadow:0 26px 60px rgba(0,0,0,.55);
      background:linear-gradient(90deg,#8f6bff 0 34%,#22c55e 34% 67%,#3b6bff 67%) top/100% 50% no-repeat,linear-gradient(90deg,#ff4b1f 0 30%,#b6ff2e 30% 70%,#3b6bff 70%) bottom/100% 50% no-repeat">
    <div style="height:122px;background:#0b0b0d;border-radius:28px;display:flex;align-items:center;justify-content:center;gap:54px;font-size:78px;letter-spacing:1px"><span>${NAME(m.att)}</span><span style="color:#b6ff2e">V</span><span>${NAME(m.def)}</span></div>
    <div style="flex:1;background:#0b0b0d;border-radius:28px;display:flex;align-items:center;justify-content:space-between;padding:0 70px">
      ${side(m.att, D.attR, m.landsAtt, false)}
      <div style="display:flex;flex-direction:column;align-items:center;gap:8px"><div style="width:150px;height:180px">${cup("#f2c230", "#b98200")}</div><div style="font-size:54px;line-height:1">GAME ${m.n}</div><div style="font-size:24px;color:#ff5a1f;letter-spacing:2px">LOSER IS OUT</div></div>
      ${side(m.def, D.defBase, m.landsDef, m.homeLand)}
    </div>
    <div style="height:196px;background:#0b0b0d;border-radius:28px;display:flex">${risk(m.att, m.riskAtt, m.def, D.stealIfDefWins)}<div style="width:4px;background:#2a2a30;margin:18px 0"></div>${risk(m.def, m.riskDef, m.att, D.stealIfAttWins)}</div>
    <div style="height:92px;border-radius:28px;background:#b6ff2e;border:6px solid #0b0b0d;display:flex;align-items:center;justify-content:center;font-size:52px;color:#0b0b0d;letter-spacing:1px">WINNER TAKES ALL ${D.total} LANDS</div>
  </div>`);
}

function cardB(stage) {
  const D = cardData(), { m } = D;
  const bg = html(stage, `<div class="fill" style="filter:blur(7px) brightness(.42) saturate(.9);transform:scale(1.05)"></div>`); boardB(bg, { bare: true });
  html(stage, `<div class="fill" style="background:radial-gradient(ellipse 60% 55% at 50% 45%, rgba(37,160,108,.35), rgba(5,42,33,.2) 70%, rgba(0,0,0,.35))"></div>`);
  const sticker = w => `drop-shadow(${w}px 0 0 #fff) drop-shadow(-${w}px 0 0 #fff) drop-shadow(0 ${w}px 0 #fff) drop-shadow(0 -${w}px 0 #fff)`;
  const lab = (t, bg, fg, sz, rot, sh, extra = "") => `<div style="background:${bg};color:${fg};font-size:${sz}px;line-height:1.14;font-style:italic;font-weight:900;padding:0 ${Math.round(sz * 0.3)}px;white-space:nowrap;transform:rotate(${rot}deg);box-shadow:${Math.round(sz / 9) + 2}px ${Math.round(sz / 9) + 2}px 0 ${sh};${extra}">${t}</div>`;
  const plinth = (cx, cy, c) => { let s = ""; const side = mix(c, "#04140e", 0.5); for (let i = 46; i > 0; i -= 2) s += `<ellipse cx="${cx}" cy="${cy + i}" rx="238" ry="62" fill="${mix(side, "#04140e", i / 46 * 0.4)}"/>`;
    return `<ellipse cx="${cx + 14}" cy="${cy + 84}" rx="270" ry="66" fill="#02140e" opacity=".65" filter="url(#pb)"/>${s}<ellipse cx="${cx}" cy="${cy}" rx="238" ry="62" fill="${c}" stroke="rgba(255,255,255,.35)" stroke-width="4"/><ellipse cx="${cx}" cy="${cy + 8}" rx="150" ry="34" fill="#04140e" opacity=".4" filter="url(#pb2)"/>`; };
  const X1 = 400, X2 = 1530, PY = 486;
  html(stage, `<svg class="fill" width="1920" height="1080"><defs><filter id="pb" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="16"/></filter><filter id="pb2" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="7"/></filter></defs>
    ${plinth(X1, PY, club(m.att).col)}${plinth(X2, PY, club(m.def).col)}</svg>`);
  const side = (x, id, rating, lands, home, rot) => {
    html(stage, `<div class="abs" style="left:${x - 190}px;top:${PY - 392}px;width:380px;height:380px;display:flex;align-items:flex-end;justify-content:center"><img src="${badge(id)}" style="max-width:100%;max-height:100%;filter:${sticker(5)} drop-shadow(0 22px 14px rgba(0,0,0,.55))"></div>`);
    html(stage, `<div class="abs" style="left:${x - 400}px;top:${PY + 54}px;width:800px;display:flex;flex-direction:column;align-items:center;gap:20px">${lab(NAME(id), "#0c1210", "#fff", NAME(id).length > 8 ? 76 : 92, rot, "#ffd23f")}
      <div style="display:flex;gap:18px;align-items:center;transform:rotate(${-rot / 2}deg)">${lab(`XI ${rating}`, "#f4efdc", "#0c1210", 46, 0, "#0c1210")}${home ? lab("+2 HOME", "#34d058", "#0c1210", 30, 0, "#0c1210") : ""}${lab(`${lands} LANDS`, "#f4efdc", "#0c1210", 30, 0, "#0c1210")}</div></div>`); };
  side(X1, m.att, D.attR, m.landsAtt, false, -2); side(X2, m.def, D.defBase, m.landsDef, m.homeLand, 2);
  html(stage, `<div class="abs" style="left:710px;top:34px;width:500px;display:flex;flex-direction:column;align-items:center;gap:22px">
    <div style="display:flex;gap:18px;align-items:center">${lab(`GAME ${m.n}`, "#f4efdc", "#0c1210", 50, -2, "#0c1210")}${lab(`${m.alive.length} CLUBS LEFT`, "#34d058", "#0c1210", 28, 1.5, "#0c1210")}</div>
    <div style="width:200px;height:200px;background:#ffd23f;transform:rotate(-6deg);box-shadow:12px 12px 0 #0c1210;display:flex;align-items:center;justify-content:center;margin-top:56px"><span style="font-size:178px;line-height:1;font-style:italic;font-weight:900;color:#0c1210;transform:rotate(6deg)">V</span></div>
    ${lab("WINNER TAKES ALL", "#34d058", "#0c1210", 36, -2, "#0c1210", "margin-top:40px")}
    ${lab(`${D.total} LANDS`, "#f4efdc", "#0c1210", 80, 1.5, "#0c1210", "margin-top:-8px")}
    ${lab("LOSER IS OUT", "#0c1210", "#ff6a4d", 32, -1.5, "#ff6a4d", "margin-top:4px")}</div>`);
  const risk = (x, id, list, other, n, rot) => html(stage, `<div class="abs" style="left:${x}px;top:806px;width:700px;background:#0c1210;padding:14px 24px 16px;transform:rotate(${rot}deg);box-shadow:9px 9px 0 #34d058">
      <div style="font-size:23px;font-style:italic;font-weight:900;color:#ffd23f;white-space:nowrap;margin-bottom:6px">IF ${NAME(id)} LOSE, ${NAME(other)} STEAL ${n} OF THESE</div>
      ${list.map(p => `<div style="display:flex;align-items:center;gap:14px;height:46px"><span style="background:#f4efdc;color:#0c1210;font-size:27px;font-weight:900;width:56px;text-align:center">${p.ovr}</span><span style="width:36px;height:36px;display:flex;align-items:center;justify-content:center"><img src="${badge(fromId(p))}" style="max-width:36px;max-height:36px"></span><span style="font-size:29px;white-space:nowrap">${p.name.toUpperCase()}</span><span style="font-size:20px;color:#8fa79b;font-weight:600">${p.pos}</span></div>`).join("")}</div>`);
  risk(60, m.att, m.riskAtt, m.def, D.stealIfDefWins, -1); risk(1160, m.def, m.riskDef, m.att, D.stealIfAttWins, 1);
}

function cardC(stage) {
  const D = cardData(), { m } = D;
  nightC(stage, { beams: 0.75 });
  const bright = c => luma(c) < 0.22 ? mix(c, "#7f8cff", 0.35) : c, ca = bright(club(m.att).col), cd = bright(club(m.def).col);
  const pct = r => Math.max(8, Math.min(100, (r - 60) / 32 * 100));
  const side = (id, rating, lands, home, right) => `<div style="position:relative;width:560px;display:flex;flex-direction:column;align-items:center">
      <div style="width:300px;height:300px;display:flex;align-items:center;justify-content:center"><img src="${badge(id)}" style="max-width:100%;max-height:100%;filter:drop-shadow(0 18px 26px rgba(0,0,0,.65))"></div>
      <div style="font-size:74px;line-height:1.1;margin-top:18px;white-space:nowrap;text-shadow:0 4px 20px rgba(0,0,0,.5)">${NAME(id)}</div>
      <div style="font-size:20px;font-weight:600;letter-spacing:6px;color:#9fd0ff;margin-top:2px">${lands} LANDS${home ? " · HOME LAND" : ""}</div></div>`;
  const meter = (rating, col, right, home) => `<div style="flex:1;display:flex;align-items:center;gap:20px;flex-direction:${right ? "row" : "row-reverse"}">
      <div style="flex:1;height:16px;border-radius:8px;background:rgba(255,255,255,.12);overflow:hidden;display:flex;justify-content:${right ? "flex-start" : "flex-end"}"><div style="width:${pct(+rating)}%;height:100%;border-radius:8px;background:linear-gradient(${right ? 90 : 270}deg,#ffffff,${mix(col, "#ffffff", 0.25)});box-shadow:0 0 16px ${rgba(col, 0.9)}"></div></div>
      <div style="display:flex;align-items:center;gap:12px;flex-direction:${right ? "row" : "row-reverse"}"><span style="font-size:66px;line-height:1">${rating}</span>${home ? `<span style="font-size:18px;font-weight:800;letter-spacing:2px;color:#061033;background:linear-gradient(#fff3c2,#e0a52a);padding:5px 11px;border-radius:7px;white-space:nowrap">+2 HOME</span>` : ""}</div></div>`;
  html(stage, `<div class="abs" style="left:150px;top:112px;width:1620px;height:610px;${glassC};border-radius:30px;overflow:hidden">
    <div class="abs" style="left:-140px;top:-120px;width:900px;height:700px;background:radial-gradient(closest-side,${rgba(ca, 0.6)},transparent)"></div>
    <div class="abs" style="right:-140px;top:-120px;width:900px;height:700px;background:radial-gradient(closest-side,${rgba(cd, 0.42)},transparent)"></div>
    <div class="abs" style="left:0;top:34px;width:100%;display:flex;justify-content:space-between;padding:0 60px">${side(m.att, D.attR, m.landsAtt, false)}${side(m.def, D.defBase, m.landsDef, m.homeLand, true)}</div>
    <div class="abs" style="left:710px;top:70px;width:200px;height:330px;display:flex;flex-direction:column;align-items:center;justify-content:center">
      <svg width="200" height="60" viewBox="0 0 200 60">${[-2, -1, 0, 1, 2].map(i => `<path d="${star(100 + i * 38, 34 - (2 - Math.abs(i)) * 7, 11)}" fill="#e9f2ff" opacity="${1 - Math.abs(i) * 0.22}"/>`).join("")}</svg>
      <div style="font-size:170px;line-height:1.05;font-weight:900;background:linear-gradient(#ffffff,#8fa6e6);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 6px 18px rgba(80,140,255,.7))">V</div></div>
    <div class="abs" style="left:0;bottom:0;width:100%;height:132px;border-top:1.5px solid rgba(190,215,255,.3);background:rgba(4,9,34,.35);display:flex;align-items:center;padding:0 60px;gap:26px">
      ${meter(D.attR, ca, false, false)}<div style="font-size:19px;font-weight:600;letter-spacing:5px;color:#9fd0ff;text-align:center;line-height:1.3">XI<br>RATING</div>${meter(D.defBase, cd, true, m.homeLand)}</div>
  </div>`);
  html(stage, `<div class="abs" style="left:150px;top:742px;width:1620px;height:84px;${glassC};border-radius:20px;display:flex;align-items:center;justify-content:center;gap:26px;font-size:40px">
    <span style="font-size:20px;font-weight:600;letter-spacing:6px;color:#9fd0ff">WINNER TAKES ALL</span><span style="background:linear-gradient(#fff3c2,#e0a52a);-webkit-background-clip:text;color:transparent;font-size:54px">${D.total} LANDS</span><span style="width:2px;height:40px;background:rgba(190,215,255,.35)"></span><span style="font-size:20px;font-weight:600;letter-spacing:6px;color:#ff8d9b">LOSER IS OUT</span></div>`);
  const risk = (x, id, list, other, n) => html(stage, `<div class="abs" style="left:${x}px;top:846px;width:800px;height:206px;${glassC};border-radius:20px;padding:14px 26px">
      <div style="font-size:17px;font-weight:600;letter-spacing:3.5px;color:#9fd0ff;margin-bottom:6px;white-space:nowrap">IF ${NAME(id)} LOSE · ${NAME(other)} STEAL ${n} OF THESE</div>
      ${list.map(p => `<div style="display:flex;align-items:center;gap:14px;height:46px"><span style="font-size:25px;width:54px;text-align:center;border-radius:8px;color:#061033;background:linear-gradient(#fff3c2,#e0a52a)">${p.ovr}</span><span style="width:34px;height:34px;display:flex;align-items:center;justify-content:center"><img src="${badge(fromId(p))}" style="max-width:34px;max-height:34px"></span><span style="font-size:28px;white-space:nowrap">${p.name.toUpperCase()}</span><span style="font-size:18px;font-weight:600;letter-spacing:2px;color:#9fd0ff">${p.pos}</span></div>`).join("")}</div>`);
  risk(150, m.att, m.riskAtt, m.def, D.stealIfDefWins); risk(970, m.def, m.riskDef, m.att, D.stealIfAttWins);
  html(stage, `<div class="abs" style="left:0;top:34px;width:1920px;text-align:center;font-size:24px;font-weight:600;letter-spacing:12px;color:#cfe2ff">GAME ${m.n} <span style="color:#ffd76a">★</span> ${m.alive.length} CLUBS LEFT</div>`);
}
