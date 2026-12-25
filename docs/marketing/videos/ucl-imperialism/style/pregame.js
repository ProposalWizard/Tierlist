// Round 3: the pre-game screens in the night broadcast look (Harry: "I do like the night broadcast for the pre games").
// Same night, stars, split-light line and lettering as the island (ucl.js), so it reads as one video.
// round 4: the cards sit over a night stadium from the game's own 3D match (stadium.mjs makes the frames)
const bgStad = stage => { stage.style.setProperty("--ga", window.LOOK2 ? ".62" : ".46"); stage.style.setProperty("--gb", window.LOOK2 ? ".72" : ".66"); html(stage, `<img class="fill" src="${A.out}/stadium/${window.BGF || "f0075"}.png" style="width:1920px;height:1080px;object-fit:cover${window.LOOK2 ? ";filter:brightness(1.6) saturate(1.3) contrast(1.05)" : ""}">`);
  html(stage, `<div class="fill" style="background:radial-gradient(ellipse 75% 70% at 50% 45%, rgba(6,10,58,.1), rgba(2,4,28,.5) 100%),linear-gradient(180deg,rgba(4,8,60,.4),rgba(4,8,60,.08) 40%,rgba(2,4,28,.4))"></div>`); };
const pgBg = (stage, o) => (window.STAD ? bgStad(stage) : bgU(stage, "B1", o));
const glassU = "font-family:U;backdrop-filter:blur(14px) saturate(1.25);background:linear-gradient(160deg,rgba(var(--g1,34,54,170),var(--ga,.62)),rgba(var(--g2,6,10,58),var(--gb,.8)));border:1.5px solid rgba(200,215,255,.42);box-shadow:0 16px 40px rgba(0,0,10,.55),inset 0 1px 0 rgba(255,255,255,.28);border-radius:10px;overflow:hidden";
const prismLine = (h = 5) => `<div class="abs" style="left:0;bottom:0;width:100%;height:${h}px;background:${PRISM}"></div>`;
const brightU = c => luma(c) < 0.22 ? mix(c, "#7f8cff", 0.35) : c;
const topLine = (stage, t) => html(stage, `<div class="abs" style="left:0;top:30px;width:1920px;display:flex;align-items:center;justify-content:center;gap:22px;font-family:U;font-weight:500;font-size:24px;letter-spacing:11px;color:#cfe0ff"><svg width="34" height="34">${prismStar(17, 17, 12, -90, 1, 1.6)}</svg>${t}<svg width="34" height="34">${prismStar(17, 17, 12, -90, 1, 1.6)}</svg></div>`);

