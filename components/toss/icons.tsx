/** The dares, drawn: one line, one weight, readable at the size of a thumbnail. */
import type { ReactNode } from "react";
import type { StarIcon } from "../../lib/toss/types";
import { ART } from "./worlds";

const ball = (x: number, y: number, r = 2.6) => <circle cx={x} cy={y} r={r} fill="currentColor" stroke="none" />;
export const D: Record<StarIcon, ReactNode> = Object.assign({}, ...Object.values(ART).map((a) => a?.icons ?? {}), {
  in: <><path d="M5.5 12.5 7 21h10l1.5-8.5" />{ball(12, 12.6)}<path d="M12 3v4.6M9.8 5.6 12 7.8l2.2-2.2" /></>,
  straight: <><path d="M3.5 19C6 7.5 14 3.5 19.5 15" />{ball(19.5, 17.5)}</>,
  clean: <><path d="M4 17.5a8 2.9 0 0 0 16 0M4 17.5a8 2.9 0 0 1 4.2-2.55M20 17.5a8 2.9 0 0 0-4.2-2.55" />{ball(12, 13.6)}<path d="M12 3.2v6" /></>,
  shed: <><path d="M4 21V9.5L20 6v15M2.8 9.8 21.2 5.7M13 21v-8h4v8" />{ball(7.6, 14.4, 2.1)}</>,
  fence: <path d="M4 21V7l2-2 2 2v14M10 21V7l2-2 2 2v14M16 21V7l2-2 2 2v14M4 11h16M4 17h16" />,
  washing: <><path d="M2.5 4.5c6 1.6 13 1.6 19 0" /><path d="M8.6 5.6 5 8.2l1.8 2.7 1.6-1V20h7.2V9.9l1.6 1L19 8.2l-3.6-2.6c-1.6 2-5.2 2-6.8 0Z" /></>,
  over: <><path d="M2.5 17c4-15 15-15 19 0" /><path d="M12 21v-9M8 12h8" /></>,
  under: <><path d="M2.5 5c6 1.7 13 1.7 19 0" /><path d="M5 6.300v5.200h5V6.600M14 6.600v3.400h4.500V6.2" /><path d="M2.5 20.500C9 14 15 14 21 18.500M17.3 19.400l3.9-.7-1.2-3.7" /></>,
  gnome: <><path d="M12 2.8 7.4 13h9.2L12 2.8Z" /><path d="M7.8 13c-.6 4 1.6 8 4.2 8s4.8-4 4.2-8" /></>,
  topple: <><path d="m3 17.6 10.2-4.4v8.8L3 17.6Z" /><path d="M13.2 14c4-.6 7.8 1.2 7.8 3.700s-3.8 4-7.8 3.7" /><path d="M7 9c2-3.5 6-4.5 9.5-2.500M16.8 3.600v3.200h-3.2" /></>,
  lid: <><path d="M6 10.5 7.2 21h9.600L18 10.5" /><path d="M5 10.500h14M6.5 7.8 18.6 3.6" />{ball(12, 6.2, 0.1)}</>,
  bounce: <><path d="M2.5 7C5 8.5 6 13 7 19c1.2-7.5 5-7.5 6.2 0 1-5 3.6-5 4.6 0" /><path d="M2.5 21h19" />{ball(20, 17.2, 2)}</>,
  tyre: <><circle cx="12" cy="14" r="7.2" /><circle cx="12" cy="14" r="3.2" /><path d="M12 6.800V2.5" /></>,
  left: <><path d="M14.5 21V9" strokeWidth="3" /><path d="M16 21.500C4 18 4 8 14 3.500M10.8 3l3.6.3-1 3.5" /></>,
  right: <><path d="M9.5 21V9" strokeWidth="3" /><path d="M8 21.500C20 18 20 8 10 3.500M13.2 3l-3.6.3 1 3.5" /></>,
  trampoline: <><path d="M3 14.500h18M5 14.5 4 21M19 14.500l1 6.500M12 14.500V21" /><path d="M7 9.500c1.5-6 8.5-6 10 0" />{ball(17.2, 10.8, 1.9)}</>,
  goal: <><path d="M3.5 20V6h17v14" /><path d="M8 6v11M12 6v11M16 6v11M3.5 10.500h17M3.5 15h17" strokeWidth="1" /></>,
  window: <><path d="M4 4h16v15H4zM12 4v15M4 11.500h8" />{ball(16, 11.5, 2.3)}</>,
  bowl: <><path d="M3.5 12.500h17C20 18 16.5 20.5 12 20.500S4 18 3.5 12.500Z" /><circle cx="9" cy="8.5" r="1.7" /><circle cx="13.5" cy="6" r="2.2" /></>,
  house: <path d="M3 11 12 3.5 21 11M5.5 9v11.500h13V9M10 20.500v-6h4v6" />,
  untouched: <><path d="M8.6 5.6 5 8.200l1.8 2.7 1.6-1V20h7.200V9.900l1.6 1L19 8.200l-3.6-2.600c-1.6 2-5.2 2-6.8 0Z" /><path d="M3 21 21 3" /></>,
});
export const Dare = ({ icon, size = 30 }: { icon: StarIcon; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{D[icon]}</svg>;

const STAR = "M12 1.900l3.1 6.5 7.1.9-5.2 4.9 1.3 7.100L12 17.800l-6.3 3.500L7 14.2 1.8 9.300l7.1-.9z";
export const Star = ({ size = 24, on }: { size?: number; on: boolean }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={on ? "mw-star on" : "mw-star"}><path d={STAR} strokeLinejoin="round" /></svg>;

const line = (d: ReactNode, size = 26) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>;
export const Again = ({ size }: { size?: number }) => line(<><path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5" /><path d="M19.8 3.200v4.300h-4.3" /></>, size);
export const Loud = ({ on }: { on: boolean }) => line(<><path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500H4Z" fill="currentColor" />{on ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.500a7.8 7.8 0 0 1 0 11" /> : <path d="m16 9.5 5 5M21 9.500l-5 5" />}</>);
export const Line = ({ size = 28 }: { size?: number }) => line(<>{[[3.5, 19.5], [6.2, 13.8], [9.8, 9.2], [14, 7.2], [17.8, 9.2]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.5} fill="currentColor" stroke="none" />)}<circle cx="20.2" cy="15.5" r="2.3" /></>, size);
export const Magnet = ({ size = 28 }: { size?: number }) => line(<><path d="M5 4h4.500v8.500a2.5 2.5 0 0 0 5 0V4H19v8.500a7 7 0 0 1-14 0V4Z" /><path d="M5 8h4.500M14.5 8H19" /></>, size);
/** Something hidden: a little chest. */
export const Chest = ({ size = 28 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden><path d="M2.500 11V9.500a5 5 0 0 1 5-5h9a5 5 0 0 1 5 5V11Z" fill="#ffd36b" /><path d="M2.500 12.500h19V20h-19Z" fill="#ffc24a" /><path d="M9.700 9.800h4.600v5.400a2.300 2.300 0 0 1-4.600 0Z" fill="#3a2814" /></svg>;
export const Tick = ({ size = 28 }: { size?: number }) => line(<path d="m4 12.5 5.5 5.500L20 6.5" />, size);
export const Locker = () => line(<><path d="M5 3.500h14v17H5zM12 3.500v17" /><path d="M7.3 7h2.400M14.3 7h2.400M7.3 9.500h2.400M14.3 9.500h2.400M10 13.500v2M14 13.500v2" /></>, 27);
export const Back = () => line(<path d="M14.5 5 8 12l6.5 7" />, 24);
export const Eye = () => line(<path d="M8 5.500v13l10.5-6.500L8 5.500Z" fill="currentColor" />, 18);
/** A hand that points. The tip is 30 from its left, 4 from its top. */
export const Finger = () => <svg viewBox="0 0 48 60" width="62" height="78"><path d="M18 32V8a5 5 0 0 1 10 0v17l11.500 2.600A6 6 0 0 1 44 34l-2.400 14.500A10 10 0 0 1 31.700 57H24a10 10 0 0 1-8-4L4.700 38.500a4.600 4.600 0 0 1 6.800-6.100L18 38z" fill="#fff8ea" stroke="#14202c" strokeWidth="2.600" strokeLinejoin="round" /></svg>;
