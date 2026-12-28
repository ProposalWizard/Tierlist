/**
 * WHAT MY CAREERS CAN DO TO A SAVE. Every line here is one of the game's own save functions (storage.ts,
 * accountBackups.ts): the rules stay where they are, and a test page can hand in made-up careers instead (sample.ts).
 *   - nothing is ever let go before a copy of it is kept
 *   - the account's backups work with star_career_history.sql run or not: no table = this phone's own, as before
 */
import type { CareerState } from "../types";
import {
  WHY_DELETED, backupCareer, careerFromBackup, fetchOnlineSlots, isSignedInScope, keepCareerBackup, listCareerBackups, loadCareerFromCloud, moveUnopenedToBackups, peekSlotCareer, reconcileCareerLoad,
  resolveSaveClash, restoreAccountBackup, restoreCareerBackup, saveCareer, saveCareerToCloud, saveTimes, slotScope, thisDeviceKind, unopenedSave, uploadsWaitForChoice,
  type CareerBackup, type OnlineSlotsAnswer, type RestoreResult, type SaveClash, type SaveTimes,
} from "../storage";
import { fetchAccountBackups, type AccountBackups } from "../accountBackups";
import { allBackupRows, type BackupRow } from "../saveBackups";
import { downloadUnopened, sendReport, wontOpenReport } from "../tellUs";
import type { DeviceKind } from "../saveClash";
import { cutText } from "../cleanText";
import { PACKED_APP } from "@/lib/app/packed";
import { appBackupOn } from "@/lib/app/signInState";

export interface CareersWays {
  signedIn: () => boolean;
  device: () => DeviceKind;
  now: () => number;
  online: () => Promise<OnlineSlotsAnswer>;
  peek: (slot: number) => CareerState | null;
  /** The account's career in this place, read only. */
  onlineCareer: (slot: number) => Promise<CareerState | null>;
  times: (slot: number, c: CareerState) => SaveTimes;
  /** Its uploads wait for a choice between two copies. */
  mustChoose: (slot: number) => boolean;
  /** "Try again". `playing`: the career on screen, newer than what is stored, written here first; null: the stored one goes up as it is. */
  again: (slot: number, playing: CareerState | null) => Promise<void>;
  account: () => Promise<AccountBackups>;
  rows: (slot: number, account: AccountBackups | null, current: CareerState | null) => BackupRow[];
  decode: (id: string) => CareerState | null;
  restore: (id: string, account: AccountBackups | null, current: CareerState | null) => Promise<RestoreResult>;
  /** Before a delete: the copy that Undo brings back. Null: this phone has no room (the game then asks the account, or you). */
  keepFirst: (slot: number, c: CareerState) => string | null;
  /** The two careers (or versions) that want one place; "one": the account has just been asked and there is only one now. */
  clash: (slot: number) => Promise<SaveClash | { one: CareerState | null }>;
  /** Keep one. The other is kept too (an earlier save, or the spare place) before anything is replaced. Null: it could not be, nothing changed. */
  keep: (clash: SaveClash, side: "local" | "cloud", other: "spare" | "backup") => CareerState | null;
  /** Tell the team this one will not open. */
  tellWontOpen: (slot: number, away: boolean) => Promise<boolean>;
  /** Save the file of a career that will not open, for when the team asks for it. */
  fileOf: (slot: number) => boolean;
  /** Move it to earlier saves, so the place is free. */
  moveAside: (slot: number) => boolean;
  report: (words: string) => Promise<boolean>;
}

/** The same copy resolveSaveClash is about to keep, asked for first: if there is no room, nothing is touched. */
export const keepOther = (scope: string, clash: SaveClash, side: "local" | "cloud"): boolean =>
  !!backupCareer(scope, clash.slot, side === "local" ? clash.cloud.career : clash.local.career, side === "local" ? "kept this device's copy" : "kept the online copy");

export function realWays(scope: string): CareersWays {
  const mine = (slot: number) => slotScope(scope, slot);
  const quiet = () => PACKED_APP && !appBackupOn();
  return {
    signedIn: () => isSignedInScope(scope) && !quiet(),
    device: thisDeviceKind,
    now: () => Date.now(),
    online: () => (quiet() ? Promise.resolve<OnlineSlotsAnswer>({ check: "device-only" }) : fetchOnlineSlots()),
    peek: (slot) => peekSlotCareer(scope, slot),
    onlineCareer: (slot) => loadCareerFromCloud(slot).then((o) => o?.career ?? null).catch(() => null),
    times: (slot, c) => saveTimes(scope, slot, c),
    mustChoose: (slot) => uploadsWaitForChoice(mine(slot)),
    again: async (slot, playing) => {
      if (playing) saveCareer(playing, mine(slot));
      const c = playing ?? peekSlotCareer(scope, slot);
      if (c && isSignedInScope(mine(slot)) && !quiet()) await saveCareerToCloud(c, slot, { scope: mine(slot) });
    },
    account: () => fetchAccountBackups(),
    rows: (slot, account, current) => allBackupRows(listCareerBackups(scope), account?.backups ?? [], slot, (b) => careerFromBackup(b as CareerBackup), current),
    decode: (id) => { const b = listCareerBackups(scope).find((x) => x.id === id); return b ? careerFromBackup(b) : null; },
    restore: async (id, account, current) => {
      if (listCareerBackups(scope).some((x) => x.id === id)) return restoreCareerBackup(scope, id, current);
      const a = account?.backups.find((x) => x.id === id);
      return a ? restoreAccountBackup(scope, a, current) : { ok: false, why: "gone" };
    },
    keepFirst: (slot, c) => keepCareerBackup(scope, slot, c, WHY_DELETED)?.id ?? null,
    clash: async (slot) => {
      const r = await reconcileCareerLoad(scope, slot);
      return r.kind === "clash" ? r.clash : { one: r.career };
    },
    keep: (clash, side, other) => {
      const toSpare = other === "spare" && clash.spareSlot !== null;
      if (!toSpare && !keepOther(scope, clash, side)) return null;
      const chosen = resolveSaveClash(scope, clash, side, toSpare ? "spare" : "backup");
      if (isSignedInScope(mine(clash.slot))) void saveCareerToCloud(chosen, clash.slot, { scope: mine(clash.slot) });
      return chosen;
    },
    tellWontOpen: (slot, away) => sendReport(wontOpenReport(away ? null : unopenedSave(scope, slot), slot, away ? "account" : "device")),
    fileOf: (slot) => { const b = unopenedSave(scope, slot); return !!b && downloadUnopened(b); },
    moveAside: (slot) => moveUnopenedToBackups(scope, slot),
    report: (words) => sendReport(words),
  };
}

/** "Send us a problem": the player's words, and enough to find the career. The table takes 500 letters. */
export function problemReport(words: string, name: string, line: string, slot: number): string {
  return cutText(`Road to the Golden Ball, My careers: ${cutText(words.trim(), 340)} (${name}, ${line}, place ${slot})`, 500);
}
