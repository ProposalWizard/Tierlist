import { readFileSync } from "node:fs";
import { PcMatchStore, pcKeys, ticksUpTo, type PcReading } from "../../lib/star/pcMatch";
import type { EngineFrame } from "../../lib/star/engineFrame";
import type { RadarTick } from "../../lib/star/hiddenMatch";

/** The match beside the whole pitch on a computer (M3): what the map hears, and the keys it lists. */
let fails = 0;
const check = (ok: boolean, what: string) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails++; };

const trace = new Map([5, 1, 9].map((m) => [m, { minute: m } as RadarTick]));
check(ticksUpTo(trace, 6.4).map((t) => t.minute).join() === "1,5", "only the minutes the clock has reached, oldest first");

const s = new PcMatchStore();
const reading = (feed: boolean): PcReading => ({ trace, minute: 6, label: "6", stepMs: 900, feed, us: { short: "A", colour: "#f00" }, them: { short: "B", colour: "#00f" } });
const frame = (x: number) => ({ phase: "flight", ball: { x, y: 10 } }) as unknown as EngineFrame;
s.read(reading(false)); s.served("them");
for (let i = 0; i < 30; i++) s.onFrame(frame(i));
check(s.side === "them" && !!s.frame && s.trail.length === 10, "a chance: the side, the last frame and a short trail");
const v = s.version; s.read(reading(false));
check(s.version === v, "the same reading again draws nothing");
s.read(reading(true));
check(s.frame === null && s.trail.length === 0, "back at the commentary the chance is gone from the map");
s.onFrame(frame(3));
check(s.frame === null, "a late frame does not bring it back");

const base = { skills: { pace: 45, technique: 45, power: 45, vision: 45 }, careerStats: { appearances: 0 }, unlocks: { story: true, seen: [] } } as never;
check(pcKeys(null).every((k) => !k.opens), "an older career has every key");
check(pcKeys(base).filter((k) => k.opens).map((k) => k.key).join() === "W A S D,Shift,Space,E", "a new career starts with the mouse; the rest say when they open");
check(pcKeys(base).find((k) => k.key === "Shift")!.opens === "Opens at Pace 65", "…in plain words");

const page = readFileSync(new URL("../../app/star-dev/page.tsx", import.meta.url), "utf8");
check(/<PcMatchLayout career=\{career\}>\s*<Match3DLayer/.test(page), "the career match sits in the layout");
if (fails) { console.log(`${fails} failed`); process.exit(1); }
