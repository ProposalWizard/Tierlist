/**
 * LIVE MATCH: YOUR THUMBS (sticks.ts, session.ts). Two sticks as two feet, the
 * simple flicks for a phone, mouse and keyboard, and aiming a shot.
 *   npx tsx tests/star/liveSticks.mts
 */
import { Session } from "../../lib/star/live/session"; import { ROAD } from "../../lib/star/live/teams"; import { easy, Sticks, Swipes } from "../../lib/star/live/sticks"; import { noView } from "./liveSits.mts";
let bad = 0; const ok = (c: boolean, m: string) => { if (!c) { bad++; console.error("FAIL " + m); } };
type Key = [number, number, number, number, number]; // time, left x, left y, right x, right y (up is +)
const logger = () => { const log: string[] = [], pow: number[] = []; return { log, pow, out: { touch: (f: number, r: number, u: number, v: number) => { log.push(`touch ${f ? "R" : "L"} ${Math.round(Math.atan2(r, u) * 57.3 / 45) * 45}`); pow.push(v); }, trick: (k: string, d: number) => log.push(`${k} ${d}`), take: () => { log.push("take"); } } }; };
function play(keys: Key[], fps: number, off = 0) { const s = new Sticks(), o = logger(), end = keys[keys.length - 1][0] + 0.5; for (let t = off / fps; t < end; t += 1 / fps) { let a = keys[0], b = keys[keys.length - 1]; for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i][0] && t <= keys[i + 1][0]) { a = keys[i]; b = keys[i + 1]; } if (t >= keys[keys.length - 1][0]) a = b; const k = b[0] > a[0] ? Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) : 0, q = [1, 2, 3, 4].map((i) => a[i] + (b[i] - a[i]) * k); s.step(1 / fps, easy(q[0], q[1]), easy(q[2], q[3]), o.out); } return o; }
const flick = (x: number, y: number, rise: number, left = false, hold = 0.03): Key[] => { const p = (t: number, a: number, b: number): Key => left ? [t, a, b, 0, 0] : [t, 0, 0, a, b]; return [p(0, 0, 0), p(0.1, 0, 0), p(0.1 + rise, x, y), p(0.1 + rise + hold, x, y), p(0.15 + rise + hold, 0, 0)]; };
const circle = (left: boolean, way: number, n = 1.5): Key[] => { const k: Key[] = [[0, 0, 0, 0, 0]]; for (let i = 0; i <= 24; i++) { const a = Math.PI / 2 + way * n * Math.PI * i / 24, x = Math.cos(a), y = Math.sin(a), t = 0.05 + i * 0.018; k.push(left ? [t, x, y, 0, 0] : [t, 0, 0, x, y]); } const e = k[k.length - 1]; k.push([e[0] + 0.05, 0, 0, 0, 0]); return k; };
const back: Key[] = [[0, 0, 0, 0, 0], [0.05, 0, -1, 0, -1], [0.15, 0, -1, 0, -1], [0.25, 0, 1, 0, 1], [0.35, 0, 1, 0, 1], [0.4, 0, 0, 0, 0]];
const want: [string, Key[], (l: string[]) => boolean][] = [
  ["right foot, right", flick(1, 0, 0.05), (l) => l.join() === "touch R 90"], ["right foot, across", flick(-1, 0, 0.05), (l) => l.join() === "touch R -90"],
  ["right foot, forward", flick(0, 1, 0.05), (l) => l.join() === "touch R 0"], ["left foot, left", flick(-1, 0, 0.05, true), (l) => l.join() === "touch L -90"],
  ["left foot, forward and left", flick(-0.7, 0.7, 0.05, true), (l) => l.join() === "touch L -45"], ["right foot, back", flick(0, -1, 0.05), (l) => l.length === 1 && Math.abs(Number(l[0].split(" ")[2])) === 180],
  ["stepover, right foot", circle(false, -1), (l) => l.includes("stepover 1") && !l.some((q) => q.startsWith("touch"))], ["stepover, left foot", circle(true, 1), (l) => l.includes("stepover -1") && !l.some((q) => q.startsWith("touch"))],
  ["elastico", [[0, 0, 0, 0, 0], [0.05, 0, 0, 1, 0], [0.09, 0, 0, 1, 0], [0.17, 0, 0, -1, 0], [0.24, 0, 0, -1, 0], [0.3, 0, 0, 0, 0]], (l) => l.includes("elastico -1")],
  ["croqueta", [[0, 0, 0, 0, 0], [0.05, 0, 0, -1, 0], [0.1, 0, 0, -1, 0], [0.15, 0, 0, 0, 0], [0.2, -0.3, 1, 0, 0], [0.26, -0.3, 1, 0, 0], [0.32, 0, 0, 0, 0]], (l) => l.includes("croqueta -1")],
  ["Ronaldo chop", [[0, 0, 0, 0, 0], [0.05, 0, 1, 0, 0], [0.35, 0, 1, 0, 0], [0.4, 0, 1, -1, 0], [0.5, 0, 1, -1, 0], [0.55, 0, 0, 0, 0]], (l) => l.includes("chop -1")],
  ["rainbow", back, (l) => l.includes("rainbow 1")],
];
for (const [n, k, f] of want) { const got: string[] = []; let hit = 0, all = 0; for (const fps of [30, 60, 90, 120, 144]) for (const off of [0, 0.3, 0.6, 0.9]) { all++; const l = play(k, fps, off).log; if (f(l)) hit++; else got.push(`${fps}: ${l.join(", ") || "nothing"}`); } console.log(`${n}: read right ${hit} of ${all} ${got.slice(0, 3).join(" | ")}`); ok(hit >= all * 0.9, n); }
// a faster flick hits it harder, whatever the screen's speed
for (const fps of [60, 120]) { const p = [0.03, 0.06, 0.09, 0.14].map((r) => play(flick(1, 0, r), fps).pow[0]); console.log(`${fps} a second, flicks taking 30, 60, 90, 140 ms: ${p.map((q) => q?.toFixed(1)).join(", ")}`); ok(p[0] > p[1] && p[1] > p[2] && p[2] > p[3], `faster is harder at ${fps}`); }
ok(play([[0, 0, 0, 0, 0], [0.1, 0.2, 0.1, -0.15, 0.2], [1, 0.1, 0.2, 0.2, 0]], 60).log.length === 0, "a resting thumb does nothing");
// the simple way
const sw = (q: [number, number, number][]) => { const s = new Swipes(), o = logger(); for (const [t, x, y] of q) s.flick(t, x, y, 3, o.out as never); return o.log.join(", "); };
for (const [n, q, w] of [["one flick", [[1, 1, 0]], "touch R 90"], ["out and in", [[1, 1, 0], [1.2, -1, 0]], "touch R 90, elastico -1"], ["same way twice", [[1, -1, 0], [1.2, -1, 0]], "touch L -90, croqueta -1"], ["back then forward", [[1, 0, -1], [1.2, 0, 1]], "rainbow"], ["back and across", [[1, 1, -1]], "chop 1"], ["two slow ones", [[1, 1, 0], [1.8, -1, 0]], "touch R 90, touch L -90"]] as [string, [number, number, number][], string][]) { const g = sw(q); console.log(`simple, ${n}: ${g}`); ok(g.includes(w), `${n}: ${g}`); }

