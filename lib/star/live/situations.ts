/**
 * LIVE MATCH: THE SITUATIONS. Sixteen moments, each a real piece of play: both
 * sides are placed, the ball is live and everyone thinks for himself, so the
 * same one never plays out the same way twice.
 */
import { BALL_R, CX, L, U, Yof, clamp, goalY, hyp, rand, type Man, type Role, type State } from "./base";
import { newMatch, repath, restart } from "./sim";
import { matchFor, type StyleId } from "./teams";
import { markOffside } from "./kicks";

export type SitId = "three-two" | "beat-line" | "back-to-goal" | "give-go" | "overlap" | "win-back" | "loose-ball" | "keeper-off" | "round-keeper" | "quick-fk" | "corner-run" | "pen-rebound" | "chase-back" | "line-block" | "siege" | "ten-men";
export interface Sit { id: SitId; name: string; line: string; tip: string; defend?: boolean; secs: number }
export const SITS: Sit[] = [
  { id: "three-two", name: "Three against two", line: "You're away, with a man each side.", tip: "Draw a defender to you, then slip it past him.", secs: 14 },
  { id: "beat-line", name: "Beat the offside line", line: "Your team-mate is looking for you.", tip: "Bend your run along the line, go as he plays it.", secs: 14 },
  { id: "back-to-goal", name: "Back to goal", line: "It's coming in, with a big centre-back on you.", tip: "Hold him off, then turn or lay it back.", secs: 13 },
  { id: "give-go", name: "Give and go", line: "One pass and one run beats this defence.", tip: "Pass to him, sprint past, call for it back.", secs: 13 },
  { id: "overlap", name: "Overlap", line: "Your full-back is flying round the outside.", tip: "Wait for him, or fake it and cut inside.", secs: 14 },
  { id: "win-back", name: "Win it back", line: "They're playing out from the back.", tip: "Close him down and time your tackle.", secs: 15 },
  { id: "loose-ball", name: "Loose ball in the box", line: "It's bouncing around. Anyone's.", tip: "Get there first and hit it first time.", secs: 9 },
  { id: "keeper-off", name: "Keeper off his line", line: "He's miles out. Have you seen him?", tip: "Chip him before he gets back.", secs: 10 },
  { id: "round-keeper", name: "Round the keeper", line: "Clean through. Just him and you.", tip: "Wait for him to come, then go past.", secs: 11 },
  { id: "quick-fk", name: "Quick free kick", line: "They're not ready. Take it now?", tip: "Play it quickly, or wait and shoot.", secs: 22 },
  { id: "corner-run", name: "Your run at a corner", line: "Lose your man and attack the ball.", tip: "Start your run late. Pull back early to head it.", secs: 14 },
  { id: "pen-rebound", name: "Penalty rebound", line: "Your team-mate is taking it. Be ready.", tip: "Follow it in. Don't stand and watch.", secs: 12 },
  { id: "chase-back", name: "Chase back", line: "They\'ve broken. Stop them getting a shot away.", tip: "Sprint back, get goal side, then tackle.", defend: true, secs: 13 },
  { id: "line-block", name: "Block on the line", line: "Your keeper is beaten. Get in the way!", tip: "Get between the ball and the goal.", defend: true, secs: 8 },
  { id: "siege", name: "Last-minute siege", line: "One goal down. Everyone is up. Last corner.", tip: "Even your keeper is in the box.", secs: 15 },
  { id: "ten-men", name: "Ten men", line: "One man short. Make this break count.", tip: "Carry it and hold it until help comes.", secs: 17 },
];

/** Put a man somewhere: across (0 left..68), up (metres from your own goal), and how he is moving. */
const at = (m: Man, x: number, u: number, vx = 0, vu = 0) => { m.x = x; m.y = Yof(0, u); m.vx = vx; m.vy = -vu; m.face = hyp(vx, vu) > 0.5 ? Math.atan2(-vu, vx) : m.team === 0 ? -Math.PI / 2 : Math.PI / 2; m.tx = x; m.ty = m.y; m.stun = 0; m.cool = 0; };

