import { gzipText, SAVE_BODY_HEADER } from "./saveBody";
import { fetchAccountCopy, sendToAccount } from "./accountBackups";
import { withStars, isOldStarScale, starLevel } from "./starPoints";
import { INJURIES_ON, isRolledInjury } from "./injurySwitch";
import { migrateReputation } from "./reputation";
import type { CareerState, StarPhase } from "./types";
import { hasClub } from "./calendar";
import type { EuroStanding } from "./euro";
import { makeManager } from "./manager";
import { allPoolManagers } from "./managerPool";
import { assignSquadNumber } from "./recognition";
import { generateSquad, clubNameSeed } from "./squadData";
import { withoutOldStarNames } from "./oldStarNames";
import { catchUpAwards, compactPotmHistory } from "./potm";
import { toSavedForm, fromSavedForm } from "./squadSaveCodec";
import { setActiveFoot } from "./kickFoot";
import { addToHall, accountOfScope } from "./hallOfFame";
import { aerialFromOld } from "./aerial";
import { honoursBefore } from "./rating";
import { skillsBefore } from "./trainingLevels";
import { migrateLife } from "./life/migrate";
import { handOver } from "./passThings";
import {
  type SaveStamp, type SyncRecord, type SyncedVersion, type DeviceKind, type OtherDeviceWarning,
  type LoadWhy, emptySyncRecord, sanitizeSyncRecord, readStamp, progressFingerprint, nextStamp,
  recordAfterSend, recordAfterConfirm, recordAfterTake, decideLoad, deviceKindFromUA, pickSpareSlot,
} from "./saveClash";
import { SLOT_CHECK_HEADER, type OnlineSlot } from "./onlineSlots";
import { TEST_SLOT } from "./testCareerFlag";
import { cleanText } from "./cleanText";
import { appBackupOn } from "@/lib/app/signInState";

const KEY = "star-career-v2";
const OLD_KEY = "star-career-v1";
const PHASE_KEY = "star-career-phase-v1";
const SAVED_AT_KEY = "star-career-saved-at-v1";
/** Per save: where this device stands with the cloud — see lib/star/saveClash.ts. */
const SYNC_KEY = "star-career-sync-v1";
/** Per save: when the online copy was last saved, as far as this device knows. */
const ONLINE_AT_KEY = "star-career-online-at-v1";
/** Per browser: a random id, so an upload can say which device sent it. */
const DEVICE_KEY = "star-device-id-v1";

/**
 * A logged-out player's own slot — distinct from any real account id, so a
 * career played signed-out never collides with one played signed-in.
 */
export const ANON_SCOPE = "anon";

/**
 * How many separate careers one account can keep at once — see
 * listSaveSlots/slotScope below. Capped at three deliberately, not
 * unlimited: enough to genuinely mean something (the save you're playing
 * now, one you're not ready to give up on, and a fresh attempt) without
 * turning Settings into a scrolling list or meaningfully growing per-account
 * storage — each slot is a full CareerState, the same size whichever one
 * it's in.
 */
export const MAX_SAVE_SLOTS = 3;

/**
 * Turns "this account" into "this account's Nth save".
 *
 * Slot 1 is deliberately just `accountScope`, unchanged — the exact key
 * every existing player's one-and-only save has always lived under, and the
 * exact scope every call site already had before save slots existed (see
 * app/star-match-dev/page.tsx's own loadCareer(user.id), for one). That is
 * what makes adding save slots safe rather than a migration: an account
 * that never opens the new saves screen keeps reading and writing the
 * identical localStorage keys it always has, forever, because slot 1 IS
 * those keys, not a copy of them. Only slots 2 and 3 are genuinely new,
 * additive keys that start out empty.
 */
export function slotScope(accountScope: string, slot: number): string {
  return slot === 1 ? accountScope : `${accountScope}#slot${slot}`;
}

/**
 * EVERY key below is scoped by WHICH ACCOUNT this save belongs to (or
 * ANON_SCOPE for a signed-out player) — never a bare, shared key.
 *
 * Before this, `KEY` etc. were flat constants: one save per BROWSER, not per
 * account. That is fine on a device only ever used by one account, and
 * silently catastrophic the moment it isn't. Reported directly: switching to
 * a second account on one device (a phone, to reach an admin feature the
 * usual computer account needed) showed that account's OWN career as
 * whatever the browser had last cached for the FIRST account — and a few
 * seconds later, the debounced cloud-save effect in app/star-dev/page.tsx
 * uploaded that wrong career to the second account's cloud row, because the
 * upload only ever asks "who is logged in right now", never "does this
 * local copy actually belong to them". From there it cascades on its own:
 * the next device to load that now-contaminated account pulls it down
 * (cloud looks newer than local), and merely LOOKING at the other account
 * while troubleshooting repeats the exact same upload in the other
 * direction — which is exactly how both accounts ended up holding the
 * identical career.
 *
 * Scoping every key by account makes the browser cache for account A and
 * the cache for account B two entirely separate slots, on the same device —
 * switching which account is signed in can no longer leak one into the
 * other, because there is nothing shared left to leak through.
 */
function scoped(base: string, scope: string): string {
  return `${base}::${scope}`;
}

/**
 * Copies a career (plus its saved-at/phase, if present) from one set of keys
 * to `scope`'s own — but only if `scope` doesn't already have a save of its
 * own, and only once: the source keys are deleted immediately afterward, so
 * a second scope reading later finds nothing left to also inherit. Shared by
 * claimLegacySave (a pre-scoping flat save) and claimAnonSave (a save made
 * signed out, before the account reading it now ever played on this device)
 * — same shape, different source keys.
 */
function claimSave(scope: string, fromCareerKey: string, fromSavedAtKey: string, fromPhaseKey: string): void {
  try {
    if (localStorage.getItem(scoped(KEY, scope)) !== null) return; // already has its own
    const career = localStorage.getItem(fromCareerKey);
    if (career === null) return;
    localStorage.setItem(scoped(KEY, scope), career);
    const savedAt = localStorage.getItem(fromSavedAtKey);
    if (savedAt !== null) localStorage.setItem(scoped(SAVED_AT_KEY, scope), savedAt);
    const phase = localStorage.getItem(fromPhaseKey);
    if (phase !== null) localStorage.setItem(scoped(PHASE_KEY, scope), phase);
    localStorage.removeItem(fromCareerKey);
    localStorage.removeItem(fromSavedAtKey);
    localStorage.removeItem(fromPhaseKey);
  } catch { /* ignore */ }
}

/**
 * A save made before this fix shipped sits under the old flat key, with no
 * account attached to it at all. The first scope (real account, or
 * ANON_SCOPE) to ask for its data claims that flat save as its own — so
 * rather than a second account on the same device inheriting the first
 * account's pre-fix history the same way this whole bug started. Whoever is
 * actually sitting at the device when it first updates is, in practice,
 * almost always its one real owner.
 */
function claimLegacySave(scope: string): void {
  claimSave(scope, KEY, SAVED_AT_KEY, PHASE_KEY);
}

/**
 * A career played signed out, on a device that goes on to sign in for the
 * first time — claimed into that account rather than left behind under
 * ANON_SCOPE, a scope real play will never read again now that a career
 * requires an account (see app/star-dev/page.tsx's sign-in gate). Without
 * this, anyone who played during the window between that scoping fix
 * shipping and sign-in becoming required would have found their progress
 * gone the moment they were asked to sign in.
 */
function claimAnonSave(scope: string): void {
  if (scope === ANON_SCOPE || guestSavesMovedElsewhere) return;
  claimSave(scope, scoped(KEY, ANON_SCOPE), scoped(SAVED_AT_KEY, ANON_SCOPE), scoped(PHASE_KEY, ANON_SCOPE));
}

/**
 * The game moves a guest's careers in itself (lib/guest/bringIn.ts): all of them, and only into a slot that is empty
 * online too. It says so before it first reads the account's saves, so the older one-save claim above cannot get in first.
 */
let guestSavesMovedElsewhere = false;
export function guestSavesAreMovedByTheGame(yes = true): void { guestSavesMovedElsewhere = yes; }

/** Does this browser hold careers of somebody's account (not a guest's)? Read only. */
export function accountSavesHere(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(`${KEY}::`) && accountOfScope(k.slice(KEY.length + 2)) !== ANON_SCOPE) return true;
    }
  } catch { /* storage blocked: none */ }
  return false;
}

/**
 * The phases a refresh must land you back in.
 *
 * The career itself has always been saved, but the phase was React state only,
 * so reloading always dropped you on the dashboard. For most screens that is
 * fine — you can navigate back. For these three it was a soft-lock: the season
 * was over, the dashboard had no fixture left to play and no way to reach the
 * Ballon d'Or, and the career could never advance again.
 *
 * Deliberately NOT resumable: `match` (the match state is not saved, so it would
 * resume an empty game), `post-match` and `training` (their results live in
 * component state), and every browsing screen (just navigate).
 *
 * `season-transfer` earns its place because its offers are seeded off the season
 * and the player's fame, neither of which moves while the window is open — so
 * they can be regenerated on load and are the same offers. A retired career is
 * handled separately, by the flag on the career itself.
 */
const RESUMABLE: StarPhase[] = [
  "ballon-dor", "contract-renewal", "dilemma", "retirement", "final-season", "season-transfer",
  // The season end (Leo, 22 Oct 2026): a refresh on "Your season" or on the
  // awards night lands back on it. The awards screen's Continue is the only
  // way on to a forced contract renewal, so skipping it skipped the renewal.
  "season-reel", "season-awards",
  // Relegated out of the Championship: the club you were at has dropped into
  // a pool with no fixtures and no table, so a new one has to be chosen
  // before the season can roll over at all — `advanceSeason` needs to know
  // which real division to build next season in. That makes this the one
  // transfer screen with no "stay put" button, and refreshing on it dropped
  // you on a dashboard with every fixture played and no way forward: the
  // exact soft-lock this list exists for. Its offers are regenerable on the
  // same terms `season-transfer`'s are — seeded off the season and your
  // fame, neither of which moves while the screen is open.
  "relegation-move",
  // LEGACY. The one-penalty opening, whose screen is deleted. Kept resumable
  // purely so a save still carrying it is picked up by the resume path and
  // moved to "trial-stages" rather than falling through to a dashboard it has
  // no club for. Nothing writes this phase any more.
  "trial",
  // The multi-stage trial. Every stage's result is written to the career the
  // instant it is decided, so resuming costs nothing — and the trial itself
  // quietly gets harder each time it is re-opened rather than being blocked.
  "trial-stages",
  // Life with no club. Resumable for the same reason as everything else in
  // this list: it is a screen you cannot navigate back to from the ordinary
  // dashboard, because the ordinary dashboard is about a club you do not have.
  "free-agent",
  // The clubs that came in. Regenerable from the trial's own seed and score,
  // so a reload shows the same clubs rather than re-rolling them — which
  // would be the single most farmable screen in the game otherwise.
  "scout-offers",
];

