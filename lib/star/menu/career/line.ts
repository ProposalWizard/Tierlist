/**
 * THE BOTTOM LINE OF THE MAIN MENU (card E2; Harry, 30 Dec 2026: "bits at the bottom shouldnt take up 2 lines"). What
 * stands in it for each of the three layouts, and what goes behind More, so nothing that was on the menu is lost. Pure:
 * tests/star/careerMenu.mts measures every line against 360, 375, 390 and 430 px phones with the widths below.
 */
export type Design = 1 | 2 | 3;
export const DESIGNS: { id: Design; label: string; line: string }[] = [
  { id: 1, label: "One button", line: "Your career on a strip, one gold Continue, five small ones under it." },
  { id: 2, label: "Two cards", line: "Two big cards side by side, your career and Story mode, and one small line under them." },
  { id: 3, label: "Title screen", line: "Big words down the side, like the title screen of a console game." },
];
/** The one the game shows until Harry picks. */
export const MENU_DESIGN: Design = 2;

export type LineItem = "story" | "load" | "new" | "settings" | "hall" | "how" | "credits" | "play" | "more";
export const LINE_LABEL: Record<LineItem, string> = {
  story: "Story", load: "Load", new: "New career", settings: "Settings", hall: "Hall of Fame", how: "How to play", credits: "Credits", play: "Play Area", more: "More",
};
/** What there is to show: a career, story mode, settings, the Hall of Fame, the team's Play Area. */
export interface LineHas { career: boolean; story: boolean; settings: boolean; hall: boolean; play: boolean }

/** The line itself, and what More opens. Everything in LINE_LABEL that exists is in one of the two or is a big button. */
export function bottomLine(d: Design, has: LineHas): { line: LineItem[]; more: LineItem[] } {
  const small = (["hall", "how", "credits", "play"] as const).filter((i) => (i === "hall" ? has.hall : i === "play" ? has.play : true));
  if (d === 3) return { line: [...small], more: [] };
  const line = (["story", "load", "new", "settings"] as const).filter((i) => (i === "story" ? d === 1 && has.story : i === "new" ? has.career : i === "settings" ? has.settings : true));
  // nobody yet: the room that leaves goes to How to play
  return has.career ? { line: [...line, "more"], more: [...small] } : { line: [...line, "how", "more"], more: small.filter((i) => i !== "how") };
}

/** Letter widths of the system's heavy text at 1 px, the widest of the usual ones (Roboto, San Francisco, Segoe UI, bold). */
const WIDE: Record<string, number> = { " ": 0.28, i: 0.29, l: 0.29, t: 0.37, f: 0.37, r: 0.4, c: 0.54, s: 0.54, e: 0.58, a: 0.57, o: 0.61, d: 0.61, n: 0.6, w: 0.8, m: 0.9, M: 0.92, H: 0.75, N: 0.77, A: 0.71, C: 0.69, P: 0.67, S: 0.65, F: 0.58, L: 0.57, g: 0.61, h: 0.6, p: 0.61, v: 0.56, y: 0.56 };
export const textWide = (s: string, px: number) => Array.from(s).reduce((w, c) => w + (WIDE[c] ?? 0.62), 0) * px;
/** The sizes careerMenu.css gives the line (its test reads them there too): the margin each side, the letters' size, and the
 *  least space between two words. */
export const LINE_CSS = { side: 14, sideSmall: 10, px: 13, pxSmall: 12, gap: 6 } as const;
/** Does the line stand on one row of a phone this wide, with that space between every two words? (The icon ones share it
 *  equally, and one longer than its share takes what it needs: careerMenu.css .cm-line.) */
export function lineFits(items: LineItem[], vw: number): boolean {
  const small = vw < 375, px = small ? LINE_CSS.pxSmall : LINE_CSS.px, room = vw - 2 * (small ? LINE_CSS.sideSmall : LINE_CSS.side);
  return items.reduce((a, i) => a + textWide(LINE_LABEL[i], px), 0) + LINE_CSS.gap * 2 * (items.length - 1) <= room;
}
