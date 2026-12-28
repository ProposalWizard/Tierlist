/**
 * YELLOW AND RED CARDS (card M10, Dec 2026; Harry, 21 Oct 2026: "real effect").
 *
 * Their men and your team-mates can be booked or sent off; you can't be yet.
 * Real rates (docs/plans/2026-10-21-sim-formula-rebuild.md, 1,941 matches):
 * 3.8 yellows a match and a red in one match of six, most of them a second
 * yellow. A side down to ten has less of the ball, makes fewer chances and
 * gives more away until the end (hiddenMatch.ts reads `menDown`).
 *
 * The unseen match rolls them minute by minute, the side without the ball far
 * more often, and more of them as the game goes on. It knows men by SLOT (0 is
 * the first defender), and `manInSlot` finds who that is on a real team sheet,
 * so the same man gets both his yellows and never scores once he has gone.
 *
 * Pure. Tests: tests/star/cards.mts.
 */

export type CardSide = "user" | "opponent";
export type CardKind = "yellow" | "second" | "red";
export interface Booking { side: CardSide; kind: CardKind; slot: number; minute: number }
/** A card on a commentary event. `line` is the words with {man} for his name. */
export interface CardEvent extends Booking { line: string }

/** Yellows a minute, both sides, at the middle of the match. */
const YELLOW_RATE = 0.0415;
/** Of the bookings that would be first ones, how many are straight reds. */
const STRAIGHT_RED = 0.014;
/** The side without the ball does this much of the fouling. */
const FOULER_SHARE = 0.68;
/** A booked man is careful: this much as likely to be booked again. */
const CAREFUL = 0.26;
/** A foul that wins you a penalty or a free kick at goal: how often it is a card. */
export const BAD_FOUL_CARD = 0.3;

/** How likely each outfield man is to be booked, back to front. Nine of yours (you are the tenth), ten of theirs. */
const SLOT_WEIGHT: Record<CardSide, number[]> = {
  user: [1.1, 1.2, 1.2, 1.1, 1.4, 1.1, 0.8, 0.7, 0.7],
  opponent: [1.1, 1.2, 1.2, 1.1, 1.4, 1.1, 1.0, 0.7, 0.7, 0.7],
};
/** The number on his back when there is no team sheet to name him from. */
const SHIRT = [2, 5, 6, 3, 4, 8, 10, 7, 11, 9];

const LINES: Record<CardKind, string[]> = {
  yellow: [
    "Yellow for {man}. He can't believe it. Everybody else can.",
    "{man}'s in the book. Late, that. Very late.",
    "{man} goes in the book. He's saying he got the ball. He didn't.",
    "Yellow card, {man}. He's clapping the ref. Don't clap the ref.",
    "That's a booking for {man}. He nearly had the shirt off him.",
    "{man} boots the ball away. Yellow. What did he think would happen?",
    "{man}. Yellow card. He's doing the face. \"Me?\" Yes, you.",
    "The ref wants a word with {man}. And here's the yellow.",
    "{man} pulls him back. Doesn't even hide it. Yellow.",
    "Yellow. {man}. He's still explaining it to the linesman.",
  ],
  second: [
    "Second yellow! {man}'s off! {club} are down to {men}.",
    "{man} again... that's two. He's off! {club} are down to {men}.",
    "Oh, you daft... {man}'s gone for a second yellow. {club} are down to {men}.",
  ],
  red: [
    "Red card! Straight red! {man}'s off. {club} are down to {men}.",
    "Oh, that's a bad one. {man} knows it is. Red card. {club} are down to {men}.",
  ],
};

/** Quiet lines while a side is short. The {club} is whoever has the ball. */
const SHORT_OWN = [
  "{club} are a man short, and you can see where he was.",
  "Everybody at {club}'s doing somebody else's job.",
  "{club} have got everybody back. It isn't enough people.",
  "One up front for {club}. He's waving. Nobody's coming.",
];
const SHORT_THEIRS = [
  "There's loads of room for {club} now. Loads.",
  "{club} have got the extra man. They keep forgetting which one he is.",
  "The gaps are getting bigger. {club} go again.",
  "{club} move it side to side. They're making them run.",
];
export const TEN_MEN_LINES: readonly string[] = [...SHORT_OWN, ...SHORT_THEIRS];
/** Lines that are true while the men aren't level, for the side on the ball. */
export function tenMenLines(ownDown: number, otherDown: number): string[] {
  return ownDown > otherDown ? SHORT_OWN : otherDown > ownDown ? SHORT_THEIRS : [];
}

