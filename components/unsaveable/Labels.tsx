/** Unsaveable: the six labels round the goal, and the small drawn marks. */
import type { CSSProperties } from "react";
import { condition, type Condition } from "@/lib/unsaveable/data";
import type { Square } from "@/lib/unsaveable/game";
import { fit } from "@/lib/unsaveable/fit";
import { flagMarkup } from "@/lib/star/nationFlags";

const star = (cx: number, cy: number, r: number) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.42 : r; return `${(cx + q * Math.cos(a)).toFixed(2)},${(cy + q * Math.sin(a)).toFixed(2)}`; }).join(" ");
/** The few flags the site's own set does not draw yet (30 x 20). */
const FLAGS: Record<string, string> = {
  Mali: '<path fill="#14b53a" d="M0 0h10v20H0z"/><path fill="#fcd116" d="M10 0h10v20H10z"/><path fill="#ce1126" d="M20 0h10v20H20z"/>',
  Gabon: '<path fill="#009e60" d="M0 0h30v7H0z"/><path fill="#fcd116" d="M0 6.7h30v6.7H0z"/><path fill="#3a75c4" d="M0 13.3h30V20H0z"/>',
  Togo: `<path fill="#006a4e" d="M0 0h30v20H0z"/><path fill="#ffce00" d="M0 4h30v4H0zM0 12h30v4H0z"/><path fill="#d21034" d="M0 0h12v12H0z"/><polygon fill="#fff" points="${star(6, 6.2, 4)}"/>`,
  Venezuela: `<path fill="#ffcc00" d="M0 0h30v7H0z"/><path fill="#00247d" d="M0 6.7h30v6.7H0z"/><path fill="#cf142b" d="M0 13.3h30V20H0z"/>${[9, 12, 15, 18, 21].map((x) => `<polygon fill="#fff" points="${star(x, 11 - Math.abs(3 - Math.abs(x - 15)) * 0.35, 1.2)}"/>`).join("")}`,
  "South Korea": '<path fill="#fff" d="M0 0h30v20H0z"/><g transform="rotate(-33 15 10)"><path fill="#cd2e3a" d="M10 10a5 5 0 0 1 10 0z"/><path fill="#0047a0" d="M10 10a5 5 0 0 0 10 0z"/><circle cx="12.5" cy="10" r="2.5" fill="#cd2e3a"/><circle cx="17.5" cy="10" r="2.5" fill="#0047a0"/></g><path stroke="#111" stroke-width=".9" d="M4 5.6l2.4-3.4M5.2 6.4l2.4-3.4M6.4 7.2l2.4-3.4M21.2 16.2l2.4-3.4M22.4 17l2.4-3.4M23.6 17.8l2.4-3.4M21.2 3.8l2.4 3.4M22.4 3l2.4 3.4M23.6 2.2l2.4 3.4M4 14.4l2.4 3.4M5.2 13.6l2.4 3.4M6.4 12.8l2.4 3.4"/>',
  "DR Congo": `<path fill="#007fff" d="M0 0h30v20H0z"/><path stroke="#f7d618" stroke-width="7" d="M-2 21L32-1"/><path stroke="#ce1021" stroke-width="4.600" d="M-2 21L32-1"/><polygon fill="#f7d618" points="${star(6, 5.6, 3.6)}"/>`,
  Bosnia: `<path fill="#002395" d="M0 0h30v20H0z"/><path fill="#fecb00" d="M9 0h17v20z"/>${[0, 1, 2, 3, 4, 5].map((i) => `<polygon fill="#fff" points="${star(7.4 + i * 3.4, 1.4 + i * 4, 1.5)}"/>`).join("")}`,
  "South Africa": '<path fill="#de3831" d="M0 0h30v10H0z"/><path fill="#002395" d="M0 10h30v10H0z"/><path stroke="#fff" stroke-width="6.600" fill="none" d="M0 0l14 10L0 20M14 10h16"/><path stroke="#007a4d" stroke-width="4" fill="none" d="M0 0l14 10L0 20M14 10h16"/><path fill="#ffb612" d="M0 3.800L8.700 10 0 16.200z"/><path fill="#111" d="M0 5.400L6.400 10 0 14.600z"/>',
};