export interface SavedPhase {
  phase: StarPhase;
  offerReason?: "form" | "star" | "league";
  /**
   * Whether the Ballon d'Or was won at the ceremony this phase follows.
   *
   * It is decided at the ceremony and not credited until the season rolls over,
   * and BOTH screens in between — retirement and the transfer window — are
   * resumable. It lived in React state, so refreshing on either of them lost the
   * win: you would watch yourself collect it and then find it had never
   * happened.
   */
  wonBallonDor?: boolean;
}

/**
 * `scope` is the current account's user id, or ANON_SCOPE for a signed-out
 * player — see the note above `scoped()` for why this can no longer be
 * optional. Every call site knows which account (if any) it's acting for.
 */
export function saveStarPhase(phase: StarPhase, scope: string, offerReason?: "form" | "star" | "league", wonBallonDor?: boolean) {
  try {
    const key = scoped(PHASE_KEY, scope);
    if (!RESUMABLE.includes(phase)) { localStorage.removeItem(key); return; }
    localStorage.setItem(key, JSON.stringify({ phase, offerReason, wonBallonDor }));
  } catch {}
}

export function loadStarPhase(scope: string): SavedPhase | null {
  try {
    const raw = localStorage.getItem(scoped(PHASE_KEY, scope));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedPhase;
    return RESUMABLE.includes(parsed.phase) ? parsed : null;
  } catch {
    return null;
  }
}

// ── When the device will not take the save ──────────────────────────────────

/**
 * Why the last attempt to write the save on THIS device failed, or null if
 * the last attempt worked.
 *
 * This used to be swallowed outright: a full browser store (a save is well
 * over a megabyte, and the browser allows about five) threw, `saveCareer`
 * caught it and said nothing, and the player carried on believing the game
 * was saving when on this device it had stopped. A signed-in player still
 * had the cloud copy; a signed-out one (the dev sandbox) had nothing.
 *
 * `quota` is the browser saying it is full; `other` is anything else
 * (storage blocked by the browser, a private window, …). `signedIn` is
 * whether this save also goes to the cloud — which changes what the player
 * should be told. `id` only moves when saving goes from working to failing,
 * so a message the player has dismissed stays dismissed until saving has
 * recovered and then failed again.
 */
export interface SaveFailure {
  id: number;
  /** "slot-taken": the server would not let this upload replace another
   *  device's career in the slot (lib/star/onlineSlots.ts). The save on
   *  THIS device worked; only the online copy was kept as it was. */
  reason: "quota" | "other" | "slot-taken" | "cloud";
  signedIn: boolean;
  /** This device is not saving AND the last upload failed: there is no safe
   *  copy of what is being played now, so the warning is the strong one. */
  onlineToo?: boolean;
  message: string;
}

/** The last upload of a signed-in save failed and none has worked since. */
let uploadsFailing = false;

let saveFailure: SaveFailure | null = null;
let failureCount = 0;
const saveListeners = new Set<(f: SaveFailure | null) => void>();

/** The current failure, if saving on this device is failing right now. */
export function getSaveFailure(): SaveFailure | null {
  return saveFailure;
}

/** Hear about saving starting or stopping to fail. Returns the unsubscribe. */
export function onSaveFailureChange(fn: (f: SaveFailure | null) => void): () => void {
  saveListeners.add(fn);
  return () => { saveListeners.delete(fn); };
}

function setSaveFailure(next: SaveFailure | null) {
  saveFailure = next;
  saveListeners.forEach((fn) => { try { fn(next); } catch { /* a listener never breaks saving */ } });
}

/** The browser's "storage full" error — it has had several spellings over the years. */
function isQuotaError(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const err = e as { name?: string; code?: number };
  return err.name === "QuotaExceededError"
    || err.name === "NS_ERROR_DOM_QUOTA_REACHED"
    || err.code === 22 || err.code === 1014;
}

/** A signed-out save's scope is ANON_SCOPE, or one of its slots. */
export function isSignedInScope(scope: string): boolean {
  // The phone app keeps its careers under the signed-out scope for good, so it always
  // opens them; signed in there (lib/app/signInState.ts), they go online too.
  return appBackupOn() || scope !== ANON_SCOPE && !scope.startsWith(`${ANON_SCOPE}#`);
}

/**
 * Writes the save on this device. Returns false when it could not — and,
 * unlike before, says so: see SaveFailure and careers/SaveMessages.tsx. The saved-at
 * stamp is only moved on success, so a failed write can never make an old
 * local copy look newer than the cloud.
 */
export function saveCareer(state: CareerState, scope: string): boolean {
  // The foot the trial and training draw you kicking with (v0.25 item 11).
  // The New UI's page sets it too; the Old UI only ever reaches it here.
  setActiveFoot(state.player?.preferredFoot);
  try {
    // A save in this slot that would not open is never written over: it goes
    // to Backups first (card D7). Not possible = not saved, and said so.
    if (!keepUnopenedFirst(scope)) throw new Error("the save here will not open and could not be kept first");
    // The star rating is banked on every save, so it can never drop and a
    // save from before Star Points picks its ledger up here (starPoints.ts).
    // The other clubs' squads go in thin — see lib/star/squadSaveCodec.ts.
    localStorage.setItem(scoped(KEY, scope), JSON.stringify(toSavedForm(withStars(state))));
    localStorage.setItem(scoped(SAVED_AT_KEY, scope), String(Date.now()));
    // A refused upload is not cured by saving on this device: it stays up
    // until an upload of that slot is accepted (saveCareerToCloud).
    if (saveFailure && saveFailure.reason !== "slot-taken" && saveFailure.reason !== "cloud") setSaveFailure(null);
    // A retired career goes in the Hall of Fame the first time it is saved
    // retired (hallOfFame.ts). Both UIs save through here, so both feed it,
    // and a career retired before the Hall existed goes in when next opened.
    if (state.retired) { try { addToHall(accountOfScope(scope), state); } catch { /* never block a save */ } }
    return true;
  } catch (e) {
    const reason = isQuotaError(e) ? "quota" : "other";
    const signedIn = isSignedInScope(scope);
    if (!saveFailure) failureCount += 1;
    setSaveFailure({
      id: failureCount,
      reason,
      signedIn,
      ...(signedIn && uploadsFailing ? { onlineToo: true } : {}),
      message: signedIn
        ? "Couldn't save on this device — your cloud save is still safe."
        : reason === "quota"
          ? "Couldn't save on this device — it's out of space. Free up some space or your progress won't be kept."
          : "Couldn't save on this device — this browser is blocking storage, so your progress won't be kept.",
    });
    return false;
  }
}

/**
 * When the local save last changed — the other half of the comparison that
 * decides whether a cloud save is actually newer. See loadCareerFromCloud.
 *
 * A save with no recorded timestamp predates this existing at all, which
 * means it is simply whatever the player was just looking at — the most
 * current thing there is, as far as this device knows. Defaulting that to
 * "now" rather than "the beginning of time" matters: the alternative is a
 * save that has never been timestamped losing to ANY cloud row, however old,
 * the very first time this runs — the exact bug this exists to fix.
 */
export function loadCareerSavedAt(scope: string): number {
  try {
    const raw = localStorage.getItem(scoped(SAVED_AT_KEY, scope));
    return raw ? Number(raw) : Date.now();
  } catch {
    return Date.now();
  }
}

/**
 * The read half of loadCareer, without the legacy/anon claiming — for
 * listSaveSlots, which needs to peek at slots 2 and 3 without ever
 * mistakenly claiming a stray pre-slots or signed-out save into one of
 * them. Slot 1 IS the scope claimLegacySave/claimAnonSave have always
 * targeted (see slotScope), so loadCareer below runs both for slot 1 and
 * for no other (claimOldSaves).
 */
function loadCareerRaw(scope: string): CareerState | null {
  const c = openRaw(readRaw(scope));
  if (!c) safeToWrite.delete(scope);
  return c;
}

function readRaw(scope: string): string | null {
  try { return localStorage.getItem(scoped(KEY, scope)); } catch { return null; }
}

function openRaw(raw: string | null): CareerState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as CareerState;
    if (parsed.version !== 2) return null;
    return backfill(fromSavedForm(parsed));
  } catch {
    return null;
  }
}

// ── A save that is there but will not open (card D7, 24 Dec 2026) ───────────
//
// Too old, damaged, or from a newer version of the game. It used to read as
// "Empty" with a Start career button, so a player could wipe a real career
// without knowing. It is never empty and never written over: the Saves list
// says it will not open, and anything about to write in its slot moves it to
// Backups first.

/** The `why` written on a save that would not open, when it goes to Backups. */
export const WHY_WONT_OPEN = "would not open";

export interface UnopenedSave {
  slot: number;
  /** Read out of the damaged save where it can be, "" where it cannot. */
  playerName: string;
  season: number;
  version: number | null;
  /** How much is stored, in characters. */
  size: number;
  raw: string;
}

/** The save in this slot, if there is one and it will not open. Null: the slot is empty or fine. */
export function unopenedSave(accountScope: string, slot: number): UnopenedSave | null {
  const raw = readRaw(slotScope(accountScope, slot));
  if (!raw || raw.length < 3 || raw === "null" || openRaw(raw)) return null;
  const out: UnopenedSave = { slot, playerName: "", season: 0, version: null, size: raw.length, raw };
  try {
    const c = JSON.parse(raw) as { version?: unknown; season?: unknown; player?: { firstName?: unknown; lastName?: unknown } };
    if (typeof c?.version === "number") out.version = c.version;
    if (typeof c?.season === "number") out.season = c.season;
    out.playerName = [c?.player?.firstName, c?.player?.lastName].filter((x) => typeof x === "string" && x).join(" ");
  } catch {
    // Not even whole JSON (a write cut short): the name is still near the front.
    const pick = (k: string) => new RegExp(`"${k}":"([^"\\\\]{1,40})"`).exec(raw)?.[1] ?? "";
    out.playerName = `${pick("firstName")} ${pick("lastName")}`.trim();
  }
  return out;
}

/** Slots already known to be empty or to hold a save that opens, so the check above runs once per slot, not once per save. */
const safeToWrite = new Set<string>();

function keepUnopenedFirst(scope: string): boolean {
  if (safeToWrite.has(scope)) return true;
  const account = accountOfScope(scope);
  const at = scope.indexOf("#slot");
  const slot = at < 0 ? 1 : Number(scope.slice(at + 5)) || 1;
  const broken = unopenedSave(account, slot);
  if (broken && !moveUnopenedToBackups(account, slot)) return false;
  safeToWrite.add(scope);
  return true;
}

/**
 * Move a save that will not open out of its slot and into that slot's
 * Backups (where it can still be downloaded, and restored by a version of the
 * game that can read it). True when the slot is free now. False: this device
 * would not store it, and the save is exactly where it was.
 */
