/**
 * HOW THE TWO TEAMS THINK while you run with the ball, measured and drawn (lib/star/carryBrain.ts).
 *   npx tsx scripts/carry-brain.mts [N]                 numbers: a person-like thumb plays N starts at three levels
 *   npx tsx scripts/carry-brain.mts draw OUT.svg [first] [how many] [thumb]   the runs seen from above, with trails
 *   OLD=/path/to/another/carry.ts: the same for another version.  STRIP=0.8: one start only, a picture every 0.8 s.  Thumbs: hand, straight, wait, back, wing.
 */
import { writeFileSync } from "node:fs";
import { servedChances } from "../lib/star/fhr/servedChances";
import * as now from "../lib/star/carry";
import { mulberry32 } from "../lib/star/season";
const K: typeof now = process.env.OLD ? await import(process.env.OLD) : now;
if (process.env.BTUNE) Object.assign((await import("../lib/star/carryBrain")).BRAIN, JSON.parse(process.env.BTUNE));
type P = { x: number; y: number };
const pool = servedChances({ count: 900, seed: 29 }).filter((c) => ["long_range", "through_ball", "midfield_pass", "buildup"].includes(c.sc.kind) && (c.sc.facing ?? "up") === "up" && now.roomToRun(c.sc));
const LV = [["Weak v Easy", 40, 50, 45], ["Middle v Normal", 65, 65, 65], ["Strong v Top", 90, 85, 85]] as const;
const far = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);

function start(i: number, lv: (typeof LV)[number], seed: number) {
  const sc = JSON.parse(JSON.stringify(pool[i % pool.length].sc)); K.fillTeams(sc, mulberry32(700 + i));
  return K.newCarry({ you: sc.player, ball: sc.ball, men: sc.defenders, mates: K.carryMates(sc), keeper: sc.keeper, test: { technique: lv[1], pace: lv[2], opp: lv[3] }, rng: mulberry32(seed) });
}
/** A thumb: late, a little out, and it holds a way for half a second. */
function thumb(kind: string, seed: number) {
  const h = mulberry32(seed), late: P[] = []; let hold: P = { x: 0, y: -1 }, at = -9, side = 0, sideT = -9;
  return (c: now.Carry) => {
    let m: now.CarryMan | null = null, d = 7;
    for (const q of c.men) { const l = far(q.o, c.p); if (q.o.y < c.p.y + 0.3 && l < d && q.phase !== "down") { d = l; m = q; } }
    const goal = { x: (34 - c.p.x) / Math.max(8, c.p.y), y: -1 };
    if (c.t - at > 0.5) {
      at = c.t; const e = (h() - 0.5) * 0.87;
      if (m && c.t - sideT > 0.7) { const s = m.o.x + m.v.x * 0.25 > c.p.x ? -1 : 1; if (s !== side) { side = s; sideT = c.t; } }
      const wall = c.p.x < 5 ? 1 : c.p.x > 63 ? -1 : side;
      let w: P = m && d < 5 ? { x: wall * (d < 4.5 ? 1.2 : 0.6), y: -1 } : goal;
      if (kind === "straight") w = goal;
      if (kind === "wait" && c.t < 5) w = { x: Math.cos(c.t * 1.3), y: Math.sin(c.t * 1.3) * 0.6 };
      if (kind === "back" && c.t > 1.2 && c.t < 3.2) w = { x: 0.3, y: 1 };
      if (kind === "wing") w = c.p.y > 14 ? { x: c.p.x < 34 ? -0.55 : 0.55, y: -1 } : goal;
      const a = Math.atan2(w.y, w.x) + e; hold = { x: Math.cos(a), y: Math.sin(a) };
    }
    late.push(hold); const u = late[Math.max(0, late.length - 22)], l = Math.hypot(u.x, u.y);
    c.stick = c.t < 0.2 ? null : { x: u.x / l * (kind === "wait" && c.t < 5 ? 0.35 : 1), y: u.y / l * (kind === "wait" && c.t < 5 ? 0.35 : 1) };
  };
}
const offLine = (c: now.Carry) => Math.min([...c.men.map((m) => m.o.y), c.keeper.y].sort((a, b) => a - b)[1], c.ball.y);
/** Can the ball get there: near enough, onside, nobody within 1.3 m of its way, and no man on top of him. */
const open = (c: now.Carry, m: P) => {
  const d = far(m, c.ball); if (d < 5 || d > 28 || m.y < offLine(c) - 0.3) return false;
  return c.men.every((q) => { const u = ((q.o.x - c.ball.x) * (m.x - c.ball.x) + (q.o.y - c.ball.y) * (m.y - c.ball.y)) / (d * d), t = Math.max(0, Math.min(1, u)); return Math.hypot(c.ball.x + (m.x - c.ball.x) * t - q.o.x, c.ball.y + (m.y - c.ball.y) * t - q.o.y) > (u > 0.95 ? 1.6 : 1.3); });
};