// shooting: the same push of the stick goes to the same place, whichever way he was running
function shot(run: [number, number], push: [number, number] | null, late?: [number, number]) {
  const s = new Session({ mode: "match", style: "striker", name: "You", level: 1, help: 0.65, rival: ROAD[0], rain: 0, seed: 9, cam: "close", minutes: 6 }) as unknown as Record<string, any>; s.view = noView(); let t = 0; while (s.S.phase !== "play" && t++ < 900) s.frame(1 / 60);
  const S = s.S, y = S.men[S.you]; y.x = 34; y.y = 18; y.face = -Math.PI / 2; for (const m of S.men) if (!m.you && !m.keeper) { m.x = 4; m.y = 60 + m.id; } S.ball.x = 34; S.ball.y = 17.4; S.ball.z = 0.11; S.ball.vx = S.ball.vy = 0; S.owner = S.you; S.pass = null; S.shot = null; let ask: any = null; const act = s.act.bind(s); s.act = (d: any) => { if (d.k === "shoot") ask = { ...d.a, x: S.ball.x + d.a.dx - 34 }; return act(d); };
  s.stick = { x: run[0], y: run[1] }; for (let i = 0; i < 12; i++) s.frame(1 / 60); s.press("shoot", true); for (let i = 0; i < 24; i++) { if (i === 6 && push) s.stick = { x: push[0], y: push[1] }; s.frame(1 / 60); } if (late) { s.stick = { x: late[0], y: late[1] }; s.frame(1 / 60); s.frame(1 / 60); } s.press("shoot", false); s.frame(1 / 60); return ask as { x: number; dx: number; dy: number; kind: string; high: number } | null;
}
const at = (a: ReturnType<typeof shot>) => a ? a.x.toFixed(1) : "none", deg = (a: ReturnType<typeof shot>) => a ? a.x : NaN; // metres from the middle of the goal
const none = [[0, -0.9], [0.8, -0.5], [-0.8, -0.5]].map((r) => shot(r as [number, number], null)), L = [[0, -0.9], [0.8, -0.5], [-0.8, -0.5]].map((r) => shot(r as [number, number], [-1, 0])), R = [[0, -0.9], [0.8, -0.5], [-0.8, -0.5]].map((r) => shot(r as [number, number], [1, 0]));
console.log(`running on, right, left. Stick never moved: ${none.map(at)} m from the middle. Pushed left: ${L.map(at)}. Pushed right: ${R.map(at)}`);
ok(L.every((a) => deg(a) < -2) && R.every((a) => deg(a) > 2), "a push left goes left and right goes right, whichever way he ran");
const a0 = shot([0, -0.9], [1, 0]), a1 = shot([0, -0.9], [1, 0], [0, 0]); console.log(`thumb springs back just before letting go: ${at(a0)} and ${at(a1)} m`); ok(Math.abs(deg(a0) - deg(a1)) < 0.5, "the aim is from just before you let go");
console.log(bad ? `${bad} failures` : "ok: your thumbs"); process.exitCode = bad ? 1 : 0;