export function makeSituation(id: SitId, o: { seed: number; style: StyleId; name: string; level?: number; rain?: number; help?: number }): State {
  const S = newMatch(matchFor({ ...o, level: (o.level ?? 1) * (SITS.find((s) => s.id === id)?.defend ? 0.85 : 0.6), wear: 0.4 })), j = (a: number) => (rand(S) - 0.5) * 2 * a, flip = rand(S) < 0.5, X = (x: number) => (flip ? 68 - x : x);
  S.practice = true; S.human = true; S.ev.length = 0; S.phase = "play"; S.phaseT = 0; S.restart = null; S.clock = 2400;
  for (const m of S.men) if (m.team === 1 && m.keeper) m.sk.keep = Math.max(25, m.sk.keep - 12);
  const you = S.men[S.you], mine = S.men.filter((m) => m.team === 0 && !m.keeper && m !== you), foes = S.men.filter((m) => m.team === 1 && !m.keeper);
  const role = (t: 0 | 1, r: Role) => S.men.find((m) => m.team === t && m.role === r)!;
  const mates = mine.filter((m) => ["ST", "LW", "RW", "LCM", "RCM", "DM", "LB", "RB", "LCB", "RCB"].includes(m.role)).sort((a, b) => rank(a.role) - rank(b.role));
  const def = [role(1, "LCB"), role(1, "RCB"), role(1, "LB"), role(1, "RB"), role(1, "DM"), role(1, "RCM"), role(1, "LCM"), role(1, "RW"), role(1, "LW"), role(1, "ST")];
  const gk = role(1, "GK"), myGk = role(0, "GK");
  at(gk, CX, 103.4); at(myGk, CX, 6);
  // a base: everyone well behind the play, so each scene says who matters
  mates.forEach((m, i) => at(m, 12 + (i % 5) * 11, 48 - Math.floor(i / 5) * 14)); def.forEach((m, i) => at(m, 14 + (i % 5) * 10, 58 - Math.floor(i / 5) * 12));
  const give = (m: Man, dx = 0, du = 0.7) => { S.ball = { ...S.ball, x: m.x + dx, y: m.y - du, z: BALL_R, vx: m.vx, vy: m.vy, vz: 0, spin: 0, top: 0, knuckle: 0, inNet: false }; S.owner = m.id; S.ownT = S.t; S.last = m.id; S.lastTeam = m.team; S.lastPasser = m.team === 0 ? m.id : -1; };
  const [a, b, c, d, e] = mates;
  switch (id) {
    case "three-two":
      at(you, X(34 + j(4)), 66, 0, 6); at(a, X(21 + j(3)), 70, 0, 6.5); at(b, X(47 + j(3)), 69, 0, 6.5); at(def[0], X(29 + j(2)), 79, 0, 2); at(def[1], X(40 + j(2)), 79, 0, 2); at(def[2], X(22), 58, 0, 6); at(def[4], X(42), 57, 0, 6); give(you); break;
    case "beat-line":
      at(you, X(33 + j(6)), 74); at(a, X(30 + j(6)), 57); at(b, X(56), 70); at(c, X(12), 66); at(def[2], X(14), 76); at(def[0], X(29), 76.5); at(def[1], X(39), 76.5); at(def[3], X(54), 76); at(def[4], X(33), 68); at(def[5], X(45), 66); give(a); break;
    case "back-to-goal": {
      at(you, X(34 + j(5)), 81); you.face = Math.PI / 2; at(def[0], X(34 + j(4)), 82.4); at(def[1], X(24), 85); at(def[2], X(12), 80); at(def[3], X(52), 82); at(def[4], X(40), 73); at(a, X(30 + j(3)), 66); at(b, X(14), 78, 0, 2); at(c, X(55), 79, 0, 2); at(d, X(44), 70, 0, 2); give(a);
      const dx = you.x - S.ball.x, dy = you.y - S.ball.y, q = hyp(dx, dy), v = 13; S.owner = -1; S.ball.vx = dx / q * v; S.ball.vy = dy / q * v; a.cool = 0.5; S.pass = { from: a.id, to: S.you, x: you.x, y: you.y, t: S.t, eta: 1.2, loft: false, through: false }; break; }
    case "give-go":
      at(you, X(30 + j(5)), 76, 0, 2); at(a, X(38 + j(3)), 84, 0, 0); a.face = Math.PI / 2; at(def[0], X(31), 81.5); at(def[1], X(39), 87); at(def[2], X(18), 85); at(def[3], X(52), 86); at(def[4], X(26), 77); at(b, X(54), 80); at(c, X(12), 78); at(d, X(36), 66); give(you); break;
    case "overlap":
      at(you, X(12 + j(2)), 76, 0, 1); at(a, X(5.5), 66, 0, 7.5); a.run = { kind: "overlap", x: X(5), y: Yof(0, 97), from: S.t, until: S.t + 4 }; at(def[3], X(13), 81); at(def[0], X(27), 88); at(def[1], X(37), 89); at(def[2], X(52), 86); at(def[4], X(21), 80); at(b, X(35), 85); at(c, X(50), 83); at(d, X(26), 72); give(you); break;
    case "win-back":
      at(def[0], X(26 + j(4)), 90); at(gk, CX, 102); at(you, X(33 + j(5)), 80, 0, 4); at(def[1], X(46), 91); at(def[2], X(10), 84); at(def[3], X(60), 84); at(def[4], X(34), 76); at(a, X(18), 74); at(b, X(48), 77); at(c, X(34), 68); give(def[0], 0, -0.7); break;
    case "loose-ball": {
      at(you, X(37 + j(4)), 90); at(def[0], X(31), 95); at(def[1], X(38), 96); at(def[2], X(26), 92); at(def[4], X(42), 88); at(a, X(29), 91); at(b, X(43), 94); at(c, X(33), 80); at(gk, X(32), 103.6);
      S.owner = -1; S.ball = { ...S.ball, x: X(34 + j(3)), y: Yof(0, 95), z: 2.4, vx: j(3), vy: 2.5, vz: 3 }; S.last = def[0].id; S.lastTeam = 1; break; }
    case "keeper-off":
      at(you, X(34 + j(9)), 70 + j(4), 0, 3); at(gk, CX, 91, 0, 0); at(def[0], X(24), 76); at(def[1], X(45), 75); at(def[4], X(35), 63, 0, 6); at(a, X(14), 74, 0, 4); at(b, X(54), 72, 0, 4); give(you); break;
    case "round-keeper":
      at(you, X(32 + j(7)), 78, j(1), 7); at(def[0], X(28), 73, 0, 7); at(def[1], X(39), 72, 0, 7); at(a, X(47), 71, 0, 6); at(gk, CX, 98); give(you, 0, 1); break;
    case "quick-fk":
      at(you, X(33 + j(8)), 79); at(a, X(18), 83, 0, 3); at(b, X(48), 82, 0, 3); at(c, X(28), 74); at(def[0], X(30), 82); at(def[1], X(38), 80); at(def[2], X(14), 80); at(def[3], X(55), 81); at(def[4], X(35), 77); at(def[5], X(27), 78);
      S.practice = false; restart(S, "free-kick", 0, you.x, you.y - 1); S.restart!.taker = S.you; S.restart!.quick = true; you.x = S.restart!.x; you.y = S.restart!.y + 1; S.practice = true; break;
    case "siege": S.score = [0, 1]; S.clock = 5640; S.half = 2; S.lastMinute = true;
    // falls through
    case "corner-run": {
      const left = !flip; S.practice = false; restart(S, "corner", 0, left ? 0.4 : 67.6, 0.4); S.practice = true; const r = S.restart!; if (r.taker === S.you) r.taker = role(0, "RCM").id === S.you ? role(0, "LCM").id : role(0, "RCM").id;
      for (const m of S.men) if (m !== you) { m.x = m.tx; m.y = m.ty; } const k = S.men[r.taker]; k.x = left ? 0.5 : 67.5; k.y = 0.3; k.tx = k.x; k.ty = k.y; at(you, 34 + j(5), 88 + j(2)); if (id === "siege") { at(myGk, 36, 94); myGk.tx = 36; myGk.ty = Yof(0, 95); } break; }
    case "pen-rebound": {
      S.practice = false; restart(S, "penalty", 0, CX, 11); S.practice = true; const r = S.restart!; r.taker = a.id; at(a, CX - 1, 91.4); a.tx = a.x; a.ty = a.y; for (const m of S.men) if (m !== you && m !== a) { m.x = m.tx; m.y = m.ty; } at(you, X(40), 87); at(gk, CX, 105); gk.tx = CX; gk.ty = 0; break; }
    case "chase-back": {
      const w = def[7], st = def[9]; at(w, X(28 + j(5)), 47, 0, -7); at(st, X(45), 44, 0, -7); at(you, X(35 + j(3)), 50, 0, -7); const cb = role(0, "LCB"), rb = role(0, "RCB"); at(cb, X(35), 28, 0, -1); at(rb, X(56), 50, 0, -5); mates.filter((m) => m !== cb && m !== rb).forEach((m, i) => at(m, 10 + i * 6, 66 + (i % 3) * 5, 0, -5)); def.filter((m) => m !== w && m !== st).forEach((m, i) => at(m, 10 + i * 7, 62 + (i % 3) * 6)); give(w, 0, -0.9); break; }
    case "line-block": {
      const st = def[9]; at(st, X(40 + j(3)), 11, 0, -1); at(myGk, X(43), 8.5); myGk.stun = 1.2; myGk.gk!.mode = "down"; myGk.gk!.t = -0.5; at(you, X(34), 6.5, 0, -2); at(role(0, "LCB"), X(28), 9); at(role(0, "RCB"), X(46), 13); at(role(0, "LB"), X(22), 14); at(role(0, "RB"), X(50), 16); at(def[7], X(28), 13); at(def[4], X(36), 20); give(st, 0, -0.7); st.think = 0.9; break; }
    case "ten-men":
      role(0, "RCM").off = role(0, "RCM") !== you; if (!role(0, "RCM").off) role(0, "DM").off = true; at(you, X(33 + j(6)), 54, 0, 5); at(a, X(16), 46, 0, 7); at(b, X(54), 44, 0, 7); at(c, X(34), 40, 0, 6); at(def[0], X(27), 68); at(def[1], X(40), 69); at(def[3], X(16), 64); at(def[4], X(36), 60); at(def[2], X(54), 62); give(you); break;
  }
  for (const q of foes) q.think = 0.05 + rand(S) * 0.2; for (const q of mine) if (q.role !== "GK") q.think = rand(S) * 0.15; void e; void markOffside; void L; void goalY; void clamp; S.ev.length = 0; repath(S);
  return S;
}
const rank = (r: Role) => ["ST", "LW", "RW", "LCM", "RCM", "DM", "LB", "RB", "LCB", "RCB"].indexOf(r);

