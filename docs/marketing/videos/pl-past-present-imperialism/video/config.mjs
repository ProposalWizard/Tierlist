// PL Past & Present Imperialism: how the shared UCL video code (ucl-imperialism/video: plan, animatic, guide, mix)
// runs for this war. Pass it as IMP_CFG; video/run.sh does that for you.
//   practice (default): a practice war (seed 5000+), PRACTICE band on every frame, output .recordings/pl-past-present/video
//   PL_LOCKED=1        : the locked war (seed in ../locked-seed.txt), no PRACTICE band, output .recordings/pl-past-present/SPOILER-locked
// Nothing here prints or shows a result. Never open what the locked mode writes.
import fs from "fs"; import path from "path";
import { useWar } from "../../ucl-imperialism/video/war.mjs";
import { runPL } from "../war.mjs";
import { RULE_LINE, useOpening } from "../../ucl-imperialism/video/opening.mjs";
import { usePlan, onBeat } from "../../ucl-imperialism/video/plan.mjs";
import { kits } from "../data/kits.mjs";
const here = path.dirname(new URL(import.meta.url).pathname);
const REC = "/home/user/Tierlist/.recordings";
export const LOCKED = process.env.PL_LOCKED === "1";
const lockedSeed = () => +fs.readFileSync(path.join(here, "../locked-seed.txt"), "utf8").split("\n")[0];
// how a goal LOOKS (finish, foot, number of passes, a VAR check) also hangs on which foot its scorer has in ../data/likeness.json
// (ucl-imperialism/moments.mjs), and that file is still being filled in. So the locked war reads the copy made on the day it was
// locked (cp ../data/likeness.json ../SPOILER-locked/likeness-at-lock.json): no plan and no finished clip can shift. Hair and skin
// still come from the live file, when a clip is filmed
const FROZEN = path.join(here, "../SPOILER-locked/likeness-at-lock.json");
// the shared plan only builds wars from practice seeds (5000+); in locked mode the seed on the command line is ignored
useWar(seed => runPL(LOCKED ? lockedSeed() : seed, LOCKED ? JSON.parse(fs.readFileSync(FROZEN, "utf8")) : null));
// 25 Dec 2026: two facts a side for the match card (../data/facts.json; IMP_FACTS = another file, to try the card), and the time goes to the end of the war
// ... and the war is uneven: a few long games picked by a rule, the rest in 8 seconds, two or three on a card (ucl-imperialism/video/uneven.mjs; IMP_EVEN=1 = the plan before that)
usePlan({ late: true, uneven: process.env.IMP_EVEN !== "1", unit: "side", facts: process.env.IMP_FACTS || path.join(here, "../data/facts.json") });
export const OUT = LOCKED ? path.join(REC, "pl-past-present/SPOILER-locked/video") : path.join(REC, "pl-past-present/video");

// the opening Harry speaks (shape and checks: ucl-imperialism/video/opening.mjs). Names from ../data/squads.json.
const opening = {
  lines: [
    { say: "What's better: your club's best ever Premier League side, or the one you've got now?", dur: 5.8 },
    { say: "Every Premier League club is on this island twice. Arsenal have Henry and Bergkamp over here, and Saka and Rice over there.", dur: 8.72 },
    { say: RULE_LINE, dur: 6.3 },
    { say: "Forty sides, one island. Spin it.", dur: 3 },
  ],
  neighbours: false,   // the duels are a club against itself: they need not share a border
  duels: [[["Man United Past", "W. Rooney"], ["Man United Present", "Bruno Fernandes"]], [["Liverpool Past", "S. Gerrard"], ["Liverpool Present", "Virgil van Dijk"]]],
  duelLook: [{ at: [-28, -50], v: [15, -195, 120], apart: 90 }, { at: [-5, -30], v: [-35, -172, 82], zoom: 2.4, apart: 110 }],
  sides: [[["Arsenal Past", "T. Henry"], ["Arsenal Past", "Dennis Bergkamp"]], [["Arsenal Present", "Bukayo Saka"], ["Arsenal Present", "Declan Rice"]]],
  title: ["40 SIDES", "ONE ISLAND"],
};
useOpening(opening);