if (process.argv[2] === "ends") { // how a run ends: a shot, a good pass, or a lost ball. BLIND runs at the goal and does nothing; PLAYER is a person: shoots from 20 m or nearer, and passes to a free man when somebody gets on top of him
  const N = Number(process.argv[3]) || 200;
  for (const [who, technique, pace] of [["Weak", 40, 50], ["Middle", 65, 65], ["Strong", 90, 85]] as const) for (const [men, opp] of [["Easy", 45], ["Normal", 65], ["Top", 85]] as const) {
    const res = { blind: { shot: 0, pass: 0, lost: 0, none: 0 }, player: { shot: 0, pass: 0, lost: 0, none: 0 } }, all: now.Carry[] = [];
    for (const kind of ["blind", "player"] as const) for (let i = 0; i < N; i++) {
      const c = start(i, [who, technique, pace, opp] as never, i * 31 + 7), th = thumb(kind === "blind" ? "straight" : "hand", i * 17 + 3), r = mulberry32(i * 5 + 1); let end: "shot" | "pass" | "lost" | "none" = "none", see = 0; if (kind === "player") all.push(c); const eager = 0.25 + r() * 0.5;
      const aim = (n: number) => { c.stick = null; c.aiming = true; for (let k = 0; k < n && !c.end; k++) K.stepCarry(c, 1 / 60); return !c.end; };
      for (let f = 0; f < 60 * 14; f++) {
        th(c); K.stepCarry(c, 1 / 60); if (c.end) { end = "lost"; break; }
        if (kind === "blind") { if (c.p.y < 14) { end = "shot"; break; } continue; }
        if (c.p.y < 20) { end = aim(28) ? "shot" : "lost"; break; }
        if (c.t > 0.6 && c.men.some((m) => m.o.y < c.p.y + 0.5 && far(m.o, c.p) < 2.8)) see += 1 / 60; else see = 0;
        if (see > 0.3 && r() < eager / 15) { const to = c.mates.filter((m) => open(c, m.o)); if (to.length) { end = aim(28) && to.some((m) => open(c, m.o)) ? "pass" : c.end ? "lost" : "none"; if (end === "none") end = "lost"; break; } }
      }
      res[kind][end]++;
    }
    const q = (o: { shot: number; pass: number; lost: number }) => `shot ${Math.round((100 * o.shot) / N)}, good pass ${Math.round((100 * o.pass) / N)}, lost ${Math.round((100 * o.lost) / N)}`;
    console.log(`${who.padEnd(6)} v ${men.padEnd(6)}: BLIND to the box ${Math.round((100 * res.blind.shot) / N)} | PLAYER ${q(res.player)}; over inside 1.5 s ${Math.round((100 * all.filter((c) => c.end && c.t < 1.5).length) / N)}${process.env.EARLY ? " (" + all.filter((c) => c.end && c.t < 1.5).map((c) => { const m = c.men[c.end!.by]; return (m?.phase ?? "keeper") + c.t.toFixed(1); }).join(" ") + ")" : ""}; men beaten 0/1/2/3/4+: ${[0, 1, 2, 3, 4].map((k) => Math.round((100 * all.filter((c) => (k === 4 ? c.beaten >= 4 : c.beaten === k)).length) / N)).join("/")}`);
  }
  process.exit(0);
}
if (process.argv[2] === "why") { // (when nobody is behind the first man: how far out, and how many you have beaten)
  const n: Record<string, [number, number]> = {}; for (let i = 0; i < 90; i++) { const c = start(i, LV[1], i * 31 + 7), th = thumb("hand", i * 17 + 3); for (let f = 0; f < 420 && !c.end && c.p.y > 14; f++) { th(c); K.stepCarry(c, 1 / 60); if (f % 6 || f < 40) continue;
    const g = Math.hypot(34 - c.p.x, c.p.y), on = (m: P) => ((m.x - c.p.x) * (34 - c.p.x) - (m.y - c.p.y) * c.p.y) / g, lat = (m: P) => Math.abs((m.x - c.p.x) * -c.p.y - (m.y - c.p.y) * (34 - c.p.x)) / g, f1 = c.men.filter((m) => m.o.y < c.p.y - 0.3).sort((a, b) => far(a.o, c.p) - far(b.o, c.p))[0]; if (!f1 || far(f1.o, c.p) > 6 || c.p.y < 18) continue;
    const key = `beaten ${c.beaten}, y ${Math.floor(c.p.y / 6) * 6}`, bad = !c.men.some((m) => m !== f1 && on(m.o) > on(f1.o) + 1 && on(m.o) < on(f1.o) + 14 && lat(m.o) < 6); (n[key] ??= [0, 0])[0]++; if (bad) n[key][1]++; } }
  for (const k of Object.keys(n).sort()) console.log(k, n[k][1], "of", n[k][0]); process.exit(0);
}
if (process.argv[2] === "draw") {
  const [, , , out, first = "0", many = "12", kind = "hand"] = process.argv, n = Number(many), W = 340, S = W / 68, H = 62 * S, cols = Math.min(4, n); let g = "";
  for (let k = 0; k < n; k++) {
    const strip = Number(process.env.STRIP) || 0, i = Number(first) + (strip ? 0 : k), lv = LV[process.env.LV ? Number(process.env.LV) : k % 3], c = start(i, lv, i * 31 + 7), th = thumb(kind, i * 17 + 3);
    const all = [...c.men.map((m) => ({ o: m.o, col: "#e5484d" })), ...c.mates.map((m) => ({ o: m.o, col: "#3b9eff" })), { o: c.keeper, col: "#ffb224" }, { o: c.p, col: "#fff" }], tr: P[][] = all.map(() => []);
    const till = strip ? strip * (k + 1) : Number(process.env.T) || 5; let word = "";
    const stop = Number(process.env.STOP) || 12; for (let f = 0; f < 60 * till && !c.end && c.p.y > stop; f++) { if (f % 6 === 0) all.forEach((a, j) => tr[j].push({ ...a.o })); th(c); K.stepCarry(c, 1 / 60); }
    word = c.end ? (c.end.by < 0 ? "keeper has it" : "lost it") : c.p.y <= stop ? (stop > 16.5 ? "where he would shoot" : "in the box") : "still on it";
    const ox = (k % cols) * (W + 14), oy = Math.floor(k / cols) * (H + 34), y0 = 2, q = (p: P) => `${(p.x * S).toFixed(1)},${((p.y + y0) * S).toFixed(1)}`;
    g += `<g transform="translate(${ox},${oy + 22})"><rect width="${W}" height="${H}" fill="#2f7a3d"/><g fill="none" stroke="#fff" stroke-opacity=".5"><path d="M0 ${y0 * S}H${W}"/><rect x="${13.84 * S}" y="${y0 * S}" width="${40.32 * S}" height="${16.5 * S}"/><path stroke-width="4" d="M${30.34 * S} ${y0 * S}h${7.32 * S}"/></g>`;
    all.forEach((a, j) => { const t = tr[j]; for (let s = 1; s < t.length; s++) if (!strip || s > t.length - 9) g += `<path d="M${q(t[s - 1])}L${q(t[s])}" stroke="${a.col}" stroke-width="${1 + (1.6 * s) / t.length}" opacity="${(0.12 + (0.75 * s) / t.length).toFixed(2)}"/>`; g += `<circle cx="${a.o.x * S}" cy="${(a.o.y + y0) * S}" r="${a.o === c.p ? 5 : 4}" fill="${a.col}" stroke="#111"/>`; const b = c.brain, w = strip && b ? (j < c.men.length ? b.man[j].slice(0, 2) : b.mate[j - c.men.length]?.slice(0, 2)) : ""; if (w) g += `<text x="${a.o.x * S + 5}" y="${(a.o.y + y0) * S + 3}" font-family="sans-serif" font-size="9" fill="#fff">${w}</text>`; });
    g += `<circle cx="${c.ball.x * S}" cy="${(c.ball.y + y0) * S}" r="2.6" fill="#ff0" stroke="#111"/></g><text x="${ox}" y="${oy + 16}" font-family="sans-serif" font-size="13" fill="#eee">${i}: ${lv[0]}, ${c.t.toFixed(1)} s, beat ${c.beaten}, ${word}</text>`;
  }
  const w = cols * (W + 14), h = Math.ceil(n / cols) * (H + 34);
  writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#111"/>${g}</svg>`);
  process.exit(0);
}

