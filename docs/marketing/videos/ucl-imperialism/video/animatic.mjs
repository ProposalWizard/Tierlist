// The animatic: the whole video on the PRACTICE war, every screen drawn with the agreed style code,
// 3D moments as labelled slot cards except a few filled with real renders (match3d/moves).
//   node animatic.mjs stills [seed=5001]     draw every still (skips ones on disk)
//   node animatic.mjs encode [seed=5001]     one small mp4 per segment, then the whole film
// Output: .recordings/ucl-imperialism/video/ (git-ignored: never put images or mp4s in git).
import fs from "fs"; import path from "path"; import { execFileSync, spawn } from "child_process"; import { createRequire } from "module";
import { buildPlan, OPTS, dir3d } from "./plan.mjs";
import { OPENING, theOpening, starId } from "./opening.mjs";
const require = createRequire("/home/user/Tierlist/package.json");
const here = path.dirname(new URL(import.meta.url).pathname);
const REC = "/home/user/Tierlist/.recordings";
// Another war (PL Past & Present): IMP_CFG = a module whose default export says where things are and what the screens
// say (pl-past-present-imperialism/video/config.mjs). Unset, everything is the UCL war as before.
const CFG = process.env.IMP_CFG ? (await import(process.env.IMP_CFG)).default : {};
const TAG = CFG.tag ?? "PRACTICE WAR — NOT THE REAL RESULT";
// IMP_W=1920: a posting version at 1920 x 1080 with the same times as the 1280 film (cards and map drawn at full size, football scaled up).
// It has its own pictures (stills-u-1080): give it its own IMP_FINAL too, so that the two films never share a part (25 Dec 2026)
const FW = +(process.env.IMP_W || 1280), FH = Math.round(FW * 9 / 16), QF = FW / 1280;
const tagText = () => TAG ? `,drawtext=fontfile=${FONT}:text='${TAG}':fontsize=${15 * QF}:fontcolor=white:box=1:boxcolor=0xaa1428@0.85:boxborderw=${6 * QF}:x=(w-text_w)/2:y=h-${26 * QF}` : "";
const OUT = CFG.out || path.join(REC, "ucl-imperialism/video"), SEGS = path.join(OUT, "segs");
const FONT = path.join(REC, "fonts/Poppins-ExtraBold.ttf");
const [mode = "stills", seedArg = "5001"] = process.argv.slice(2);
const UNEVEN = !!OPTS.uneven;   // a few long games, the rest in eight seconds (uneven.mjs)
const ST = path.join(OUT, mode.startsWith("final") || mode === "live" ? (OPENING === "old" ? "stills-v2" : UNEVEN ? "stills-u" + (QF === 1 ? "" : "-" + FH) : "stills-o5") : OPENING === "old" ? "stills" : "stills-o5-board");   // the 17 Dec look draws into its own folder
const plan = buildPlan(+seedArg); CFG.patchPlan?.(plan); const { segments, snaps, boots, run, clubs } = plan;
const ev = g => run.events[g - 1], short = i => clubs[i].short;
// a name spelt wrong in the data is put right when it is drawn, never in the squads: the data decides who plays (config: names)
const shown = o => { let t = JSON.stringify(o); for (const [a, b] of Object.entries(CFG.names || {})) t = t.split(a).join(b); return JSON.parse(t); };
const specs = fs.existsSync(path.join(OUT, "3d/specs.json")) ? JSON.parse(fs.readFileSync(path.join(OUT, "3d/specs.json"))) : [];
const realBy = Object.fromEntries(specs.map(s => [s.slotKey, s]));

