/**
 * NEW CAREER WITH EVERY SAVE IN USE (card E3): a copy first, or nothing is touched.
 * Run: npx tsx tests/star/replaceSave.mts
 */
import fs from "node:fs";
import type { CareerState } from "../../lib/star/types";
import { copyBeforeReplace, type CopyWays } from "../../lib/star/menu/replaceSave";

let bad = 0;
const check = (ok: boolean, what: string) => { console.log(`  ${ok ? "ok " : "BAD"} ${what}`); if (!ok) bad++; };
const who = (firstName: string, lastName: string) => ({ player: { firstName, lastName } }) as unknown as CareerState;
const mine = who("Lunch", "Test"), theirs = who("Kai", "Mendes");

async function run(o: { here?: boolean; account?: boolean; online?: string | null; cloud?: CareerState | null }, career: CareerState | null = mine) {
  const kept: string[] = [];
  const w: CopyWays = {
    here: (c) => { if (o.here ?? true) { kept.push(c.player.lastName); return true; } return false; },
    account: async (c) => { if (o.account) { kept.push(`account:${c.player.lastName}`); return true; } return false; },
    onlineName: async () => o.online ?? null,
    onlineCareer: async () => o.cloud ?? null,
  };
  return { ok: await copyBeforeReplace(career, w), kept: kept.join(",") };
}

const a = await run({}); check(a.ok && a.kept === "Test", "a copy is kept on this device");
const b = await run({ here: false }); check(!b.ok && !b.kept, "no room and no account: refused");
const c = await run({ here: false, account: true }); check(c.ok && c.kept === "account:Test", "no room here: the account keeps it");
const d = await run({ online: "Lunch Test" }); check(d.ok && d.kept === "Test", "the same career online: one copy is enough");
const e = await run({ online: "Kai Mendes", cloud: theirs }); check(e.ok && e.kept === "Test,Mendes", "another career online in that slot: both are copied");
const f = await run({ online: "Kai Mendes", cloud: null }); check(!f.ok, "the online one cannot be read: refused");
const g = await run({}, null); check(g.ok && !g.kept, "a save that will not open has nothing to copy here (clearing moves it to Backups)");

// ── the same steps against the game's real save storage: three real saves, the middle one replaced ──
{
  const store = new Map<string, string>();
  let full = false;
  const ls = {
    getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => { store.delete(k); }, key: (i: number) => [...store.keys()][i] ?? null,
    setItem: (k: string, v: string) => { if (full) throw new Error("QuotaExceededError"); store.set(k, String(v)); }, get length() { return store.size; },
  };
  Object.assign(globalThis, { localStorage: ls, fetch: async () => { throw new Error("offline"); } });
  const S = await import("../../lib/star/storage");
  const { copyWays } = await import("../../lib/star/menu/replaceSave");
  const { sampleMenuCareer } = await import("../../lib/star/menu/sampleCareers");
  (["legend", "championship", "nonleague"] as const).forEach((id, i) => S.saveCareer(sampleMenuCareer(id)!, S.slotScope(S.ANON_SCOPE, i + 1)));
  const names = () => S.listSaveSlots(S.ANON_SCOPE).map((x) => (x.empty ? "-" : x.playerName)).join("|");
  const start = names();
  check(start === "Leon Hartley|Kai Mendes|Danny Ashworth", `three saves in use (${start})`);
  const old = S.peekSlotCareer(S.ANON_SCOPE, 2);
  full = true;
  check(!(await copyBeforeReplace(old, copyWays(S.ANON_SCOPE, 2))) && names() === start, "a full device: refused, all three saves still there");
  full = false;
  check(await copyBeforeReplace(old, copyWays(S.ANON_SCOPE, 2)), "room again: the copy is kept");
  S.clearCareer(S.slotScope(S.ANON_SCOPE, 2));
  check(names() === "Leon Hartley|-|Danny Ashworth", `only that save is cleared (${names()})`);
  const back = S.listCareerBackups(S.ANON_SCOPE).filter((x) => x.slot === 2);
  check(back.length === 1 && S.careerFromBackup(back[0])?.player.lastName === "Mendes", "and it opens again from Backups");
}

const page = fs.readFileSync("app/star-dev/page.tsx", "utf8");
const h = page.slice(page.indexOf("const handleReplaceSave"), page.indexOf("const handleTitleLoad"));
check(h.indexOf("copyBeforeReplace") > 0 && h.indexOf("copyBeforeReplace") < h.indexOf("clearCareer(") && /return false;/.test(h), "the game copies before it clears");
check(/onReplaceSlot=\{(cloudLoading \? async \(\) => false : )?handleReplaceSave\}/.test(page), "the menu's Replace button does it (never while a save is still loading)");
if (bad) { console.error(`replaceSave: ${bad} bad`); process.exit(1); }
console.log("replaceSave: ok");
