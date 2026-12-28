/**
 * Made-up careers for the My careers test page (/star-careers-dev) and its films. Everything lives in this object: no
 * save is read, written or sent.
 */
import type { CareerState } from "../types";
import { sampleMenuCareer } from "../menu/sampleCareers";
import { fullName } from "./cards";
import type { CareersWays } from "./ways";
import { summariseSave, type SaveClash, type SaveSlotSummary } from "../storage";
import type { OnlineSlot } from "../onlineSlots";
import type { BackupRow } from "../saveBackups";

export type SampleSet = "full" | "two" | "first" | "guest" | "signal" | "broken" | "clash";
export const SAMPLE_SETS: { id: SampleSet; label: string }[] = [
  { id: "full", label: "Three careers" }, { id: "two", label: "Two and an empty place" }, { id: "first", label: "First career" },
  { id: "guest", label: "Not signed in" }, { id: "signal", label: "No signal" }, { id: "broken", label: "One won't open" }, { id: "clash", label: "Two in one place" },
];

const NOW = Date.UTC(2026, 11, 28, 18, 30);
const DAY = 86_400_000;
const back = (c: CareerState, week: number, season = c.season): CareerState => ({ ...c, week, season, fixtures: c.fixtures.map((f) => ({ ...f, played: f.week < week })) });

const played = (c: CareerState, appearances: number, goals: number): CareerState => ({ ...c, careerStats: { ...c.careerStats, appearances, goals } });

export interface SampleCareers {
  saves: () => SaveSlotSummary[];
  ways: CareersWays;
  careers: Map<number, CareerState>;
  remove: (slot: number) => void;
}

export function sampleCareers(set: SampleSet): SampleCareers {
  const legend = back(sampleMenuCareer("legend")!, 12), premier = back(sampleMenuCareer("premier")!, 1), non = played(back(sampleMenuCareer("nonleague")!, 3), 9, 4), champ = played(back(sampleMenuCareer("championship")!, 6), 71, 28);
  const careers = new Map<number, CareerState>();
  careers.set(1, set === "first" || set === "guest" ? non : premier);
  if (set !== "first") { careers.set(2, set === "guest" ? champ : legend); if (set === "full" || set === "signal" || set === "clash") careers.set(3, set === "full" ? non : champ); }
  const copies = new Map<string, { slot: number; at: number; why: string; career: CareerState }>();
  let n = 0;
  const keep = (slot: number, career: CareerState, why: string, at = NOW - n * 1000) => { const id = `s-${++n}`; copies.set(id, { slot, at, why, career }); return id; };
  for (const [slot, c] of Array.from(careers)) { keep(slot, back(c, Math.max(1, c.week - 1)), "", NOW - 5 * DAY); if (c.season > 1) keep(slot, back(c, 30, c.season - 1), "", NOW - 12 * DAY); }
  const signedIn = set !== "guest";
  let signal = set !== "signal";
  const broken = set === "broken" ? 3 : 0;
  let brokenThere = !!broken;
  const online = (): OnlineSlot[] => Array.from(careers).map(([slot, c]) => set === "clash" && slot === 3
    ? { slot, live: true, updatedAt: NOW - DAY, playerName: "Danny Ashworth", club: "Chester", signed: true, season: 1, week: 3, device: "computer" as const }
    : { slot, live: true, updatedAt: NOW, playerName: fullName(c), club: c.player.club, signed: true, season: c.season, week: c.week });
  const rowsOf = (slot: number): BackupRow[] => Array.from(copies).filter(([, b]) => b.slot === slot).sort((a, b) => b[1].at - a[1].at).map(([id, b]) => ({
    id, slot, at: b.at, where: "device", whereWords: "", playerName: fullName(b.career), club: b.career.player.club, season: b.career.season, age: b.career.player.age, stars: null, change: "", why: b.why, readable: true,
  }));
  const wait = <T,>(v: T, ms = 700) => new Promise<T>((ok) => setTimeout(() => ok(v), ms));
  const ways: CareersWays = {
    signedIn: () => signedIn, device: () => (typeof window !== "undefined" && window.innerWidth > 900 ? "computer" : "phone"), now: () => NOW,
    online: async () => (!signedIn ? { check: "device-only" } : signal ? { check: "ok", slots: online() } : { check: "failed" }),
    peek: (slot) => careers.get(slot) ?? null,
    onlineCareer: async (slot) => careers.get(slot) ?? null,
    times: (slot) => ({ device: NOW, online: signedIn ? { state: signal ? "safe" : slot === 1 ? "behind" : "safe", at: NOW } : null }),
    mustChoose: () => false,
    again: async () => { await wait(0, 1100); signal = true; },
    account: async () => ({ on: false, backups: [] }),
    rows: (slot) => rowsOf(slot),
    decode: (id) => copies.get(id)?.career ?? null,
    restore: async (id, _a, current) => {
      const b = copies.get(id); if (!b) return { ok: false, why: "gone" };
      const kept = current ? keep(b.slot, current, "before restoring a backup", NOW) : null;
      careers.set(b.slot, b.career);
      return { ok: true, slot: b.slot, career: b.career, restored: { id, playerName: "", season: 1, ...b }, kept: kept ? { id: kept, playerName: "", season: 1, ...copies.get(kept)! } : null };
    },
    keepFirst: (slot, c) => keep(slot, c, "deleted", NOW),
    clash: async (slot) => {
      const local = careers.get(slot)!;
      return { slot, local: { career: local, savedAt: NOW - 3600_000 }, cloud: { career: set === "clash" ? non : back(local, local.week + 2), savedAt: NOW - DAY, device: "computer" }, spareSlot: null, cloudVersion: null, why: "cloud-overwrote" } as SaveClash;
    },
    keep: (clash, side) => { const c = side === "local" ? clash.local.career : clash.cloud.career; keep(clash.slot, side === "local" ? clash.cloud.career : clash.local.career, "", NOW); careers.set(clash.slot, c); return c; },
    tellWontOpen: () => wait(true), fileOf: () => true, moveAside: () => { brokenThere = false; return true; }, report: () => wait(true),
  };
  return {
    careers, ways, remove: (slot) => { careers.delete(slot); },
    saves: () => [1, 2, 3].map((slot) => {
      const c = careers.get(slot);
      return c ? summariseSave(slot, c) : slot === broken && brokenThere ? { slot, empty: false, wontOpen: true, playerName: "Kai Mendes", season: 3 } : { slot, empty: true };
    }),
  };
}
