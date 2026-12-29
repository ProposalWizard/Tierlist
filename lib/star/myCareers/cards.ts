/**
 * MY CAREERS, worked out without a browser (tests/star/myCareers.mts): the three places, the one small line under each
 * name, and the short list of earlier saves. The page is components/star/careers/MyCareers.tsx; everything that reads or
 * writes a save is ways.ts, which only calls the game's own save functions (storage.ts).
 *
 * The words a player reads never say online, device, copy, sync or checked. A career is Saved, Saving, or Only on this
 * phone, and the last one always comes with the one button that fixes it.
 */
import type { CareerState } from "../types";
import type { OnlineCheck, OnlineSlot } from "../onlineSlots";
import type { DeviceKind } from "../saveClash";
import type { SaveSlotSummary, SaveTimes } from "../storage";
import type { MenuTrophy } from "../menu/mainMenu";
import { menuClubName, menuTrophies } from "../menu/mainMenu";
import { divisionOf, fixtureDateLabel, hasClub, leagueNameFor } from "../calendar";
import { nextFixtureFor } from "../competitions";
import { starLevel } from "../starPoints";
import { BACKUP_KEEP_MS } from "../storage";
import { whenWords, type BackupRow } from "../saveBackups";
import { summariseSave } from "../saveClash";

// ── the three places ───────────────────────────────────────────────────────

/** What the page is called, everywhere a player reads it (Harry, 29 Dec 2026: "change the name"). */
export const CAREERS_TITLE = "Choose your career";

export type PlaceKind =
  /** A career: one tap plays it. */
  | "career"
  /** Nothing here: New career. */
  | "new"
  /** Nothing on this phone, and the account has not answered yet (or could not be asked). Never called empty. */
  | "asking" | "no-signal"
  /** Something is saved here that this version of the game cannot open. Never called empty. */
  | "wont-open";

export interface Place {
  slot: number;
  kind: PlaceKind;
  /** The career on screen now. */
  playing: boolean;
  career: CareerState | null;
  name: string; club: string | null; season: number | null; age: number | null; stars: number | null; league: string | null;
  retired: boolean;
  trophies: MenuTrophy[];
  /** The account holds this one and this phone does not have it yet: a tap brings it. */
  away: boolean;
  /** A career that will not open: is it the account's one (this phone has none)? */
  awayBroken: boolean;
  /** The account holds a DIFFERENT career in this place: the player picks one. */
  other: OnlineSlot | null;
}

export const firstNameOf = (name: string) => name.trim().split(/\s+/)[0] || "Your player";
export const fullName = (c: CareerState) => `${c.player.firstName ?? ""} ${c.player.lastName ?? ""}`.trim();

export function careerPlace(slot: number, c: CareerState, more: Partial<Place> = {}): Place {
  const signed = hasClub(c);
  return {
    slot, kind: "career", playing: false, career: c, name: fullName(c), club: signed ? c.player.club : null, season: c.season,
    age: typeof c.player.age === "number" ? c.player.age : null, stars: starLevel(c), league: signed ? leagueNameFor(divisionOf(c)) : null,
    retired: !!c.retired, trophies: menuTrophies(c), away: false, awayBroken: false, other: null, ...more,
  };
}

const blank = (slot: number, kind: PlaceKind): Place => ({
  slot, kind, playing: false, career: null, name: "", club: null, season: null, age: null, stars: null, league: null, retired: false, trophies: [], away: false, awayBroken: false, other: null,
});

/**
 * One place per slot. `saves` is this phone's list, `careers` the whole careers behind it (and the account's, once they
 * have come), `online` and `check` what the account answered. A place is only ever "new" when this phone has nothing
 * there AND the account says the same, or there is no account to ask.
 */
export function places(q: {
  saves: SaveSlotSummary[]; activeSlot: number; careers: Record<number, CareerState | null | undefined>;
  online: OnlineSlot[] | null; check: OnlineCheck; replacing?: ReadonlySet<number>;
}): Place[] {
  return q.saves.map((s): Place => {
    const o = q.online?.find((x) => x.slot === s.slot) ?? null;
    const c = q.careers[s.slot] ?? null;
    if (s.wontOpen) return { ...blank(s.slot, "wont-open"), name: s.playerName ?? "", season: s.season ?? null };
    if (!s.empty) {
      const playing = s.slot === q.activeSlot;
      const other = o?.live && o.playerName && s.playerName && !sameName(o.playerName, s.playerName) && !q.replacing?.has(s.slot) ? o : null;
      if (c) return careerPlace(s.slot, c, { playing, other });
      return { ...blank(s.slot, "career"), playing, name: s.playerName ?? "", club: s.signed ? s.club ?? null : null, season: s.season ?? null, stars: s.starRating ?? null, retired: !!s.retired, other };
    }
    if (o?.wontOpen) return { ...blank(s.slot, "wont-open"), name: o.playerName ?? "", awayBroken: true };
    if (o?.live) {
      if (c) return careerPlace(s.slot, c, { away: true });
      return { ...blank(s.slot, "career"), away: true, name: o.playerName ?? "", club: o.signed ? o.club ?? null : null, season: o.season ?? null, retired: !!o.retired };
    }
    if (q.check === "checking") return blank(s.slot, "asking");
    if (q.check === "failed") return blank(s.slot, "no-signal");
    return blank(s.slot, "new");
  });
}
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** "Newcastle · Season 4 · Age 22" */
export function placeLine(p: Place): string {
  return [p.club ? menuClubName(p.club) : p.kind === "career" ? "On trial" : null, p.retired ? "Retired" : p.season ? `Season ${p.season}` : null, p.age !== null ? `Age ${p.age}` : null].filter(Boolean).join(" · ");
}

