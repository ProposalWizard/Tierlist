// Harry's recording guide: the whole video as one phone-first page (plain English), plus the generations list.
//   node guide.mjs [seed=5001]   -> .recordings/ucl-imperialism/video/guide.html + guide-files/ (never in git)
import fs from "fs"; import path from "path"; import { execFileSync } from "child_process";
import { buildPlan, fmt, OPTS, dir3d } from "./plan.mjs"; import { OPENING } from "./opening.mjs";
// Another war (PL Past & Present): IMP_CFG as in animatic.mjs (out folder, plan patch, words to swap on the page)
const CFG = process.env.IMP_CFG ? (await import(process.env.IMP_CFG)).default : {};
const OUT = CFG.out || "/home/user/Tierlist/.recordings/ucl-imperialism/video", OLD = OPENING === "old", UNEVEN = !!OPTS.uneven, D3 = dir3d(), FNAME = process.env.IMP_FINAL || (UNEVEN ? "final-u" : "final-o5"), ST = path.join(OUT, OLD ? "stills" : "stills-o5-board"), GF = path.join(OUT, OLD ? "guide-files" : "guide-files-o5");   // the short opening has its own page: guide-o5.html (guide.html stays the old one)
// BLIND (a locked war, or BLIND=1 to look at the same page on a practice war): Harry films with it, so it must not give
// anything away. No game rows, no clubs, no scores, no counts of games or goals, and every talking card is just "you talk".
const BLIND = !!CFG.clean || process.env.BLIND === "1", PAGE = process.env.GUIDE_OUT || path.join(OUT, OLD ? "guide.html" : "guide-o5.html");
if (BLIND && CFG.clean && !process.env.GUIDE_OUT) throw new Error("a locked guide needs GUIDE_OUT (run.sh sets it)");
if (!BLIND) fs.mkdirSync(GF, { recursive: true });
const PLAN = buildPlan(+(process.argv[2] || 5001)); CFG.patchPlan?.(PLAN); const { segments, summary, run, clubs } = PLAN;
const real = fs.existsSync(path.join(OUT, "real3d.json")) ? JSON.parse(fs.readFileSync(path.join(OUT, "real3d.json"))) : [];
const clean = n => n.normalize("NFD").replace(/[^A-Za-z0-9-]+/g, "_");
const thumb = (still, name) => { const src = path.join(ST, clean(still) + ".jpg"), dst = path.join(GF, name + ".jpg");
  if (!fs.existsSync(src)) return null; if (!fs.existsSync(dst)) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", src, "-vf", "scale=480:-1", "-q:v", "5", dst]); return `${path.basename(GF)}/${name}.jpg`; };
const realThumb = (id, name) => { const dir = path.join(OUT, D3, "frames", id); if (!fs.existsSync(dir)) return null; const fr = fs.readdirSync(dir).filter(f => /^f\d+\.jpg$/.test(f)).sort();
  const dst = path.join(GF, name + ".jpg"); if (!fs.existsSync(dst)) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(dir, fr[Math.floor(fr.length * 0.45)]), "-vf", "scale=480:-1", "-q:v", "5", dst]); return `${path.basename(GF)}/${name}.jpg`; };
// every 3D slot is now a real clip (batch3d.mjs): a game's row shows its first clip's strike frame
const DONE = fs.existsSync(path.join(OUT, D3, "clips3d/done.jsonl")) ? fs.readFileSync(path.join(OUT, D3, "clips3d/done.jsonl"), "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l)) : [];
const clipOf = Object.fromEntries(DONE.filter(c => c.part === 0).map(c => [c.key, c.id]));
const strikeThumb = (id, name) => { const src = path.join(OUT, D3, "strikes", id + ".jpg"), dst = path.join(GF, name + ".jpg"); if (!fs.existsSync(src)) return null;
  fs.copyFileSync(src, dst); return `${path.basename(GF)}/${name}.jpg`; };
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

// the opening's rows show the drawn video itself (the live cut), a third of the way into the line
const openThumb = s => { const src = path.join(process.env.IMP_SEGS || path.join(OUT, FNAME, "segs"), s.id + ".mp4"), dst = path.join(GF, `open-${s.line + 1}.jpg`); if (!fs.existsSync(src)) return null;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", (s.dur * 0.85).toFixed(2), "-i", src, "-frames:v", "1", "-vf", "scale=480:-1", "-q:v", "5", dst]); return `guide-files-o5/open-${s.line + 1}.jpg`; };
// the times on a blind page are the finished film's own (cues.json: the real length of every segment), not the plan's
const FDIR = path.join(OUT, FNAME), openPic = s => { const src = path.join(process.env.IMP_SEGS || path.join(FDIR, "segs"), s.id + ".mp4"); if (!fs.existsSync(src)) return "";
  return `<img alt="" src="data:image/jpeg;base64,${execFileSync("ffmpeg", ["-loglevel", "error", "-ss", (s.dur * 0.85).toFixed(2), "-i", src, "-frames:v", "1", "-vf", "scale=480:-1", "-q:v", "5", "-f", "image2pipe", "-c:v", "mjpeg", "-"]).toString("base64")}">`; };
if (BLIND && fs.existsSync(path.join(FDIR, "cues.json"))) { const at = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(FDIR, "cues.json"), "utf8")).map(c => [c.seg, c]));
  for (const s of segments) if (at[s.id]) { s.t = at[s.id].t; s.dur = at[s.id].dur; } }