// the old opening's six rule pages (IMP_OPENING=old)
const RULES = [
  ["THE ISLAND", "Every Premier League club, twice. PAST: its best side since 1992. PRESENT: its squad today. Not one mixed team: then and now fight each other. 40 sides, each owns its home ground."],
  ["THE WHEEL", "The wheel picks who attacks. The arrow picks who they attack."],
  ["ONE MATCH", "One game decides it. The winner takes every land the loser had."],
  ["STEAL A PLAYER", "The winner steals the loser's best player. Beat a side far better than you: steal two."],
  ["THE TWISTS", "Home crowd +2. Big empires get stretched. Rebellions. Wildcards. A transfer window at 20 sides. And when a club's Past meets its Present: CIVIL WAR."],
  ["LAST SIDE STANDING", "Keep going until one side owns the whole island. Then or now: who wins?"],
];

// the shared plan is written for 36 UCL clubs: swap its words, add a CIVIL WAR card (and a YOUR CALL) before
// every Past v Present derby, then re-time the run sheet
function patchPlan(plan) {
  const { segments: segs, run, clubs } = plan;
  const sh = i => clubs[i].short;
  let r = 0;
  for (const s of segs) {
    if (s.kind === "cold") { s.label = "Opening: your premise line over the island"; s.prompt = "(recorded BEFORE, see guide) The premise, about 20 s: every Premier League club, twice. Its best side since 1992 against its team today. 40 sides, one island. Spin the wheel, attack a neighbour, winner takes the land, loser is out. Then the question: then or now, who survives?"; }
    if (s.kind === "title") s.label = "Title: Premier League Past & Present Imperialism";
    if (s.kind === "rule" && !s.game) { const [h, b] = RULES[r++] || [s.head, s.body]; s.head = h; s.body = b; s.label = `Rules: ${h}`; }
    if (s.kind === "call" && s.tag === "pre-war") s.prompt = s.game ? "One down. Who wins it all? Pick one side, Past or Present, and one dark horse." : "Before a ball is kicked: who wins it all? Pick one side, Past or Present, and one dark horse.";
    if (s.kind === "wild") s.label = s.label.replace("home city", "home ground");
    if (s.kind === "winner") s.label = `WINNER: ${sh(run.champion)}`;
    if (s.prompt) s.prompt = s.prompt.replace(/^8 clubs left/, "8 sides left");
  }
  // Pace: the shared plan owns the cut rhythm (ucl-imperialism/video/motion-direction.md). We only drop the YOUR CALL
  // before an ordinary quick-phase game (40 sides = ~45 games); derbies and wildcards keep theirs, and every 3rd game.
  const dropCall = s => { if (s.kind !== "call" || s.phase !== "quick" || s.tag) return false; const ev = run.events[s.game - 1];
    return !ev.wildcard && clubs[ev.att].clubKey !== clubs[ev.def].clubKey && s.game % 3 !== 0 && /who wins this\?$/.test(s.prompt); };
  const out = [];
  for (const s of segs.filter(x => !dropCall(x))) {
    const ev = s.game ? run.events[s.game - 1] : null;
    if (s.kind === "arrow" && ev && clubs[ev.att].clubKey === clubs[ev.def].clubKey) {
      const a = clubs[ev.att], d = clubs[ev.def], past = a.era === "past" ? a : d, now = past === a ? d : a;
      const coaches = past.coach && now.coach ? (past.coach === now.coach ? ` ${surname(now.coach)} against himself.` : ` ${surname(past.coach)} v ${surname(now.coach)}.`) : "";
      out.push(s);
      out.push({ game: s.game, phase: s.phase, music: s.music, kind: "rule", dur: onBeat({ ...s, kind: "rule", dur: 4.5 }), head: `${a.clubShort.toUpperCase()} CIVIL WAR`, body: `${past.short} v ${now.short}.${coaches} Then or now?`, label: `CIVIL WAR: ${past.short} v ${now.short}` });
      if (!s.quiet && !segs.some(x => x.game === s.game && x.kind === "call")) out.push({ game: s.game, phase: s.phase, music: s.music, kind: "call", speak: true, dur: onBeat({ ...s, kind: "call", dur: 6 }), label: "YOUR CALL", cut: "trim to 4 s, or cut", prompt: `CIVIL WAR. ${a.clubShort}: then or now? Who wins this?` });
      continue;
    }
    out.push(s);
  }
  // re-time and re-number (ids name the stills, so this runs before anything is drawn)
  let t = 0;
  out.forEach((s, i) => { s.t = +t.toFixed(2); t += s.dur; s.id = `s${String(i).padStart(3, "0")}`; });
  segs.splice(0, segs.length, ...out);
  const S = plan.summary, speak = out.filter(s => s.speak), live = speak.filter(s => !s.separate);
  Object.assign(S, { total: +t.toFixed(1), totalMin: `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`, segments: out.length,
    speakingLive: live.length, liveTalk: +live.reduce((a, s) => a + s.dur, 0).toFixed(1),
    cuttable: +speak.filter(s => /trim|cut/.test(s.cut || "")).reduce((a, s) => a + s.dur, 0).toFixed(1),
    derbies: run.events.filter(e => clubs[e.att].clubKey === clubs[e.def].clubKey).length });
  return plan;
}
const surname = n => { const p = n.split(" "); return p.length > 1 ? p.slice(1).join(" ") : n; };