// ── the one small line ─────────────────────────────────────────────────────

export interface StateLine {
  state: "saved" | "saving" | "phone";
  words: string;
  /** The one button that fixes it. */
  fix: null | "sign-in" | "again" | "choose";
}
export const FIX_WORDS: Record<NonNullable<StateLine["fix"]>, string> = { "sign-in": "Sign in", again: "Try again", choose: "Choose" };

export function stateLine(p: Pick<Place, "playing" | "away" | "other">, q: {
  signedIn: boolean;
  /** There is a way to sign in from here. */
  canSignIn: boolean;
  times: SaveTimes | null;
  device: DeviceKind;
  /** Its uploads wait for a choice between two copies. */
  mustChoose?: boolean;
  /** "Try again" was tapped and is on its way. */
  trying?: boolean;
}): StateLine {
  const only = `Only on this ${q.device}`;
  if (p.away) return { state: "saved", words: "Saved", fix: null };
  if (q.trying) return { state: "saving", words: "Saving", fix: null };
  // two careers want this place: nothing goes up until one is picked
  if (p.other || (q.signedIn && q.mustChoose)) return { state: "phone", words: only, fix: "choose" };
  const safe = q.times?.online?.state === "safe";
  // this phone itself cannot keep it (it is full, or the browser says no): never called saved unless the account has it
  if (q.times && q.times.device === null && !safe) return { state: "phone", words: "Not saved", fix: "again" };
  if (!q.signedIn) return { state: "phone", words: only, fix: q.canSignIn ? "sign-in" : null };
  if (safe) return { state: "saved", words: "Saved", fix: null };
  // the one being played goes up by itself within a minute; another one waits for a tap
  if (q.times?.online?.state === "sending" && p.playing) return { state: "saving", words: "Saving", fix: null };
  return { state: "phone", words: only, fix: "again" };
}

// ── earlier saves ──────────────────────────────────────────────────────────

/** "Sat 8 Aug, before Man City": where in the career a save stopped. */
export function pointWords(c: CareerState): string {
  if (c.retired) return `Season ${c.season}, retired`;
  if (!hasClub(c)) return "On trial";
  try {
    const f = nextFixtureFor(c);
    if (f) return `${fixtureDateLabel(c.player.startYear, c.season, f.week, f.kind, divisionOf(c))}, before ${menuClubName(f.opponent)}`;
  } catch { /* an old save with no dates: the season and week do */ }
  return c.week ? `Season ${c.season}, week ${c.week}` : `Season ${c.season}`;
}

export interface Earlier {
  id: string;
  at: number;
  title: string;
  /** "Theo Brennan · Newcastle · Season 4" */
  who: string;
  /** "Kept yesterday, 21:14" */
  when: string;
  readable: boolean;
}

/** The rows of Go back to an earlier save, newest first. `decode` opens the ones this phone holds. */
export function earlierRows(rows: BackupRow[], decode: (id: string) => CareerState | null, now: number): Earlier[] {
  return rows.map((r) => {
    const c = r.where === "device" ? decode(r.id) : null;
    const when = whenWords(r.at, now);
    return {
      id: r.id, at: r.at, readable: r.readable,
      title: !r.readable ? "This one cannot be opened" : c ? pointWords(c) : `Season ${r.season}`,
      who: [r.playerName, r.club ? menuClubName(r.club) : "On trial", `Season ${r.season}`].join(" · "),
      when: `Kept ${/^(Today|Yesterday)/.test(when) ? when.charAt(0).toLowerCase() + when.slice(1) : when}`,
    };
  });
}

/** An empty place: the last career that was here, while it can still be brought back (30 days). */
export function bringBack(rows: BackupRow[], now: number): BackupRow | null {
  return rows.find((r) => r.readable && now - r.at < BACKUP_KEEP_MS) ?? null;
}

// ── two versions of a career ───────────────────────────────────────────────

export interface Version { where: string; place: Place; line: string; stats: string; when: string }

/** One side of "which one do you want to keep": where it was played, and how far it has got. */
export function version(slot: number, c: CareerState, where: string, savedAt: number, now: number): Version {
  const s = summariseSave(c as Parameters<typeof summariseSave>[0]);
  const played = c.careerStats?.appearances ?? s.matchesPlayed, goals = c.careerStats?.goals ?? 0;
  return {
    where, place: careerPlace(slot, c), when: savedAt > 0 ? whenWords(savedAt, now) : "",
    line: `Season ${c.season}, week ${c.week}`,
    stats: `${played} ${played === 1 ? "game" : "games"} · ${goals} ${goals === 1 ? "goal" : "goals"}`,
  };
}