export function moveUnopenedToBackups(accountScope: string, slot: number, now = Date.now()): boolean {
  const b = unopenedSave(accountScope, slot);
  if (!b) return true;
  const key = scoped(KEY, slotScope(accountScope, slot));
  let form: unknown = b.raw;
  try { form = JSON.parse(b.raw); } catch { /* cut short: kept as the text it is */ }
  const entry: CareerBackup = {
    id: `b-${now.toString(36)}-${randomId()}`, at: now, slot, why: WHY_WONT_OPEN,
    playerName: b.playerName, season: b.season, career: form,
  };
  const put = () => writeBackups(accountScope, [...listCareerBackups(accountScope), entry], now);
  try {
    if (put()) { localStorage.removeItem(key); return true; }
    // No room for two copies at once: take it out of the slot first, and put
    // it straight back if Backups still will not have it.
    localStorage.removeItem(key);
    if (put()) return true;
    localStorage.setItem(key, b.raw);
  } catch { /* storage blocked: nothing moved */ }
  return false;
}

/**
 * The ONLINE copy of this slot will not open. The game plays on without it, and
 * its next upload takes that place, so a copy is kept in Backups here first.
 * The same one is kept once. False: this device would not store it.
 */
export function keepUnopenedOnline(accountScope: string, slot: number, saved: unknown, now = Date.now()): boolean {
  const text = JSON.stringify(saved);
  const have = listCareerBackups(accountScope);
  if (have.some((b) => b.slot === slot && b.why === WHY_WONT_OPEN && JSON.stringify(b.career) === text)) return true;
  const c = saved as { season?: unknown; player?: { firstName?: unknown; lastName?: unknown } };
  return writeBackups(accountScope, [...have, {
    id: `b-${now.toString(36)}-${randomId()}`, at: now, slot, why: WHY_WONT_OPEN,
    playerName: [c.player?.firstName, c.player?.lastName].filter((x) => typeof x === "string" && x).join(" "),
    season: typeof c.season === "number" ? c.season : 0, career: saved,
  }], now);
}

export function loadCareer(scope: string): CareerState | null {
  claimOldSaves(scope);
  return loadCareerRaw(scope);
}

/**
 * Only Save 1 may ever pick up a save from before accounts, or one played
 * signed out. Saves 2 and 3 and the admins' test career used to do it too:
 * signed out, opening an empty Save 2 MOVED Save 1's career into it, and
 * opening the test career turned Save 1 into the test career (cards D6 and
 * D11, 24 Dec 2026).
 */
function claimOldSaves(scope: string): void {
  if (!isFirstSlot(scope)) return;
  claimLegacySave(scope);
  claimAnonSave(scope);
}

/** Save 1's scope IS the account's own scope (slotScope); every other slot carries "#slotN". */
function isFirstSlot(scope: string): boolean {
  return !scope.includes("#slot");
}

/**
 * Fill in anything a career saved by an older version has never heard of.
 *
 * Almost every field added since is optional and reads sensibly when absent —
 * but two do not. A career with no `manager` can never have one, because a
 * manager is only ever replaced by SACKING the previous one; and a career with
 * no `squadNumber` is only ever given one on signing for somebody. Both would
 * stay invisible for the rest of that save.
 *
 * Everything else is left alone deliberately: cups and European qualification
 * fill themselves in at the next season rollover, which is when they would
 * naturally arrive anyway.
 */
function backfill(c: CareerState): CareerState {
  const out = withoutOldStarNames(c);
  if (!out.manager) out.manager = makeManager(out, out.player.club, out.season);
  // A manager saved before reputation existed has no free-agent standing on
  // file — treated as an unremarkable, average appointment rather than left
  // `undefined` (which `reputationTier`/`sackCheck` both guard against
  // anyway, but a real number here is honest and avoids relying on that).
  else if (out.manager.reputation === undefined) out.manager = { ...out.manager, reputation: 50 };
  if (out.squadNumber === undefined) out.squadNumber = assignSquadNumber(out, out.player.club);
  if (out.clubAppearances === undefined) out.clubAppearances = out.careerStats.appearances;
  // A career saved before energy existed has no meter to have run down —
  // treated the same as a fresh one, full, rather than 0 (which `energy -=`
  // would otherwise silently corrupt into NaN from here on).
  if (out.energy === undefined) out.energy = 100;
  if (out.injury === undefined) out.injury = null;
  // Injuries are switched off (careerFlow.ts INJURIES_ON): a save carrying
  // one is healed on load. A suspension is kept.
  if (!INJURIES_ON && isRolledInjury(out.injury)) out.injury = null;
  // A career saved before attribute decay existed has no record of when
  // anything was last trained — treated as "just now" (this week), not
  // "never", so it gets the same fresh grace period a brand-new career
  // does rather than reading every skill as already overdue the moment
  // decaySkills first runs against it.
  // Aerial & Acrobatics came in on 21 Oct 2026: a save from before it starts
  // where its own Power and Technique put it (aerial.ts aerialFromOld), and
  // counts as trained this week, like the rest on a first load.
  if (out.skills && (typeof out.skills.aerial !== "number" || !Number.isFinite(out.skills.aerial))) {
    out.skills = { ...out.skills, aerial: aerialFromOld(out.skills) };
    if (out.lastTrainedWeek && out.lastTrainedWeek.aerial === undefined) out.lastTrainedWeek = { ...out.lastTrainedWeek, aerial: out.week };
  }
  // Training got three times as long and honours count for less since 25 Dec
  // 2026 (trainingLevels.ts, rating.ts): a career from before then keeps what
  // it had from both, so no skill and no rating drops overnight.
  if (!out.skillKeep || typeof out.skillKeep !== "object") out.skillKeep = skillsBefore(out);
  if (typeof out.honourKeep !== "number" || !Number.isFinite(out.honourKeep)) out.honourKeep = honoursBefore(out);
  if (!out.lastTrainedWeek) {
    out.lastTrainedWeek = { pace: out.week, power: out.week, technique: out.week, vision: out.week, freeKick: out.week, aerial: out.week };
  }
  // A career saved before reputation existed has no world/club/government/
  // shareholder standing on file — backfilled at the same neutral starting
  // point a brand-new career opens with (see makeInitialCareer), not left
  // `undefined` (which every `reputation.*` read would otherwise crash on).
  // Reputation became ONE number on 21 Sep 2026. An old four-bar object
  // becomes the average of the four (agreed directly); a missing one starts
  // where a new career does.
  out.reputation = migrateReputation(out.reputation);
  // Fame was rebuilt as a capped 0-100 the same day. Old saves could have
  // run it into the hundreds; anything above 100 becomes 100.
  if (typeof out.fame !== "number" || !Number.isFinite(out.fame)) out.fame = 0;
  out.fame = Math.max(0, Math.min(100, out.fame));
  // A career saved before the real-manager pool existed has no record of who
  // it's already "used" — the current manager (if any) predates the pool
  // too and was never drawn from it, so the full roster is honestly correct
  // here, not a guess.
  if (!out.availableManagers) out.availableManagers = allPoolManagers();
  // A career saved before KIB Cans came back has no shelf of them to have
  // been buying — zero, not the two-basic starter grant a brand new career
  // gets, since this career is well past its trial.
  if (!out.kibCans) out.kibCans = { basic: 0, premium: 0, elite: 0 };
  // The first run-up build saved the penalty style as `runupStyle`, before
  // penalties and free kicks became two separate sets (runupStyles.ts).
  if (out.penaltyRunup === undefined && out.runupStyle !== undefined) out.penaltyRunup = out.runupStyle;
  delete out.runupStyle;
  // A career saved before the Store came to the career (28 Sep 2026) has no
  // Coins — zero, the same as a new career.
  if (typeof out.coins !== "number" || !Number.isFinite(out.coins)) out.coins = 0;
  // A career saved before KIB Stat Cans existed has none on the shelf and
  // no boost running — both fields simply didn't exist to have a value.
  // ── …and the squad, which is the third of exactly the same kind ──
  //
  // A squad is only ever created when a career is created or when you sign for
  // somebody, so a career saved before squads existed had none and could never
  // get one. `LeagueScreen` reads `career.squad ?? []`, so the Squad tab showed
  // one row — you — for the rest of that save, while a career started a week
  // later had a full dressing room. Reported as exactly that: "it just says me
  // on there."
  if (!out.squad?.length) out.squad = generateSquad(clubNameSeed(out.player.club));

  // A euroState saved before the league phase became a real, matchday-by-
  // matchday table (`simulateEuroMatchday`, euro.ts) has no `liveTable` or
  // `matchdaysPlayed` at all — reading either would crash outright rather
  // than just show an empty table. Rebuilt from what the save DOES have:
  // your own matchdays already played, credited for real, exactly as
  // `simulateEuroMatchday` would have left them. The background thirty-five
  // are NOT retroactively simulated for matchdays already gone — the whole
  // point of this fix is never fabricating a game that hasn't happened —
  // they simply start accumulating from here, same as any club would.
  if (out.euroState && (out.euroState as { liveTable?: unknown }).liveTable === undefined) {
    const state = out.euroState;
    const liveTable: EuroStanding[] = state.clubs.map((c) => ({
      name: c.name, played: 0, won: 0, drawn: 0, lost: 0,
      goalsFor: 0, goalsAgainst: 0, points: 0, isYou: c.name === out.player.club,
    }));
    const byName = new Map(liveTable.map((r) => [r.name, r]));
    const credit = (name: string, gf: number, ga: number) => {
      const r = byName.get(name);
      if (!r) return;
      r.played += 1; r.goalsFor += gf; r.goalsAgainst += ga;
      if (gf > ga) { r.won += 1; r.points += 3; }
      else if (gf === ga) { r.drawn += 1; r.points += 1; }
      else r.lost += 1;
    };
    let matchdaysPlayed = 0;
    for (const m of state.leaguePhase) {
      if (m.us === undefined || m.them === undefined) continue;
      credit(out.player.club, m.us, m.them);
      credit(m.opponent, m.them, m.us);
      matchdaysPlayed += 1;
    }
    out.euroState = { ...state, liveTable, matchdaysPlayed };
  }

  // ── …and the months that were played before anybody was counting ──
  //
  // Player of the Month reads results that were always being kept, so a career
  // that was mid-season when the award arrived has everything it needs to be
  // judged — it was simply never asked. Same for a career saved when a "month"
  // was four weeks rather than a month. Both are silent: the tab just says
  // nothing has been awarded, in February.
  const caught = catchUpAwards(out);
  if (caught.length) {
    out.potm = [...(out.potm ?? []), ...caught];
    // Winning one is an honour, and an honour credited late is still an honour.
    const won = caught.filter(a => a.isYou).map(a => ({
      season: a.season,
      kind: "Player of the Month",
      detail: `${a.monthName} — ${a.goals} goals, ${a.assists} assists`,
    }));
    if (won.length) out.awards = [...(out.awards ?? []), ...won];
  }
  // A save from before Player of the Month history was trimmed at each
  // rollover gets the same trim now (see compactPotmHistory): last season
  // and this one whole, older seasons only the months you won.
  out.potm = compactPotmHistory(out.potm, out.season - 1);
  // The living world (lib/star/life): a save with a life block gets it put back
  // in shape; a save without one is left alone (it starts one at its first event).
  if (out.life !== undefined) out.life = migrateLife(out.life);
  // A save from before Star Points gets its ledger and star rating here, and
  // one from the 1.0-10.0 days is moved onto 1-100 (starPoints.ts bestOf).
  const done = out.stars === undefined || isOldStarScale(out) ? withStars(out) : out;
  // A Star Pass card claimed when it was only a picture gets its real thing (passThings.ts, 25 Dec 2026).
  return handOver(done);
}

