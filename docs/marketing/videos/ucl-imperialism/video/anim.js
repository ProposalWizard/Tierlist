// The animatic's screens. Reuses the agreed style code (../style: board-B2w island, wheel-B2, card-S, lineup-S)
// and adds the screens the stills tests never drew: 3D slot cards, result, steal, YOUR CALL, window, boot, winner.
// Every frame says PRACTICE WAR. Drawn at 1920x1080 and shot at 1280x720.
let BASE = null, SEG = null;
const NM = i => (BASE.cells[i] || {}).short?.toUpperCase() || "";
const COL = i => brightU(BASE.cells[i].col);
// a badge that is one dark colour with nothing round it (the navy cockerel, the red tree) disappears on our blue glass: a thin white rim, as on the map
const RIM = /^(SPURS|TOTTENHAM|FOREST|LIVERPOOL)( (PAST|PRESENT))?$/, rimOf = (id, sz) => { const w = Math.max(1, sz / 90).toFixed(1); return RIM.test(NM(id)) ? `drop-shadow(0 0 ${w}px #fff) `.repeat(3) : ""; };
const big = (id, sz) => `<img src="${badge(id)}" style="max-width:${sz}px;max-height:${sz}px;filter:${rimOf(id, sz)}drop-shadow(0 12px 18px rgba(0,0,10,.65))">`;
const bdg = (id, sz) => `<span style="width:${sz}px;height:${sz}px;display:inline-flex;align-items:center;justify-content:center">${big(id, sz)}</span>`;
const surn = n => { const p = (n || "").split(" "); return (p.length > 1 ? p.slice(1).join(" ") : n).toUpperCase(); };

function sceneFor(m) {
  const S2 = structuredClone(BASE);
  if (m.fromLand === m.targetLand) m.fromLand = (S2.adj[m.targetLand] || [0])[0];
  const cnt = {}; (m.boardOwner || m.owner).forEach(o => cnt[o] = (cnt[o] || 0) + 1);   // boardOwner: the empires list after the game (LIVE.after)
  S2.moment = m; S2.board = Object.entries(cnt).map(([id, n]) => ({ id: +id, lands: n })).sort((a, b) => b.lands - a.lands).slice(0, 5);
  return S2;
}
function useScene(m) { S = sceneFor(m); prep(); }
const dropBy = (stage, test) => [...stage.children].filter(el => test(el.getAttribute("style") || "")).forEach(el => el.remove());

// a person-shaped stand-in for Harry, so the rough cut reads like the real thing
const SIL = `<svg viewBox="0 0 576 350" width="100%" height="100%" style="position:absolute;left:0;top:0" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="silg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb2ec"/><stop offset="1" stop-color="#5f74bf"/></linearGradient></defs>
  <ellipse cx="288" cy="150" rx="66" ry="80" fill="url(#silg)"/><path d="M262 220 L314 220 L320 250 C410 262 470 300 492 350 L84 350 C106 300 166 262 256 250Z" fill="url(#silg)"/></svg>`;
// ---------------------------------------------------------------- overlays on every frame
function marks(stage, o = {}) {
  if (A.clean) return;   // the locked video (assets.clean): no PRACTICE band, no facecam placeholder
  html(stage, `<div class="abs" style="left:0;top:1040px;width:1920px;height:40px;display:flex;align-items:center;justify-content:center;font-family:U;font-weight:700;font-size:22px;letter-spacing:6px;color:#fff;background:rgba(170,20,40,.82)">PRACTICE WAR — NOT THE REAL RESULT</div>`);
  if (o.cam) html(stage, `<div class="abs" style="left:${o.camLeft ? 0 : 1344}px;top:690px;width:576px;height:350px;border:5px solid #19e0ff;background:linear-gradient(180deg,#2a3a8a,#101a55);overflow:hidden">${SIL}
    <div style="position:absolute;left:12px;top:8px;font-family:U;font-weight:800;font-size:20px;letter-spacing:4px;color:rgba(255,255,255,.75)">FACECAM</div></div>`);   // 17 Dec: Pazjor's corner box is ~30% x 33% of the frame
}