// ---- each segment -> a list of [still, seconds]; each still has its draw data
const jobs = new Map();
const still = (name0, d) => { if (mode.startsWith("final") && !["bug", "nbar", "marks"].includes(d.scr)) d = { ...d, noMarks: true, camOver: d.cam };   /* band and facecam box are laid over in the cut, so they never move with the zoom */ const name = name0.normalize("NFD").replace(/[^A-Za-z0-9-]+/g, "_"); if (!jobs.has(name)) jobs.set(name, d); return name; };
const groupOf = s => (s.group?.length > 1 ? s.group : null), gamesOf = s => (groupOf(s) ? `${s.group[0]}-${s.group.at(-1)}` : String(s.game));   // two or three short games on one card
const wheelStop = T => (OPTS.late && T < 1.9 ? 0.5 : 0.62);   // the share of the wheel's time it turns: a short wheel (after game 5) still leaves the name time to be read
function shotsOf(s) {
  const g = s.game, e = g ? ev(g) : null, sn = g ? snaps[g - 1] : null, cam = !!g;
  const T = s.dur;
  switch (s.kind) {
    case "cold": {   // no teaser (17 Dec): Harry's premise line over the island; pairs of big clubs light up in turn (the push is in final mode)
      const id = k => clubs.findIndex(c => c.key === k), pairs = (CFG.hookPairs || [["Real Madrid", "Bayern"], ["Liverpool", "PSG"], ["Barcelona", "Inter"], ["Man City", "Arsenal"], ["Atlético", "Dortmund"]]).map(p => p.map(id)).filter(p => p.every(i => i >= 0));
      return pairs.map(([a, b]) => [still(`hook-${a}-${b}`, { scr: "board", mode: "plain", snap: { ...snaps[0], att: a, def: b } }), T / pairs.length]);
    }
    case "open": return [[still(`open-${s.line + 1}`, { scr: "board", mode: "plain", snap: { ...snaps[0], ...openPair() } }), T]];   // the stills cut: the island only (the live cut draws the real opening)
    case "title": return [[still("title", { scr: "text", head: CFG.title || "CHAMPIONS LEAGUE IMPERIALISM", headSize: CFG.titleSize || 92, body: CFG.titleBody || "36 clubs · one island · one survives" }), T]];
    case "rule": {   // the rule card, then the wheel turning under the voice-over (spin only, it never lands: no spoiler)
      const ri = segments.filter(x => x.kind === "rule").indexOf(s), gw = g || 1 + ri, sw = snaps[gw - 1], ew = ev(gw), sp = [];
      const head = T * 0.42, K = Math.round((T - head) * 12);
      for (let i = 0; i < K; i++) { const o = 900 - Math.round(600 * i / K); sp.push([still(`wheel-${gw}-${o}`, { scr: "wheel", snap: sw, spin: o, wild: !!ew.wildcard, cam: false }), (T - head) / K]); }
      return [[still("rule-" + s.head, { scr: "text", head: s.head, headSize: 100, body: s.body, note: "voice-over: you, recorded before" }), head], ...sp];
    }
    case "call": return [[still(`call-${s.id}`, { scr: "call", prompt: s.prompt, cut: s.cut, snap: g && !["winner", "pre-war"].includes(s.tag) ? sn : null }), T]];
    case "react": return [[still(`call-${s.id}`, { scr: "call", react: true, prompt: s.prompt, cut: s.cut }), T]];
    case "wild": return [[still(`wild-${g}`, { scr: "text", bg: "stad", head: "WILDCARD", body: `${short(e.att)} were knocked out. One match to win their ${CFG.home || "home city"} back from ${short(e.def)}.`, badges: [e.att, e.def] }), T]];
    case "arrows": case "gcard": case "verdict": return [[still(`${s.kind}-${g}`, { scr: "text", bg: "stad", head: `GAME ${gamesOf(s)}`, body: s.label }), T]];
    case "wheel": {   // a smooth spin that eases out (ease-out cubic), 2.5 turns, then lands; one still per ~1/15 s of spin
      const spin = T * (T < 1.9 ? wheelStop(T) : 0.6), N = Math.max(8, Math.min(30, Math.round(spin * 15))), sh = [];
      for (let i = 0; i < N; i++) { const u = i / N, o = Math.round(900 * (1 - u) ** 3); if (o < 1) break; sh.push([still(`wheel-${g}-${o}`, { scr: "wheel", snap: sn, spin: o, wild: !!e.wildcard, cam }), spin / N]); }
      return [...sh, [still(`wheel-${g}`, { scr: "wheel", snap: sn, wild: !!e.wildcard, cam }), T - spin]];
    }
    case "arrow": {   // board, then the arrow draws on from the attacker's badge (ease-out), then holds
      const g0 = Math.min(0.6, T * 0.3), gr = Math.min(0.6, T * 0.3), K = 9;
      const grow = Array.from({ length: K }, (_, i) => { const u = (i + 1) / K, k = +(1 - (1 - u) ** 2).toFixed(2); return [still(`board-${g}-arrow-${Math.round(k * 100)}`, { scr: "board", mode: "arrow", grow: k, snap: sn, cam }), gr / K]; });
      return [[still(`board-${g}-plain`, { scr: "board", mode: "plain", snap: sn, cam }), g0], ...grow.slice(0, -1), [still(`board-${g}-arrow`, { scr: "board", mode: "arrow", snap: sn, cam }), T - g0 - gr + gr / K]];
    }
    case "card": return [[still(`card-${g}`, { scr: "card", snap: sn, cam }), T]];
    case "lineup": return [[still(`lineup-${g}-${s.side}`, { scr: "lineup", side: s.side, snap: sn, cam }), T]];
    case "kickoff": return [[still(`kick-${g}`, { scr: "kick", snap: sn, score: [0, 0], cam }), T]];
    case "fulltime": return [[still(`ft-${g}`, { scr: "kick", ft: 1, snap: sn, score: e.score, cam }), T]];
    case "slot3d": { const k = s.slot3d, sc = k.type === "shootout" ? e.score : k.score;
      return [[still(`slot-${s.id}`, { scr: "slot", snap: sn, slot: k, label: s.label, dur: T, score: sc, min: k.type === "shootout" ? null : k.min, cam }), T]]; }
    case "result": return [[still(`result-${g}`, { scr: "result", snap: sn, winner: e.winner, score: e.score, pens: e.pens, scorers: e.scorers, out: e.loser, cam }), T]];
    case "steal": return [[still(`steal-${g}-${s.steal.name}`, { scr: "steal", snap: sn, steal: s.steal, winner: e.winner, loser: e.loser, cam }), T]];
    case "reclaim": return [[still(`reclaim-${g}`, { scr: "text", bg: "stad", head: "THEY'RE HOME", body: `${short(e.att)} take back ${e.wildcard.reclaimed.map(r => r.name).join(", ")}`, badges: [e.att], cam }), T]];
    case "after": return [[still(`board-${g}-plain`, { scr: "board", mode: "plain", snap: sn, cam }), T * 0.4], [still(`board-${g}-after`, { scr: "board", mode: "after", snap: sn, winner: e.winner, taken: e.landsTaken.length, cam }), T * 0.6]];
    case "rebel": return [[still(`rebel-${g}`, { scr: "text", bg: "stad", head: "REBELLION", body: s.label.replace("REBELLION: ", ""), cam }), T]];
    case "windowIntro": return [[still(`winintro-${g}`, { scr: "text", bg: "stad", head: "TRANSFER WINDOW", body: `Halfway: ${e.alive} ${OPTS.unit}s left. The weakest ${OPTS.unit} picks first, from every knocked-out squad.`, cam }), T]];
    case "window": return [[still(`window-${s.id}`, { scr: "window", picks: s.picks, cam }), T]];
    case "boot": return [[still(`boot-${s.id}`, { scr: "boot", boot: boots[g - 1], cam }), T]];
    case "winner": return [[still(`board-${g}-after`, { scr: "board", mode: "after", snap: sn, winner: e.winner, taken: e.landsTaken.length }), T * 0.5],
      [still("winner", { scr: "text", bg: "stad", head: short(run.champion).toUpperCase(), headSize: 150, body: CFG.winnerBody || "LAST CLUB STANDING (practice war)", badges: [run.champion] }), T * 0.5]];
    case "recap": { const gs = [1, 4, 8, 12, 16, 20, 24, 27, 30, 33, 35, 37, 38, 39].filter(x => x <= run.events.length);
      return gs.map(x => [still(`board-${x}-after`, { scr: "board", mode: "after", snap: snaps[x - 1], winner: ev(x).winner, taken: ev(x).landsTaken.length }), T / gs.length]); }
    case "outro": return [[still("outro", { scr: "text", head: "OUTRO", body: "Your verdict: best moment, biggest shock, who you would have bet on, what we do next.", note: "recorded after (or straight after the winner, same take)" }), T]];
    case "end": return [[still("end", { scr: "text", head: "KNOWITBALL", body: "Subscribe · next war: ?" }), T]];
  }
  throw new Error("no shots for " + s.kind);
}
// ---- LIVE 2D (17 Dec, Harry: "why is it stills + zooms"): each segment -> a list of [live draw data, seconds], drawn
// frame by frame at 30 fps by video/live.js. Explainer beats sit ON the map with a caption pill (no full-screen text cards).
// the opening's people as board ids; its board picks out its own two clubs, never game 1's (that gave the first attack away)
const openId = k => clubs.findIndex(c => c.key === k), openMan = ([k, n, label]) => ({ id: openId(k), name: n, label, dir: starId(k, n) });
function openPair() { const o = theOpening(), [a, b] = (o.pairs || o.duels)[0]; return { att: openId(a[0]), def: openId(b[0]), fromLand: openId(a[0]), targetLand: openId(b[0]) }; }
function openData() { const o = theOpening(), m = x => (x || []).map(p => p.map(openMan));
  return { snap: { ...snaps[0], ...openPair(), bright: true }, duels: m(o.duels), pairs: m(o.pairs), sides: m(o.sides), duelLook: o.duelLook, title: o.title, sub: CFG.title || "CHAMPIONS LEAGUE IMPERIALISM", count: clubs.length }; }