export function clearCareer(scope: string) {
  // A save that will not open is moved to Backups, never deleted outright.
  if (!keepUnopenedFirst(scope)) return;
  dropUploads(scope);
  try {
    localStorage.removeItem(scoped(KEY, scope));
    localStorage.removeItem(scoped(SAVED_AT_KEY, scope));
    localStorage.removeItem(scoped(PHASE_KEY, scope));
    localStorage.removeItem(scoped(SYNC_KEY, scope));
    localStorage.removeItem(scoped(ONLINE_AT_KEY, scope));
    // Pre-fix saves under the flat keys, and a stray v1 record — neither is
    // scoped to begin with, so there's nothing to pick a scope for; clearing
    // them here just means a reset also cleans up anything left over from
    // before this fix shipped. Only for Save 1, the one slot such a save can
    // belong to: deleting Save 2 must never take it.
    if (!isFirstSlot(scope)) return;
    localStorage.removeItem(KEY);
    localStorage.removeItem(OLD_KEY);
    localStorage.removeItem(PHASE_KEY);
    localStorage.removeItem(SAVED_AT_KEY);
  } catch {}
}

/**
 * This save is gone from this device: an upload of it still waiting for signal
 * must not put it back online, and "two versions" or "refused" was about the
 * career just deleted, not the next one started here.
 */
function dropUploads(scope: string): void {
  cancelRetry(scope);
  uploadGen.set(scope, (uploadGen.get(scope) ?? 0) + 1);
  heldScopes.delete(scope);
  if (staleSave && slotScope(accountOfScope(scope), staleSave.slot) === scope) setStaleSave(null);
  refusedUntil.delete(scope);
  waitingSince.delete(scope);
}

// ── Multiple saves ───────────────────────────────────────────────────────────

/**
 * A summary of one save slot for the switcher in Settings — not the whole
 * CareerState; nobody needs a division's worth of squads just to draw three
 * cards. Local-only and synchronous, which is right for a fast list that
 * simply redraws on every render.
 *
 * This can under-report a slot THIS device has never opened yet — see the
 * account-scoping note above `scoped()` for why local and cloud are never
 * assumed to agree — but actually switching to a slot (loadCareerIntoState,
 * app/star-dev/page.tsx) always reconciles against the cloud properly first,
 * the same way loading slot 1 always has. An "Empty" card here is a day-one
 * hint, never a claim that nothing exists anywhere for that slot.
 *
 * Since 28 Nov 2026 the careers page also asks the server (fetchOnlineSlots)
 * and merges the two (lib/star/onlineSlots.ts mergeSaveCards), so a slot
 * made on another device shows as "On another device · Open", not "Empty".
 */
export interface SaveSlotSummary {
  slot: number;
  empty: boolean;
  /** Something is saved here, but this version of the game cannot open it:
   *  never "empty", never offered as a place to start (see unopenedSave). */
  wontOpen?: boolean;
  club?: string;
  playerName?: string;
  season?: number;
  starRating?: number;
  retired?: boolean;
  /**
   * Whether anybody has signed this save yet — see `hasClub` (calendar.ts).
   *
   * A career now genuinely exists before it has a club: the trial runs on a
   * real, saved CareerState with no league and no fixtures. That save is NOT
   * empty — overwriting it loses the trial — but `club` is legitimately
   * blank, so a summary that only reported a name and a club would render a
   * dangling separator and invite the player to start over on top of the
   * career they are in the middle of.
   */
  signed?: boolean;
}

export function listSaveSlots(accountScope: string): SaveSlotSummary[] {
  const out: SaveSlotSummary[] = [];
  for (let slot = 1; slot <= MAX_SAVE_SLOTS; slot++) {
    const scope = slotScope(accountScope, slot);
    // Slot 1 still gets the legacy/anon claim exactly as loadCareer always
    // has; slots 2+ never had anything to claim — see loadCareerRaw's note.
    const career = slot === 1 ? loadCareer(scope) : loadCareerRaw(scope);
    if (career) { out.push(summariseSave(slot, career)); continue; }
    const broken = unopenedSave(accountScope, slot);
    out.push(broken
      ? { slot, empty: false, wontOpen: true, playerName: broken.playerName || undefined, season: broken.season || undefined }
      : { slot, empty: true });
  }
  return out;
}

/** One slot's career, read only: nothing claimed, moved or written. */
export function peekSlotCareer(accountScope: string, slot: number): CareerState | null {
  return loadCareerRaw(slotScope(accountScope, slot));
}

/**
 * Every retired career in this account's save slots, put in the Hall of Fame
 * (hallOfFame.ts) if it is not there yet. A career that retired before the
 * Hall existed sits in a slot, not the Hall: this is how it gets in. Read
 * only for the slots. Returns how many went in.
 */
export function collectRetiredIntoHall(accountScope: string): number {
  let added = 0;
  for (let slot = 1; slot <= MAX_SAVE_SLOTS; slot++) {
    const career = loadCareerRaw(slotScope(accountScope, slot));
    if (career?.retired && addToHall(accountScope, career).added) added++;
  }
  return added;
}

/** One save's card line — shared by the Saves list and "Move my saves". */
export function summariseSave(slot: number, career: CareerState): SaveSlotSummary {
  const signed = hasClub(career);
  return {
    slot,
    empty: false,
    signed,
    // Blank for a trial rather than "" — the panel says what is happening
    // instead of printing an empty club name.
    club: signed ? career.player.club : undefined,
    playerName: `${career.player.firstName} ${career.player.lastName}`,
    season: career.season,
    // The star rating players see is the career one (starPoints.ts).
    starRating: starLevel(career),
    retired: !!career.retired,
  };
}

// ── Moving saves to another browser (lib/star/saveTransfer.ts) ───────────────
//
// An iPhone Home Screen app has its own storage, apart from Safari's. A save
// made in Safari is still there, but the app cannot see it. "Move my saves"
// packs every slot into one code here and unpacks it on the other side.

/** One slot exactly as this device stores it (the thin saved form). */
export interface StoredSlot {
  slot: number;
  /** The saved form, parsed but otherwise untouched. */
  career: unknown;
  phase?: SavedPhase;
}

/**
 * Every occupied slot of `accountScope`, as stored. Slot 1 claims a legacy
 * or signed-out save first, exactly as the Saves list does, so what is
 * copied is what the player sees.
 */
export function readStoredSlots(accountScope: string): StoredSlot[] {
  const out: StoredSlot[] = [];
  for (let slot = 1; slot <= MAX_SAVE_SLOTS; slot++) {
    const scope = slotScope(accountScope, slot);
    claimOldSaves(scope);
    // Only a slot that really loads is copied — a broken one would only be
    // refused on the other side.
    if (!loadCareerRaw(scope)) continue;
    try {
      const raw = localStorage.getItem(scoped(KEY, scope));
      if (!raw) continue;
      const phase = loadStarPhase(scope);
      out.push({ slot, career: JSON.parse(raw), ...(phase ? { phase } : {}) });
    } catch { /* skip a slot this browser cannot read */ }
  }
  return out;
}

/**
 * A saved form from somewhere else (a pasted code) through the SAME loader a
 * normal save goes through: version check, squads filled back in, every
 * backfill. Null when it does not load. Never throws.
 */