export default {
  out: OUT,
  scene: path.join(REC, "pl-past-present/scene/scene.json"),
  badges: path.join(REC, "badges-pl"),
  title: "PREMIER LEAGUE PAST & PRESENT IMPERIALISM", titleSize: 58, titleBody: "20 clubs · then and now · one island",
  winnerBody: LOCKED ? "LAST SIDE STANDING" : "LAST SIDE STANDING (practice war)",
  tag: LOCKED ? "" : "PRACTICE WAR — NOT THE REAL RESULT",
  clean: LOCKED,
  patchPlan,
  kits, dataDir: path.join(here, "../data"), movesWww: path.join(REC, "pl-past-present/moves-www"),
  stars: path.join(REC, "pl-past-present/video"),   // the opening's players: the same for every war, so never in the locked folder
  score: true,   // PAST n · PRESENT n stays up over the winner too
  // five first names are misspelt in ../data/squads.json; put right where a name is drawn, never there (a changed list could change the war)
  names: { "Josvo Gvardiol": "Joško Gvardiol", "Maxcence Lacroix": "Maxence Lacroix", "Lamar Bogarde": "Lamare Bogarde", "Jack McConnell": "James McConnell", "Emanuel Emegha": "Emmanuel Emegha" },
  // the football's own light (look3d.ts): afternoons as they are, the evenings of the last three games opened up a little
  ...(process.env.IMP_EVEN !== "1" && { grade3d: { day: "null", night: "eq=gamma=1.42:saturation=0.93" } }),
  home: "home ground",   // the wildcard card: "One match to win their home ground back"
  // the opening lights up these pairs in turn: a club's Past and Present side by side
  hookPairs: [["Man United Past", "Man United Present"], ["Arsenal Past", "Arsenal Present"], ["Liverpool Past", "Liverpool Present"], ["Chelsea Past", "Chelsea Present"], ["Man City Past", "Man City Present"]],
  guideWords: [["UCL Imperialism recording guide", "PL Past & Present Imperialism recording guide"],
    ["Champions League Imperialism: how you record it", "Premier League Past &amp; Present Imperialism: how you record it"],
    ['"36 clubs. One island. One survives."', '"Every Premier League club, then and now. 40 sides. One island. One survives."'],
    ["<b>8 clubs left</b>", "<b>8 sides left</b>"]],
};