const off = (b: Booking) => b.kind !== "yellow";
/** How many men each side has lost. */
export function menDown(bookings: readonly Booking[] | undefined): Record<CardSide, number> {
  const d = { user: 0, opponent: 0 };
  for (const b of bookings ?? []) if (off(b)) d[b.side]++;
  return d;
}

/** The most men one side can lose. */
const MOST_OFF = 2;

/** Book somebody on this side. Null when it comes to nothing (they have lost enough men). */
export function book(bookings: readonly Booking[] | undefined, side: CardSide, minute: number, rng: () => number): { bookings: Booking[]; card: CardEvent; text: string } | null {
  const all = bookings ?? [];
  const gone = new Set(all.filter((b) => b.side === side && off(b)).map((b) => b.slot));
  const booked = new Set(all.filter((b) => b.side === side && b.kind === "yellow").map((b) => b.slot));
  const weights = SLOT_WEIGHT[side].map((w, i) => (gone.has(i) ? 0 : booked.has(i) ? w * CAREFUL : w));
  let u = rng() * weights.reduce((a, b) => a + b, 0);
  let slot = weights.findIndex((w) => (u -= w) < 0);
  if (slot < 0) slot = weights.findIndex((w) => w > 0);
  const kind: CardKind = booked.has(slot) ? "second" : rng() < STRAIGHT_RED ? "red" : "yellow";
  if (kind !== "yellow" && gone.size >= MOST_OFF) return null;
  const bank = LINES[kind];
  // Off the first booking's minute and how many there have been: no line twice in a match.
  const line = bank[((all[0]?.minute ?? minute) + all.filter((b) => b.kind === kind).length) % bank.length]
    .replace("{men}", gone.size ? "nine" : "ten");
  const b: Booking = { side, kind, slot, minute };
  return { bookings: [...all, b], card: { ...b, line }, text: line.replaceAll("{man}", `{club}'s No. ${SHIRT[slot]}`) };
}

/** Does this minute bring a card, and for whom? One random number. */
export function cardThisMinute(minute: number, ball: CardSide, quality: number, rng: () => number): CardSide | null {
  const rate = YELLOW_RATE * (0.45 + 1.1 * Math.min(1, minute / 90));
  const u = rng();
  if (u >= rate) return null;
  // The weaker side chases, so it fouls a bit more (quality: + when you are the better side).
  const yours = (ball === "user" ? 1 - FOULER_SHARE : FOULER_SHARE) - quality * 0.12;
  return u < rate * yours ? "user" : "opponent";
}

// ── Who that is on a real team sheet ────────────────────────────────────────

const LINE_OF: Record<string, number> = { CB: 0, LB: 0, RB: 0, CDM: 1, CM: 2, CAM: 3, LW: 3, RW: 3, ST: 4 };
/** The man in this slot: the outfield players back to front. `xi` is the side as it kicked off, without you. */
export function manInSlot<T extends { position: string }>(xi: readonly T[], slot: number): T | null {
  const men = xi.filter((p) => p.position !== "GK").map((p, i) => ({ p, i }))
    .sort((a, b) => (LINE_OF[a.p.position] ?? 2) - (LINE_OF[b.p.position] ?? 2) || a.i - b.i);
  return men[slot]?.p ?? null;
}
/** The side without anybody sent off before this minute. */
export function stillOn<T extends { position: string }>(xi: T[], bookings: readonly Booking[] | undefined, side: CardSide, minute = Infinity): T[] {
  const gone = (bookings ?? []).filter((b) => b.side === side && off(b) && b.minute < minute).map((b) => manInSlot(xi, b.slot));
  return gone.length ? xi.filter((p) => !gone.includes(p)) : xi;
}