// ---------------------------------------------------------------- board / wheel / cards (the agreed looks)
function scrBoard(stage, d) {
  const m = d.mode === "after" ? { ...d.snap, owner: d.snap.ownerAfter, alive: d.snap.aliveAfter, left: d.snap.aliveAfter, att: d.winner, def: d.winner } : d.snap;
  useScene(m); boardU(stage, "B2", { water: 1 });
  const noBar = () => stage.querySelectorAll('[data-hud="bar"]').forEach(el => el.remove());
  if (d.mode !== "arrow") [...stage.querySelectorAll("svg")].filter(s => s.querySelector("#arS")).forEach(s => s.remove());
  else if (d.grow != null && d.grow < 1) {   // the arrow draws on: a circle opening from the attacking club's badge
    const f = S.cells[S.moment.fromLand]?._scr, t = S.cells[S.moment.targetLand]?._scr;
    if (f && t) { const R = (Math.hypot(t.x - f.x, t.y - f.y) + 260) * d.grow;
      [...stage.querySelectorAll("svg")].filter(s => s.querySelector("#arS")).forEach(s => { s.style.clipPath = `circle(${R.toFixed(0)}px at ${f.x.toFixed(0)}px ${f.y.toFixed(0)}px)`; }); }
  }
  if (d.mode === "after") { noBar();
    html(stage, uPanel(hasEras() ? "left:300px;top:24px;width:1030px;height:96px" : "left:460px;top:24px;width:1000px;height:96px", `${bdg(d.winner, 60)}<span style="font-weight:800;font-size:40px;letter-spacing:1px">${d.taken ? `${NM(d.winner)} TAKE ${d.taken} LAND${d.taken === 1 ? "" : "S"}` : `${NM(d.winner)} HOLD ON`}</span>`, { gap: 20 })); }
  if (d.mode === "plain") noBar();
}
function scrWheel(stage, d) {
  useScene(d.snap);
  const g0 = window.__wg || (window.__wg = wheelGeo);
  wheelGeo = (cx, cy, R) => { const g = g0(cx, cy, R), off = d.spin || 0; g.rot += off; g.mid = k => g.rot + (k + 0.5) * g.step; return g; };
  wheelU(stage, "B2", { unlit: !!d.spin }); wheelGeo = g0;
  dropBy(stage, s => s.includes("left:1300px;top:858px"));   // no team ratings on screen (Harry, 16 Dec)
  if (d.spin) dropBy(stage, s => s.includes("left:1200px") || s.includes("left:1210px"));
  else if (!window.LOOK2) html(stage, uPanel("left:1290px;top:858px;width:300px;height:140px", `<div style="text-align:center"><div style="font-weight:800;font-size:60px;line-height:1.05">${d.snap.landsAtt}</div><div style="${capS};font-size:17px">${d.snap.landsAtt === 1 ? "Land" : "Lands"}</div></div>`));
  if (d.wild && !d.spin) html(stage, `<div class="abs" style="left:${window.LOOK2 ? 40 : 1230}px;top:${window.LOOK2 ? 150 : 748}px;width:${window.LOOK2 ? 360 : 620}px;text-align:center;font-weight:900;font-size:44px;letter-spacing:8px;color:#ffd84a;text-shadow:0 0 20px #ff9a3c">WILDCARD</div>`);   // under the name, clear of NEXT UP
}
function scrCard(stage, d) { useScene(d.snap); window.STAD = 1; cardU(stage); if (window.LOOK2) { dropBy(stage, s => s.includes("top:846px")); [...stage.children].filter(el => (el.getAttribute("style") || "").includes("top:742px")).forEach(el => { el.style.width = "1160px"; }); } }   // 17 Dec: badges, names, lands; the steal list is its own beat
function scrLineup(stage, d) { useScene(d.snap); window.STAD = 1; lineupU(stage, d.side); }