const LINES = segments.filter(s => s.kind === "open"), firstWheel = segments.find(s => s.kind === "wheel")?.t || 0, preCall = segments.find(s => s.tag === "pre-war" && s.game === 1);
// rows: every non-game segment on its own; each game is one row with its speaking slots inside
const rows = []; let cur = null;
for (const s of segments) {
  if (s.game && !["winner", "recap", "outro", "end"].includes(s.kind) && !(s.kind === "call" && s.tag === "winner")) {
    if (!cur || cur.game !== s.game) { cur = { game: s.game, t: s.t, dur: 0, segs: [] }; rows.push(cur); }
    cur.segs.push(s); cur.dur += s.dur;
  } else { cur = null; rows.push({ one: s, t: s.t, dur: s.dur }); }
}
const phaseName = { teach: "Learning the loop", quick: "Fast games", middle: "The middle", build: "Clubs dropping out", last: "The last few", final: "THE FINAL" };
let lastPhase = "", html = "";
const N8 = UNEVEN ? segments.findIndex(s => s.tag === "eight") - 1 : segments.findIndex(s => s.kind === "after" && / 8 clubs left/.test(s.label));   // the second safe pause: right before the card that says 8 are left
if (BLIND) {
  const say = s => s.kind === "open" ? [`Opening line ${s.line + 1}`, esc(s.prompt)] : s.tag === "pre-war" ? ["You talk", "Who wins the whole thing? One side, and one dark horse."] : s.kind === "outro" ? ["The outro", "Your verdict, best moment, who you'd have bet on, what we do next."]
    : s.tag === "winner" ? ["You talk: the winner", "Your reaction. The best bit: take your time."] : s.tag === "half-time" ? ["You talk: half-time in the final", "Who wins it from here?"] : s.phase === "final" ? ["You talk: before the final", "Who wins it, and what's the score?"] : ["You talk", ""];
  segments.forEach((s, i) => {
    if (s.kind === "windowIntro") html += `<div class="row"><div class="time">${fmt(s.t)}</div><div class="body"><div class="lbl">Safe pause 1: the transfer window (20 sides left)</div></div></div>`;
    if (i === N8 + 1 && N8 >= 0) html += `<div class="row"><div class="time">${fmt(s.t)}</div><div class="body"><div class="lbl">Safe pause 2: 8 sides left</div></div></div>`;
    if (!s.speak || s.phase === "final" && s.kind === "react") return;   // a card after every goal of the final: a list of them would say how many there are
    const [a, b] = say(s);
    html += `<div class="row ${s.separate ? "sep" : "talk"}"><div class="time">${fmt(s.t)}</div><div class="body">${s.kind === "open" ? openPic(s) : ""}<div class="say"><b>${a} · ${s.dur.toFixed(s.kind === "open" ? 1 : 0)} s${s.separate ? (s.separate === "before" ? " · record BEFORE" : " · record AFTER") : ""}</b>${b ? `<br>${b}` : ""}</div></div></div>`; });
}
for (const r of BLIND ? [] : rows) {
  if (r.one) {
    const s = r.one, sp = s.speak;
    const img = s.kind === "open" ? openThumb(s) : s.kind === "call" ? thumb(`call-${s.id}`, s.id) : s.kind === "rule" ? thumb(`rule-${s.head}`, s.id) : s.kind === "winner" ? thumb("winner", s.id) : thumb(s.kind, s.id);
    html += `<div class="row ${sp ? (s.separate ? "sep" : "talk") : ""}"><div class="time">${fmt(s.t)}</div><div class="body">
      ${img ? `<img src="${img}" loading="lazy" alt="">` : ""}<div class="lbl">${esc(s.label)}</div>
      ${sp ? `<div class="say"><b>${s.separate ? (s.separate === "before" ? "Record BEFORE" : "Record AFTER") : "You talk"} · ${Math.round(s.dur)} s</b><br>${esc(s.prompt)}${s.cut ? `<br><span class="cut">Edit: ${esc(s.cut)}</span>` : ""}</div>` : ""}
      <div class="len">${Math.round(s.dur)} s</div></div></div>`;
    continue;
  }
  const g = r.game, ev = run.events[g - 1], ph = r.segs[0].phase, gs = r.segs.find(s => s.group?.length > 1)?.group || [g];
  if (ph !== lastPhase) { html += `<h2>${phaseName[ph] || ph}</h2>`; lastPhase = ph; }
  const n3 = r.segs.filter(s => s.kind === "slot3d").length, talks = r.segs.filter(s => s.speak);
  const rr = real.filter(x => r.segs.some(s => s.id === x.seg));
  const firstClip = r.segs.filter(s => s.kind === "slot3d").map(s => clipOf[s.slot3d.key]).find(Boolean);
  const img = (firstClip && strikeThumb(firstClip, `g${g}-clip`)) || (rr.length ? realThumb(rr[0].id, `g${g}-3d`) : thumb(`card-${g}`, `g${g}`));
  html += `<div class="row game"><div class="time">${fmt(r.t)}</div><div class="body">
    <img src="${img}" loading="lazy" alt="">
    <div class="lbl">${gs.length > 1 ? `Games ${gs[0]}-${gs.at(-1)}` : `Game ${g}`}: ${gs.map(x => run.events[x - 1]).map(e => `${esc(clubs[e.att].short)} attack ${esc(clubs[e.def].short)}${e.wildcard ? " (WILDCARD)" : ""}${e.window ? " · then the TRANSFER WINDOW" : ""}`).join(" · ")}</div>
    <div class="meta">${UNEVEN ? `wheel → arrow${r.segs.some(s => /^g?card$/.test(s.kind)) ? " → match card" : ""}${r.segs.some(s => s.kind === "lineup") ? " → line-ups" : ""} → ${n3} 3D moment${n3 === 1 ? "" : "s"} → result and steal on one card${r.segs.some(s => s.kind === "after") ? " → board" : ""}` : `wheel → arrow → match card${r.segs.some(s => s.kind === "lineup") ? " → line-ups" : ""} → ${n3} 3D moment${n3 === 1 ? "" : "s"} → result → steal → board`}</div>
    ${talks.map(s => `<div class="say"><b>${s.kind === "react" ? "React" : "Your call"} at ${fmt(s.t)} · ${Math.round(s.dur)} s</b><br>${esc(s.prompt)}<br><span class="cut">Edit: ${esc(s.cut)}</span></div>`).join("")}
    <div class="len">${Math.round(r.dur)} s</div></div></div>`;
}