// a rebellion comes after the land take: the land-take board shows the island before it, the REBELLION caption the island after it
// the board of a card with two or three games: as it was before the first of them, with every side of the card lit
const groupSnap = gs => { const S = gs.map(g => snaps[g - 1]); return gs.length < 2 ? S[0] : { ...S[0], n: `${gs[0]}-${gs.at(-1)}`, litIds: S.flatMap(x => [x.att, x.def]), litAtt: S.map(x => x.att), bigLands: S.flatMap(x => [x.fromLand, x.targetLand]) }; };
const goalLine = e => { const by = []; for (const x of e.scorers || []) { const n = (x.name || "").split(" ").slice(1).join(" ") || x.name, w = by.find(y => y.n === n); if (w) w.k++; else by.push({ n, k: 1 }); } const t = by.map(x => (x.n + (x.k > 1 ? ` x${x.k}` : "")).replace(/ /g, "\u00a0")).join(", "); return t.length <= 44 ? t : ""; };   // the scorers in one short line, or none
const beforeRebel = (sn, e) => (e.rebellion ? { ...sn, ownerAfter: sn.ownerAfter.map((o, l) => (l === e.rebellion.club ? e.winner : o)), aliveAfter: sn.aliveAfter.filter(i => i !== e.rebellion.club) } : sn);
const afterSnap = (sn, w) => ({ ...sn, owner: sn.ownerAfter, alive: sn.aliveAfter, left: sn.aliveAfter, att: w, def: w, fromLand: w, targetLand: w });
function liveParts(s) {
  const g = s.game, e = g ? ev(g) : null, sn = g ? snaps[g - 1] : null, T = s.dur, L = (d, t = T) => [{ ...d, dur: t }, t];
  const champ = run.champion, last = snaps[run.events.length - 1], finalSnap = last ? afterSnap(last, champ) : snaps[0];
  switch (s.kind) {
    case "cold": { const id = k => clubs.findIndex(c => c.key === k), pairs = (CFG.hookPairs || [["Real Madrid", "Bayern"], ["Liverpool", "PSG"], ["Barcelona", "Inter"], ["Man City", "Arsenal"], ["Atlético", "Dortmund"]]).map(p => p.map(id)).filter(p => p.every(i => i >= 0));
      return [L({ kind: "cold", snap: snaps[0], pairs })]; }
    case "title": return [L({ kind: "note", snap: snaps[0], head: CFG.title || "CHAMPIONS LEAGUE IMPERIALISM", body: CFG.titleBody || "36 clubs · one island · one survives", dx: 30 })];
    case "open": { const o = openData(), key = s.line === 0 ? "duels" : s.line === 1 ? "pairs" : null, list = key ? o[key] : [];
      if (list.length < 2) return [L({ kind: "open", line: s.line, ...o })];
      // two pairs in one line: a hard cut between them, each on a board that lifts its own two lands
      return list.map((p, i) => L({ kind: "open", line: s.line, ...o, [key]: [p], duelLook: o.duelLook && [o.duelLook[i]], count: null, snap: { ...o.snap, att: p[0].id, def: p[1].id, fromLand: p[0].id, targetLand: p[1].id } }, T / list.length)); }
    case "rule": { const ri = segments.filter(x => x.kind === "rule").indexOf(s), gw = g || 1 + ri;   // a CIVIL WAR card shows its own game's board (it showed a later game's until 24 Dec)
      return [L({ kind: "rule", snap: snaps[gw - 1], head: s.head, body: s.body, hud: g ? "game" : false })]; }
    case "call": { const res = g && segments.find(x => x.game === g && x.kind === "result" || x.kind === "verdict" && x.games.includes(g));   // the two badges only before a result: a later question (a rebellion, the window, 8 left) is not about the game just played
      return [L({ kind: "call", react: s.tag === "winner", prompt: s.prompt, cut: s.cut, snap: res && segments.indexOf(s) < segments.indexOf(res) && s.tag !== "pre-war" ? sn : null })]; }
    case "react": return [L({ kind: "call", react: true, prompt: s.prompt, cut: s.cut })];
    case "outro": return [L({ kind: "call", react: true, label: "OUTRO", prompt: "Your verdict: best moment, biggest shock, who you would have bet on, what we do next." })];
    case "wild": return [L({ kind: "wild", snap: sn, club: e.att, holder: e.def, body: `${short(e.att)} were knocked out. One match to win their ${CFG.home || "home city"} back from ${short(e.def)}.${s.explain ? " " + s.explain : ""}` })];
    case "arrows": return [L({ kind: "arrows", snap: groupSnap(s.group), pairs: s.group.map(x => ({ from: snaps[x - 1].fromLand, to: snaps[x - 1].targetLand })), tip: s.tip })];
    case "gcard": return [L({ kind: "gcard", head: gamesOf(s), snap: groupSnap(s.group), rows: s.group.map(x => ({ att: ev(x).att, def: ev(x).def })) })];
    case "verdict": return [L({ kind: "verdict", head: gamesOf(s), snap: groupSnap(s.games), was: snaps[s.games[0] - 1].left, after: s.games.map(x => beforeRebel(snaps[x - 1], ev(x)).aliveAfter), tip: s.tip,
      rows: s.games.map((x, i) => { const q = ev(x); return { att: q.att, def: q.def, score: q.score, pens: q.pens, winner: q.winner, out: q.loser, back: !!q.wildcard?.won, goals: s.games.length > 1 ? "" : goalLine(q), steals: s.steals[i] }; }) })];
    case "wheel": if (groupOf(s)) return [L({ kind: "wheel", snap: groupSnap(s.group), group: s.group.map(x => ev(x).att) })];
      { const stop = Math.round(T * wheelStop(T) * 30) / 30, w = { kind: "wheel", snap: sn, wild: !!e.wildcard, stop: wheelStop(T) };   // two parts on one clock: turning (nobody lit), then stopped (the attacker lights up). 0.62 = live.js WHEEL_STOP
      return [[{ ...w, dur: T, lit: false }, stop], [{ ...w, dur: T, lit: true, clock: stop }, T - stop]]; }
    case "arrow": return [L({ kind: "arrow", snap: sn, tip: s.tip })];
    case "card": return [L({ kind: "card", snap: sn })];
    case "lineup": return [L({ kind: "lineup", snap: sn, side: s.side, camLeft: true })];
    case "result": return [L({ kind: "result", snap: sn, winner: e.winner, score: e.score, pens: e.pens, scorers: e.scorers, out: e.loser })];
    case "steal": return [L({ kind: "steal", snap: sn, fromLand: e.loser, toLand: e.winner, winner: e.winner, loser: e.loser, tip: s.tip, ...s.steal })];
    case "reclaim": return [L({ kind: "note", snap: afterSnap(sn, e.att), hud: "game", focus: e.att, pulse: e.att, head: "THEY'RE HOME", body: `${short(e.att)} take back ${e.wildcard.reclaimed.map(r => r.name).join(", ")}` })];
    case "after": return [L({ kind: "after", snap: beforeRebel(sn, e), winner: e.winner, taken: e.landsTaken.length })];
    case "rebel": return [L({ kind: "note", snap: afterSnap(sn, e.rebellion.club), hud: "game", was: sn.aliveAfter.filter(i => i !== e.rebellion.club), focus: e.rebellion.club, pulse: e.rebellion.club, head: "REBELLION", body: s.explain || s.label.replace("REBELLION: ", "") })];
    case "windowIntro": return [L({ kind: "note", snap: afterSnap(sn, e.winner), hud: "game", head: "TRANSFER WINDOW", body: `Halfway: ${e.alive} ${OPTS.unit}s left. The weakest ${OPTS.unit} picks first, from every knocked-out squad.` })];
    case "window": return [L({ kind: "window", picks: s.picks })];
    case "boot": return [L({ kind: "boot", boot: boots[g - 1] })];
    case "winner": return [L({ kind: "after", snap: sn, winner: e.winner, taken: e.landsTaken.length }, T * 0.45), L({ kind: "winner", snap: afterSnap(sn, e.winner), hud: CFG.score ? "game" : false, champion: champ, head: short(champ).toUpperCase(), body: CFG.winnerBody || "LAST CLUB STANDING (practice war)" }, T * 0.55)];
    case "recap": { const n = run.events.length, gs = [...new Set([1, 4, 8, 12, 16, 20, 24, 27, 30, 33, 35, 37, 38, 39].map(x => (x === 1 ? 1 : Math.max(1, Math.round(x * n / 39)))))];   // spread over THIS war, ending on its last game (it stopped at game 39 until 25 Dec 2026)
      return gs.map((x, i) => L({ kind: "recap", snap: afterSnap(snaps[x - 1], ev(x).winner), dx: i % 2 ? 30 : -30 }, T / gs.length)); }
    case "end": return [L({ kind: "note", snap: finalSnap, head: "KNOWITBALL", body: "Subscribe · next war: ?", big: champ, bigTop: 120 })];
  }
  throw new Error("no live parts for " + s.kind);
}
const film = segments.map(s => ({ s, shots: shotsOf(s), real: s.kind === "slot3d" ? realBy[s.slot3d.key] : null }));
for (const f of film) if (f.real) f.bug = still(`bug-${f.s.id}`, { scr: "bug", snap: snaps[f.s.game - 1], score: f.s.slot3d.score, min: f.s.slot3d.min });
// the full practice cut: every slot is a real clip from batch3d.mjs (3d/clips3d), the bug says only the score
const CL = path.join(OUT, dir3d(), "clips3d"), DONE = fs.existsSync(path.join(CL, "done.jsonl")) ? fs.readFileSync(path.join(CL, "done.jsonl"), "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l)) : [];
const GOALS = fs.existsSync(path.join(OUT, "3d/goals.json")) ? JSON.parse(fs.readFileSync(path.join(OUT, "3d/goals.json"), "utf8")) : {};
const clipsBy = {}; for (const c of DONE) (clipsBy[c.key] ||= []).push(c);
for (const k in clipsBy) clipsBy[k].sort((a, b) => a.part - b.part);
if (mode.startsWith("final") || mode === "live") { still("marks-cam", { scr: "marks", cam: true }); still("marks-nocam", { scr: "marks", cam: false }); still("marks-camleft", { scr: "marks", cam: true, camLeft: true }); }
// a shootout shows its own running score under the match score (24 Dec: the board said 0-0 all the way through). The clips are
// the end of the shootout (batch3d.mjs): the last kick wins it, the one before is the loser's saved kick, the ones before that go in.
// states[0] = before the first clip's kick, states[i + 1] = after clip i's kick.
function pensStates(e, n) { const st = [e.pens.slice()];
  for (let i = n - 1; i >= 0; i--) { const last = i === n - 1, win = last || (n - 1 - i) % 2 === 0, saved = !last && i === n - 2, was = st[0].slice();
    if (!saved) was[(win ? e.winner : e.winner === e.att ? e.def : e.att) === e.att ? 0 : 1]--; st.unshift(was); }
  return st.map(p => p.map(x => Math.max(0, x))); }
const warGoals = {}, NICE3 = { tap_in: "TAP-IN", header: "HEADER", long_shot: "LONG SHOT", volley: "VOLLEY", penalty: "PENALTY", free_kick: "FREE KICK", bicycle: "BICYCLE KICK", chip: "CHIP", finesse: "FINESSE", placed: "PLACED FINISH", diving_header: "DIVING HEADER", rebound: "REBOUND", solo: "SOLO GOAL", half_volley: "HALF-VOLLEY" };
if (mode === "final" || mode === "finalstills" || mode === "live") for (const f of film) if (f.s.kind === "slot3d") {
  const k = f.s.slot3d;
  if (["goal", "ownGoal"].includes(k.type) && k.name) { warGoals[k.name] = k.war ?? (warGoals[k.name] || 0) + (k.type === "goal" ? 1 : 0);   // k.war (plan.mjs) counts the goals that are not shown too
    f.nbar = still(`nbar-${f.s.id}`, { scr: "nbar", club: k.type === "goal" ? k.club : (k.side === "att" ? ev(f.s.game).def : ev(f.s.game).att), name: k.name, what: k.type === "goal" ? (NICE3[k.finish] || "GOAL") : "OWN GOAL", goals: k.type === "goal" ? warGoals[k.name] : 0 }); }
  // the board keeps the old score until the ball is over the line (goaltimes.mjs works out when, from the clip's own move)
  if (["goal", "ownGoal"].includes(k.type)) { const was = k.score.slice(); was[k.side === "att" ? 0 : 1]--;
    f.fbug0 = still(`fbug0-${f.s.id}`, { scr: "bug", tag: false, snap: snaps[f.s.game - 1], score: was, min: k.min }); }
  if (k.type === "shootout") f.pens = pensStates(ev(f.s.game), k.kicks || (clipsBy[k.key] || []).length || 1).map((ps, i) => still(`fbug-${f.s.id}-p${i}`, { scr: "bug", tag: false, snap: snaps[f.s.game - 1], score: ev(f.s.game).score, min: null, pens: ps, pensBeside: UNEVEN }));
  f.fbug = still(`fbug-${f.s.id}`, { scr: "bug", tag: false, snap: snaps[f.s.game - 1], score: k.type === "shootout" ? ev(f.s.game).score : k.score, min: k.type === "shootout" ? null : k.min });
  if (UNEVEN) { f.facts = (k.facts || []).map((x, i) => still(`fact-${f.s.id}-${i}`, { scr: "fact", club: x.club, text: x.text })); if (k.race) f.race = still(`race-${f.s.id}`, { scr: "race", race: k.race }); if (k.reps) f.again = still("replay-tag", { scr: "replay" }); }
}

if (mode === "stills" || mode === "finalstills") {
  const { chromium } = require("playwright");
  fs.mkdirSync(ST, { recursive: true });
  const base = JSON.parse(fs.readFileSync(CFG.scene || path.join(REC, "ucl-imperialism/style-v5/work/scene.json")));
  delete base.moment;
  const assets = { fonts: "file://" + REC + "/fonts", badges: "file://" + (CFG.badges || REC + "/badges-ucl"), brand: "file://" + REC + "/brand-kit", out: "file://" + path.join(REC, "ucl-imperialism/style-v5"), clean: !!CFG.clean };
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: FW / 1920 });
  page.on("pageerror", e => console.error("PAGE ERROR", e.message));
  await page.goto("file://" + path.join(here, "page.html"));
  const big = mode === "finalstills" ? await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 4 / 3 }) : page;   // board pictures at 2560 wide: the final cut zooms into two lands
  if (big !== page) { big.on("pageerror", e => console.error("PAGE ERROR", e.message)); await big.goto("file://" + path.join(here, "page.html")); }
  const isBig = n => big !== page && /^(board|hook)-/.test(n);
  const isPng = n => /^(bug|fbug0?|nbar|marks|fact|race|replay)-/.test(n);
  const todo = [...jobs].filter(([n]) => !fs.existsSync(path.join(ST, n + (isPng(n) ? ".png" : ".jpg"))));
  const only = process.argv[4] ? new RegExp(process.argv[4]) : null;
  console.log(`${jobs.size} stills, ${todo.length} to draw`); const t0 = Date.now(); let n = 0;
  for (const [name, d] of todo) {
    if (only && !only.test(name)) continue;
    const pg = isBig(name) ? big : page;
    const where = await pg.evaluate(([b, a, dd]) => window.drawOne(b, a, dd), [base, assets, shown(d)]);
    if (where) fs.writeFileSync(path.join(ST, name + ".json"), JSON.stringify(where));
    const isBug = isPng(name);
    await pg.screenshot({ path: path.join(ST, name + (isBug ? ".png" : ".jpg")), type: isBug ? "png" : "jpeg", quality: isBug ? undefined : 88, omitBackground: isBug });
    if (++n % 25 === 0) console.log(n, name, `${((Date.now() - t0) / n / 1000).toFixed(2)} s/still`);
  }
  console.log(`drew ${n} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  await browser.close();
}

if (mode === "encode") {
  fs.mkdirSync(SEGS, { recursive: true });
  const enc = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-pix_fmt", "yuv420p", "-r", "15", "-threads", "2"];
  const lines = []; let n = 0; const t0 = Date.now();
  for (const { s, shots, real, bug } of film) {
    const out = path.join(SEGS, s.id + ".mp4"); lines.push(`file '${out}'`);
    if (fs.existsSync(out) && !process.argv.includes("--force")) continue;
    const list = path.join(SEGS, s.id + ".txt");
    let vf = "fps=15,scale=1280:720,setsar=1";
    if (real) {
      // real 3D: frames from match3d/moves, played around the key beat, at least 5 s so the level is visible
      const dir = path.join(OUT, "3d/frames", real.id), fj = JSON.parse(fs.readFileSync(path.join(dir, "film.json")));
      const frames = fs.readdirSync(dir).filter(f => /^f\d+\.jpg$/.test(f)).sort();
      const tr = JSON.parse(fs.readFileSync(path.join(OUT, "3d/tracks", real.id + ".json")));
      const key = (tr.beats.find(b => ["contact", "foul", "save"].includes(b.kind)) || { t: 4 }).t;
      const live = fj.segments[0], want = Math.max(s.dur, real.replay ? 14 : 5.5);
      let i0 = Math.max(0, Math.round((key - 3.2) * 15)); const nF = Math.min(frames.length - i0, Math.round(want * 15));
      if (nF < want * 15) i0 = Math.max(0, frames.length - Math.round(want * 15));
      const use = frames.slice(i0, i0 + Math.round(want * 15));
      fs.writeFileSync(list, use.map(f => `file '${path.join(dir, f)}'\nduration ${(1 / 15).toFixed(5)}`).join("\n") + `\nfile '${path.join(dir, use.at(-1))}'\n`);
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-i", path.join(ST, bug + ".png"),
        "-filter_complex", `[0:v]fps=15,scale=1280:720,setsar=1[a];[a][1:v]overlay=0:0${tagText()}`, ...enc, out]);
      s.realDur = use.length / 15;
    } else {
      fs.writeFileSync(list, shots.map(([st, d]) => `file '${path.join(ST, st + ".jpg")}'\nduration ${d.toFixed(3)}`).join("\n") + `\nfile '${path.join(ST, shots.at(-1)[0] + ".jpg")}'\n`);
      if (s.kind === "call" || s.kind === "react") vf += `,drawtext=fontfile=${FONT}:text='%{eif\\:max(1\\,ceil(${s.dur}-t))\\:d}':fontsize=72:fontcolor=white:x=1020-text_w/2:y=505-text_h/2`;
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-vf", vf, "-t", String(s.dur), ...enc, out]);
    }
    if (++n % 50 === 0) console.log(n, s.id, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  fs.writeFileSync(path.join(SEGS, "all.txt"), lines.join("\n"));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(SEGS, "all.txt"), "-c", "copy", "-movflags", "+faststart", path.join(OUT, "animatic.mp4")]);
  fs.writeFileSync(path.join(OUT, "real3d.json"), JSON.stringify(film.filter(f => f.real).map(f => ({ seg: f.s.id, at: f.s.t, label: f.s.label, plannedDur: f.s.dur, realDur: f.s.realDur, id: f.real.id })), null, 1));
  console.log(`encoded ${n} segments in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

// ---- the full practice video: 1280x720 30 fps, every 3D slot a real clip, quick transitions, then the sound (mix.py)

// ---- the live renderer: one page, frames piped into ffmpeg (no frame folders), the island baked once per state
// the blink between screens: a third white, gone in 4 frames, never a white frame (24 Dec: it used to start at full white)
const FLASH = [0.35, 0.22, 0.12, 0.05].map((a, i) => `,drawbox=x=0:y=0:w=iw:h=ih:color=white@${a}:t=fill:enable='eq(n\,${i})'`).join("");
async function liveRenderer() {
  const { chromium } = require("playwright");
  const base = JSON.parse(fs.readFileSync(CFG.scene || path.join(REC, "ucl-imperialism/style-v5/work/scene.json"))); delete base.moment;
  const assets = { fonts: "file://" + REC + "/fonts", badges: "file://" + (CFG.badges || REC + "/badges-ucl"), brand: "file://" + REC + "/brand-kit", out: "file://" + path.join(REC, "ucl-imperialism/style-v5"), clean: !!CFG.clean,
    stars: "file://" + (CFG.stars || path.join(REC, "ucl-imperialism/video")) + "/stars" };   // the opening's players (stars.mjs)
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: FW / 1920 });
  page.on("pageerror", e => console.error("PAGE ERROR", e.message));
  await page.goto("file://" + path.join(here, "page.html"));
  const cdp = await page.context().newCDPSession(page);
  // on a machine that is overloaded chromium sometimes refuses one picture ("Unable to capture screenshot"): ask again, do not lose the render
  const snapIt = async o => { for (let k = 0; ; k++) try { return await cdp.send("Page.captureScreenshot", o); } catch (e) { if (k >= 20) throw e; await new Promise(r => setTimeout(r, 500 + 500 * k)); } };
  const shot = async () => Buffer.from((await snapIt({ format: "jpeg", quality: 94, optimizeForSpeed: true })).data, "base64");
  // what does not move is photographed (live.js, the bake); a picture the page already has is not taken again
  // a screen is laid out at 1920 x 1080, then the whole page is shown at the size of the film, 1280 x 720: 2.25 times fewer dots to draw (LIVE_W=1920: as before)
  const K = +(process.env.LIVE_W || FW) / 1920, size = async k => { await page.evaluate(k => { const b = document.body.style; b.transformOrigin = "0 0"; b.transform = k === 1 ? "" : `scale(${k})`; window.OUTK = k; }, k); await cdp.send("Emulation.setDeviceMetricsOverride", { width: Math.round(1920 * k), height: Math.round(1080 * k), deviceScaleFactor: 1, mobile: false }); };
  const TIME = {}, tick = (k, t) => { (TIME[k] ||= [0, 0])[0] += Date.now() - t; TIME[k][1]++; };   // where the minutes go (LIVE_LOG=1)
  async function bake() {
    const n = await page.evaluate(() => window.bakeCount()); if (!n) return page.evaluate(() => document.documentElement.classList.remove("unseen"));
    await page.evaluate(() => window.bakePrep(0)); const need = await page.evaluate(() => window.bakeNames());
    for (let i = 0; i < n; i++) { const { step, name, have } = need[i]; if (have) { tick("kept " + step[0], Date.now()); if (i && step[0] !== "B") continue; }
      if (i) await page.evaluate(i => window.bakePrep(i), i);   // (the B steps colour the island land by land: each one must run, also when its picture is there)
      if (have) continue;
      const jpg = step === "A", tt = Date.now();
      await cdp.send("Emulation.setDefaultBackgroundColorOverride", jpg ? {} : { color: { r: 0, g: 0, b: 0, a: 0 } });
      const { data } = await snapIt({ format: jpg ? "jpeg" : "png", quality: jpg ? 92 : undefined, optimizeForSpeed: true, clip: { x: 0, y: 0, width: 1920, height: 1080, scale: 1.4 * K } });   // 1.4 times the film's size: sharp under the pushes
      await page.evaluate(([k, u]) => window.bakeStore(k, u), [name, `data:image/${jpg ? "jpeg" : "png"};base64,${data}`]); tick("picture " + step[0], tt); }
    await cdp.send("Emulation.setDefaultBackgroundColorOverride", {});
    const tt = Date.now(); await page.evaluate(() => window.bakeApply()); tick("apply", tt);
  }
  // a screen is built unseen, so the browser does not paint the whole 3D island once for nothing before it is photographed
  const draw = async (s, d, o = {}) => { const tt = Date.now(); if (K !== 1) { await size(1); await page.evaluate(k => { window.OUTK = k; }, K); } await page.evaluate(([b, a, dd]) => { document.documentElement.classList.add("unseen"); return window.drawOne(b, a, dd); }, [base, assets, shown({ scr: "live", cam: !!s.game && !["call", "react", "outro"].includes(s.kind), ...o, ...d })]); tick("draw", tt); await bake(); if (K !== 1) await size(K); };
  // brightness: the sea look is bright already; the stadium cards keep the gamma measured on their stills
  const LGAM = { card: 1.65, lineup: 1.6, call: 1.75, react: 1.75, outro: 1.75, result: 1.7, window: 1.6, boot: 1.75, gcard: 1.65 };
  let frames = 0, ms = 0; const seen = new Set();
  return {
    async render(s, out, o) {
      const t0 = Date.now(), parts = liveParts(s), tmp = out.replace(/\.mp4$/, ".part.mp4");
      if (process.env.LIVE_PROBE && process.env.PROBE_EVERY) {   // look at whole games without rendering them: one picture every PROBE_EVERY seconds of every 2D segment
        const dir = process.env.LIVE_PROBE, step = +process.env.PROBE_EVERY; fs.mkdirSync(dir, { recursive: true }); if (s.kind === "slot3d") return;
        let off = 0; for (const [d, dur] of parts) { await draw(s, d);
          for (let q = Math.min(step, dur) * 0.6; q < dur; q += step) { await page.evaluate(t => window.liveAt(t), (d.clock || 0) + q); fs.writeFileSync(path.join(dir, `${s.id}-${s.kind}-${(off + q).toFixed(1).padStart(4, "0")}.jpg`), await shot()); } off += dur; }
        return; }
      if (process.env.LIVE_PROBE) {   // a look before the long render: three pictures from the first segment of each kind
        const dir = process.env.LIVE_PROBE; const sk = s.kind === "open" ? "open" + s.line : s.kind; if (seen.has(sk) || s.kind === "slot3d") return; seen.add(sk); fs.mkdirSync(dir, { recursive: true });
        let off = 0; for (const [d, dur] of parts.slice(0, 2)) { await draw(s, d);
          for (const u of [0, 0.15, 0.5, 0.8, 0.97]) { await page.evaluate(t => window.liveAt(t), (d.clock || 0) + u * dur); fs.writeFileSync(path.join(dir, `${s.kind}-${s.id}-${(off + u * dur).toFixed(1)}.jpg`), await shot()); } off += dur; }
        return; }
      let vf = `eq=gamma=${LGAM[s.kind] ?? 1}:saturation=${LGAM[s.kind] ? 0.9 : 1}:contrast=${LGAM[s.kind] ? 1.08 : 1}`;
      if (s.kind === "call" || s.kind === "react") vf += `,drawtext=fontfile=${FONT}:text='%{eif\\:max(1\\,ceil(${s.dur}-t))\\:d}':fontsize=${Math.round(92 * K)}:fontcolor=white:x=${(1786 * K).toFixed(1)}-text_w/2:y=${(933 * K).toFixed(1)}-text_h/2`;   // the live picture is 1920 wide here (the number sat beside the ring until 24 Dec)
      if (o.fresh) vf += FLASH;
      const ff = spawn("nice", ["-n", "10", "ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-vf", vf + `,scale=${FW}:${FH},format=yuv420p`, "-c:v", "libx264", "-preset", "veryfast", "-crf", "25", "-r", "30", "-threads", "2", "-an", tmp], { stdio: ["pipe", "inherit", "inherit"] });
      const N = Math.max(1, Math.round(s.dur * 30)); let done = 0;
      for (let p = 0; p < parts.length; p++) { const [d, dur] = parts[p];
        const F = p === parts.length - 1 ? N - done : Math.round(dur * 30);
        await draw(s, d, { noMarks: false }); const tt = Date.now();
        // once everything has landed and only a slow drift is left, a picture stands for 2 frames (the map) or 3 (a card, a face screen): 15 or 10 a second
        const calm = Math.max(0, await page.evaluate(() => window.calmAt()) - (d.clock || 0)), flatK = ["call", "react", "outro", "end"].includes(s.kind) ? 3 : 2; let taken = 0;
        for (let i = 0; i < F;) { await page.evaluate(t => window.liveAt(t), (d.clock || 0) + i / 30); const buf = await shot(), rpt = Math.min(F - i, i / 30 >= calm ? flatK : 1); taken++;
          for (let q = 0; q < rpt; q++) if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r)); i += rpt; }
        if (process.env.LIVE_LOG) console.log(s.id, s.kind, `calm from ${calm.toFixed(2)} of ${dur.toFixed(2)} s, ${taken} pictures for ${F} frames`);
        done += F; tick("frames " + s.kind, tt); TIME["frames " + s.kind][1] += F - 1; }
      ff.stdin.end(); await new Promise(r => ff.on("close", r)); fs.renameSync(tmp, out);
      frames += N; ms += Date.now() - t0;
      if (process.env.LIVE_LOG) console.log(s.id, s.kind, N, `${((Date.now() - t0) / N).toFixed(0)} ms/frame`), console.log(Object.entries(TIME).map(([k, [ms, n]]) => `${k}: ${n} x ${(ms / n).toFixed(0)} ms`).join(" | "));
    },
    async close() { await browser.close(); if (frames) console.log(`live: ${frames} frames, ${(ms / frames).toFixed(0)} ms/frame`); },
  };
}
let LV = null;
if (mode === "live") LV = await liveRenderer();
if (mode === "final" || mode === "live") {
  // The 17 Dec motion pass (motion-direction.md, top 5): every held picture moves (push), a new screen slams in (1.35 to
  // 0.97 to 1, one white frame at 40%), a change of world whips in (5 frames, blurred, sideways), hits shake (6 px, 6 f),
  // the arrow and the land take happen CLOSE on the two lands (the rest is greyed in the style code), then pull back.
  const FO = path.join(OUT, process.env.IMP_FINAL || (OPENING === "old" ? "final" : UNEVEN ? "final-u" : "final-o5")), FS = process.env.IMP_SEGS || path.join(FO, "segs"); fs.mkdirSync(FO, { recursive: true }); fs.mkdirSync(FS, { recursive: true });   // IMP_SEGS: the segments somewhere else (memory, /dev/shm, when the disk is too full to hold them and the film)
  const enc = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p", "-r", "30", "-threads", "2"];
  const WORLD = k => ({ open: "open", cold: "map", arrow: "map", arrows: "map", gcard: "stad", after: "map", recap: "map", wheel: "wheel", card: "stad", lineup: "stad", steal: "stad", window: "stad", boot: "stad",
    call: "face", react: "face", slot3d: "3d", result: "prism" })[k] ?? "prism";
  // brightness (compare gate, 17 Dec: ref median luma 0.42, ours 0.23 with 73% near-black): a gamma lift per screen,
// measured on the stills so each lands near 0.44; the island boards were already bright
const GAM = { arrow: 1.2, after: 1.2, recap: 1.2, winner: 1.35, cold: 1.1, wheel: 1.55, card: 1.65, lineup: 1.6, call: 1.75, react: 1.75, result: 1.7, steal: 1.7,
  rule: 1.75, title: 1.75, windowIntro: 1.75, rebel: 1.75, reclaim: 1.75, outro: 1.75, end: 1.75, window: 1.6, boot: 1.75, slot3d: 1.9 };
const SHAKE = { steal: 0.05, result: 0.3 };
  const pos = st => { try { return JSON.parse(fs.readFileSync(path.join(ST, st + ".json"))); } catch { return null; } };
  const t0Game = s => s.kind === "open" || s.kind === "cold" || s.kind === "title" || (s.kind === "rule" && !s.game) ? "open" : "end";
  const lines = [], cues = []; let n = 0, t = 0, prev = null, prevW = null, missing = 0; const t0 = Date.now();
  // a clip of the uneven plan with everything that lies over it. The line about a side stands under the score until the ball is in, the
  // race for the golden boot takes its place, REPLAY marks the slow part; the score changes when the ball is over the line, never before
  const GRADE = c => (typeof CFG.grade3d === "object" ? CFG.grade3d[c.tod || "night"] : CFG.grade3d) || "eq=gamma=1.8:saturation=0.95:contrast=1.05";
  function cutSlot(f, clips, list, out, cue, flash) {
    const { s } = f, k = s.slot3d, per = clips.map(c => c.frames / 30), at = per.map((_, i) => per.slice(0, i).reduce((a, b) => a + b, 0)), c0 = clips[0], total = at.at(-1) + per.at(-1), live = c0.live ?? total, strike = c => (c.windows[0].strike - c.windows[0].from) / 30;
    const goal = f.fbug0 ? c0.goal ?? strike(c0) + 0.7 : null;
    cue.slot = { type: k.type, what: k.what, live, reps: k.reps || 0, rep: k.rep || 0, ...(goal != null && { goal }), parts: clips.map((c, i) => ({ id: c.id, frames: c.frames, strike: strike(c), end: c.end ?? null, saved: k.type === "shootout" && clips.length > 1 && i === clips.length - 2 })) };
    const layers = [], put = (png, from = 0, to = 999, o = {}) => { if (png && to > from && fs.existsSync(path.join(ST, png + ".png"))) layers.push({ png, from, to, ...o }); };
    const said = k.type === "spell" ? live : k.type === "shootout" ? (clips.length > 1 ? at.at(-1) : total - 0.3) : goal ?? Math.min(live, (c0.end ?? live) + 0.3), n = f.facts?.length || 0;
    (f.facts || []).forEach((png, i) => put(png, (i * said) / n, ((i + 1) * said) / n, { fade: 0.18 }));
    if (goal != null) put(f.race, goal + 0.25, live, { fade: 0.18 });
    if (f.pens) { const from = [0, ...clips.map((c, i) => at[i] + (c.end ?? strike(c) + 0.6))]; f.pens.forEach((png, i) => put(png, from[i], from[i + 1] ?? 999)); }
    else if (goal != null) { put(f.fbug0, 0, goal); put(f.fbug, goal); } else put(f.fbug);
    if (f.nbar) put(f.nbar, Math.min(s.dur - 0.4, goal + 0.1), 999, { left: true });
    if (k.reps) put(f.again, live);
    put("marks-cam");
    const ins = ["-f", "concat", "-safe", "0", "-i", list]; let fc = `[0:v]fps=30,scale=${FW}:${FH}${QF === 1 ? "" : ":flags=lanczos"},setsar=1,${GRADE(c0)},tpad=stop_mode=clone:stop_duration=3[v0]`;
    layers.forEach((l, i) => { const a = l.from.toFixed(3), b = l.to.toFixed(3); ins.push("-loop", "1", "-framerate", "30", "-t", s.dur.toFixed(3), "-i", path.join(ST, l.png + ".png"));
      fc += `;[${i + 1}:v]format=rgba${l.fade ? `,fade=t=in:st=${a}:d=${l.fade}:alpha=1${l.to < 900 ? `,fade=t=out:st=${(l.to - l.fade).toFixed(3)}:d=${l.fade}:alpha=1` : ""}` : ""}[l${i}]`
        + `;[v${i}][l${i}]overlay=x=${l.left ? `'if(lt(t\,${a})\,${-1400 * QF}\,${-500 * QF}*pow(max(0\,1-(t-${a})/0.3)\,2))'` : 0}:y=${l.fade ? `'${-36 * QF}*pow(max(0\,1-(t-${a})/0.25)\,2)'` : 0}:eof_action=repeat:enable='gte(t\,${a})*lt(t\,${b})'[v${i + 1}]`; });
    fc += `;[v${layers.length}]null${CFG.clean ? tagText() : ""}${flash ? FLASH : ""}`;
    if (out) execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...ins, "-filter_complex", fc, "-t", String(s.dur), "-an", ...enc, out]);
  }
  for (const f of film) { const { s, shots, fbug, fbug0, nbar, pens } = f;
    if (process.env.UPTO && s.id > process.env.UPTO) break;   // a test cut of the opening only
    if (process.env.IMP_IDS && !process.env.IMP_IDS.split(",").includes(s.id)) continue;   // or single screens (IMP_IDS=s141,s159), for a look at one fix
    if (process.env.IMP_GAMES && !process.env.IMP_GAMES.split(",").includes(s.game ? String(s.game) : t0Game(s))) continue;   // a proof cut: some games only (IMP_GAMES=10,18,46,end; "open" = the opening, "end" = outro and end card), with IMP_FINAL=<its own folder>
    const out = path.join(FS, s.id + ".mp4"); lines.push(`file '${out}'`);
    const W = WORLD(s.kind), whip = prevW !== null && W !== prevW, slam = !whip && prev !== null && prev !== s.kind;   /* never on the first segment: it made frame 0 pure white (24 Dec) */ prev = s.kind; prevW = W;
    const cue = { seg: s.id, kind: s.kind, game: s.game, t, dur: s.dur, fresh: whip || slam, phase: s.phase, music: s.music, label: s.label };
    const list = path.join(FS, s.id + ".txt"); let skip = fs.existsSync(out) && !process.argv.includes("--force");
    const WORKER = process.argv.includes("--render");   // a second (or third) worker: renders missing live segments, writes no cues
    if (WORKER && process.env.NO_SLOT && s.kind === "slot3d") continue;
    // a recut of some kinds only (LIVE_KINDS=card,result) or some segments (LIVE_SEGS=s000,s012): a worker renders just those
    if (WORKER && process.env.LIVE_KINDS && !process.env.LIVE_KINDS.split(",").includes(s.kind)) continue;
    if (WORKER && process.env.LIVE_SEGS && !process.env.LIVE_SEGS.split(",").includes(s.id)) continue;   // 3D clips can be re-rendered in place: their segments are cut at assembly
    if (LV && !skip) { const lock = out + ".lock"; const held = () => { try { process.kill(+fs.readFileSync(lock, "utf8"), 0); return true; } catch { return false; } };   // a lock left by a worker that died is not a lock
      if (fs.existsSync(lock) && held()) { skip = true; if (WORKER) continue; } else fs.writeFileSync(lock, String(process.pid)); }
    if (WORKER && (skip || s.kind === "slot3d" && !LV)) { if (skip) continue; }
    const clips = s.kind === "slot3d" ? clipsBy[s.slot3d.key] : null;
    const N = Math.max(1, Math.round(s.dur * 30));
    if (clips && clips.length === clips[0].parts && UNEVEN) {
      fs.writeFileSync(list, clips.map(c => `file '${path.join(CL, c.id + ".mp4")}'`).join("\n") + "\n"); cutSlot(f, clips, list, skip ? null : out, cue, whip || slam);
    } else if (clips && clips.length === clips[0].parts) {
      cue.slot = { type: s.slot3d.type, what: s.slot3d.what, parts: clips.map(c => ({ id: c.id, frames: c.frames, strike: (c.windows[0].strike - c.windows[0].from) / 30 })) };
      fs.writeFileSync(list, clips.map(c => `file '${path.join(CL, c.id + ".mp4")}'`).join("\n") + "\n");
      const goal = fbug0 ? GOALS[clips[0].id]?.t ?? cue.slot.parts[0].strike + 0.7 : null, ends = clips[0].frames / 30;
      if (goal != null && goal < ends) cue.slot.goal = goal;   // seconds into the segment (mix.py: net and crowd); a clip that ends with the ball still in the air has none
      const T0 = cue.slot.goal != null ? Math.min(s.dur - 0.4, goal + 0.1) : goal != null ? s.dur - 0.7 : Math.min(s.dur - 1, cue.slot.parts[0].strike + 0.45);   // the name bar slides in once it is a goal, never before
      const ins = ["-f", "concat", "-safe", "0", "-i", list, "-loop", "1", "-i", path.join(ST, (fbug0 || fbug) + ".png")];
      let fc = `[0:v]fps=30,scale=1280:720,setsar=1,eq=gamma=1.8:saturation=0.95:contrast=1.05,tpad=stop_mode=clone:stop_duration=3[a];[a][1:v]overlay=0:0:shortest=1${cue.slot.goal != null ? `:enable='lt(t\,${goal.toFixed(3)})'` : ""}[b]`;
      if (cue.slot.goal != null) { ins.push("-loop", "1", "-i", path.join(ST, fbug + ".png")); fc = fc.replace(/\[b\]$/, `[b0];[b0][2:v]overlay=0:0:shortest=1:enable='gte(t\,${goal.toFixed(3)})'[b]`); }
      if (pens) { let at = 0; ins.splice(0, ins.length, "-f", "concat", "-safe", "0", "-i", list, "-loop", "1", "-i", path.join(ST, pens[0] + ".png")); let lab = "a", from = [0, ...cue.slot.parts.map(p => { const t = at + p.strike + 0.6; at += p.frames / 30; return t; })];   // 0.6 s: about when a penalty reaches the goal
        fc = `[0:v]fps=30,scale=1280:720,setsar=1,eq=gamma=1.8:saturation=0.95:contrast=1.05,tpad=stop_mode=clone:stop_duration=3[a]`;
        pens.forEach((st, i) => { if (i) ins.push("-loop", "1", "-i", path.join(ST, st + ".png")); const to = from[i + 1] ?? 999; fc += `;[${lab}][${i + 1}:v]overlay=0:0:shortest=1:enable='gte(t\,${from[i].toFixed(3)})*lt(t\,${to.toFixed(3)})'[${i === pens.length - 1 ? "b" : "q" + i}]`; lab = "q" + i; }); }
      if (nbar && fs.existsSync(path.join(ST, nbar + ".png"))) { ins.push("-loop", "1", "-i", path.join(ST, nbar + ".png")); fc += `;[b][${ins.filter(x => x === "-i").length - 1}:v]overlay=x='if(lt(t\,${T0.toFixed(2)})\,-1400\,-500*pow(max(0\,1-(t-${T0.toFixed(2)})/0.3)\,2))':y=0:shortest=1[c]`; } else fc += ";[b]null[c]";
      ins.push("-loop", "1", "-i", path.join(ST, "marks-cam.png"));   // the facecam box and the band stay on through the 3D too (Pazjor: a corner box through every game)
      fc += `;[c][${ins.filter(x => x === "-i").length - 1}:v]overlay=0:0:shortest=1${CFG.clean ? tagText() : ""}${whip || slam ? FLASH : ""}`;
      if (!skip) execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...ins, "-filter_complex", fc, "-t", String(s.dur), "-an", ...enc, out]);
    } else if (LV && s.kind !== "slot3d") {
      if (s.kind === "wheel" && groupOf(s)) { const u = s.dur / (0.55 + 0.72 * s.group.length); cue.stops = s.group.map((_, i) => (0.62 + 0.72 * i) * u); }   // live.js wheelGroup: it stops at each attacker in turn
      else if (s.kind === "wheel") cue.spin = shots.filter(([st]) => /-\d+$/.test(st)).map(([st, d]) => [+st.split("-").at(-1), d]);   // the live cut had no wheel ticks (24 Dec)
      if (s.kind === "verdict") cue.outs = s.games.map((x, i) => ({ at: 0.44 + (s.games.length > 1 ? i * Math.min(0.85, (s.dur - 1.5) / s.games.length) : 0), out: ev(x).loser != null, stolen: s.steals[i].length }));   // live.js LIVE.verdict: when OUT lands
      if (["arrows", "gcard"].includes(s.kind)) cue.n = s.group.length;
      if (s.kind === "open") { cue.line = s.line; cue.alive = clubs.length; }
      if (!skip) await LV.render(s, out, { fresh: whip || slam });
    } else {
      if (s.kind === "slot3d") missing++;
      // zoom: z = base push x slam; focus: the middle, or the two lands for the arrow and the land take
      // more motion (compare gate, 17 Dec: ref motion 0.029, ours 0.012): a real push on every still, a slow pan,
      // and a punch-in cut every 2.4 s on anything held longer than 4.5 s (rules, calls, results)
      const drift = { cold: 0.0, call: 0.06, react: 0.06, outro: 0.08, end: 0.08, wheel: 0.0, window: 0.12, recap: 0.12, arrow: 0.08, after: 0.06 }[s.kind] ?? 0.22;
      const TXT = ["call", "react", "rule", "title", "windowIntro", "rebel", "reclaim", "outro", "end", "winner", "window"];   // words reach the frame edge: push only, no pan
      const dir = n % 2 ? 1 : -1, pan = s.kind === "rule" ? `+${dir * 240}*(on/${N}-0.5)` : ["wheel", "arrow", "after", "cold", ...TXT].includes(s.kind) ? "" : `+${dir * 320}*(on/${N}-0.5)`;
      const punch = s.dur > 4.5 && !["wheel", "arrow", "after", "cold", "call", "react", "outro", "end", "winner", "window"].includes(s.kind) ? `*if(mod(floor(on/72)\,2)\,${TXT.includes(s.kind) ? 1.1 : 1.35}\,1)` : "";
      const punchX = punch ? `+if(mod(floor(on/72)\,2)\,${TXT.includes(s.kind) ? 0 : dir * 420}\,0)` : "";
      const slamE = slam ? `if(lt(on\,8)\,1.35-0.38*(1-pow(1-on/8\,2))\,if(lt(on\,12)\,0.97+0.03*(on-8)/4\,1))` : "1";
      let zc = "1", cx = "iw/2", cy = "ih/2";
      const ar = s.kind === "arrow" ? pos(shots.at(-1)[0]) : s.kind === "after" ? pos(shots[0][0]) : null;
      if (ar?.from && ar?.to) {
        const k = 2560 / 1920, mx = (ar.from[0] + ar.to[0]) / 2 * k, my = (ar.from[1] + ar.to[1]) / 2 * k, d = Math.hypot(ar.to[0] - ar.from[0], ar.to[1] - ar.from[1]);
        const Z = Math.max(1.5, Math.min(2.6, 960 / (d + 260)));
        if (s.kind === "arrow") { zc = `${Z.toFixed(3)}`; cx = `${mx.toFixed(0)}`; cy = `${my.toFixed(0)}`; }
        else { const k1 = Math.round(N * 0.5), e = `pow(max(0\,min(1\,(on-${k1})/${N - k1}))\,2)*(3-2*max(0\,min(1\,(on-${k1})/${N - k1})))`;   // smoothstep pull back
          zc = `(${Z.toFixed(3)}+(1-${Z.toFixed(3)})*${e})`; cx = `(${mx.toFixed(0)}+(1280-${mx.toFixed(0)})*${e})`; cy = `(${my.toFixed(0)}+(720-${my.toFixed(0)})*${e})`; }
      }
      if (s.kind === "wheel") { const k1 = Math.round(N * 0.6), e = `pow(max(0\,min(1\,(on-${k1})/8))\,2)`; zc = `(1+0.15*${e})`; cx = `(1280+700*${e})`; cy = `(720+127*${e})`; }   // the stop: push toward the pointer and the name   // the stop: push to the pointer
      if (s.kind === "cold") {   // one push per pair of clubs, 1.05 -> 1.55, toward the two lands (17 Dec: the opening was 44-63% near-static)
        const P = shots.map(([st]) => pos(st)), M = Math.round(N / shots.length), u = `(mod(on\,${M})/${M})`, k = 2560 / 1920;
        const pick = f => P.reduceRight((acc, p, i) => `if(lt(on\,${(i + 1) * M})\,${p?.from && p?.to ? f(p).toFixed(0) : f === undefined ? 0 : 0}\,${acc})`, P.at(-1)?.from ? f(P.at(-1)).toFixed(0) : "0");
        const fx = p => (p.from[0] + p.to[0]) / 2 * k, fy = p => (p.from[1] + p.to[1]) / 2 * k;
        zc = `(1.05+0.5*${u})/1.03`; cx = `(1280+(${pick(fx)}-1280)*${u})`; cy = `(720+(${pick(fy)}-720)*${u})`;
      }
      const shakeAt = s.kind === "after" ? Math.round(N * 0.4) : SHAKE[s.kind] != null ? Math.round(SHAKE[s.kind] * 30) : -99;
      const shake = shakeAt >= 0 ? `+12*sin(on*2.3)*between(on\,${shakeAt}\,${shakeAt + 5})` : "";
      const whipX = whip ? `+160*max(0\,1-on/5)` : "";
      const z = `1.03*(1+${drift}*on/${N})*${slamE}*${zc}${punch}`;
      const motion = `scale=2560:1440:flags=bicubic,zoompan=z='${z}':d=1:x='max(0\,min(iw-iw/zoom\,${cx}-iw/zoom/2${shake}${whipX}${pan}${punchX}))':y='max(0\,min(ih-ih/zoom\,${cy}-ih/zoom/2))':s=1280x720:fps=30,eq=gamma=${GAM[s.kind] ?? 1.6}:saturation=0.9:contrast=1.08`
        + (whip ? `,gblur=sigma=16:enable='lt(n\,5)'` : "") + (slam ? `,drawbox=x=0:y=0:w=iw:h=ih:color=white@0.4:t=fill:enable='eq(n\,1)'` : "");
      let pre = "";
      if (s.kind === "call" || s.kind === "react") pre = `,drawtext=fontfile=${FONT}:text='%{eif\\:max(1\\,ceil(${s.dur}-t))\\:d}':fontsize=64:fontcolor=white:x=1187-text_w/2:y=620-text_h/2`;
      if (s.kind === "wheel") cue.spin = shots.filter(([st]) => /-\d+$/.test(st)).map(([st, d]) => [+st.split("-").at(-1), d]);
      if (!skip) {
        if ((s.kind === "after" || s.kind === "cold") && shots.length >= 2) {   // states blend: the land changes hands, clubs light up
          const XF = s.kind === "after" ? 0.53 : 0.3, ins = [], parts = [];
          shots.forEach(([st, d]) => ins.push("-loop", "1", "-t", String(d + XF), "-i", path.join(ST, st + ".jpg")));
          let lab = "[i0]", off = 0;
          for (let i = 1; i < shots.length; i++) { off += shots[i - 1][1]; parts.push(`${lab}[i${i}]xfade=transition=${s.kind === "after" ? "wipeleft" : "fade"}:duration=${XF}:offset=${(off - XF / 2).toFixed(3)}[x${i}]`); lab = `[x${i}]`; }
          const fc = shots.map((_, i) => `[${i}:v]fps=30,scale=2560:1440,setsar=1[i${i}]`).join(";") + ";" + parts.join(";") + `;${lab}null${pre},${motion}`;
          const mk = path.join(ST, `marks-${!shots.some(([st]) => jobs.get(st)?.camOver) ? "nocam" : jobs.get(shots[0][0])?.scr === "lineup" ? "camleft" : "cam"}.png`);
          execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...ins, "-loop", "1", "-i", mk, "-filter_complex", fc + `[m0];[m0][${shots.length}:v]overlay=0:0:shortest=1`, "-t", String(s.dur), "-an", ...enc, out]);
        } else {
          const mk = path.join(ST, `marks-${!shots.some(([st]) => jobs.get(st)?.camOver) ? "nocam" : jobs.get(shots[0][0])?.scr === "lineup" ? "camleft" : "cam"}.png`);
          fs.writeFileSync(list, shots.map(([st, d]) => `file '${path.join(ST, st + ".jpg")}'\nduration ${d.toFixed(4)}`).join("\n") + `\nfile '${path.join(ST, shots.at(-1)[0] + ".jpg")}'\n`);
          execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-loop", "1", "-i", mk, "-filter_complex", `[0:v]fps=30,setsar=1${pre},${motion}[m0];[m0][1:v]overlay=0:0:shortest=1`, "-t", String(s.dur), "-an", ...enc, out]);

        }
      }
    }
    if (LV) fs.rmSync(out + ".lock", { force: true });
    if (WORKER) { if (++n % 10 === 0) console.log(n, s.id, `${((Date.now() - t0) / 1000).toFixed(0)} s`); continue; }
    if (s.kind === "wheel") cue.alive = snaps[s.game - 1].alive.length;
    // the cue clock follows the real encoded length (frame rounding lost 7.5 s over the whole cut, so sound drifted)
    // a segment another worker is still writing has no length yet: use the planned one (the final assembly run re-reads it)
    let real = s.dur; try { if (fs.existsSync(out)) real = +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], { stdio: ["ignore", "pipe", "ignore"] }).toString() || s.dur; } catch { real = s.dur; }
    cue.dur = real; cues.push(cue); t += real;
    if (++n % 50 === 0) console.log(n, s.id, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  if (LV) await LV.close();
  if (process.argv.includes("--render")) { console.log("worker done"); process.exit(0); }
  if (LV && fs.readdirSync(FS).some(f => f.endsWith(".lock"))) { console.log("another worker is still rendering: run again when it is done"); process.exit(0); }
  fs.writeFileSync(path.join(FS, "all.txt"), lines.join("\n"));
  fs.writeFileSync(path.join(FO, "cues.json"), JSON.stringify(cues));
  if (!process.argv.includes("--no-silent")) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(FS, "all.txt"), "-c", "copy", path.join(FO, "silent.mp4")]);
  console.log(`final: ${n} segments, ${t.toFixed(1)} s, ${missing} slots still cards (no clip yet), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
