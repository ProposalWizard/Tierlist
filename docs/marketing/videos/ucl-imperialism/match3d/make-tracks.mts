// One war game's goals as 3D films: for each goal, the game's own goal synthesiser (lib/star/goalClip/synth.ts:
// a seeded move fed through the real GoalRecorder, the game's method for goals from matches you did not play)
// makes the recording; this turns every recorded frame into an engine frame (what lib/star/style3d/engineView.ts
// draws) plus a broadcast camera, for film.mjs to draw. Nothing is simulated here.
//
//   npx tsx make-tracks.mts --seed=1 --turn=23 --out=/home/user/Tierlist/.recordings/ucl-imperialism/match-test
//   (--replays=2,6  which goals also get a slow-motion replay angle; --kinds=run_in,long_range,...  one per goal)
// Writes <out>/goals.json (the game, for the overlay and the stitch) and <out>/takes/gN-main.json, gN-replay.json.
import fs from "node:fs";
import path from "node:path";
import { synthTrack, type SynthKind } from "../../../../../lib/star/goalClip/synth";
import { frameAt, type GoalTrack } from "../../../../../lib/star/goalClip/track";
import { setup, runWar } from "../engine.mjs";
import { KITS, CODES, kitFor } from "./kits.mjs";

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.join(here, "..");
const flag = (k: string, d: string) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const seed = +flag("seed", "1"), turn = +flag("turn", "23");
const out = flag("out", "/home/user/Tierlist/.recordings/ucl-imperialism/match-test");
fs.mkdirSync(path.join(out, "takes"), { recursive: true });

// ── the game, re-derived from the war engine (practice seed only; never the locked one) ──
const locked = fs.readFileSync(path.join(root, "locked-seed.txt"), "utf8").split(/\s/)[0];
if (String(seed) === locked.trim()) throw new Error("that is the locked war's seed: refusing (Harry records blind)");
const J = (f: string) => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));
const clubs = setup(J("data/squads.json"), J("data/managers.json"), J("data/tactics.json"), J("data/positions-patch.json"));
const war = runWar(clubs, J("data/island-adj.json").adj, seed);
const ev = war.events.find((e: any) => e.turn === turn);
if (!ev) throw new Error(`no game at turn ${turn}`);
const att = clubs[ev.att], def = clubs[ev.def];
// home side: the defender at its own home land, else the attacker (the wildcard plays at home too)
const home = ev.homeLand ? def : att, away = home === def ? att : def;
// who was stolen before this game, and from whom (the steal's "from" is the club he came from)
const stolenFrom = new Map<string, string>();
for (const e of war.events) { if (e.turn >= turn) break; for (const s of e.steals ?? []) stolenFrom.set(s.name, s.from); }

const DEFAULT_KINDS: SynthKind[] = ["run_in", "long_range", "tap_in", "header", "tap_in", "run_in", "long_range"];
const kinds = flag("kinds", "").split(",").filter(Boolean) as SynthKind[];
const replays = new Set(flag("replays", "6").split(",").filter(Boolean).map(Number));
let h = 0, a = 0;
const goals = ev.scorers.map((s: any, i: number) => {
  const club = s.side === "att" ? att : def;
  const isHome = club === home;
  if (isHome) h++; else a++;
  return {
    n: i + 1, name: s.name, minute: s.min, club: club.key, isHome, score: [h, a] as [number, number],
    kind: (kinds[i] ?? DEFAULT_KINDS[i % DEFAULT_KINDS.length]) as SynthKind,
    stolenFrom: stolenFrom.get(s.name) && stolenFrom.get(s.name) !== club.key ? stolenFrom.get(s.name) : null,
    replay: replays.has(i + 1),
  };
});
const game = {
  seed, turn, home: home.key, away: away.key, codes: { [home.key]: CODES[home.key] ?? home.key.slice(0, 3).toUpperCase(), [away.key]: CODES[away.key] ?? away.key.slice(0, 3).toUpperCase() },
  score: [h, a], half: ev.half, winner: clubs[ev.winner].key, loser: clubs[ev.loser].key, steals: ev.steals, goals,
};
fs.writeFileSync(path.join(out, "goals.json"), JSON.stringify(game, null, 1));
console.log(`${home.key} ${h}-${a} ${away.key} (turn ${turn}, seed ${seed})`);