export interface Verdict { done: boolean; won: boolean; text: string }
/** Has it been settled? `since`: seconds since it began; `calm`: how long your side has had it (defending). */
export function judge(S: State, s: Sit, since: number, m: { calm: number; lost: number }, dt: number): Verdict | null {
  if (S.phase === "goal") { const mine = S.kickTeam === 1; return { done: true, won: mine && !s.defend && (!["pen-rebound", "loose-ball", "keeper-off"].includes(s.id) || S.scorer === S.you || S.assist === S.you), text: mine ? (S.scorer === S.you ? "Goal!" : S.assist === S.you ? "Goal! You made it" : "Your side score") : "They score" }; }
  const o = S.owner >= 0 ? S.men[S.owner] : null, u = U(0, S.ball.y);
  if (s.id === "chase-back" && S.shot && S.men[S.shot.by].team === 1) return { done: true, won: false, text: "They got the shot away" };
  if (s.defend) { m.calm = (o && o.team === 0) || (u > 45 && s.id !== "chase-back") ? m.calm + dt : 0; if (m.calm > 1.3 || S.phase === "end") { const danger = S.phase === "end" && S.ev.length >= 0 && S.lastTeam === 1 && S.shot; void danger; return { done: true, won: true, text: "Danger over" }; } if (since > s.secs) return { done: true, won: true, text: "You held them up" }; return null; }
  if (S.phase === "end") return { done: true, won: false, text: "Chance gone" };
  const theirs = o && o.team === 1; m.lost = theirs && s.id !== "win-back" ? m.lost + dt : s.id === "win-back" && since > 4 && u < 52 ? m.lost + dt : 0;
  if (m.lost > 2.8) return { done: true, won: false, text: S.owner >= 0 && S.men[S.owner].keeper ? "Keeper's ball" : "They clear it" };
  if (since > s.secs + 8) return { done: true, won: false, text: "Too slow" };
  return null;
}