/** A shorter name where a label is narrow. */
const SHORT: Record<string, string> = { shw: "Sheff Wed", shu: "Sheff Utd", nyr: "NY Red Bulls", nyc: "New York City", tal: "6ft 4in or more", sml: "5ft 7in or less", b10: "Top 10 finish", ets: "English league", lib: "Libertadores", bs3: "3 of the Big Six", cMAN: "Greater Manchester" };
export const bigOf = (c: Condition) => SHORT[c.id] ?? c.big;
/** "Played for Barcelona" */
export const wordsOf = (c: Condition) => { if (c.full) return c.full;  const s = `${c.small} ${bigOf(c)}`; return s[0].toUpperCase() + s.slice(1); };

/** What a square asks for, piece by piece. Its own rule (`own`) is added to the two labels, or stands in for one of them. */
export function asks(s: Square): { t: string; own?: boolean; or?: boolean }[] {
  const side = { t: wordsOf(condition(s.side)) }, top = { t: wordsOf(condition(s.top)) }, f = s.fixed;
  if (!f?.own) return [side, top];
  const own = { t: wordsOf(condition(f.own)), own: true }, or = { ...own, or: true };
  return { and: [side, top, own], top: [side, own], side: [top, own], ortop: [side, top, or], orside: [top, side, or] }[f.how!];
}
export const asked = (s: Square) => asks(s).map((x, i) => `${i ? (x.or ? " or " : " and ") : ""}${x.t}`).join("");