// ── recording → engine frames ──
const FPS = 30, BASE = 1000; // frame clock: BASE + clip seconds (film.mjs holds the page's clock there)
const CX = 34;
const v3 = (x: number, y: number, z: number) => [x - CX, z, y]; // pitch metres → three (X = x - CX, Y up, Z = y)

function engineFrame(tr: GoalTrack, t: number, kits: any, prevBall: any) {
  const f = frameAt(tr, t);
  const figs: any[] = [];
  tr.bodies.forEach((b, i) => {
    if (b.role === "keeper") return;
    const side = b.side === "us" ? kits.atk : kits.def;
    // what he does with the ball: the recording's own events, started a beat before contact so the foot meets it
    const ev = [...tr.events].reverse().find((e) => e.who === b.id && e.t <= t + 0.32 && (e.kind === "shot" || e.kind === "pass" || e.kind === "touch"));
    const act = ev && t - ev.t < 1.6 ? { kind: ev.kind, mode: ev.mode, start: BASE + ev.t - (ev.kind === "touch" ? 0.12 : 0.32) } : undefined;
    figs.push({ sid: `${b.side === "us" ? "a" : "d"}${i}`, x: f.bodies[i].x, y: f.bodies[i].y, team: b.side, shirt: side.shirt, shorts: side.shorts, kick: false, kickFoot: 1, drawn: true, ...(act ? { act } : {}) });
  });
  const ki = tr.bodies.findIndex((b) => b.role === "keeper");
  const kp = f.bodies[ki];
  const dt = 1 / FPS;
  const ball = { x: f.ball.x, y: f.ball.y, z: Math.max(0.11, f.ball.z), vx: prevBall ? (f.ball.x - prevBall.x) / dt : 0, vy: prevBall ? (f.ball.y - prevBall.y) / dt : 0, vz: prevBall ? (f.ball.z - prevBall.z) / dt : 0, live: t < tr.goalT, inNet: t >= tr.goalT };
  return {
    frame: {
      t: BASE + t, phase: t < tr.strikeT ? "aim" : "flight", kind: "one_on_one",
      cam: { viewport: { x1: 0, x2: 68, y1: -4, y2: 40 }, facing: "up", tilt: null, W: 1920, H: 1080 },
      ball, landing: null,
      keeper: { x: kp.x, y: kp.y, dive: f.keeper.dive, saveLunge: f.keeper.lunge, saveDir: f.keeper.dir, saveKind: f.keeper.kind, idleT: t, shirt: kits.gk.shirt, shorts: kits.gk.shorts, drawn: true },
      figures: figs, aim: null, ring: null, goalSide: t >= tr.goalT + 0.35 ? "us" : null, goalInView: true, orders: null,
    },
    f,
  };
}

// ── the cameras ──
const sub = (p: number[], q: number[]) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const dot = (p: number[], q: number[]) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const cross = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const norm = (p: number[]) => { const l = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / l, p[1] / l, p[2] / l]; };
/** The vertical fov (deg) that keeps every point inside a 16:9 frame with a margin, looking from `pos` at `at`. */
function fovFor(pos: number[], at: number[], pts: number[][], margin: number) {
  const fwd = norm(sub(at, pos)), right = norm(cross(fwd, [0, 1, 0])), up = cross(right, fwd);
  let need = 0;
  for (const p of pts) {
    const d = sub(p, pos), z = dot(d, fwd);
    if (z <= 0.5) continue;
    const ax = Math.abs(dot(d, right)) / z / (16 / 9), ay = Math.abs(dot(d, up)) / z;
    need = Math.max(need, ax, ay);
  }
  return (2 * Math.atan(need * margin) * 180) / Math.PI;
}
/** Zero-phase smoothing (forward then backward exponential) of a list of number arrays. */
function smooth(xs: number[][], tau: number, dt: number) {
  const k = 1 - Math.exp(-dt / tau);
  const a = xs.map((x) => [...x]);
  for (let i = 1; i < a.length; i++) for (let j = 0; j < a[i].length; j++) a[i][j] = a[i - 1][j] + (a[i][j] - a[i - 1][j]) * k;
  for (let i = a.length - 2; i >= 0; i--) for (let j = 0; j < a[i].length; j++) a[i][j] = a[i + 1][j] + (a[i][j] - a[i + 1][j]) * k;
  return a;
}