export function loadCareerFromStoredForm(raw: unknown): CareerState | null {
  try {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const c = raw as CareerState;
    if (c.version !== 2) return null;
    if (!c.player || typeof c.player !== "object") return null;
    if (typeof c.player.firstName !== "string" || typeof c.player.lastName !== "string") return null;
    if (typeof c.season !== "number" || !Number.isFinite(c.season)) return null;
    const out = backfill(fromSavedForm(c));
    // A photo can only be one the game made (a data: image) or one of its
    // own files — never a link to somewhere else.
    const portrait = out.player.portrait as unknown;
    if (portrait !== undefined && (typeof portrait !== "string"
      || !(portrait.startsWith("data:image/") || (portrait.startsWith("/") && !portrait.startsWith("//"))))) {
      out.player = { ...out.player, portrait: undefined };
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * Every career saved in this browser, READ ONLY: nothing is claimed, moved or
 * written, unlike loadCareer (which claims a legacy save into slot 1). For a
 * test page that only SHOWS a real save — the retirement preview
 * (/star-retirement-dev) — and must never change it.
 */
export function peekDeviceSaves(): { key: string; career: CareerState }[] {
  const out: { key: string; career: CareerState }[] = [];
  try {
    if (typeof localStorage === "undefined") return out;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !(k === KEY || k.startsWith(`${KEY}::`))) continue;
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      let parsed: unknown;
      try { parsed = JSON.parse(raw); } catch { continue; }
      const career = loadCareerFromStoredForm(parsed);
      if (career) out.push({ key: k, career });
    }
  } catch { /* private window: nothing to show */ }
  return out;
}

/** A saved phase from somewhere else, or null if it is not a real one. */
export function sanitizeSavedPhase(x: unknown): SavedPhase | null {
  if (!x || typeof x !== "object") return null;
  const p = x as SavedPhase;
  if (typeof p.phase !== "string" || !RESUMABLE.includes(p.phase)) return null;
  const out: SavedPhase = { phase: p.phase };
  if (p.offerReason === "form" || p.offerReason === "star" || p.offerReason === "league") out.offerReason = p.offerReason;
  if (typeof p.wonBallonDor === "boolean") out.wonBallonDor = p.wonBallonDor;
  return out;
}

/**
 * Writes a moved save into `slot`, replacing what was there. The old slot's
 * cloud-sync note and resume screen go with it: they belonged to the save
 * being replaced. Returns false if this device would not take it.
 */
export function writeMovedSave(accountScope: string, slot: number, career: CareerState, phase?: SavedPhase | null): boolean {
  const scope = slotScope(accountScope, slot);
  try {
    localStorage.removeItem(scoped(SYNC_KEY, scope));
    localStorage.removeItem(scoped(ONLINE_AT_KEY, scope));
    localStorage.removeItem(scoped(PHASE_KEY, scope));
  } catch { /* ignore */ }
  heldScopes.delete(scope);
  if (!saveCareer(career, scope)) return false;
  if (phase) saveStarPhase(phase.phase, scope, phase.offerReason, phase.wonBallonDor);
  return true;
}

/**
 * Take a save out of its slot and get back a way to put it there again, byte for byte (so it always fits where it was).
 * For a move on a device with no room for two copies (lib/guest/bringIn.ts).
 */
export function takeOutCareer(scope: string): () => void {
  const kept: [string, string][] = [];
  try {
    for (const k of [KEY, SAVED_AT_KEY, PHASE_KEY, SYNC_KEY, ONLINE_AT_KEY]) {
      const v = localStorage.getItem(scoped(k, scope));
      if (v !== null) kept.push([scoped(k, scope), v]);
    }
  } catch { return () => {}; }
  clearCareer(scope);
  return () => {
    clearCareer(scope);
    for (const [k, v] of kept) { try { localStorage.setItem(k, v); } catch { /* the career is first in the list */ } }
  };
}

const ACTIVE_SLOT_KEY = "star-career-active-slot-v1";

/**
 * Which save this account was last looking at. Defaults to 1 — the save
 * every account already had before slots existed — so an account that has
 * never opened the new saves screen keeps landing exactly where it always
 * has, on every device, forever.
 */
export function loadActiveSlot(accountScope: string): number {
  try {
    const raw = localStorage.getItem(scoped(ACTIVE_SLOT_KEY, accountScope));
    const n = raw ? parseInt(raw, 10) : 1;
    // TEST_SLOT: the admins' test career (testCareerFlag.ts), kept open across a reload
    return Number.isInteger(n) && ((n >= 1 && n <= MAX_SAVE_SLOTS) || n === TEST_SLOT) ? n : 1;
  } catch {
    return 1;
  }
}

export function saveActiveSlot(accountScope: string, slot: number): void {
  try {
    localStorage.setItem(scoped(ACTIVE_SLOT_KEY, accountScope), String(slot));
  } catch {}
}

// ── Cloud save (Supabase) ────────────────────────────────────────────────────

/** An upload the server refused never landed: drop it from "sent, not confirmed". */
function forgetSent(rec: SyncRecord, sent: SyncedVersion | null): SyncRecord {
  return sent ? { base: rec.base, pending: rec.pending.filter((p) => p.id !== sent.id) } : rec;
}

/**
 * The server refused an upload because the cloud copy had moved on (HTTP 409,
 * app/api/star/career/route.ts). Shown by components/star/careers/SaveMessages.tsx.
 */
export interface StaleSave { slot: number; at: number }
let staleSave: StaleSave | null = null;
const staleListeners = new Set<(s: StaleSave | null) => void>();
export function getStaleSave(): StaleSave | null { return staleSave; }
export function onStaleSaveChange(fn: (s: StaleSave | null) => void): () => void {
  staleListeners.add(fn);
  return () => { staleListeners.delete(fn); };
}
function setStaleSave(next: StaleSave | null): void {
  staleSave = next;
  staleListeners.forEach((fn) => { try { fn(next); } catch {} });
}

/**
 * Persist the career to Supabase so it survives a device wipe or re-login.
 *
 * Fire-and-forget: errors are swallowed so a network hiccup or a logged-out
 * session never breaks the game. localStorage is always written first, so
 * data is never lost even if the cloud write fails.
 *
 * `slot` defaults to 1 — the save every account already had before slots
 * existed — and works unchanged whether or not star_career_slots.sql
 * (PENDING) has been run yet; see that migration's own note and the API
 * route it applies to. A slot other than 1 simply stays local-only, exactly
 * as fire-and-forget as a network hiccup, until it has.
 */
export async function saveCareerToCloud(
  state: CareerState, slot: number = 1, opts: { leavingPage?: boolean; scope?: string } = {},
): Promise<void> {
  // The admins' test career stays on this device: never uploaded (testCareerFlag.ts).
  if (slot === TEST_SLOT) return;
  // Signed out (a guest on this device, the packed app): there is no account to send it to, so nothing is sent.
  if (opts.scope && !isSignedInScope(opts.scope)) return;
  let job: RetryJob | null = null;
  try {
    // Stamped, so the next load on any device can tell a cloud copy that is
    // simply newer from one that went its own way — see lib/star/saveClash.ts.
    // Only when the caller says which save this is (its slot scope); an
    // unstamped upload is exactly what every upload was before.
    // "Decide later" on a save clash with no free slot: this device plays
    // its own copy, but it must not overwrite the other one in the cloud.
    if (opts.scope && heldScopes.has(opts.scope)) return;
    // Refused a moment ago (the slot holds another device's career): wait a
    // little before sending the whole save again, so a phone does not upload
    // it every few seconds for nothing.
    if (opts.scope && (refusedUntil.get(opts.scope) ?? 0) > Date.now() && !wantsReplaceOnline(opts.scope)) return;
    // The newest upload of this save wins any retry still waiting.
    const retryKey = opts.scope ?? `slot${slot}`;
    const gen = (uploadGen.get(retryKey) ?? 0) + 1;
    uploadGen.set(retryKey, gen);
    cancelRetry(retryKey);
    job = { key: retryKey, gen, state, slot, opts };
    let sent: SyncedVersion | null = null;
    let payload: object = toSavedForm(state);
    if (opts.scope) {
      const rec = loadSyncRecord(opts.scope);
      const next = nextStamp(rec, {
        deviceId: getDeviceId(), device: thisDeviceKind(), at: Date.now(),
        random: randomId(), progress: progressFingerprint(state),
      });
      payload = { ...payload, sync: next.stamp };
      sent = next.sent;
      saveSyncRecord(opts.scope, recordAfterSend(rec, sent));
    }
    const body = JSON.stringify(payload);
    // Sent squeezed (gzip) where the browser can: a 180-550 KB save goes up
    // as about a quarter of that (Mikey, 10 Nov 2026: the site's data between
    // Vercel and its server was at 6.6 of 10 GB, mostly saves). Not when
    // leaving the page: squeezing takes a moment the page may not have, so
    // that save goes exactly as it always did. The route reads both.
    const packed = opts.leavingPage || typeof document === "undefined" ? null : await gzipText(body);
    // Asks the server never to replace a DIFFERENT career in this slot that
    // this device never saw (lib/star/onlineSlots.ts), unless the player
    // chose "Replace online copy" for it.
    const slotCheck = opts.scope && wantsReplaceOnline(opts.scope) ? "replace" : "check";
    const res = await fetch(`/api/star/career?slot=${slot}`, packed ? {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream", [SAVE_BODY_HEADER]: "gzip", [SLOT_CHECK_HEADER]: slotCheck },
      body: packed,
    } : {
      method: "POST",
      headers: { "Content-Type": "application/json", [SLOT_CHECK_HEADER]: slotCheck },
      body,
      // Leaving the page (tab hidden, app backgrounded, tab closed): a
      // keepalive request survives the page being torn down, but browsers
      // refuse one whose body is over ~64 KB outright — the whole request
      // fails, not just the keepalive part. So it is only asked for when the
      // body fits; a bigger save goes as an ordinary request, which on a
      // phone that is merely backgrounded (the common case) still finishes.
      keepalive: !!opts.leavingPage && body.length < KEEPALIVE_BODY_LIMIT,
    });
    if (res.status === 409) {
      const refused = await res.json().catch(() => null) as { error?: string; message?: string; stale?: boolean } | null;
      // Another device's career holds this online slot (lib/star/onlineSlots.ts).
      if (refused?.error === "slot-taken") { cloudWorked(job); noteSlotRefused(slot, opts.scope, refused.message); return; }
      if (opts.scope) {
        // The cloud copy moved on since this device last saw it (another device
        // saved): the server kept it. Hold this save's uploads so nothing here
        // can push the other copy aside, forget the refused upload, and say so
        // (SaveMessages). Reloading the game asks which progress to keep.
        saveSyncRecord(opts.scope, forgetSent(loadSyncRecord(opts.scope), sent));
        heldScopes.add(opts.scope);
        setStaleSave({ slot, at: Date.now() });
      }
      return;
    }
    if (!res.ok) { cloudFailed(job); return; }
    const data = await res.json().catch(() => null) as { ok?: boolean; corrected?: unknown; career?: unknown } | null;
    // Only a real "ok" moves the base: signed out, the route answers `null`.
    if (sent && opts.scope && data?.ok === true) saveSyncRecord(opts.scope, recordAfterConfirm(loadSyncRecord(opts.scope), sent));
    if (data?.ok === true) { noteOnlineAt(opts.scope, Date.now()); noteSlotAccepted(opts.scope); cloudWorked(job); }
    // The server's save guard (lib/star/saveGuard.ts, enforce mode) put back
    // fields that no honest play could have reached. Its copy is the save
    // now: this device keeps it and the game reloads it.
    if (data?.ok === true && Array.isArray(data.corrected) && data.corrected.length > 0
      && data.career && typeof data.career === "object" && (data.career as CareerState).version === 2) {
      const { sync: _s, ...raw } = data.career as CareerState & { sync?: unknown };
      void _s;
      const fixed = backfill(fromSavedForm(raw as CareerState));
      if (opts.scope) saveCareer(fixed, opts.scope);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent(SAVE_CORRECTED_EVENT, { detail: { slot, career: fixed, corrected: data.corrected.filter((x): x is string => typeof x === "string") } }));
      }
    }
  } catch {
    // No signal, or the request died: say so, and try again (below).
    cloudFailed(job);
  }
}

// ── A failed upload says so, and tries again (Harry, 28 Nov 2026) ───────────
//
// Uploads used to fail silently. Now a failed one puts up "Couldn't save
// online — will retry" (SaveMessages) and is sent again after 20 s, then
// 40 s, 80 s ... up to 5 minutes apart, until one gets through. A newer
// upload of the same save replaces the one waiting. The save on this device
// is never touched by any of this.

interface RetryJob { key: string; gen: number; state: CareerState; slot: number; opts: { leavingPage?: boolean; scope?: string } }
export const RETRY_FIRST_MS = 20_000;
export const RETRY_MAX_MS = 5 * 60_000;
const uploadGen = new Map<string, number>();
const retryTimers = new Map<string, ReturnType<typeof setTimeout>>();
const retryDelay = new Map<string, number>();

function cancelRetry(key: string): void {
  const t = retryTimers.get(key);
  if (t) { clearTimeout(t); retryTimers.delete(key); }
}

/** For tests: is an upload of this save waiting to be retried? */
export function pendingUploadRetry(scope: string): boolean {
  return retryTimers.has(scope);
}