function cardU(stage) {
  const D = cardData(), { m } = D; pgBg(stage, { beams: 0.75, quiet: true });
  const ca = brightU(club(m.att).col), cd = brightU(club(m.def).col);
  // one line under each name (25 Dec 2026): a fact about the side, or later in the war what it has done so far (video/facts.mjs).
  // The badges make room for it; with no line on either side the card is exactly the one before
  const F = !!(m.factAtt || m.factDef), bz = F ? 196 : 300;
  const side = (id, lands, home, fact) => `<div style="position:relative;width:${F ? 660 : 600}px;display:flex;flex-direction:column;align-items:center">
      <div style="width:${bz}px;height:${bz}px;display:flex;align-items:center;justify-content:center"><img src="${badge(id)}" style="max-width:100%;max-height:100%;filter:drop-shadow(0 18px 26px rgba(0,0,10,.7))"></div>
      <div style="font-weight:800;font-size:${NAME(id).length > 9 || F ? 70 : 84}px;line-height:1.1;margin-top:${F ? 8 : 16}px;letter-spacing:2px;white-space:nowrap;${FRINGE}"><span class="nm">${NAME(id)}</span></div>
      <div style="${capS};font-size:20px;margin-top:4px">${landsWord(lands)}${home ? " · home land" : ""}</div>${fact ? `
      <div class="fact" style="box-sizing:border-box;width:650px;height:108px;margin-top:12px;display:flex;align-items:center;justify-content:center;background:rgba(2,4,28,.5);border-radius:12px;padding:0 18px"><span class="ft" style="display:block;text-align:center;text-wrap:balance;font-weight:700;font-size:40px;line-height:1.14;color:#fff">${fact}</span></div>` : ""}</div>`;
  // the dugout: manager, shape and style. No team rating on screen (Harry, 16 Dec 2026: "hide ratings")
  const sur = n => (n || "").split(" ").slice(-1)[0].toUpperCase();
  const dug = (coach, form, tag, right, home) => `<div style="flex:1;display:flex;flex-direction:column;align-items:${right ? "flex-start" : "flex-end"};gap:4px">
      <div style="display:flex;align-items:center;gap:14px;flex-direction:${right ? "row" : "row-reverse"}"><span style="font-weight:800;font-size:54px;line-height:1;letter-spacing:2px;white-space:nowrap">${sur(coach)}</span>${home ? `<span style="font-weight:800;font-size:18px;letter-spacing:2px;color:${UC.deep};background:#fff;padding:5px 11px;border-radius:4px;white-space:nowrap">HOME CROWD</span>` : ""}</div>
      <div style="${capS};font-size:20px;letter-spacing:3px;white-space:nowrap">${form}${tag ? " · " + tag : ""}</div></div>`;
  if (hasEras()) { const [p, q] = eraLeft(m.left || m.alive), n = (w, v, c) => `<span style="color:${c}">${w}</span> <span style="font-weight:900;font-size:56px;letter-spacing:0;color:#fff">${v}</span>`;   // the title's own question, as a score
    html(stage, `<div class="abs" data-hud="score" style="left:0;top:14px;width:1920px;height:76px;line-height:76px;text-align:center;font-family:U;font-weight:800;font-size:40px;letter-spacing:4px;white-space:nowrap;color:#dfe9ff;text-shadow:0 4px 12px rgba(2,4,28,.8)">GAME ${m.n}<span style="margin:0 20px">·</span>${n("PAST", p, ERA[0][1])}<span style="margin:0 20px">·</span>${n("PRESENT", q, ERA[1][1])}</div>`); }
  else topLine(stage, `GAME ${m.n} &nbsp;·&nbsp; ${m.alive.length} CLUBS LEFT`);
  html(stage, `<div class="abs" style="left:150px;top:100px;width:1620px;height:622px;${glassU}">
    <div class="abs" style="left:-140px;top:-120px;width:900px;height:700px;background:radial-gradient(closest-side,${rgba(ca, 0.62)},transparent)"></div>
    <div class="abs" style="right:-140px;top:-120px;width:900px;height:700px;background:radial-gradient(closest-side,${rgba(cd, 0.42)},transparent)"></div>
    <svg class="abs" style="left:560px;top:20px" width="500" height="460">${prismStar(250, 222, 205, -90, 0.2, 3)}${prismStar(250, 222, 250, -90, 0.1, 3)}</svg>
    <div class="abs" style="left:0;top:${F ? 22 : 36}px;width:100%;display:flex;justify-content:space-between;padding:0 ${F ? 24 : 40}px">${side(m.att, m.landsAtt, false, m.factAtt)}${side(m.def, m.landsDef, m.homeLand, m.factDef)}</div>
    <div class="abs" style="left:710px;top:${F ? 30 : 96}px;width:200px;height:300px;display:flex;flex-direction:column;align-items:center;justify-content:center">
      <svg width="200" height="60" viewBox="0 0 200 60">${[-2, -1, 0, 1, 2].map(i => `<path d="${star(100 + i * 38, 34 - (2 - Math.abs(i)) * 7, 11)}" fill="#eef3ff" opacity="${1 - Math.abs(i) * 0.22}"/>`).join("")}</svg>
      <div style="font-weight:800;font-size:176px;line-height:1.05;text-shadow:-5px 0 rgba(25,224,255,.9),5px 0 rgba(255,43,214,.9),0 8px 30px rgba(60,110,255,.8)">V</div></div>
    <div class="abs" style="left:0;bottom:0;width:100%;height:136px;border-top:1.5px solid rgba(200,215,255,.3);background:rgba(2,4,28,.42);display:flex;align-items:center;padding:0 60px 4px;gap:26px">
      ${dug(m.coachAtt, m.formAtt, m.tagAtt, false, false)}<div style="${capS};font-size:19px;text-align:center;line-height:1.3;padding:0 18px">the<br>dugout</div>${dug(m.coachDef, m.formDef, m.tagDef, true, m.homeLand)}</div>${prismLine(5)}</div>`);
  // long names (CHELSEA PRESENT, BOURNEMOUTH PRESENT) shrink until 40 px is free on both sides of them; both names the same size
  const nm = [...stage.querySelectorAll(".nm")], wide = F ? 628 : 600;
  for (let f = Math.min(...nm.map(t => parseFloat(getComputedStyle(t).fontSize))); f > 30; f--) { nm.forEach(t => (t.style.fontSize = f + "px")); if (nm.every(t => t.offsetWidth <= wide)) break; }
  // the lines fill their boxes: as big as they can be in two rows, both the same size
  const ft = [...stage.querySelectorAll(".ft")], big = t => t.offsetHeight > 98 || t.scrollWidth > 616;
  for (let f = 40; f > 26 && ft.some(big); f--) ft.forEach(t => (t.style.fontSize = f - 1 + "px"));
  html(stage, `<div class="abs" style="left:150px;top:742px;width:1620px;height:84px;${glassU};display:flex;align-items:center;justify-content:center;gap:28px">
    <span style="${capS};font-size:21px">Winner takes all</span><span style="font-weight:800;font-size:56px;letter-spacing:1px;${FRINGE}">${D.total} LANDS</span><span style="width:2px;height:40px;background:rgba(200,215,255,.35)"></span><span style="${capS};font-size:21px;color:#ff9fb0">Loser is out</span></div>`);
  const risk = (x, id, list, other, n) => html(stage, `<div class="abs" style="left:${x}px;top:846px;width:800px;height:206px;${glassU};padding:14px 26px">
      <div style="${capS};font-size:17px;letter-spacing:3.5px;margin-bottom:6px;white-space:nowrap">If ${NAME(id)} lose · ${NAME(other)} steal ${n} of these</div>
      ${list.map(p => `<div style="display:flex;align-items:center;gap:14px;height:46px"><span style="font-weight:800;font-size:25px;width:54px;text-align:center;border-radius:4px;color:${UC.deep};background:#fff">${p.ovr}</span><span style="width:34px;height:34px;display:flex;align-items:center;justify-content:center"><img src="${badge(fromId(p))}" style="max-width:34px;max-height:34px"></span><span style="font-weight:700;font-size:29px;white-space:nowrap">${p.name.toUpperCase()}</span><span style="${capS};font-size:17px;letter-spacing:2px">${p.pos}</span></div>`).join("")}</div>`);
  risk(150, m.att, m.riskAtt, m.def, D.stealIfDefWins); risk(970, m.def, m.riskDef, m.att, D.stealIfAttWins);
}

