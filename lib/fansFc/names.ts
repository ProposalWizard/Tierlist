/**
 * lib/fansFc/names.ts — the shirt-name check for Fans FC (Harry, 1 Dec 2026).
 *
 * A follower types /join-squad in the Discord with the name they want on
 * their shirt. This is the first filter (Discord AutoMod-like); a person still
 * checks every name in /admin/fans-fc before it shows anywhere.
 *
 * Rules: 1 to 16 characters after tidying, letters (any alphabet), numbers and
 * single spaces only, at least one letter, and no word from the blocked list
 * (also caught with look-alike digits: "sh1t", or spaced out: "s h i t").
 * Pure: no imports, no network.
 */

export const NAME_MAX = 16;

export type NameCheck =
  | { ok: true; name: string }
  | { ok: false; reason: "empty" | "long" | "chars" | "noLetter" | "word" };

/** Words never allowed in a shirt name. Short on purpose: a person reads every name too. */
const BLOCKED = [
  "fuck", "fuk", "shit", "cunt", "twat", "wank", "bollock", "dick", "cock", "piss", "bitch", "bastard",
  "slag", "whore", "slut", "prick", "arse", "penis", "vagina", "boob", "tits", "porn", "sex", "nude",
  "nazi", "hitler", "rape", "pedo", "paedo", "pedophil", "paedophil", "rapist", "nonce", "kkk", "isis", "retard", "spaz", "nigg", "nigga",
  "fag", "tranny", "paki", "chink", "kike", "coon", "wog", "gyp", "spic",
  "admin", "moderator", "knowitball", "official", "discord", "everyone", "here",
];
/** Blocked only as a whole word: they sit inside ordinary names (Arsenal, Essex, Dickson, Hancock, Fagan, Draper, Torpedo, Badminton). */
const WHOLE_WORD = new Set([
  "arse", "sex", "gyp", "wog", "coon", "here", "kkk", "isis", "fag", "dick", "cock", "tits", "spic", "paki",
  "rape", "pedo", "prick", "chink", "admin", "official",
]);
/** Real places and names that contain a blocked word; taken out before the check. */
const ALLOWED_INSIDE = ["scunthorpe", "penistone", "cockermouth", "dickinson", "hitchcock", "shitake"];

// Unicode-aware patterns, built with new RegExp so the ES5 type-check target accepts the "u" flag.
const MARKS = new RegExp("\\p{M}+", "gu");
const NOT_LETTER = new RegExp("[^\\p{L}]+", "u");
const ONLY_OK = new RegExp("^[\\p{L}\\p{N} ]+$", "u");
const A_LETTER = new RegExp("\\p{L}", "u");

const LOOKALIKE: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "9": "g", "@": "a", "$": "s" };

/** Lower case, look-alike digits turned into letters, accents dropped. */
export function plainLetters(s: string): string {
  return s
    .normalize("NFKD").replace(MARKS, "")
    .toLowerCase()
    .replace(/[0-9@$]/g, (c) => LOOKALIKE[c] ?? c);
}

/** Does this text carry a blocked word? */
export function hasBlockedWord(s: string): boolean {
  let plain = plainLetters(s);
  for (const ok of ALLOWED_INSIDE) plain = plain.split(ok).join(" ");
  const words = plain.split(NOT_LETTER).filter(Boolean);
  const squashed = words.join("");
  for (const w of BLOCKED) {
    if (WHOLE_WORD.has(w)) {
      if (words.includes(w)) return true;
      // spaced out letter by letter ("s e x") counts as the word
      if (words.every((x) => x.length === 1) && squashed.includes(w)) return true;
    } else if (squashed.includes(w)) {
      return true;
    }
  }
  return false;
}

/** Tidy and check a shirt name. */
export function checkShirtName(raw: unknown): NameCheck {
  if (typeof raw !== "string") return { ok: false, reason: "empty" };
  const name = raw.normalize("NFC").replace(/\s+/g, " ").trim();
  if (!name) return { ok: false, reason: "empty" };
  if (Array.from(name).length > NAME_MAX) return { ok: false, reason: "long" };
  if (!ONLY_OK.test(name)) return { ok: false, reason: "chars" };
  if (!A_LETTER.test(name)) return { ok: false, reason: "noLetter" };
  if (hasBlockedWord(name)) return { ok: false, reason: "word" };
  return { ok: true, name };
}

/** What the bot says back when a name is turned down. */
export const NAME_REASON: Record<Exclude<NameCheck, { ok: true }>["reason"], string> = {
  empty: "Type the name you want on your shirt.",
  long: `That name is too long. ${NAME_MAX} characters at most.`,
  chars: "Only letters, numbers and spaces, please.",
  noLetter: "Your name needs at least one letter.",
  word: "We can't put that on a shirt. Try another name.",
};

export const POSITIONS = ["GK", "DEF", "MID", "FWD"] as const;
export type FansPosition = (typeof POSITIONS)[number];
export const POSITION_WORDS: Record<FansPosition, string> = { GK: "Goalkeeper", DEF: "Defender", MID: "Midfielder", FWD: "Forward" };

export function parsePosition(v: unknown): FansPosition | null {
  if (typeof v !== "string") return null;
  const s = v.trim().toUpperCase();
  return (POSITIONS as readonly string[]).includes(s) ? (s as FansPosition) : null;
}