function take(tr: GoalTrack, kits: any, which: "main" | "replay", sideSeed: number) {
  const speed = which === "replay" ? 0.4 : 1;
  const t0 = which === "replay" ? Math.max(0, tr.strikeT - 1.3) : Math.max(0, Math.min(tr.firstKickT - 0.3, tr.strikeT - 3.2));
  const t1 = which === "replay" ? tr.goalT + 0.7 : Math.min(tr.goalT + 2.1, (tr.n - 1) / FPS);
  const n = Math.round(((t1 - t0) / speed) * FPS) + 1;
  const scorerI = tr.bodies.findIndex((b) => b.id === tr.meta.scorerBody);
  const goalPts = [v3(CX - 3.66, 0, 0), v3(CX + 3.66, 0, 0), v3(CX - 3.66, 0, 2.44), v3(CX + 3.66, 0, 2.44)];
  // main: the high camera on the 18-yard line, on the side the move starts from; replay: low behind the goal, offset to one side
  const startBall = frameAt(tr, t0).ball;
  const side = startBall.x < CX - 2 ? -1 : startBall.x > CX + 2 ? 1 : sideSeed;
  const pos = which === "main" ? [side * 52, 17, 20] : [-side * 7, 2.1, -11];
  const raw: number[][] = [], frames: any[] = [];
  let prevBall: any = null;
  for (let i = 0; i < n; i++) {
    const t = t0 + (i / FPS) * speed;
    const { frame, f } = engineFrame(tr, t, kits, prevBall);
    prevBall = f.ball;
    const ball = v3(f.ball.x, f.ball.y, f.ball.z), sc = v3(f.bodies[scorerI].x, f.bodies[scorerI].y, 1.0);
    // look between the ball, the scorer and the goal mouth; after the goal, drift onto the scorer
    const post = Math.max(0, Math.min(1, (t - tr.goalT - 0.2) / 1.2));
    const gm = v3(CX, 0, 1.0);
    const at = [0, 1, 2].map((j) => (ball[j] * 0.45 + sc[j] * 0.25 + gm[j] * 0.3) * (1 - post) + (sc[j] * 0.8 + gm[j] * 0.2) * post);
    raw.push(at);
    frames.push({ i, clipT: +t.toFixed(4), frame, ball, sc });
  }
  const ats = smooth(raw, which === "main" ? 0.45 : 0.3, speed / FPS);
  const fovRaw = frames.map((fr, i) => {
    const pts = [fr.ball, fr.sc, [fr.sc[0], 0, fr.sc[2]], [fr.sc[0], 1.9, fr.sc[2]], ...(which === "main" ? goalPts : [])];
    return [Math.max(which === "main" ? 11 : 24, Math.min(which === "main" ? 42 : 60, fovFor(pos, ats[i], pts, which === "main" ? 1.3 : 1.2)))];
  });
  const fovs = smooth(fovRaw, 0.5, speed / FPS);
  const outFrames = frames.map((fr, i) => ({ i, clipT: fr.clipT, frame: fr.frame, cam: { pos, at: ats[i].map((x) => +x.toFixed(3)), fov: +fovs[i][0].toFixed(2) } }));
  return { which, speed, t0, t1, goalT: tr.goalT, strikeT: tr.strikeT, n, frames: outFrames };
}

for (const g of goals) {
  const scorerClub = g.club, otherClub = g.club === home.key ? away.key : home.key;
  const track = synthTrack({
    home: home.key, away: away.key, scorer: g.name, scorerShort: g.name.split(" ").slice(-1)[0], scorerHome: g.isHome,
    minute: g.minute, scoreAfter: g.score, competition: "Champions League", seed: `ucl-imp|${seed}|${turn}|${g.n}|${g.name}`, kind: g.kind,
  });
  if (!track) { console.log(`goal ${g.n}: synth failed`); continue; }
  const atk = kitFor(scorerClub, "home"), defHome = kitFor(otherClub, "home");
  const def = KITS.clash(atk, defHome) ? kitFor(otherClub, "away") : defHome;
  const kits = { atk, def, gk: kitFor(otherClub, "gk") };
  for (const w of ["main", ...(g.replay ? ["replay"] : [])] as const) {
    const tk = take(track, kits, w, g.n % 2 ? -1 : 1);
    fs.writeFileSync(path.join(out, "takes", `g${g.n}-${w}.json`), JSON.stringify({ goal: g, kits, ...tk }));
    console.log(`goal ${g.n} ${g.minute}' ${g.name} (${g.kind}) ${w}: ${tk.n} frames, clip ${tk.t0.toFixed(2)}-${tk.t1.toFixed(2)} s, strike ${track.strikeT.toFixed(2)}, in ${track.goalT.toFixed(2)}`);
  }
}