// The line-up card: one club's XI on a pitch, names and ratings, stolen players marked with the badge they came from.
function lineupU(stage, which) {
  const m = S.moment, id = which === "def" ? m.def : m.att, xi = which === "def" ? m.xiDef : m.xiAtt, c = club(id), col = brightU(c.col);
  const form = which === "def" ? m.formDef : m.formAtt, coach = which === "def" ? m.coachDef : m.coachAtt;
  pgBg(stage, { beams: 0.7, quiet: true });
  // Any formation, from the XI's slot labels: rows by line (GK, back line, holding, midfield, behind the striker, attack).
  const xs = (window.FAKE_SLOTS ? xi.map((p, i) => ({ ...p, slot: window.FAKE_SLOTS[i], pos: window.FAKE_SLOTS[i] })) : xi).map(p => ({ ...p, slot: (p.slot || p.pos || "CM").toUpperCase() }));
  const core = t => (t.length > 2 && /^[LR]/.test(t) ? t.slice(1) : t), sideOf = t => (/^[LR]/.test(t) && t.length > 1 ? (t[0] === "L" ? -1 : 1) * (["LB", "RB", "LWB", "RWB", "LM", "RM", "LW", "RW"].includes(t) ? 2 : 1) : 0);
  const backs = xs.filter(p => ["CB", "SW"].includes(core(p.slot))).length, ams = xs.filter(p => ["CAM", "AM"].includes(core(p.slot))).length, sts = xs.filter(p => ["ST", "CF", "S", "F"].includes(core(p.slot))).length;
  const lineOf = t => { const c = core(t);
    if (t === "GK") return 0; if (["CB", "SW"].includes(c) || t === "LB" || t === "RB") return 1; if (c === "WB" || t === "LWB" || t === "RWB") return backs >= 3 ? 3 : 1;
    if (["CDM", "DM"].includes(c)) return 2; if (c === "CM" || t === "LM" || t === "RM") return 3; if (["CAM", "AM"].includes(c)) return 4;
    if (t === "LW" || t === "RW") return ams && sts === 1 ? 4 : 5; if (["ST", "CF", "S", "F"].includes(c)) return 5; return 3; };
  const byLine = [[], [], [], [], [], []]; xs.forEach((p, i) => byLine[lineOf(p.slot)].push({ ...p, i }));
  const rows = byLine.filter((r, li) => li === 0 || r.length); rows.forEach(r => r.sort((a, b) => sideOf(a.slot) - sideOf(b.slot) || a.i - b.i));
  if (!byLine[0].length) rows.unshift([]);
  const shape = rows.slice(1).map(r => r.length).join("-");
  topLine(stage, `GAME ${m.n} &nbsp;·&nbsp; LINE-UP`);
  // the pitch, tilted back
  const PW = 900, PH = 1000;
  const persp = html(stage, `<div class="abs" style="left:70px;top:52px;width:${PW}px;height:980px;perspective:1700px;perspective-origin:50% 30%"></div>`);
  const pitch = html(persp, `<div class="abs" style="left:0;top:0;width:${PW}px;height:${PH}px;transform-origin:50% 100%;transform:rotateX(38deg);transform-style:preserve-3d"></div>`);
  html(pitch, `<svg width="${PW}" height="${PH}" style="position:absolute;overflow:visible"><defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c34c0"/><stop offset="1" stop-color="#0b1568"/></linearGradient><filter id="pgl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
    <linearGradient id="ppr" x1="0" y1="0" x2="1" y2="0">${prismStops}</linearGradient></defs>
    <rect x="-8" y="-8" width="${PW + 16}" height="${PH + 16}" rx="10" fill="#6fa0ff" opacity=".6" filter="url(#pgl)"/>
    <rect width="${PW}" height="${PH}" rx="6" fill="url(#pg)" opacity="${window.STAD ? 0.78 : 1}"/>${Array.from({ length: 7 }, (_, i) => `<rect y="${i * PH / 7}" width="${PW}" height="${PH / 14}" fill="#fff" opacity=".045"/>`).join("")}
    <g fill="none" stroke="#eaf1ff" stroke-width="5" opacity=".85"><rect x="24" y="24" width="${PW - 48}" height="${PH - 48}"/><path d="M24 ${PH / 2 - 60}H${PW - 24}"/><circle cx="${PW / 2}" cy="${PH / 2 - 60}" r="120"/>
      <rect x="${PW / 2 - 250}" y="${PH - 24 - 190}" width="500" height="190"/><rect x="${PW / 2 - 110}" y="${PH - 24 - 70}" width="220" height="70"/><rect x="${PW / 2 - 250}" y="24" width="500" height="190"/><rect x="${PW / 2 - 110}" y="24" width="220" height="70"/></g>
    <rect y="${PH - 7}" width="${PW}" height="7" fill="url(#ppr)"/></svg>`);
  const nL = rows.length - 1, ys = rows.map((_, li) => (li === 0 ? PH - 120 : PH - 350 - (nL > 1 ? (li - 1) * 500 / (nL - 1) : 250))), tk = nL >= 5 ? 0.76 : nL === 4 ? 0.86 : 1;
  const marks = []; rows.forEach((r, li) => r.forEach((p, i) => { const x = PW / 2 + (i - (r.length - 1) / 2) * (r.length >= 5 ? 180 : r.length === 4 ? 215 : r.length === 3 ? 250 : 300) * (li === nL && r.length <= 3 ? 1.12 : 1), arc = li && r.length > 2 ? -Math.abs(i - (r.length - 1) / 2) * (r.length >= 4 ? 44 : 26) * (li === 1 ? 1 : 0.6) : 0;
    marks.push({ p, el: html(pitch, `<div class="abs" style="left:${x}px;top:${ys[li] + arc}px;width:1px;height:1px"></div>`) }); }));
  const over = html(stage, `<div class="fill" style="font-family:U"></div>`), ink2 = luma(col) > 0.6 ? UC.deep : "#fff";
  marks.map(k => ({ ...k, r: k.el.getBoundingClientRect() })).sort((a, b) => a.r.top - b.r.top).forEach(({ p, r }) => { const x = r.left, y = r.top, stolen = p.from !== c.key, parts = p.name.split(" "), sur = (/^(j[uú]nior|jr\.?)$/i.test(parts[parts.length - 1]) ? parts[0] : parts.length > 2 && /^(de|van|der|den|di|da|dos|el|al|le|la|ten|von)$/i.test(parts[parts.length - 2]) ? parts.slice(-2).join(" ") : parts[parts.length - 1]).toUpperCase();
    html(over, `<div class="abs" style="left:${x - 110}px;top:${y - 104}px;width:220px;display:flex;flex-direction:column;align-items:center;transform:scale(${tk});transform-origin:50% 104px">
      <div class="abs" style="left:68px;top:92px;width:84px;height:22px;border-radius:50%;background:rgba(0,0,20,.55);filter:blur(5px)"></div>
      <div style="position:relative;width:92px;height:92px"><svg width="92" height="92" viewBox="0 0 92 92" style="filter:drop-shadow(0 6px 8px rgba(0,0,20,.6))"><path d="M30 6 L10 14 L2 34 L16 42 L20 34 V86 H72 V34 L76 42 L90 34 L82 14 L62 6 C58 16 34 16 30 6Z" fill="${col}" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/><path d="M30 6 C34 16 58 16 62 6" fill="none" stroke="${mix(col, "#000", 0.35)}" stroke-width="4"/></svg>
        <div class="abs" style="left:0;top:24px;width:92px;text-align:center;font-weight:800;font-size:36px;color:${ink2}">${p.ovr}</div>
        ${stolen ? `<div class="abs" style="right:-18px;top:-10px;width:44px;height:44px;border-radius:50%;background:#fff;border:2px solid ${UC.deep};display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px ${UC.cyan},0 0 12px ${UC.cyan}"><img src="${badge(fromId(p))}" style="max-width:30px;max-height:30px"></div>` : ""}</div>
      <div style="position:relative;margin-top:4px;padding:1px 12px 4px;background:rgba(2,4,28,.9);border:1.5px solid rgba(200,215,255,.45);border-radius:4px;font-weight:700;font-size:${sur.length > 12 ? 17 : 23}px;letter-spacing:1px;white-space:nowrap">${sur}<div class="abs" style="left:0;bottom:0;width:100%;height:3px;background:${PRISM}"></div></div></div>`); });
  // the team sheet
  html(stage, `<div class="abs" style="left:1040px;top:96px;width:810px;height:952px;${glassU}">
    <div class="abs" style="left:-80px;top:-140px;width:700px;height:520px;background:radial-gradient(closest-side,${rgba(col, 0.6)},transparent)"></div>
    <div style="position:relative;display:flex;align-items:center;gap:26px;padding:26px 34px 18px">
      <div style="width:150px;height:150px;display:flex;align-items:center;justify-content:center"><img src="${badge(id)}" style="max-width:100%;max-height:100%;filter:drop-shadow(0 12px 18px rgba(0,0,10,.65))"></div>
      <div style="flex:1"><div style="font-weight:800;font-size:${NAME(id).length > 9 ? 58 : 76}px;line-height:1.05;letter-spacing:2px;white-space:nowrap;${FRINGE}">${NAME(id)}</div><div style="${capS};font-size:20px;margin-top:6px;white-space:nowrap">${window.FAKE_SLOTS ? shape : form || shape}${coach ? " · " + coach.split(" ").slice(-1)[0] : ""}</div></div>
      </div>
    <div style="position:relative;border-top:1.5px solid rgba(200,215,255,.3)">${xs.map((p, i) => `<div style="display:flex;align-items:center;gap:16px;height:67px;padding:0 34px;${i % 2 ? "" : "background:rgba(255,255,255,.045)"}">
        <span style="${capS};font-size:18px;letter-spacing:2px;width:58px">${p.pos}</span><span style="flex:1;font-weight:700;font-size:31px;white-space:nowrap">${p.name.toUpperCase()}</span>
        ${p.from !== c.key ? `<span style="${capS};font-size:14px;letter-spacing:3px;color:${UC.cyan}">stolen</span><span style="width:40px;height:40px;display:flex;align-items:center;justify-content:center"><img src="${badge(fromId(p))}" style="max-width:38px;max-height:38px"></span>` : ""}
        <span style="font-weight:800;font-size:28px;width:60px;text-align:center;border-radius:4px;color:${UC.deep};background:#fff">${p.ovr}</span></div>`).join("")}</div>
    ${prismLine(6)}</div>`);
}