const S = summary, liveMin = (S.liveTalk / 60).toFixed(1);
const pauseA = segments.find(s => s.kind === "windowIntro")?.t || 0, s8 = N8 >= 0 ? segments[N8] : null, pauseB = s8 ? s8.t + s8.dur : 0;
const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>UCL Imperialism recording guide</title><style>
:root{--bg:#070b2e;--card:#111842;--ink:#eef2ff;--dim:#a9b4e6;--talk:#ffd84a;--sep:#7ee0ff;--line:#2a3470;--warn:#ff5b74}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}
main{max-width:720px;margin:0 auto;padding:16px}h1{font-size:26px;margin:8px 0}h2{font-size:20px;margin:28px 0 8px;color:var(--dim);text-transform:uppercase;letter-spacing:2px}
.banner{background:var(--warn);color:#fff;font-weight:800;text-align:center;padding:8px;border-radius:8px;letter-spacing:1px}
.box{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin:12px 0}
.nums{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.nums div{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px}.nums b{display:block;font-size:24px}
ol li,ul li{margin:6px 0}
.row{display:flex;gap:10px;border-left:3px solid var(--line);padding:6px 0 10px 10px;position:relative}.row .time{width:46px;flex:none;color:var(--dim);font-variant-numeric:tabular-nums;font-weight:700}
.row .body{flex:1;min-width:0}.row img{width:100%;max-width:480px;border-radius:8px;display:block;margin-bottom:6px}
.row .lbl{font-weight:700}.row .meta{color:var(--dim);font-size:14px}.row .len{color:var(--dim);font-size:13px}
.row.talk{border-left-color:var(--talk)}.row.sep{border-left-color:var(--sep)}
.say{background:#2b2606;border:1px solid var(--talk);color:#fff6c8;border-radius:8px;padding:8px 10px;margin:6px 0;font-size:15px}
.row.sep .say{background:#062634;border-color:var(--sep);color:#d8f6ff}.cut{color:#c9b96a;font-size:13px}
table{width:100%;border-collapse:collapse;font-size:14px}td,th{border-bottom:1px solid var(--line);padding:6px 4px;text-align:left;vertical-align:top}
.key span{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}
</style></head><body><main>
<div class="banner">${BLIND ? "THE REAL WAR. NO SPOILERS ON THIS PAGE" : "PRACTICE WAR — NOT THE REAL RESULT"}</div>
<h1>Champions League Imperialism: how you record it</h1>
${BLIND ? `<p>This page goes with one file: <b>${esc(process.env.GUIDE_FILM || "the locked film")}</b>. Every time below is that film's own time. It says when you talk, and nothing about who wins, who plays or what happens.</p>
<p>Do not open any other file in that folder, and do not skip through the film: the picture itself is the spoiler.</p>` : `<p>This page is the whole video, start to finish, built on a practice war (seed ${S.seed}). The real war is locked and nobody has seen it. The real video has the same shape, so the times here are close, not exact.</p>`}
<div class="nums"><div><b>${S.totalMin}</b>whole video while you record</div>${BLIND ? "" : `<div><b>${S.games}</b>games</div>`}
<div><b>${S.speakingLive} · ${liveMin} min</b>times you talk during the video</div><div><b>${Math.round(S.separateTalk)} s</b>recorded before and after</div>
${BLIND ? "" : `<div><b>${S.slot3d}</b>3D moments (${Math.round(S.slot3dSeconds / 60)} min)</div>`}<div><b>~${Math.round((S.total - S.cuttable * 0.5) / 60)} min</b>after the edit trims your pauses</div></div>
<p class="key"><span style="background:var(--talk)"></span>you talk during the video &nbsp; <span style="background:var(--sep)"></span>you record it on its own</p>

<h2>How to record</h2>
<div class="box"><b>Before (one short session)</b><ol>
${OLD ? `<li>The opening: your premise line, to camera, about 20 seconds. Example: "36 clubs. One island. One survives. Who do you think it is?" The video opens on a slow push across the island while you say it, then goes straight into the rules. There is no teaser.</li>
<li>The rules: read the six rule cards as a voice-over, about 11 seconds each.</li>` : `<li>The opening: ${LINES.length} lines, word for word, ${Math.round(firstWheel)} seconds in all. Read each one to the camera, or as a voice-over; the picture changes on each line. The first wheel spins at ${fmt(firstWheel)}.<ul>${LINES.map(s => `<li><b>${fmt(s.t)}</b> "${esc(s.prompt)}" <span class="cut">(${s.dur.toFixed(1)} s)</span></li>`).join("")}</ul></li>
<li>No rule pages. The smaller rules come up as a short caption the first time each one happens. You do not read those out.</li>
<li>The "who wins it all?" question comes straight after game 1 (${fmt(preCall?.t || 0)}, ${Math.round(preCall?.dur || 0)} seconds), during your live take.</li>`}</ol>
These are safe to do first: they say nothing about who wins.</div>
<h2>Filming plan (decided)</h2>
<div class="box"><b>1. One take, with the YOUR CALL cards on screen</b><ol>
<li>You watch the finished video once, live, start to finish (about ${S.totalMin}). It is the first time you see the real war.</li>
<li>The video stops by itself on every <b>YOUR CALL</b> card and counts down. Talk until the number ends. <b>REACT</b> cards come after a shock.</li>
<li>Two safe places to pause for a drink or a break: <b>the transfer window</b> (about ${fmt(pauseA)}) and <b>8 clubs left</b> (about ${fmt(pauseB)}). Pause there only. Never skip forward or watch ahead.</li>
${UNEVEN ? `<li>A few games run long: those have the cards. The rest are over in seconds, two or three on one card. No card there, so just watch, or say a word if something makes you jump.</li>
<li>The first time a side plays, a line about it sits under the score while the football runs. You can read it out, or say something you know about them.</li>
<li>In the final a <b>REACT</b> card comes after every goal, and one <b>YOUR CALL</b> at half-time.</li>
` : ""}<li>Missed a card? Keep going; the edit fixes it. Camera stopped? Pause, fix it, go back 10 seconds, clap, carry on.</li>
<li>Why one take: your first reaction is the video. Stopping and starting kills the surprise.</li></ol></div>
<div class="box"><b>2. Your face: a big corner box, full screen at the big moments, no green screen</b><ul>
<li>We measured Pazjor's World Cup imperialism video (18:44, one picture every 10 s, 112 pictures). His face is on screen about 39% of the time: full screen 15%, a corner box 15%, a cut-out over the graphics 9%. His corner box is about 30% of the width and 33% of the height, bottom right.</li>
<li>Ours: the same size box (30% x 32%), bottom right (bottom left on the line-up screens, so the ratings stay clear), in every game. Full screen on every YOUR CALL and REACT card: the first club knocked out, every giant that falls, every rebellion, the predictions before big games, and the crowning. The grey person in the practice video shows where you go.</li>
<li>A corner box shows your real room, so it needs no green screen. If we want his cut-out look later, an AI background remover can cut you out of normal footage. Green screen is still not needed.</li>
<li>Make the room behind you tidy and a bit darker than your face. One lamp behind you gives depth.</li></ul></div>
<div class="box"><b>3. Camera: the DJI, not the webcam</b>
<p>The DJI gives a sharper, cleaner picture, and the box can be bigger in the moments the edit puts you full screen (the hook, the outro). Settings:</p>
<table>
<tr><td>Resolution</td><td>4K if the card has space; 1080p is enough for the corner box</td></tr>
<tr><td>Frame rate</td><td><b>25 fps</b> (UK lights flicker at 50 Hz; 25 fps with the shutter below stops the flicker)</td></tr>
<tr><td>Shutter</td><td><b>1/50</b> (lock it in Pro mode)</td></tr>
<tr><td>White balance</td><td>Manual, not auto: about 3200 K for warm lamps, about 5000 K for a daylight lamp or a window. Auto shifts colour every time the screen flashes.</td></tr>
<tr><td>ISO / exposure</td><td>Lock it. ISO as low as the light allows (100 to 800).</td></tr>
<tr><td>Colour</td><td>Normal, not D-Log (no colour work in the edit)</td></tr>
<tr><td>Face tracking</td><td>Off. You sit still; tracking makes the frame drift.</td></tr>
<tr><td>Power</td><td>Plug it in. A 30-minute take is near the battery limit. The DJI may split the file into parts: that is fine.</td></tr>
<tr><td>Framing</td><td>Head and shoulders, face in the middle (the corner box crops a near-square from the middle). Camera just above your screen, at eye level, so watching the screen looks like looking at us.</td></tr>
</table></div>
<div class="box"><b>4. Sound and light in the bedroom</b><ul>
<li><b>Mic:</b> a clip-on mic (the DJI Mic if you have one) about a hand's width below your chin. Peaks near -12 dB. Turn off fans and heaters.</li>
<li><b>Headphones, not speakers:</b> play the video's sound in closed headphones, so the music and crowd do not get into your mic.</li>
<li><b>Light:</b> the main light in front of you, a little to one side and a little above your eyes (a window in front is best; never behind you). Ceiling light off (it puts shadows under your eyes). Keep your light brighter than the screen, so the screen's colours do not flash on your face.</li></ul></div>
<div class="box"><b>5. Lining it up (the clap)</b><ol>
<li>Start OBS: it records your screen (the video, with every pause you make) and your mic.</li>
<li>Start the DJI and the clip-on mic.</li>
<li>Clap once, in view of the camera. Then press play.</li>
<li>The edit lines the camera up with OBS by the clap, and OBS shows exactly what you saw. If you pause at a safe point, clap again when you start.</li></ol></div>
${BLIND ? `<div class="box"><b>6. Play it full screen, once</b><ol>
<li>Open the film, pause on the first frame, go full screen, then clap and press play.</li>
<li>Your four opening lines are already recorded, so stay quiet and watch until the first wheel (${fmt(firstWheel)}). A smile or a nod is fine: the edit may use your face there.</li>
<li>The edit puts this same film under your take, so nothing has to line up by hand.</li></ol></div>` : `<div class="box"><b>6. The practice war is only a rehearsal</b><ol>
<li>Everything on this page is a practice war. It is a different war with a different winner. Watch it to learn the rhythm, not the results.</li>
<li>On the day, the real war is made the same way (same screens, same 3D, same pace), straight from the locked file. Claude checks it by measuring and by checking the pictures; you never see it.</li>
<li>Your take is filmed against the real video, so the edit uses the real video under your take. The practice video is thrown away; nothing from it goes in.</li>
<li>The real video has a different length, so the times on this page will move a little. The cards, the rules and the pace stay the same.</li></ol></div>`}
<div class="box"><b>After (straight after the winner, or later)</b><ol><li>The outro: your verdict, best moment, biggest shock, who you would have bet on, what we do next (about 40 seconds).</li></ol></div>
<div class="box"><b>What the edit can cut</b><br>Every YOUR CALL and REACT card says what the edit may trim (for example "trim to 4 s, or cut"). In total the edit can shorten your pauses by up to ${Math.round(S.cuttable)} seconds, so the video you post is about ${Math.round((S.total - S.cuttable * 0.5) / 60)} to ${Math.round(S.total / 60)} minutes.</div>

<h2>${BLIND ? "When you talk" : "The whole video"}</h2>
${html}

${BLIND ? "" : `<h2>Everything the video needs (generations)</h2>
<div class="box"><table><tr><th>What</th><th>How it is made</th><th>Count / time</th></tr>
<tr><td>Island, wheel, arrow, land captures, match card, line-ups, result, steal, window, Golden Boot, YOUR CALL / REACT</td><td>Coded and animated (17 Dec, live 2D): every screen is drawn frame by frame at 30 fps, not stills with zooms. The wheel spins and slows, the arrow draws, the winner's colour spreads border by border, the score counts up, the sea moves. Rules, wildcards, rebellions and the window intro are captions over the island, not full-screen text cards.</td><td>about 31,000 frames, measured 0.35 s a frame (2 at a time on a busy shared machine): about 2 hours</td></tr>
<tr><td>3D moments</td><td>Our own 3D match (same engine as the game), filmed by the camera director</td><td>${S.slot3d} moments: ${Object.entries(S.slot3dByType).map(([k, v]) => `${v} ${k}`).join(", ")}</td></tr>
<tr><td>Opening</td>${OLD ? "<td>Your premise line over the whole island in the sea, big clubs lighting up in pairs (coded), then the rules as captions over the island</td><td>20 s</td>" : `<td>Four spoken lines over the moving island (coded), with the game's own 3D players cut out and standing on it (stars.mjs), then straight to the first wheel</td><td>${Math.round(firstWheel)} s</td>`}</tr>
<tr><td>Music and sound</td><td>Our own game music (public/star/music, 11 original tracks) and the game's own sound effects (wheel ticks, kicks, net, crowd, whistles). Already mixed into the practice video. Nothing paid.</td><td>whole video</td></tr>
<tr><td>Your voice and face</td><td>You: before (the opening), during (cards), after (outro)</td><td>${Math.round((S.liveTalk + S.separateTalk) / 60)} min of talking in total</td></tr>
<tr><td>Render time</td><td>Measured on the practice war (17 Dec): all 176 3D clips at 960x540, 2 at a time on a shared machine, in about 2 hours. The live 2D (17 Dec) in about 2 hours on 2 processes, the 3D segments and the cut in about 15 minutes, the sound mix in about 10 minutes. 1080p would be about 4 times the 3D time (a guess, not measured).</td><td>about 4 to 5 hours from war to finished video at 720p</td></tr>
<tr><td>AI or paid tools</td><td>None needed. AI could help with the thumbnail only (an image tool). Price not checked: we ask you first, we never spend.</td><td>0</td></tr></table></div>`}
<p style="color:var(--dim);font-size:13px">Made ${new Date().toISOString().slice(0, 10)} from video/plan.mjs. ${BLIND ? "" : "Practice war only."}</p>
</main></body></html>`;
fs.writeFileSync(PAGE, (CFG.guideWords || []).reduce((pg, [x, y]) => pg.split(x).join(y), page));
console.log("guide", PAGE, BLIND ? "(blind)" : `${rows.length} rows`);