// ---------------------------------------------------------------- match screens (new)
function stad(stage, dim = 0.35) { window.STAD = 1; bgStad(stage); html(stage, `<div class="fill" style="background:rgba(2,4,28,${window.LOOK2 ? dim * 0.34 : dim})"></div>`); }   // 17 Dec: overlay 35% -> 12%
function scoreBug(stage, d, y = 34) {
  const a = d.snap.att, b = d.snap.def;
  html(stage, `<div class="abs" style="left:560px;top:${y}px;width:800px;height:84px;${glassU};display:flex;align-items:center;justify-content:center;gap:22px">
    ${bdg(a, 56)}<span style="font-weight:800;font-size:36px;width:220px;text-align:right">${NM(a)}</span>
    <span style="font-weight:900;font-size:50px;color:${UC.deep};background:#fff;border-radius:6px;padding:0 18px">${d.score[0]} - ${d.score[1]}</span>
    <span style="font-weight:800;font-size:36px;width:220px">${NM(b)}</span>${bdg(b, 56)}${prismLine(4)}</div>`);
  // outside the bar, not in it: the bar clips its children, so the minute was drawn and never seen (until 25 Dec 2026)
  if (d.min != null) html(stage, `<div class="abs" style="left:1380px;top:${y + 14}px;width:100px;height:56px;${glassU};display:flex;align-items:center;justify-content:center;font-weight:800;font-size:32px">${d.min}'</div>`);
  if (d.pens && d.pensBeside) html(stage, `<div class="abs" style="left:1376px;top:${y}px;width:310px;height:84px;${glassU};display:flex;align-items:center;justify-content:center;gap:20px"><span style="font-weight:800;font-size:32px;letter-spacing:4px;color:#ffd84a">PENS</span><span style="font-weight:900;font-size:50px;white-space:nowrap">${d.pens[0]} - ${d.pens[1]}</span></div>`);   // the line about a side sits under the bug there
  else if (d.pens) html(stage, `<div class="abs" style="left:800px;top:${y + 96}px;width:320px;height:66px;${glassU};display:flex;align-items:center;justify-content:center;gap:18px"><span style="font-weight:800;font-size:28px;letter-spacing:4px;color:#ffd84a">PENS</span><span style="font-weight:900;font-size:42px">${d.pens[0]} - ${d.pens[1]}</span></div>`);
}
const KCOL = { goal: "#2bd96b", "own goal": "#ff8a3c", "big save": "#19e0ff", woodwork: "#ffd84a", "off the line": "#19e0ff", "open-goal miss": "#ff8a3c", "red card": "#ff2b4a", shootout: "#c38bff" };
function scrSlot(stage, d) {
  stad(stage, 0.55); scoreBug(stage, d);
  const k = d.slot, c = KCOL[k.what] || "#fff";
  html(stage, `<div class="abs" style="left:250px;top:200px;width:1420px;height:560px;border:6px dashed ${c};border-radius:24px;background:rgba(2,4,28,.62);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;font-family:U">
    <div style="display:flex;align-items:center;gap:18px"><span style="font-weight:900;font-size:44px;letter-spacing:8px;color:${UC.deep};background:${c};padding:4px 22px;border-radius:6px">3D</span><span style="${capS};font-size:30px;color:#fff">${k.what}${k.replay ? " + replay" : ""}</span></div>
    ${k.club != null ? bdg(k.club, 120) : ""}
    <div style="font-weight:800;font-size:${d.label.length > 48 ? 46 : 58}px;text-align:center;line-height:1.15;padding:0 40px;${FRINGE}">${d.label.replace(/^3D: /, "")}</div>
    <div style="${capS};font-size:24px">slot ${d.dur.toFixed(1)} s · filled in after recording</div></div>`);
}
function scrKick(stage, d) { stad(stage, 0.25); scoreBug(stage, d, 470); html(stage, `<div class="abs" style="left:0;top:380px;width:1920px;text-align:center;${capS};font-size:34px;color:#fff">${d.ft ? "Full time" : "Kick-off"}</div>`); }
function scrMarks(stage) { stage.style.background = "transparent"; document.body.style.background = "transparent"; document.documentElement.style.background = "transparent"; }   // just the band (+ facecam box), laid over moving pictures
function scrNbar(stage, d) {
  stage.style.background = "transparent"; document.body.style.background = "transparent"; document.documentElement.style.background = "transparent";
  html(stage, `<div class="abs" style="left:40px;top:860px;height:130px;display:flex;align-items:center;gap:22px;padding:0 34px 0 18px;${glassU};border-left:10px solid #19e0ff">${bdg(d.club, 100)}
    <div><div style="font-weight:900;font-size:62px;line-height:1">${surn(d.name)}</div><div style="font-weight:700;font-size:26px;letter-spacing:4px;color:#ffd84a;margin-top:6px">${d.what}${d.goals ? ` · ${d.goals} WAR GOAL${d.goals === 1 ? "" : "S"}` : ""}</div></div></div>`);
}
function scrBug(stage, d) { stage.style.background = "transparent"; document.body.style.background = "transparent"; document.documentElement.style.background = "transparent"; scoreBug(stage, d); if (d.tag !== false) html(stage, `<div class="abs" style="left:40px;top:960px;padding:6px 16px;${glassU};font-weight:700;font-size:22px;letter-spacing:3px">REAL 3D RENDER · our engine, practice moment</div>`); }
// ---- over a 3D clip (video/uneven.mjs): the line about a side under the score, then the race for the golden boot in the same place;
// a tag on a replay. High in the picture on purpose: just before a strike the ball rolls through the bottom of it
const clearBg = stage => [stage, document.body, document.documentElement].forEach(e => { e.style.background = "transparent"; });
const eraCol = id => (/PAST$/.test(NM(id)) ? "#ffd84a" : "#19e0ff");
const tight = el => { const b = el.querySelector(".ft"), r = document.createRange(); r.selectNodeContents(b); const w = Math.max(0, ...[...r.getClientRects()].map(q => q.right)) - b.getBoundingClientRect().left; if (w > 0) b.style.width = Math.ceil(w) + 2 + "px"; };
function scrFact(stage, d) { clearBg(stage);
  const el = html(stage, `<div class="abs" style="left:0;top:130px;width:1920px;display:flex;justify-content:center"><div style="position:relative;display:flex;align-items:center;gap:24px;padding:12px 34px 16px 22px;${glassU};background:rgba(9,17,88,.9);border-left:12px solid ${eraCol(d.club)}">${bdg(d.club, 104)}<div><div style="font-weight:900;font-size:27px;letter-spacing:4px;line-height:1;color:${eraCol(d.club)};white-space:nowrap">${NM(d.club)}</div><div class="ft" style="font-weight:800;font-size:44px;line-height:1.1;margin-top:8px;max-width:830px;text-wrap:balance">${d.text}</div></div></div></div>`); tight(el); }
