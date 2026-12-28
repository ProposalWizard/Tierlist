/**
 * A save that is there but will not open (card D7): too old, damaged, or
 * from a newer version. It is never "Empty", never written over, never
 * deleted; it can be moved to Backups, where it stays exactly as it was; and
 * a good online copy still comes back over it, with the bad one kept.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

let store = new Map<string, string>();
let limit = Infinity;
const used = () => Array.from(store).reduce((n, [k, v]) => n + k.length + v.length, 0);
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => {
    const next = used() - (store.has(k) ? k.length + store.get(k)!.length : 0) + k.length + String(v).length;
    if (next > limit) { const e = new Error("full"); e.name = "QuotaExceededError"; throw e; }
    store.set(k, String(v));
  },
  removeItem: (k: string) => { store.delete(k); },
  clear: () => store.clear(),
  key: (i: number) => Array.from(store.keys())[i] ?? null,
  get length() { return store.size; },
};
let cloud: unknown = null;
(globalThis as { fetch?: unknown }).fetch = async () => ({ ok: true, status: 200, json: async () => cloud });

const S = await import("../../lib/star/storage");
const { mergeSaveCards, onlineSlotFromRow, startCareerAllowed } = await import("../../lib/star/onlineSlots");
const { backupRows, backupDownload } = await import("../../lib/star/saveBackups");
const { wontOpenReport } = await import("../../lib/star/tellUs");
const { makeInitialCareer } = await import("../../lib/star/careerFlow");
const { PREMIER_LEAGUE_CLUBS } = await import("../../lib/star/clubs");
const { toSavedForm } = await import("../../lib/star/squadSaveCodec");
import type { StarPlayer } from "../../lib/star/types";

const p = (n: string) => ({ firstName: n, lastName: "Real", age: 18, position: "ST", club: "Arsenal", nationality: "England", startYear: 2026, skinTone: "light", clubBadge: null } as StarPlayer);
const make = (n: string) => makeInitialCareer(p(n), [...PREMIER_LEAGUE_CLUBS]);
const good = JSON.stringify(toSavedForm(make("Leo")));
const KEY = (scope: string) => `star-career-v2::${scope}`;
const BAD: Record<string, string> = {
  "the oldest type": good.replace('"version":2', '"version":1'),
  "a newer version": good.replace('"version":2', '"version":3'),
  "cut short": good.slice(0, Math.floor(good.length / 2)),
  "a hole in it": JSON.stringify({ version: 2, player: { firstName: "Leo", lastName: "Real" }, season: 4 }),
};

let n = 0;
for (const [what, raw] of Object.entries(BAD)) {
  store = new Map(); n++;
  const acc = `acc-${n}`;
  store.set(KEY(S.slotScope(acc, 2)), raw);
  S.saveCareer(make("Sam"), S.slotScope(acc, 1));

  // ── seen for what it is, and nothing moved by looking ──
  const list = S.listSaveSlots(acc);
  check(!list[1].empty && list[1].wontOpen === true, `${what}: the list says it won't open, not Empty`);
  check(list[1].playerName === "Leo Real", `${what}: the player's name is still read (${list[1].playerName})`);
  check(!list[0].wontOpen && list[2].empty, `${what}: a good save and an empty slot read as before`);
  check(store.get(KEY(S.slotScope(acc, 2))) === raw, `${what}: looking changes nothing`);
  const cards = mergeSaveCards(list, null, "device-only");
  check(cards[1].kind === "wont-open" && !startCareerAllowed(cards[1]).ok, `${what}: Start career is not offered`);
  check(wontOpenReport(S.unopenedSave(acc, 2), 2, "device").length <= 500, `${what}: the report fits the feedback box`);

  // ── a good copy online: Open, not a dead end ──
  const withOnline = mergeSaveCards(list, [{ slot: 2, live: true, updatedAt: 1, playerName: "Leo Real" }], "ok");
  check(withOnline[1].kind === "online", `${what}: with a good online copy the card says Open`);

  // ── whatever writes in that slot, the old save is in Backups first, byte for byte ──
  S.saveCareer(make("New"), S.slotScope(acc, 2));
  check(S.loadCareer(S.slotScope(acc, 2))?.player.firstName === "New", `${what}: the new save is there`);
  const kept = S.listCareerBackups(acc).filter((b) => b.slot === 2);
  check(kept.length === 1 && kept[0].why === S.WHY_WONT_OPEN, `${what}: one backup, with the reason`);
  const back = typeof kept[0].career === "string" ? kept[0].career : JSON.stringify(kept[0].career);
  check(back === raw, `${what}: the kept copy is exactly the save that was there`);
  const row = backupRows(S.listCareerBackups(acc), 2, (b) => S.careerFromBackup(b as never), null)[0];
  check(!row.readable && row.playerName === "Leo Real" && backupDownload(kept[0]).text.length > 50, `${what}: listed, not restorable, downloadable`);
  S.saveCareer(make("New"), S.slotScope(acc, 2));
  check(S.listCareerBackups(acc).length === 1, `${what}: kept once, not on every save`);

  // ── deleting it keeps it too ──
  store.set(KEY(S.slotScope(acc, 3)), raw);
  S.listSaveSlots(acc);
  S.clearCareer(S.slotScope(acc, 3));
  check(S.listSaveSlots(acc)[2].empty && S.listCareerBackups(acc).some((b) => b.slot === 3), `${what}: Delete empties the slot and keeps the copy`);
}

// ── signed in, bad copy here, good copy online: the online one opens, the bad one is kept ──
{
  store = new Map();
  store.set(KEY("acc-cloud"), BAD["the oldest type"]);
  cloud = { career: toSavedForm(make("Online")), updatedAt: "2026-12-20T10:00:00Z" };
  const got = await S.reconcileCareerLoad("acc-cloud", 1);
  check(got.kind === "career" && got.career?.player.firstName === "Online", "the good online copy opens");
  check(S.loadCareer("acc-cloud")?.player.firstName === "Online", "…and is the save here now");
  check(S.listCareerBackups("acc-cloud").length === 1, "…with the bad copy kept in Backups");
  cloud = null;
}

// ── the ONLINE copy will not open: nothing here writes over it without a copy kept first ──
{
  store = new Map();
  const old = { ...toSavedForm(make("Far")), version: 1 };
  cloud = { career: { ...old, sync: { id: "r9-x" } }, updatedAt: "2026-12-20T10:00:00Z" };
  const got = await S.reconcileCareerLoad("acc-online", 2);
  check(got.kind === "career" && got.career === null, "nothing to open");
  const kept = S.listCareerBackups("acc-online");
  check(kept.length === 1 && kept[0].slot === 2 && kept[0].playerName === "Far Real" && kept[0].why === S.WHY_WONT_OPEN, "the online copy is in Backups here");
  check(JSON.stringify(kept[0].career) === JSON.stringify(old), "…exactly as it was saved");
  await S.reconcileCareerLoad("acc-online", 2);
  check(S.listCareerBackups("acc-online").length === 1, "…once, not on every load");
  cloud = { career: null, updatedAt: "2026-12-20T10:00:00Z" };
  await S.reconcileCareerLoad("acc-online", 3);
  check(S.listCareerBackups("acc-online").length === 1, "nothing online: nothing kept");
  cloud = null;
}

// ── a full phone: moved, or left exactly where it was; never lost ──
{
  store = new Map();
  const raw = BAD["the oldest type"];
  store.set(KEY("acc-full"), raw);
  limit = used() + 600; // no room for two copies
  check(S.moveUnopenedToBackups("acc-full", 1), "a full phone: it still moves (out first, then in)");
  check(!store.has(KEY("acc-full")) && S.listCareerBackups("acc-full").length === 1, "…and is in Backups");
  store = new Map([[KEY("acc-full2"), raw]]);
  limit = used() + 20; // not even room for the backup's own few words
  check(!S.moveUnopenedToBackups("acc-full2", 1), "no room at all: says no");
  check(store.get(KEY("acc-full2")) === raw, "…and the save is exactly where it was");
  check(!S.saveCareer(make("Over"), "acc-full2"), "…and nothing can save over it");
  check(store.get(KEY("acc-full2")) === raw, "…still there after a try");
  limit = Infinity;
}

// ── the online list: a row this version can't open is said, a deleted one is not ──
check(onlineSlotFromRow({ slot: 2, version: "1", first: "Leo", last: "Real", updated_at: "2026-01-01" })?.wontOpen === true, "an old online save: won't open");
check(!onlineSlotFromRow({ slot: 2, tomb: "true", version: "1", first: "Leo", updated_at: "2026-01-01" })?.wontOpen, "a deleted online slot: just empty");
check(!onlineSlotFromRow({ slot: 2, updated_at: "2026-01-01" })?.wontOpen, "nothing readable at all: just empty");
check(mergeSaveCards([{ slot: 2, empty: true }], [{ slot: 2, live: false, wontOpen: true, updatedAt: 1 }], "ok")[0].kind === "wont-open", "…and its card says so on a device without a copy");

if (problems.length) { console.error("FAIL"); for (const x of problems) console.error("  ✗ " + x); process.exit(1); }
console.log("PASS — a save that won't open is never called empty, never written over and never deleted: it goes to Backups as it was");