/** Club colours, or gold for something won. A nation gets its flag beside the words instead. */
const won = (c: Condition) => /^(won|top scorer|Ballon|players' vote)/.test(c.small), marked = (c: Condition) => c.kind === "club" || won(c);
function Mark({ id }: { id: string }) {
  const c = condition(id);
  if (!marked(c)) return null;
  const [a, b] = won(c) ? ["#ffd84d", "#f0a100"] : c.look.split(" ").map((x) => `#${x}`);
  return <span className="us-mark" style={{ "--a": a, "--b": b } as CSSProperties} />;
}
const Flag = ({ id }: { id: string }) => <svg className="us-flag" viewBox="0 0 30 20" aria-hidden dangerouslySetInnerHTML={{ __html: FLAGS[condition(id).big] ?? flagMarkup(condition(id).big) }} />;

/** The small words on a label, where the full ones would not fit. */
const SMALL: Record<string, string> = { cap: "for country", ets: "top scorer", uts: "top scorer", pic: "top scorer", f1h: "Pelé's list", hyp: "name with a", ini: "names share a" };
/** Room across at full size, in hundredths of the letters: along the top, down the side, down the side beside club colours. */
const ROOM = { top: 385, side: 305, mark: 272 };
export function Label({ id, on, cover, side, style }: { id: string; on?: boolean; cover?: boolean; side?: boolean; style?: CSSProperties }) {
  const c = condition(id), big = bigOf(c), f = fit(big, side ? (marked(c) ? ROOM.mark : ROOM.side) : ROOM.top), small = SMALL[id] ?? (side ? c.small.replace(/ the$/, "") : c.small);
  return (
    <div className={`us-label ${side ? "side" : "top"}${on ? " on" : ""}${cover ? " cover" : ""}${marked(c) ? " mk" : ""}${f.two ? "" : " one"}`} style={{ ...style, "--k": f.k.toFixed(3) } as CSSProperties}>
      <Mark id={id} /><small>{c.kind === "nation" && <Flag id={id} />}{small && small[0].toUpperCase() + small.slice(1)}</small><b>{big}</b>
    </div>
  );
}

/** "Virgil" + "van Dijk": the name people shout goes big. */
const SMALL_WORDS = new Set(["van", "von", "de", "da", "do", "dos", "del", "der", "den", "di", "el", "al", "la", "le", "ter", "ten", "bin", "ben", "st", "st."]);
function splitName(name: string): [string, string] {
  const w = name.split(" ");
  let i = w.length - 1;
  while (i > 1 && SMALL_WORDS.has(w[i - 1].toLowerCase())) i--;
  return i < 1 ? ["", name] : [w.slice(0, i).join(" "), w.slice(i).join(" ")];
}
/** A goal in its square: his name, in the colour of how rare he was (0 = tap-in, 4 = worldie). */
export function Tile({ name, tier, foot }: { name: string; tier: number; foot?: string }) {
  const [first, last] = splitName(name), { k } = fit(last, 335);
  return <span className={`us-tile t${tier}`} style={{ "--k": k.toFixed(3) } as CSSProperties}>{first && <small>{first}</small>}<b>{last}</b>{foot && <em>{foot}</em>}</span>;
}

const line = { fill: "none", stroke: "currentColor", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
export const Arrow = () => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path {...line} strokeWidth="2.800" d="M15 4.500L7.500 12l7.500 7.500" /></svg>;
export const Cross = () => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path {...line} strokeWidth="2.800" d="M5.500 5.500l13 13M18.500 5.500l-13 13" /></svg>;
export const SoundIcon = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M3.500 9.300v5.400h3.800L12 19V5L7.300 9.300z" fill="currentColor" />{on ? <path {...line} strokeWidth="2.200" d="M15.500 9a4.300 4.300 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" /> : <path {...line} strokeWidth="2.200" d="M16 9.500l5 5M21 9.500l-5 5" />}</svg>;
/** A keeper's glove: one for each obvious name he knows. */
export const Glove = ({ on = true, size = 22 }: { on?: boolean; size?: number }) => <svg viewBox="0 0 24 28" width={size} height={size * 1.167} aria-hidden style={{ opacity: on ? 1 : 0.26 }}><path d="M5 26.500v-6.300C2.800 17.800 1 14.700 1 12.600c0-1.300 1.900-1.900 2.800-.7l2.100 2.900L4.700 5.300c-.2-1.900 2.500-2.300 2.900-.5l1.500 7.100L9 2.700C9 .8 11.900.8 12 2.700l.4 9.100 1.200-8c.3-1.900 3.100-1.500 3 .4l-.6 8.500 2.200-5.400c.7-1.700 3.200-.9 2.700.9-1 4-1.300 8.200-3.900 12v6.300z" fill="currentColor" /><path d="M5 22.600h12" stroke="#05080f" strokeWidth="1.600" /></svg>;
/** Won, or not yet. */
export const Star = ({ on, size = 16 }: { on: boolean; size?: number }) => <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden><polygon points={star(10, 10.6, 9.4)} fill={on ? "#ffd84d" : "#3a4866"} /></svg>;
export const Lock = () => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path {...line} strokeWidth="2.400" d="M8 11V8a4 4 0 0 1 8 0v3" /><rect x="5.500" y="11" width="13" height="9.500" rx="1.500" fill="currentColor" /></svg>;
export const Delete = () => <svg viewBox="0 0 28 20" width="27" height="19" aria-hidden><path {...line} strokeWidth="2.200" d="M9.500 2.500h15v15h-15L3 10z" /><path {...line} strokeWidth="2.200" d="M13.700 7l6 6M19.700 7l-6 6" /></svg>;
export const Tick = ({ ok }: { ok: boolean }) => <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden><path {...line} strokeWidth="3.200" d={ok ? "M4 10.500l4 4L16.500 5.500" : "M5 5l10 10M15 5L5 15"} /></svg>;
const icon = { viewBox: "0 0 24 24", width: 25, height: 25, "aria-hidden": true } as const;
export const MoreIcon = () => <svg {...icon}><circle {...line} strokeWidth="2.200" cx="12" cy="12" r="9.300" /><path fill="currentColor" d="M12 8.200l3.700 2.700-1.400 4.300H9.700l-1.400-4.300z" /><path {...line} strokeWidth="1.800" d="M12 8V3.200M15.900 10.800l4.600-1.500M14.400 15.500l2.800 3.900M9.600 15.500l-2.800 3.900M8.100 10.800L3.500 9.300" /></svg>;
export const ShirtIcon = () => <svg {...icon}><path fill="currentColor" d="M8.300 3L2 6.600l2.300 4.700 2.500-1.200V21h10.400V10.100l2.500 1.200L22 6.600 15.700 3c-.8 1.500-2.100 2.200-3.700 2.200S9.100 4.500 8.300 3z" /></svg>;
export const AskIcon = () => <svg {...icon}><circle {...line} strokeWidth="2.200" cx="12" cy="12" r="9.300" /><path {...line} strokeWidth="2.400" d="M9.300 9.600a2.800 2.800 0 1 1 4 2.500c-.9.500-1.300 1-1.300 1.900" /><circle cx="12" cy="17" r="1.400" fill="currentColor" /></svg>;
export const ListIcon = () => <svg {...icon}><path {...line} strokeWidth="2.400" d="M4 6h1M9 6h11M4 12h1M9 12h11M4 18h1M9 18h11" /></svg>;