function scrRace(stage, d) { clearBg(stage);
  html(stage, `<div class="abs" style="left:0;top:130px;width:1920px;display:flex;justify-content:center"><div style="position:relative;display:flex;align-items:center;gap:30px;padding:10px 34px 14px;${glassU};background:rgba(9,17,88,.9)">${d.race.map((x, i) => `${i ? `<span style="width:3px;height:70px;background:rgba(200,215,255,.45)"></span>` : ""}<div style="display:flex;align-items:center;gap:16px">${bdg(x.club, 82)}<span style="font-weight:900;font-size:${surn(x.name).length > 11 ? 38 : 46}px;white-space:nowrap">${surn(x.name)}</span><span style="font-weight:900;font-size:70px;line-height:1;color:#ffd84a">${x.n}</span></div>`).join("")}</div></div>`); }
function scrReplay(stage) { clearBg(stage); html(stage, `<div class="abs" style="left:40px;top:34px;height:84px;display:flex;align-items:center;gap:16px;padding:0 28px;background:#ffd84a;color:${UC.deep};border-radius:10px;font-family:U;font-weight:900;font-size:46px;letter-spacing:6px;box-shadow:0 10px 26px rgba(0,0,20,.5)"><svg width="44" height="36" viewBox="0 0 44 36"><path d="M21 2L3 18L21 34ZM42 2L24 18L42 34Z" fill="${UC.deep}"/></svg>REPLAY</div>`); }
function scrResult(stage, d) {
  if (window.LOOK2) bgU(stage, "B2"); else stad(stage, 0.4); topLine(stage, `GAME ${d.snap.n} &nbsp;·&nbsp; RESULT`);
  const w = d.winner, a = d.snap.att, b = d.snap.def, sc = d.score;
  html(stage, `<div class="abs" style="left:210px;top:120px;width:1500px;height:520px;${glassU};display:flex;align-items:center;justify-content:space-around">
    <div style="text-align:center;opacity:${w === a ? 1 : 0.45};${w === a ? "" : "filter:grayscale(1)"}">${bdg(a, 260)}<div style="font-weight:800;font-size:60px;margin-top:10px">${NM(a)}</div></div>
    <div style="text-align:center"><div style="font-weight:900;font-size:170px;line-height:1;${FRINGE}">${sc[0]}-${sc[1]}</div>${d.pens ? `<div style="${capS};font-size:32px;color:#fff">${d.pens[0]}-${d.pens[1]} on penalties</div>` : ""}</div>
    <div style="text-align:center;opacity:${w === b ? 1 : 0.45};${w === b ? "" : "filter:grayscale(1)"}">${bdg(b, 260)}<div style="font-weight:800;font-size:60px;margin-top:10px">${NM(b)}</div></div>${prismLine(6)}</div>`);
  html(stage, `<div class="abs" style="left:210px;top:670px;width:1500px;min-height:120px;${glassU};padding:18px 380px 18px 40px;display:flex;flex-wrap:wrap;gap:10px 40px;font-weight:700;font-size:28px">${d.scorers.map(g => `<span>⚽ ${surn(g.name)}${g.og ? " (og)" : ""} ${g.min}'</span>`).join("") || `<span style="${capS};font-size:24px">no goals</span>`}</div>`);
  if (window.LOOK2 && d.out != null) html(stage, `<div class="abs" style="left:${d.out === a ? 300 : 1380}px;top:300px;width:240px;text-align:center;transform:rotate(-6deg);font-weight:900;font-size:92px;letter-spacing:6px;color:#fff;background:#ff2b4a;border:6px solid #fff;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.5)">OUT</div>`);
  // the scorers and this line end before the facecam's corner (x 1344, y 690)
  html(stage, `<div class="abs" style="left:210px;top:${d.scorers.length > 6 ? 900 : 830}px;width:1120px;text-align:center;font-weight:900;font-size:46px;letter-spacing:4px;white-space:nowrap">${d.out != null ? `${NM(d.out)} ARE <span style="color:#ff5b74">OUT</span>` : `${NM(w)} ${d.snap.wildcard && w === a ? "ARE BACK" : "HOLD ON"}`}</div>`);
}
function scrSteal(stage, d) {
  stad(stage, 0.45); topLine(stage, `GAME ${d.snap.n} &nbsp;·&nbsp; THE STEAL`);
  const s = d.steal, from = BASE.cells.findIndex(c => c.key === s.from);
  html(stage, `<div class="abs" style="left:260px;top:170px;width:1400px;height:640px;${glassU};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px">
    <div style="${capS};font-size:30px;color:#fff">${NM(d.winner)} steal</div>
    <div style="display:flex;align-items:center;gap:60px">${bdg(d.loser ?? from, 200)}<span style="font-weight:900;font-size:120px;color:${UC.cyan}">→</span>${bdg(d.winner, 200)}</div>
    <div style="font-weight:900;font-size:96px;letter-spacing:2px;${FRINGE}">${s.name.toUpperCase()}</div>
    <div style="display:flex;gap:20px;align-items:center"><span style="font-weight:800;font-size:40px;color:${UC.deep};background:#fff;border-radius:6px;padding:0 16px">${s.ovr}</span><span style="${capS};font-size:28px;color:#fff">${s.pos}${from !== d.loser && from >= 0 ? ` · first from ${NM(from)}` : ""}</span></div>${prismLine(6)}</div>`);
}
function scrCall(stage, d) {
  if (window.LOOK2) {   // 17 Dec: the face IS the screen (Pazjor: full-screen face about 15% of the runtime); the card is a lower third
    html(stage, `<div class="fill" style="background:radial-gradient(ellipse 70% 80% at 50% 40%,#3a4fb8,#141d5c 70%,#0a1040)">${SIL.replace('viewBox="0 0 576 350"', 'viewBox="-260 -40 1096 560"')}</div>`);
    html(stage, `<div class="abs" style="left:40px;top:40px;font-family:U;font-weight:800;font-size:26px;letter-spacing:5px;color:rgba(255,255,255,.8)">FACECAM · FULL SCREEN</div>`);
    html(stage, `<div class="abs" style="left:40px;top:96px"><div style="display:inline-block;font-weight:900;font-size:64px;letter-spacing:10px;color:${UC.deep};background:#ffd84a;padding:6px 28px;border-radius:8px;transform:rotate(-2deg)">${d.react ? "REACT" : "YOUR CALL"}</div></div>`);
    if (d.snap && !d.react) html(stage, `<div class="abs" style="right:40px;top:40px;display:flex;align-items:center;gap:24px">${bdg(d.snap.att, 150)}<span style="font-weight:900;font-size:56px">V</span>${bdg(d.snap.def, 150)}</div>`);
    html(stage, `<div class="abs" style="left:40px;top:830px;width:1560px;padding:22px 34px;${glassU};font-weight:800;font-size:${d.prompt.length > 70 ? 42 : 50}px;line-height:1.2;text-wrap:balance">${d.prompt}</div>`);
    // the countdown number is drawn by ffmpeg in this ring: centre (1780, 930) in 1920 space
    html(stage, `<div class="abs" style="left:1690px;top:840px;width:180px;height:180px;border-radius:50%;border:10px solid #ffd84a;background:rgba(2,4,28,.7)"></div>`);
    return;
  }
  bgU(stage, "B2");
  html(stage, `<div class="abs" style="left:60px;top:60px;width:1080px;height:950px;border:6px dashed #fff;border-radius:28px;background:rgba(0,0,0,.55);display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:U"><div style="font-size:160px;line-height:1">◉</div><div style="font-weight:800;font-size:54px;letter-spacing:8px">FACECAM</div><div style="font-weight:500;font-size:28px;letter-spacing:3px;opacity:.85">full screen · you talk here</div></div>`);
  html(stage, `<div class="abs" style="left:1190px;top:80px;width:680px;text-align:center"><div style="display:inline-block;font-weight:900;font-size:64px;letter-spacing:10px;color:${UC.deep};background:#ffd84a;padding:6px 28px;border-radius:8px">${d.react ? "REACT" : "YOUR CALL"}</div></div>`);
  if (d.snap && !d.react) html(stage, `<div class="abs" style="left:1190px;top:230px;width:680px;display:flex;justify-content:center;align-items:center;gap:30px">${bdg(d.snap.att, 150)}<span style="font-weight:900;font-size:60px">V</span>${bdg(d.snap.def, 150)}</div>`);
  html(stage, `<div class="abs" style="left:1190px;top:${d.snap && !d.react ? 430 : 260}px;width:680px;font-weight:800;font-size:${d.prompt.length > 70 ? 44 : 54}px;line-height:1.2;text-align:center">${d.prompt}</div>`);
  html(stage, `<div class="abs" style="left:1190px;top:850px;width:680px;text-align:center;${capS};font-size:24px;color:#fff">${d.cut ? "edit: " + d.cut : ""}</div>`);
  // the countdown number is drawn by ffmpeg in a box at x 1430..1630, y 700..820 (1920 space)
  html(stage, `<div class="abs" style="left:1430px;top:690px;width:200px;height:140px;border-radius:14px;border:3px solid rgba(255,255,255,.6);background:rgba(2,4,28,.6)"></div>`);
}
function scrText(stage, d) {
  if (d.bg === "stad" && !window.LOOK2) stad(stage, 0.45); else bgU(stage, "B2");
  if (d.head) html(stage, `<div class="abs" style="left:0;top:${d.body ? 300 : 420}px;width:1920px;text-align:center;font-weight:900;font-size:${d.headSize || 120}px;letter-spacing:6px;${FRINGE}">${d.head}</div>`);
  if (d.body) html(stage, `<div class="abs" style="left:260px;top:${d.head ? 480 : 380}px;width:1400px;text-align:center;font-weight:700;font-size:54px;line-height:1.3">${d.body}</div>`);
  if (d.badges) html(stage, `<div class="abs" style="left:0;top:110px;width:1920px;display:flex;justify-content:center;gap:40px">${d.badges.map(b => bdg(b, 150)).join("")}</div>`);
  if (d.note) html(stage, `<div class="abs" style="left:260px;top:880px;width:1400px;text-align:center;${capS};font-size:26px;color:#ffd84a">${d.note}</div>`);
}
function scrWindow(stage, d) {
  stad(stage, 0.45); topLine(stage, `TRANSFER WINDOW · WEAKEST ${hasEras() ? "SIDE" : "CLUB"} PICKS FIRST`);
  const h = Math.min(130, Math.floor(540 / d.picks.length)), k = Math.min(1, h / 110);   // the last row ends above the facecam (its top edge is y 690): it hid the last two ratings until 25 Dec 2026
  html(stage, `<div class="abs" style="left:240px;top:110px;width:1440px;${glassU};padding:20px 40px">${d.picks.map((p, i) => { const fr = BASE.cells.findIndex(c => c.key === p.from);
    return `<div style="display:flex;align-items:center;gap:26px;box-sizing:border-box;height:${h}px;${i ? "border-top:1.5px solid rgba(200,215,255,.25)" : ""}">${bdg(p.club, 90 * k)}<span style="font-weight:800;font-size:40px;width:330px">${NM(p.club)}</span><span style="font-weight:900;font-size:40px;color:${UC.cyan}">←</span><span style="flex:1;font-weight:800;font-size:44px;white-space:nowrap">${p.name.toUpperCase()}</span><span style="font-weight:800;font-size:34px;color:${UC.deep};background:#fff;border-radius:6px;padding:0 12px">${p.ovr}</span>${bdg(fr, 70 * k)}</div>`; }).join("")}${prismLine(6)}</div>`);
}
function scrBoot(stage, d) {
  stad(stage, 0.45); topLine(stage, "GOLDEN BOOT");
  html(stage, `<div class="abs" style="left:460px;top:130px;width:1000px;${glassU};padding:20px 40px">${d.boot.map((p, i) => `<div style="display:flex;align-items:center;gap:26px;box-sizing:border-box;height:104px;${i ? "border-top:1.5px solid rgba(200,215,255,.25)" : ""}"><span style="font-weight:900;font-size:50px;width:60px">${i + 1}</span>${bdg(p.club, 84)}<span style="flex:1;font-weight:800;font-size:46px">${surn(p.name)}</span><span style="font-weight:900;font-size:56px;${FRINGE}">${p.n}</span></div>`).join("")}${prismLine(6)}</div>`);
}

window.SCR = { marks: scrMarks, nbar: scrNbar, board: scrBoard, wheel: scrWheel, card: scrCard, lineup: scrLineup, slot: scrSlot, kick: scrKick, bug: scrBug, result: scrResult, steal: scrSteal, call: scrCall, text: scrText, window: scrWindow, boot: scrBoot, fact: scrFact, race: scrRace, replay: scrReplay };
window.drawOne = async (base, assets, d) => {
  if (!BASE) { BASE = base; A = assets;
    const st = document.createElement("style");
    st.textContent = [["800", "normal", "Poppins-ExtraBold"], ["800", "italic", "Poppins-ExtraBoldItalic"], ["600", "normal", "Poppins-SemiBold"], ["900", "normal", "Poppins-Black"], ["900", "italic", "Poppins-BlackItalic"], ["500", "normal", "Poppins-Medium"]]
      .map(([w, s, f]) => `@font-face{font-family:P;font-weight:${w};font-style:${s};src:url(${A.fonts}/${f}.ttf)}`).join("") + `@font-face{font-family:U;font-weight:100 900;src:url(${A.fonts}/Outfit-VF.ttf)}`;
    document.head.appendChild(st);
    await Promise.all(["800 40px U", "500 40px U", "700 40px U", "800 40px P", "900 40px P", "600 40px P"].map(f => document.fonts.load(f))); }
  const stage = document.getElementById("stage"); stage.innerHTML = ""; stage.removeAttribute("style"); document.body.style.background = "#000"; document.documentElement.style.background = "#000";
  if (!S) { S = structuredClone(BASE); S.moment = { owner: BASE.cells.map((_, i) => i), alive: [], att: 0, def: 1, fromLand: 0, targetLand: 1 }; }
  window.LOOK2 = !A.oldLook;
  if (window.LOOK2) { stage.style.setProperty("--g1", "52,84,230"); stage.style.setProperty("--g2", "26,47,192"); stage.style.setProperty("--ga", ".72"); stage.style.setProperty("--gb", ".85"); }
  SCR[d.scr](stage, d);
  if (d.scr !== "bug" && d.scr !== "nbar" && !d.noMarks) marks(stage, { cam: d.cam, camLeft: d.scr === "lineup" || d.camLeft });   // line-ups: the facecam sits bottom-left, off the ratings
  await Promise.all([...document.images].map(i => i.decode().catch(() => 0)));
  // a live screen (live.js) builds its names mid-animation (NEXT UP starts at scale .6, unseen): measure them where they
  // come to rest, or a long name passes the check small and then grows under the facecam (PL wheel, 18 Dec 2026)
  const anis = document.getAnimations ? document.getAnimations() : [], was = anis.map(a => a.currentTime);
  anis.forEach(a => { const e = a.effect?.getComputedTiming?.().endTime; if (Number.isFinite(e)) a.currentTime = Math.max(0, e - 1); });
  // the locked film (A.clean) draws no facecam box, but Harry's face still goes there: names keep out of that corner in both
  const fx = d.scr === "lineup" || d.camLeft ? 0 : 1344, face = A.clean && d.cam ? [{ left: fx, right: fx + 576, top: 690, bottom: 1040, width: 576, height: 350 }] : [];
  fitNames(stage, BASE.cells.map(c => c.short), face);   // long side names shrink to fit (style/lib.js); names that fit are untouched
  anis.forEach((a, i) => { a.currentTime = was[i]; });
  if (d.scr === "board" && S?.moment) { const f = S.cells[S.moment.fromLand]?._scr, t = S.cells[S.moment.targetLand]?._scr; return { from: f ? [f.x, f.y] : null, to: t ? [t.x, t.y] : null }; }
  return null;
};