// ─────────────────────────────── learning by doing ───────────────────────────────

/** `how`: what to press, in order. {pass}, {move} and so on become the key, pad button or thumb you are using. */
export interface Lesson { id: string; name: string; line: string; how: [string, string][]; short: string; /** Said differently when you aim with the mouse. */ mouse?: { how: [string, string][]; short: string } }
export const LESSONS: Lesson[] = [
  { id: "run", name: "Run", line: "Run through three yellow rings.", how: [["move", "Run. Turn as sharply as you like."], ["sprint", "Sprint. Faster, but wider turns."], ["look", "Look round with the camera."]], short: "{move} to run, {sprint} to sprint" },
  { id: "pass", name: "Pass and get it back", line: "Pass to your team-mate three times. A line shows who will get it.", how: [["move", "Push towards him to choose him."], ["pass", "Pass. Without the ball, it calls for a pass."], ["move", "When it comes back, just run towards it. You'll be guided onto it."]], short: "Push towards him, then {pass}. {pass} again to call for it", mouse: { how: [["point", "Put the pointer on him. The line jumps to whoever you point at."], ["pass", "Pass. Without the ball, it calls for a pass."], ["move", "When it comes back, just run towards it. You'll be guided onto it."]], short: "Point at him and {pass}. {pass} again to call for it" } },
  { id: "feet", name: "Your feet", line: "Knock the ball with one foot, then run after it. Do it three times.", how: [["feet", "The ball goes that way. A faster flick hits it harder."], ["move", "Run after it. Your body turns to follow."], ["feet", "Two quick flicks, out and then in, are a trick. Pause shows you the rest."]], short: "{feet}, then run after it" },
  { id: "beat", name: "Beat your man", line: "A red ring closes round a defender just before he tackles. That's your moment. Do it twice.", how: [["skill", "Skill move, as the red ring closes."], ["move", "Which move? Hold sideways for a stepover, straight at him to go through his legs, or back for a drag-back."]], short: "Red ring? Hold sideways and press {skill}" },
  { id: "shoot", name: "Shoot", line: "Score two goals.", how: [["shoot", "Hold it down. A bar fills up. Let go in the green."], ["left", "At the same time, to aim at the left corner."], ["right", "At the same time, to aim at the right corner."]], short: "Hold {shoot}, let go in the green. {left} or {right} picks the corner", mouse: { how: [["point", "Put the pointer where you want the ball to go, high or low."], ["shoot", "Hold it down. A bar fills up. Let go in the green."]], short: "Point at a corner, hold {shoot}, let go in the green" } },
  { id: "win", name: "Win it back", line: "Take the ball off him.", how: [["press", "Hold it. You run at him and stay close."], ["tackle", "Tackle, once the button lights up."], ["slide", "Slide in from further away. Miss, and you're on the floor."]], short: "Hold {press} to close him down, then {tackle}" },
  { id: "move", name: "Put it together", line: "Two of you against one defender. Score any way you like.", how: [["through", "Through ball. Your team-mate runs, and it goes in front of him."], ["pass", "Pass to his feet."], ["skill", "Beat the defender yourself."], ["shoot", "Hold, and let go in the green."]], short: "{through} plays it in front of his run. {shoot} to shoot" },
];
/** A quiet pitch with only the people the lesson needs. */
export function makeLesson(n: number, o: { seed: number; style: StyleId; name: string }): State {
  const S = newMatch(matchFor({ ...o, level: 0.6, help: 1 })); S.practice = true; S.human = true; S.phase = "play"; S.phaseT = 0; S.restart = null; S.ev.length = 0; S.help = 1;
  const you = S.men[S.you], mates = S.men.filter((m) => m.team === 0 && m !== you && !m.keeper), foes = S.men.filter((m) => m.team === 1 && !m.keeper), gk = S.men.find((m) => m.team === 1 && m.keeper)!; for (const m of S.men) if (m !== you) { m.off = true; at(m, 2, 20); }
  const on = (m: Man, x: number, u: number, vx = 0, vu = 0) => { m.off = false; at(m, x, u, vx, vu); }, give = (m: Man, du = 0.6) => { S.ball = { ...S.ball, x: m.x, y: m.y - du, z: BALL_R, vx: 0, vy: 0, vz: 0, spin: 0, top: 0, knuckle: 0, inNet: false }; S.owner = m.id; S.ownT = S.t; S.last = m.id; S.lastTeam = m.team; };
  gk.sk.keep = LESSONS[n].id === "shoot" ? 25 : 40; for (const m of foes) if (LESSONS[n].id === "win") { m.sk.pace = 5; m.sk.drib = 25; m.energy = 0.3; } const id = LESSONS[n].id; at(you, 34, 62); S.lesson = id;
  if (id === "run" || id === "feet") { give(you); } else if (id === "pass") { on(mates[1], 38, 74); give(you); } else if (id === "beat") { at(you, 34, 66); on(foes[1], 34, 77); on(gk, CX, 104); give(you); }
  else if (id === "shoot") { at(you, 34 + (rand(S) - 0.5) * 8, 88); on(gk, CX, 104); give(you); } else if (id === "win") { on(foes[4], 34, 72); foes[4].face = Math.PI / 2; give(foes[4], -0.6); } else { at(you, 30, 74); on(mates[1], 42, 76, 0, 3); on(foes[1], 35, 87); on(gk, CX, 104); give(you); }
  S.lungeOk = S.t + 0.4; repath(S); return S;
}