const N = Number(process.argv[2]) || 120, pc = (a: number, b: number) => `${Math.round((100 * a) / Math.max(1, b))}%`;
for (const lv of LV) for (const kind of (process.env.BOTS ?? "hand,wait").split(",")) {
  let n = 0, two = 0, twoF = 0, twoT = 0, held = 0, bare = 0, bunch = 0, off = 0, path = 0, opt = 0, fwd = 0, back = 0, still = 0, mt = 0, none = 0, ms = 0, steps = 0, over = 0, hot = 0, late = 0, lateN = 0, free = 0, freeN = 0; const acc: number[] = [], spd: number[] = [];
  for (let i = 0; i < N; i++) {
    const c = start(i, lv, i * 31 + 7), th = thumb(kind, i * 17 + 3); let was = [...c.men, ...c.mates].map((m) => ({ ...m.v }));
    for (let f = 0; f < 60 * 7 && !c.end && c.p.y > 14; f++) {
      th(c); const t0 = performance.now(); K.stepCarry(c, 1 / 60); ms += performance.now() - t0; steps++;
      const both = [...c.men, ...c.mates]; both.forEach((m, j) => { const a = Math.hypot(m.v.x - was[j].x, m.v.y - was[j].y) * 60; acc.push(a); if (a > 9) hot++; spd.push(Math.hypot(m.v.x, m.v.y)); }); was = both.map((m) => ({ ...m.v }));
      if (f % 6 || f < 40) continue; n++;
      const near = c.men.filter((m) => far(m.o, c.p) < 3.5); if (near.length > 1) two++; if (near.filter((m) => m.o.y < c.p.y + 0.3).length > 1) twoF++; if (c.men.filter((m) => m.phase === "wind" || m.phase === "lunge").length > 1) twoT++;
      const f1 = c.men.filter((m) => m.o.y < c.p.y - 0.3).sort((a, b) => far(a.o, c.p) - far(b.o, c.p))[0];
      if (f1 && far(f1.o, c.p) < 6 && c.p.y > 18) { held++; const gx = 34 - c.p.x, gy = -c.p.y, gl = Math.hypot(gx, gy); if (!c.men.some((m) => { if (m === f1) return false; const x = m.o.x - c.p.x, y = m.o.y - c.p.y, on = (x * gx + y * gy) / gl, o1 = ((f1.o.x - c.p.x) * gx + (f1.o.y - c.p.y) * gy) / gl; return on > o1 + 1 && on < o1 + 14 && Math.abs(x * gy - y * gx) / gl < 6; })) bare++; }
      const ln = offLine(c); let any = false, o = 0; c.mates.forEach((m, j) => { mt++; if (m.o.y < ln - 0.3) off++; if (Math.hypot(m.v.x, m.v.y) < 0.4) still++; if (c.mates.some((q, z) => z > j && far(q.o, m.o) < 4)) any = true;
        const x = m.o.x - c.p.x, y = m.o.y - c.p.y, on = x * c.head.x + y * c.head.y; if (on > 0 && on < 10 && Math.abs(x * c.head.y - y * c.head.x) < 1.8) path++; if (open(c, m.o)) { o++; if (m.o.y < c.p.y - 1) fwd++; } });
      if (any) bunch++; opt += o; if (!o) none++; if (c.mates.some((m) => open(c, m.o) && m.o.y > c.p.y + 2 && far(m.o, c.p) < 16)) back++; if (kind === "wait" && c.t > 2 && c.t < 5) { lateN++; late += o; }
      for (const m of c.mates) if (m.o.y < c.p.y && m.o.y < 30 && Math.abs(m.o.x - 34) < 17 && m.o.y > ln - 0.3) { freeN++; if (!c.men.some((q) => q.o.y < m.o.y + 1.7 && far(q.o, m.o) < 7)) free++; }
      for (let a = 0; a < both.length; a++) for (let b = a + 1; b < both.length; b++) if (far(both[a].o, both[b].o) < 0.9) over++;
    }
  }
  acc.sort((a, b) => a - b); spd.sort((a, b) => a - b);
  console.log(`${lv[0]} (${kind}): two men within 3.5 m ${pc(two, n)} (both in front of you ${pc(twoF, n)}, both going in ${pc(twoT, n)}); nobody behind the first man ${pc(bare, held)}; an attacker in the middle with nobody goal side ${pc(free, freeN)} | mates: two within 4 m ${pc(bunch, n)}, offside ${pc(off, mt)}, in your way ${pc(path, n)}, standing ${pc(still, mt)}; free men to pass to ${(opt / n).toFixed(1)} (${(fwd / n).toFixed(1)} ahead${lateN ? `, after 2 s of waiting ${(late / lateN).toFixed(1)}` : ""}), none ${pc(none, n)}, a safe one behind ${pc(back, n)} | push p99 ${acc[Math.floor(acc.length * 0.99)].toFixed(1)}, over 9: ${((100 * hot) / acc.length).toFixed(1)}%, top ${spd[spd.length - 1].toFixed(1)} m/s, inside each other ${over} | ${(ms / steps * 1000).toFixed(0)} us a step`);
}
// the same start again and again: does it go the same way every time? (first with the same thumb and other men, then with everything different)
for (const same of [true, false]) {
  let side = 0, sx = 0, tk = 0; const R = 14, S = 24;
  for (let i = 0; i < S; i++) {
    const l: number[] = [], xs: number[] = [], how: string[] = [];
    for (let s = 0; s < R; s++) {
      const c = start(i, LV[1], s * 977 + 5), th = thumb("hand", (same ? 1 : s) * 17 + 3); let w = 0, went = "";
      for (let f = 0; f < 60 * 5 && !c.end && c.p.y > 14; f++) { th(c); K.stepCarry(c, 1 / 60); if (!went && !w && c.men.some((q) => q.phase === "wind")) went = `goes in ${Math.floor(c.t / 0.5)}`; if (!w && c.beaten) { const m = c.men.find((q) => q.past)!; w = Math.sign(c.p.x - m.o.x); } }
      l.push(w); xs.push(c.p.x); how.push(`${w} ${went} ${c.beaten} ${!!c.end}`);
    }
    side += Math.max(...[-1, 0, 1].map((q) => l.filter((x) => x === q).length)) / R; const a = xs.reduce((p, q) => p + q, 0) / R; sx += Math.sqrt(xs.reduce((p, q) => p + (q - a) ** 2, 0) / R); tk += new Set(how).size;
  }
  console.log(`same start 14 times, ${same ? "the same thumb" : "another thumb"}: the commonest way past him ${pc(side, S)} of the time; it ends ${(sx / S).toFixed(1)} m apart; ${(tk / S).toFixed(1)} different stories of 14`);
}
