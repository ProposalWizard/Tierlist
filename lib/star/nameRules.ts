/**
 * WHICH NAMES THE GAME REFUSES (card F1, Harry's pick: "slurs and hate only").
 *
 * Cheeky names stay ("Big Bollocks" is fine): only slurs and hate are turned
 * away, in your first name, last name and nickname, on an ad's landing page,
 * and again when a career is shared by a link. The leaderboard keeps its own,
 * stricter list (legendBoard.ts), and so do the Fans FC shirts (lib/fansFc).
 *
 * Words are matched WHOLE (but for the three in INSIDE), so real names that carry one inside are safe
 * (Whitler, Fagan, Cooney, Spicer), and so is Nigeria. Look-alike digits
 * ("n1..."), stretched letters and a word split over spaces or over the first
 * and last name all count. To add a word: one line in WORDS.
 *
 * Pure: safe on the server and in a test (tests/star/nameRules.mts).
 */
import { plainLetters } from "@/lib/fansFc/names";

const WORDS = [
  "nigger", "niggers", "nigga", "niggas", "niggaz", "nignog", "sandnigger", "coon", "coons", "darkie", "darky", "jigaboo", "golliwog",
  "paki", "pakis", "wog", "wogs", "raghead", "towelhead", "chink", "chinks", "chinky", "gook", "gooks", "spic", "spics", "wetback", "kike", "kikes",
  "pikey", "pikeys", "gypo", "gyppo", "faggot", "faggots", "fag", "fags", "tranny", "trannies", "retard", "retards", "retarded", "spastic", "spaz", "mongoloid",
  "nazi", "nazis", "neonazi", "hitler", "adolfhitler", "siegheil", "heilhitler", "kkk", "kukluxklan", "whitepower", "1488",
];
const HATE = "(?:kill|gas|hate|fuck|lynch|death ?to) ?(?:all ?)?(?:the ?)?(?:jews?|muslims?|blacks?|gays?|asians?|arabs?|immigrants?|trans|women)";

const plain = (s: string) => plainLetters(s.replace(/[!|ı]/g, "i"));
/** "coon" also catches "cooooon", never "con". */
const stretchy = (w: string) => plain(w).replace(/(.)\1*/g, (run) => `${run[0]}{${run.length},}`);
const WORD = new RegExp(`^(?:${WORDS.map(stretchy).join("|")})$`);
/** These sit inside no real name, so letters stuck on either side do not save them ("xN...x"). Never add a word a surname can hold (Whitler). */
const INSIDE = new RegExp(["nigger", "nigga", "faggot"].map(stretchy).join("|"));
const HATE_IN = new RegExp(`(?:^| )${HATE}(?: |$)`);
const NOT_LETTER = new RegExp("[^\\p{L}]+", "u");

/** Is there a slur or hate in this? */
export function hatefulName(text: string): boolean {
  const words = plain(text).split(NOT_LETTER).filter(Boolean);
  // each word, the whole thing with its spaces taken out, and the hate phrases
  return words.some((w) => WORD.test(w) || INSIDE.test(w)) || WORD.test(words.join("")) || HATE_IN.test(words.join(" "));
}

export type NameField = "first" | "last" | "nickname";
/** The box to point at, or null when the name is fine. A slur split over first and last points at the last name. */
export function refusedName(n: { first?: string; last?: string; nickname?: string }): NameField | null {
  const first = n.first ?? "", last = n.last ?? "";
  if (hatefulName(first)) return "first";
  if (hatefulName(last) || hatefulName(`${first} ${last}`)) return "last";
  return hatefulName(n.nickname ?? "") ? "nickname" : null;
}

export const NAME_REFUSED = "That name isn't allowed. Try another.";

/** A shared career's own name (anything the phone or the database could hold). */
export function careerNameRefused(career: unknown): boolean {
  const p = (career as { player?: { firstName?: unknown; lastName?: unknown; nickname?: unknown } } | null)?.player;
  const s = (v: unknown) => (typeof v === "string" ? v : "");
  return !!p && refusedName({ first: s(p.firstName), last: s(p.lastName), nickname: s(p.nickname) }) !== null;
}