function cloudFailed(job: RetryJob | null): void {
  // Signed out (and the packed app) never saves online: nothing to say.
  if (!job?.opts.scope || !isSignedInScope(job.opts.scope)) return;
  uploadsFailing = true;
  // A failing save on THIS device is the bigger news: that message stays,
  // but it may no longer say the online save is safe.
  if (saveFailure && (saveFailure.reason === "quota" || saveFailure.reason === "other") && !saveFailure.onlineToo) {
    failureCount += 1;
    setSaveFailure({ ...saveFailure, id: failureCount, onlineToo: true });
  }
  // The phone app is made to be played with no signal: no message each time (Saves says "behind"). It still tries again.
  if (!appBackupOn() && (!saveFailure || saveFailure.reason === "slot-taken")) {
    failureCount += 1;
    setSaveFailure({ id: failureCount, reason: "cloud", signedIn: true, message: "Couldn't save online — will retry. Your save on this device is safe." });
  }
  if (!job || job.opts.leavingPage) return;
  if (uploadGen.get(job.key) !== job.gen) return; // a newer upload is in charge
  const delay = Math.min(RETRY_MAX_MS, retryDelay.get(job.key) ?? RETRY_FIRST_MS);
  retryDelay.set(job.key, Math.min(RETRY_MAX_MS, delay * 2));
  cancelRetry(job.key);
  const t = setTimeout(() => {
    retryTimers.delete(job.key);
    if (uploadGen.get(job.key) !== job.gen) return;
    void saveCareerToCloud(job.state, job.slot, job.opts);
  }, delay);
  (t as { unref?: () => void }).unref?.();
  retryTimers.set(job.key, t);
}

function cloudWorked(job: RetryJob | null): void {
  if (job) retryDelay.delete(job.key);
  uploadsFailing = false;
  if (saveFailure?.onlineToo) setSaveFailure({ ...saveFailure, onlineToo: undefined });
  if (saveFailure?.reason === "cloud") setSaveFailure(null);
}

// ── Another device's career in this slot (lib/star/onlineSlots.ts) ──────────

/** How long a refused slot waits before its next upload is tried. */
export const REFUSED_RETRY_MS = 2 * 60_000;
const refusedUntil = new Map<string, number>();
const REPLACE_KEY = "star-career-replace-online-v1";

/** The player chose, in Saves, to replace the online copy of this slot with
 *  the career on this device. Kept until an upload is accepted. */
export function allowReplaceOnline(scope: string): void {
  try { localStorage.setItem(scoped(REPLACE_KEY, scope), "1"); } catch {}
  refusedUntil.delete(scope);
}
export function wantsReplaceOnline(scope: string): boolean {
  try { return localStorage.getItem(scoped(REPLACE_KEY, scope)) === "1"; } catch { return false; }
}

function noteSlotRefused(slot: number, scope: string | undefined, message: string | undefined): void {
  if (scope) refusedUntil.set(scope, Date.now() + REFUSED_RETRY_MS);
  if (!saveFailure || saveFailure.reason !== "slot-taken") failureCount += 1;
  setSaveFailure({
    id: failureCount,
    reason: "slot-taken",
    signedIn: true,
    message: message || `Not saved online: Save ${slot} holds a different career from another device. Open Settings → Saves.`,
  });
}

function noteSlotAccepted(scope: string | undefined): void {
  if (scope) {
    refusedUntil.delete(scope);
    try { localStorage.removeItem(scoped(REPLACE_KEY, scope)); } catch {}
  }
  if (saveFailure?.reason === "slot-taken") setSaveFailure(null);
}

/** What the server said about this account's slots online. */
export type OnlineSlotsAnswer =
  | { check: "ok"; slots: OnlineSlot[] }
  | { check: "device-only" }
  | { check: "failed" };

/**
 * Ask the server which slots hold a career online (headline only — see
 * app/api/star/career/slots/route.ts). Never throws. A timeout, no signal or
 * a server error is "failed": the Saves list then says "Couldn't check your
 * other devices" instead of calling those slots empty.
 */