window.V3 = Object.assign(window.V3 || {}, { "card-C": cardU, "lineup-C": s => lineupU(s, "att"), "lineup2-C": s => lineupU(s, "def"),
  "lineup-T1": s => { window.STAD = 1; window.FAKE_SLOTS = ["GK", "CB", "CB", "CB", "LWB", "CM", "CM", "RWB", "CAM", "CAM", "ST"]; lineupU(s, "att"); }, "lineup-T2": s => { window.STAD = 1; window.FAKE_SLOTS = ["GK", "LB", "CB", "CB", "RB", "CDM", "CDM", "LW", "CAM", "RW", "ST"]; lineupU(s, "att"); },
  "lineup-T3": s => { window.STAD = 1; window.FAKE_SLOTS = ["GK", "CB", "CB", "CB", "LWB", "CDM", "CM", "CM", "RWB", "ST", "ST"]; lineupU(s, "att"); }, "lineup-T4": s => { window.STAD = 1; window.FAKE_SLOTS = ["GK", "LB", "CB", "CB", "RB", "LM", "CM", "CM", "RM", "ST", "ST"]; lineupU(s, "att"); },
  "card-S": s => { window.STAD = 1; cardU(s); }, "lineup-S": s => { window.STAD = 1; lineupU(s, "att"); }, "lineup2-S": s => { window.STAD = 1; lineupU(s, "def"); } });