export async function fetchOnlineSlots(timeoutMs = 4000): Promise<OnlineSlotsAnswer> {
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
  try {
    const res = await fetch("/api/star/career/slots", { cache: "no-store", ...(ctl ? { signal: ctl.signal } : {}) });
    if (!res.ok) return { check: "failed" };
    const data = await res.json() as { mode?: string; slots?: unknown };
    if (data?.mode === "device-only") return { check: "device-only" };
    if (data?.mode !== "online" || !Array.isArray(data.slots)) return { check: "failed" };
    const slots = (data.slots as OnlineSlot[]).filter((s) => s && typeof s.slot === "number" && typeof s.live === "boolean");
    return { check: "ok", slots };
  } catch {
    return { check: "failed" };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// ── Backups of a career that lost a choice (kept 30 days) ───────────────────
//
// When two copies of a slot are settled with no free slot, the one not kept
// is NOT thrown away: it goes here, on this device, for at least 30 days.
// Nothing deletes a backup younger than that.

const BACKUP_KEY = "star-career-backups-v1";
export const BACKUP_KEEP_MS = 30 * 24 * 3600_000;

export interface CareerBackup {
  /** Set on every backup since 28 Nov 2026; older ones get one when read. */
  id: string;
  /** Its progress fingerprint, so the same copy is never kept twice. */
  progress?: string;
  at: number;
  slot: number;
  why: string;
  playerName: string;
  season: number;
  /** The thin saved form (squadSaveCodec), as saveCareer writes it. */
  career: unknown;
}

export function listCareerBackups(accountScope: string): CareerBackup[] {
  try {
    const raw = localStorage.getItem(scoped(BACKUP_KEY, accountScope));
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list)
      ? list.filter((b) => b && typeof b.at === "number")
        .map((b) => (typeof b.id === "string" && b.id ? b : { ...b, id: `old-${b.at}-${b.slot}` }) as CareerBackup)
      : [];
  } catch { return []; }
}

/** One backup back as a career, or null. */
export function careerFromBackup(b: CareerBackup): CareerState | null {
  return loadCareerFromStoredForm(b.career);
}

/** A copy's progress, read the way the game reads it back (load, then save
 *  form again), so a backup that was opened and kept again compares equal. */
function backupProgress(savedForm: unknown): string | null {
  try {
    const c = loadCareerFromStoredForm(savedForm);
    return c ? progressFingerprint(toSavedForm(withStars(c))) : null;
  } catch { return null; }
}

/**
 * Keep a copy of `career` and return the backup that holds it, or null if
 * this device would not store it. A copy already kept for the same slot
 * (same progress) is not stored twice: that backup is returned instead, so
 * restoring and undoing back and forth never fills the device.
 * Only backups older than 30 days are ever dropped, and only to make room.
 */
export function keepCareerBackup(accountScope: string, slot: number, career: CareerState, why: string, now = Date.now()): CareerBackup | null {
  const form = toSavedForm(withStars(career));
  const have = listCareerBackups(accountScope);
  const fp = backupProgress(form);
  const same = fp ? have.find((b) => b.slot === slot && (b.progress ?? backupProgress(b.career)) === fp) : undefined;
  if (same) { sendBackup(accountScope, slot, why, form); return same; }
  const entry: CareerBackup = {
    id: `b-${now.toString(36)}-${randomId()}`,
    ...(fp ? { progress: fp } : {}),
    at: now, slot, why,
    playerName: `${career.player?.firstName ?? ""} ${career.player?.lastName ?? ""}`.trim(),
    season: career.season,
    career: form,
  };
  if (!writeBackups(accountScope, [...have, entry], now)) return null;
  sendBackup(accountScope, slot, why, form);
  return entry;
}

/** The same copy goes to the account too, when it keeps them (accountBackups.ts). Never waited for. */
function sendBackup(accountScope: string, slot: number, why: string, form: unknown): void {
  if (isSignedInScope(accountScope)) void sendToAccount(slot, why, form);
}

/** This device could not keep a copy (it is full): can the account? Waits for the answer (card D8). */
export async function backupCareerOnline(accountScope: string, slot: number, career: CareerState, why: string): Promise<boolean> {
  return isSignedInScope(accountScope) ? sendToAccount(slot, why, toSavedForm(withStars(career))) : false;
}

/** Another scope's backups join this account's (a guest who signed in). False: this device would not store them, and they stay where they were. */
export function moveBackupsInto(from: string, to: string, now = Date.now()): boolean {
  const theirs = listCareerBackups(from);
  if (!theirs.length) return true;
  const mine = listCareerBackups(to), ids = new Set(mine.map((b) => b.id));
  const all = [...mine, ...theirs.filter((b) => !ids.has(b.id))];
  if (!writeBackups(to, all, now)) return false;
  try { localStorage.removeItem(scoped(BACKUP_KEY, from)); } catch { /* the copy is made */ }
  return true;
}

/** Store the list; when it will not fit, once more without the ones older than 30 days. */
function writeBackups(accountScope: string, all: CareerBackup[], now: number): boolean {
  const young = all.filter((b) => now - b.at < BACKUP_KEEP_MS);
  for (const list of [all, young]) {
    try {
      localStorage.setItem(scoped(BACKUP_KEY, accountScope), JSON.stringify(list));
      return true;
    } catch { /* full: try again without the old ones */ }
  }
  return false;
}

/**
 * Keep a copy of `career`. Returns false if this device would not store it.
 * Only backups older than 30 days are ever dropped, and only to make room.
 */
export function backupCareer(accountScope: string, slot: number, career: CareerState, why: string, now = Date.now()): boolean {
  return !!keepCareerBackup(accountScope, slot, career, why, now);
}

/** The `why` written on the copy kept when a backup is restored. */
export const WHY_BEFORE_RESTORE = "before restoring a backup";
/** The `why` written on the copy kept when a save is deleted. */
export const WHY_DELETED = "deleted";

export type RestoreResult =
  | { ok: true; slot: number; career: CareerState; restored: CareerBackup;
      /** The backup now holding the save that was replaced (Undo restores
       *  it). Null when the slot was empty. */
      kept: CareerBackup | null }
  | { ok: false; why: string };

/**
 * SAVES → BACKUPS → "Restore this" (components/star/careers/MyCareers.tsx).
 *   1. The save in that slot now (`current`: the career on screen, for the
 *      slot being played; else what this device has stored) is kept as a
 *      backup first. If it cannot be kept, nothing changes.
 *   2. The chosen backup becomes the slot's save on this device.
 *   3. Signed in: it is sent online as "replace", so it replaces the online
 *      copy and every device signed in gets it. Nothing is deleted: the
 *      chosen backup stays in the list too.
 * Undo is the same call on `kept`.
 */
export function restoreCareerBackup(
  accountScope: string, backupId: string, current?: CareerState | null, now = Date.now(),
): RestoreResult {
  const b = listCareerBackups(accountScope).find((x) => x.id === backupId);
  if (!b) return { ok: false, why: "That backup is not on this device any more. Nothing was changed." };
  return restoreCopy(accountScope, b, current, now);
}

/** The same restore, for a backup kept with the account: fetched first, then exactly the steps above. */
export async function restoreAccountBackup(
  accountScope: string, a: { id: string; slot: number; at: number; why: string }, current?: CareerState | null, now = Date.now(),
): Promise<RestoreResult> {
  const form = await fetchAccountCopy(a.id);
  if (!form) return { ok: false, why: "Couldn't get that backup. Check your signal and try again. Nothing was changed." };
  return restoreCopy(accountScope, { ...a, playerName: "", season: 0, career: form }, current, now);
}

function restoreCopy(accountScope: string, b: CareerBackup, current: CareerState | null | undefined, now: number): RestoreResult {
  const career = careerFromBackup(b);
  if (!career) return { ok: false, why: "That backup could not be read. Nothing was changed." };
  const scope = slotScope(accountScope, b.slot);
  const was = current ?? loadCareerRaw(scope);
  let kept: CareerBackup | null = null;
  if (was) {
    kept = keepCareerBackup(accountScope, b.slot, was, WHY_BEFORE_RESTORE, now);
    if (!kept) return { ok: false, why: "This device is full, so your save could not be kept as a backup first. Nothing was changed." };
  }
  if (!saveCareer(career, scope)) return { ok: false, why: "This device would not save it. Nothing was changed." };
  // The screen the old save was on is not this save's: it opens on Home.
  try { localStorage.removeItem(scoped(PHASE_KEY, scope)); } catch { /* ignore */ }
  // The player's own choice settles a clash that was put off for this slot.
  heldScopes.delete(scope);
  if (isSignedInScope(scope)) {
    allowReplaceOnline(scope);
    void saveCareerToCloud(career, b.slot, { scope });
  }
  return { ok: true, slot: b.slot, career, restored: b, kept };
}

/** Fired when the server corrected a save (see saveCareerToCloud). */
export const SAVE_CORRECTED_EVENT = "star-save-corrected";

/** Listen for a corrected save. Returns the unsubscribe. */
export function onSaveCorrected(fn: (slot: number, career: CareerState, corrected: string[]) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (e: Event) => {
    const d = (e as CustomEvent<{ slot: number; career: CareerState; corrected?: string[] }>).detail;
    if (d && d.career) fn(d.slot, d.career, d.corrected ?? []);
  };
  window.addEventListener(SAVE_CORRECTED_EVENT, handler);
  return () => window.removeEventListener(SAVE_CORRECTED_EVENT, handler);
}

/**
 * Does this device hold progress the cloud hasn't confirmed? True when no
 * upload of this save has ever been confirmed, or the last confirmed one
 * was of different progress. Used to upload the moment signal comes back
 * (Harry, 30 Sep 2026: "upload first thing the moment you reopen with
 * signal") instead of waiting for the next change to trigger a save.
 */
export function hasUnsyncedProgress(scope: string, state: CareerState): boolean {
  const base = loadSyncRecord(scope).base;
  return !base || base.progress !== progressFingerprint(state);
}

/**
 * Forget what this device knows about the online copies of these saves. For the
 * phone app signing in to a different account (lib/app/backup.ts): "already
 * uploaded" was said about the old account. The saves themselves are untouched.
 */
export function forgetSync(accountScope: string): void {
  for (let slot = 1; slot <= MAX_SAVE_SLOTS; slot++) {
    const scope = slotScope(accountScope, slot);
    heldScopes.delete(scope); refusedUntil.delete(scope); waitingSince.delete(scope);
    for (const k of [SYNC_KEY, ONLINE_AT_KEY, REPLACE_KEY]) { try { localStorage.removeItem(scoped(k, scope)); } catch { /* nothing to forget */ } }
  }
}

// ── "On this phone: saved just now" / "Online: saved 2 min ago" (card D2) ───

function noteOnlineAt(scope: string | undefined, at: number): void {
  if (!scope || !Number.isFinite(at)) return;
  try { localStorage.setItem(scoped(ONLINE_AT_KEY, scope), String(at)); } catch { /* only the line in Saves is lost */ }
}

export interface SaveTimes {
  /** When this device last wrote the save; null when it can't right now. */
  device: number | null;
  /** Null: this save never goes online (signed out, the phone app, the test career). */
  online: {
    /** "safe": the online copy has everything. "sending": newer progress goes
     *  up within a minute. "behind": it should have gone up by now and has not. */
    state: "safe" | "sending" | "behind";
    at: number | null;
  } | null;
}

/** An upload goes within a minute of a change (app/star-dev/page.tsx); longer than this means it is stuck. */
export const BEHIND_AFTER_MS = 90_000;
const waitingSince = new Map<string, number>();

/** What the two lines in Saves say about the save being played. Read only. */
export function saveTimes(accountScope: string, slot: number, career: CareerState, now = Date.now()): SaveTimes {
  const scope = slotScope(accountScope, slot);
  const failing = saveFailure?.reason === "quota" || saveFailure?.reason === "other";
  const device = failing ? null : loadCareerSavedAt(scope);
  if (!isSignedInScope(scope) || slot === TEST_SLOT) return { device, online: null };
  let at: number | null = null;
  try { const raw = Number(localStorage.getItem(scoped(ONLINE_AT_KEY, scope))); at = Number.isFinite(raw) && raw > 0 ? raw : null; } catch { /* unknown */ }
  if (!hasUnsyncedProgress(scope, career)) {
    waitingSince.delete(scope);
    return { device, online: { state: "safe", at } };
  }
  const since = waitingSince.get(scope) ?? now;
  waitingSince.set(scope, since);
  const stuck = uploadsFailing || heldScopes.has(scope) || (refusedUntil.get(scope) ?? 0) > now || now - since > BEHIND_AFTER_MS;
  return { device, online: { state: stuck ? "behind" : "sending", at } };
}

/** Just under the ~64 KB cap browsers put on keepalive/sendBeacon bodies. */
export const KEEPALIVE_BODY_LIMIT = 60_000;

/**
 * Fetch one save slot from Supabase, with when it was saved.
 *
 * Returns null when the user is not logged in, has no cloud save for this
 * slot, or the request fails — in all three cases the caller should fall
 * back to localStorage. The timestamp is what lets the caller tell a cloud
 * save that is genuinely ahead of this device apart from one that is behind
 * it — see the note on loadCareerSavedAt for why blindly preferring cloud
 * regressed players' squads.
 */
export async function loadCareerFromCloud(
  slot: number = 1,
  /** Told when there is a save online and it will not open (card D7). */
  onUnopened?: (saved: unknown) => void,
): Promise<{ career: CareerState; savedAt: number; stamp: SaveStamp | null } | null> {
  if (slot === TEST_SLOT) return null; // the test career is never in the cloud
  try {
    const res = await fetch(`/api/star/career?slot=${slot}`);
    if (!res.ok) return null;
    const data = await res.json() as { career: CareerState & { sync?: unknown }; updatedAt: string } | null;
    if (!data?.career || typeof data.career !== "object") return null;
    // The stamp describes the upload, not the career: it never goes back
    // into the career itself (or into this device's local copy).
    const { sync, ...career } = data.career;
    const opened = openRaw(JSON.stringify(career));
    if (!opened) {
      if (career.player || career.version !== undefined) onUnopened?.(career);
      return null;
    }
    return {
      career: opened,
      savedAt: new Date(data.updatedAt).getTime(),
      stamp: readStamp(sync),
    };
  } catch {
    return null;
  }
}

/**
 * Delete one save slot's cloud copy — called alongside clearCareer() when
 * starting over, so the old career does not reappear on next login.
 */
export async function clearCareerFromCloud(slot: number = 1, accountScope?: string): Promise<void> {
  // A guest's save was never online: with an account signed in in another tab, this would delete THEIR save.
  if (slot === TEST_SLOT || accountScope && !isSignedInScope(accountScope)) return;
  try {
    await fetch(`/api/star/career?slot=${slot}`, { method: "DELETE" });
  } catch {}
}

// ── Two different saves (lib/star/saveClash.ts) ──────────────────────────────

function randomId(): string {
  try {
    const c = (globalThis as { crypto?: Crypto }).crypto;
    if (c?.randomUUID) return c.randomUUID().replace(/-/g, "").slice(0, 10);
  } catch { /* fall through */ }
  return Math.random().toString(36).slice(2, 12).padEnd(10, "0");
}

/**
 * This browser's own id, made once and kept. Not an identity of the person —
 * only a way for an upload to say "this came from the same browser as that".
 * It only ever travels inside this account's own save.
 */
export function getDeviceId(): string {
  try {
    const have = localStorage.getItem(DEVICE_KEY);
    if (have) return have;
    const made = `d-${randomId()}`;
    localStorage.setItem(DEVICE_KEY, made);
    return made;
  } catch {
    return "d-unknown";
  }
}

export function thisDeviceKind(): DeviceKind {
  try { return deviceKindFromUA(navigator.userAgent); } catch { return "computer"; }
}

export function loadSyncRecord(scope: string): SyncRecord {
  try {
    const raw = localStorage.getItem(scoped(SYNC_KEY, scope));
    return raw ? sanitizeSyncRecord(JSON.parse(raw)) : emptySyncRecord();
  } catch {
    return emptySyncRecord();
  }
}

function saveSyncRecord(scope: string, rec: SyncRecord): void {
  try { localStorage.setItem(scoped(SYNC_KEY, scope), JSON.stringify(rec)); } catch {}
}

// "This career was saved on your phone a few minutes ago" — published here,
// shown by components/star/careers/SaveMessages.tsx (mounted in the star-dev
// layout, like every save message), so page.tsx only has to load the career.
let otherDevice: OtherDeviceWarning | null = null;
const otherDeviceListeners = new Set<(w: OtherDeviceWarning | null) => void>();
export function getOtherDeviceWarning(): OtherDeviceWarning | null { return otherDevice; }
export function onOtherDeviceWarningChange(fn: (w: OtherDeviceWarning | null) => void): () => void {
  otherDeviceListeners.add(fn);
  return () => { otherDeviceListeners.delete(fn); };
}
export function setOtherDeviceWarning(next: OtherDeviceWarning | null): void {
  otherDevice = next;
  otherDeviceListeners.forEach((fn) => { try { fn(next); } catch {} });
}

/** Two copies of one save, both with progress the other lacks. */
export interface SaveClash {
  slot: number;
  local: { career: CareerState; savedAt: number };
  cloud: { career: CareerState; savedAt: number; device: DeviceKind | null };
  /** Where the copy that isn't kept goes. Null: every other slot is taken. */
  spareSlot: number | null;
  /** The cloud copy as a version to remember once a choice is made. */
  cloudVersion: SyncedVersion | null;
  why: LoadWhy;
}

export type LoadOutcome =
  | { kind: "career"; career: CareerState | null; why: LoadWhy }
  | { kind: "clash"; clash: SaveClash };

/**
 * Which copy of save `slot` to open: this device's or the cloud's — or,
 * when they have genuinely gone different ways, neither yet (a SaveClash for
 * the player to settle). The decision itself is lib/star/saveClash.ts's
 * decideLoad; this only gathers what it needs and writes down the result.
 */
export async function reconcileCareerLoad(accountScope: string, slot: number): Promise<LoadOutcome> {
  const scope = slotScope(accountScope, slot);
  const local = loadCareer(scope);
  const localAt = local ? loadCareerSavedAt(scope) : -1;
  // (signed out there is no account to ask, so the game opens at once, with or without signal)
  const cloud = isSignedInScope(scope) ? await loadCareerFromCloud(slot, (saved) => { keepUnopenedOnline(accountScope, slot, saved); }) : null;
  if (cloud) noteOnlineAt(scope, cloud.savedAt);
  const decision = decideLoad({
    local: local ? { at: localAt, progress: progressFingerprint(local) } : null,
    cloud: cloud ? { at: cloud.savedAt, progress: progressFingerprint(cloud.career), stamp: cloud.stamp } : null,
    record: loadSyncRecord(scope),
    deviceId: getDeviceId(),
    now: Date.now(),
  });
  // Two DIFFERENT careers in one slot (a different player each side): never
  // pick one by its time. That rule is for two copies of ONE career; here
  // it would replace one career with another (Harry, 28 Nov 2026: "my saves
  // are completely different on my phone and PC"). The player chooses.
  if (local && cloud && differentCareers(local, cloud.career) && decision.use !== "clash") {
    decision.use = "clash";
    decision.why = "cloud-overwrote";
  }
  setOtherDeviceWarning(decision.use === "clash" ? null : decision.warn);
  logLoadDecision(slot, decision.use, decision.why, cloud?.stamp ?? null, loadSyncRecord(scope));

  if (decision.use === "clash" && local && cloud) {
    saveSyncRecord(scope, decision.record);
    return {
      kind: "clash",
      clash: {
        slot,
        local: { career: local, savedAt: localAt },
        cloud: { career: cloud.career, savedAt: cloud.savedAt, device: cloud.stamp?.device ?? null },
        spareSlot: await findSpareSlot(accountScope, slot),
        cloudVersion: decision.cloudVersion,
        why: decision.why,
      },
    };
  }
  if (decision.use === "cloud" && cloud) {
    // The cloud copy is written here straight away, BEFORE the record says
    // this device holds it. Left to the page's own save a moment later, a
    // tab closed in between would leave the record claiming the cloud copy
    // while the old local copy sat on disk — and the next load would read
    // that old copy as "ahead" and upload it over the newer one.
    if (saveCareer(cloud.career, scope)) saveSyncRecord(scope, decision.record);
    return { kind: "career", career: cloud.career, why: decision.why };
  }
  saveSyncRecord(scope, decision.record);
  return { kind: "career", career: decision.use === "local" ? local : null, why: decision.why };
}

// ── Why each load picked the copy it did ─────────────────────────────────────

const LOAD_LOG_KEY = "star-load-log-v1";
const LOAD_LOG_KEEP = 12;

/**
 * The last few load decisions on THIS device (which copy, and why, with the
 * cloud version and this device's base). Mikey, 27 Nov 2026: a computer
 * quietly used an old save instead of asking, and nothing recorded why. Read
 * it in the browser console with `__starLoadLog()` or send it with a bug report.
 */
export function logLoadDecision(
  slot: number, use: string, why: string, cloud: SaveStamp | null, rec: SyncRecord,
): void {
  try {
    const raw = localStorage.getItem(LOAD_LOG_KEY);
    const list = raw ? (JSON.parse(raw) as unknown[]) : [];
    list.push({
      at: new Date().toISOString(), slot, use, why,
      cloud: cloud ? { id: cloud.id, device: cloud.device } : null,
      base: rec.base?.id ?? null, pending: rec.pending.length,
    });
    localStorage.setItem(LOAD_LOG_KEY, JSON.stringify(list.slice(-LOAD_LOG_KEEP)));
  } catch { /* the log never breaks a load */ }
}

export function readLoadLog(): unknown[] {
  try { return JSON.parse(localStorage.getItem(LOAD_LOG_KEY) ?? "[]") as unknown[]; } catch { return []; }
}
if (typeof window !== "undefined") (window as unknown as { __starLoadLog?: () => unknown[] }).__starLoadLog = readLoadLog;

// ── Is this device's copy of a slot behind the cloud's? ──────────────────────

export interface CloudSlotLine {
  slot: number;
  updatedAt: string;
  deleted: boolean;
  stampId: string | null;
  device: DeviceKind | null;
}

/** One small line per slot (no saves downloaded). Null when signed out or offline. */
export async function loadCloudStamps(): Promise<CloudSlotLine[] | null> {
  try {
    const res = await fetch("/api/star/career?stamps=1");
    if (!res.ok) return null;
    const data = await res.json() as { slots?: CloudSlotLine[] } | null;
    return Array.isArray(data?.slots) ? data!.slots! : null;
  } catch {
    return null;
  }
}

/** This device already holds (or sent) exactly the cloud's version of the slot. */
function holdsCloudVersion(scope: string, line: CloudSlotLine): boolean {
  if (!line.stampId) return true;
  const rec = loadSyncRecord(scope);
  return rec.base?.id === line.stampId || rec.pending.some((p) => p.id === line.stampId);
}

/** True when the cloud has a version of `slot` this device has not seen. */
export async function cloudIsAheadOfDevice(accountScope: string, slot: number): Promise<boolean> {
  const lines = await loadCloudStamps();
  const line = lines?.find((l) => l.slot === slot);
  if (!line || line.deleted) return false;
  return !holdsCloudVersion(slotScope(accountScope, slot), line);
}

/**
 * The Load Game list shows what is on THIS device, so it went stale for any
 * slot not opened lately (Mikey, 27 Nov 2026: the same Leicester career was
 * Season 3 on the phone and Season 2 on the computer). This brings every slot
 * but `skipSlot` up to the cloud's version when the cloud has one this device
 * has not seen: the same decision a load makes (reconcileCareerLoad), so a
 * slot where both copies moved on is left alone for the clash question.
 * Returns the slots it changed or found in a clash.
 */
export async function syncSlotsFromCloud(
  accountScope: string, skipSlot: number,
): Promise<{ updated: number[]; clash: number[] }> {
  const out = { updated: [] as number[], clash: [] as number[] };
  if (!isSignedInScope(accountScope)) return out;
  const lines = await loadCloudStamps();
  if (!lines) return out;
  const keep = getOtherDeviceWarning();
  for (const line of lines) {
    if (line.slot === skipSlot || line.deleted || line.slot < 1 || line.slot > MAX_SAVE_SLOTS) continue;
    const scope = slotScope(accountScope, line.slot);
    const haveLocal = !!(line.slot === 1 ? loadCareer(scope) : loadCareerRaw(scope));
    // A cloud save from before stamps, with a local save already here: the old
    // rule gives no sign of change, so leave it to the load.
    if (!line.stampId && haveLocal) continue;
    if (haveLocal && holdsCloudVersion(scope, line)) continue;
    const outcome = await reconcileCareerLoad(accountScope, line.slot);
    if (outcome.kind === "clash") out.clash.push(line.slot);
    else if (outcome.why === "no-local" || outcome.why === "cloud-ahead" || outcome.why === "same-progress" || outcome.why === "legacy-cloud-newer") out.updated.push(line.slot);
  }
  setOtherDeviceWarning(keep); // a list refresh is not "you opened this career"
  return out;
}

/** Not the same player: a different career, not another copy of this one. */
export function differentCareers(a: CareerState, b: CareerState): boolean {
  const pa = a.player ?? ({} as CareerState["player"]), pb = b.player ?? ({} as CareerState["player"]);
  // Cleaned first: the cloud copy of a name is stored without half characters.
  const name = (s?: string) => cleanText(s ?? "");
  return name(pa.firstName) !== name(pb.firstName) || name(pa.lastName) !== name(pb.lastName)
    || (pa as { startYear?: unknown }).startYear !== (pb as { startYear?: unknown }).startYear;
}

async function findSpareSlot(accountScope: string, current: number): Promise<number | null> {
  const slots: { slot: number; localEmpty: boolean; cloudEmpty: boolean }[] = [];
  for (const s of listSaveSlots(accountScope)) {
    if (s.slot === current) continue;
    // A slot this device has never used can still hold another device's
    // save in the cloud; writing a spare over it would lose that instead.
    // So can one that will not open: never a spare slot either.
    let wontOpen = false;
    const cloudEmpty = s.empty ? !(await loadCareerFromCloud(s.slot, () => { wontOpen = true; })) && !wontOpen : false;
    slots.push({ slot: s.slot, localEmpty: s.empty, cloudEmpty });
  }
  return pickSpareSlot(current, slots);
}

/**
 * The player picked one. The other goes to the spare slot (this device, and
 * the cloud when that slot can reach it — see star_career_slots.sql), or,
 * when there is none, is let go: the prompt has already said so and been
 * told "Overwrite". Returns the career to open.
 */
export function resolveSaveClash(
  accountScope: string, clash: SaveClash, keep: "local" | "cloud",
  /** "spare" (the default, and the Old UI's only way): the other copy moves
   *  to the free slot, or to a backup when there is none. "backup": the
   *  player chose to keep only one; the other goes to a 30-day backup. */
  other: "spare" | "backup" = "spare",
): CareerState {
  const scope = slotScope(accountScope, clash.slot);
  const chosen = keep === "local" ? clash.local.career : clash.cloud.career;
  const otherCopy = keep === "local" ? clash.cloud.career : clash.local.career;
  if (clash.spareSlot !== null && other === "spare") {
    const spareScope = slotScope(accountScope, clash.spareSlot);
    saveCareer(otherCopy, spareScope);
    void saveCareerToCloud(otherCopy, clash.spareSlot, { scope: spareScope });
  } else {
    // No free slot: the other copy is kept as a backup for 30 days, on this
    // device. If this device will not even store that, nothing is replaced:
    // the choice is put off exactly like "Decide later".
    const why = keep === "local" ? "kept this device's copy" : "kept the online copy";
    if (!backupCareer(accountScope, clash.slot, otherCopy, why)) {
      heldScopes.add(scope);
      return clash.local.career;
    }
  }
  // Whichever was kept, this device has now SEEN the cloud copy, so it is
  // the base: keeping this device's copy then reads as "ahead" and uploads
  // over it (the cloud copy is safe in the spare slot), and keeping the
  // cloud copy reads as "in sync".
  heldScopes.delete(scope);
  // A choice was made: the next upload may go straight away.
  refusedUntil.delete(scope);
  if (saveCareer(chosen, scope)) saveSyncRecord(scope, recordAfterTake(clash.cloudVersion));
  return chosen;
}

/** Save scopes whose cloud uploads are paused until the clash is settled. */
const heldScopes = new Set<string>();
/** This save's uploads wait for the player to pick between two copies (My careers then offers Choose, never Try again). */
export const uploadsWaitForChoice = (scope: string): boolean => heldScopes.has(scope) || (refusedUntil.get(scope) ?? 0) > Date.now();

/**
 * "Decide later" (no free slot): open this device's copy, upload nothing
 * for this save until the page is reopened. The sync record is left as it
 * was, so the next load finds the same clash and asks again.
 */
export function deferSaveClash(accountScope: string, clash: SaveClash): CareerState {
  heldScopes.add(slotScope(accountScope, clash.slot));
  return clash.local.career;
}
