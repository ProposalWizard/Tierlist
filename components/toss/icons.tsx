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
  under: <><path d="M2.5 5c6 1.700 13 1.700 19 0" /><path d="M5 6.300v5.200h5V6.600M14 6.600v3.400h4.500V6.200" /><path d="M2.500 20.500C9 14 15 14 21 18.500M17.300 19.400l3.900-.7-1.200-3.700" /></>,
  gnome: <><path d="M12 2.8 7.4 13h9.2L12 2.8Z" /><path d="M7.8 13c-.6 4 1.6 8 4.2 8s4.8-4 4.2-8" /></>,
  topple: <><path d="m3 17.6 10.2-4.4v8.8L3 17.6Z" /><path d="M13.200 14c4-.6 7.800 1.200 7.800 3.700s-3.800 4-7.800 3.700" /><path d="M7 9c2-3.500 6-4.500 9.500-2.500M16.800 3.600v3.200h-3.200" /></>,
  lid: <><path d="M6 10.500 7.200 21h9.600L18 10.500" /><path d="M5 10.500h14M6.500 7.800 18.600 3.600" />{ball(12, 6.200, 0.1)}</>,
  bounce: <><path d="M2.500 7C5 8.500 6 13 7 19c1.200-7.500 5-7.500 6.200 0 1-5 3.600-5 4.600 0" /><path d="M2.500 21h19" />{ball(20, 17.200, 2)}</>,
  tyre: <><circle cx="12" cy="14" r="7.200" /><circle cx="12" cy="14" r="3.200" /><path d="M12 6.800V2.500" /></>,
  left: <><path d="M14.500 21V9" strokeWidth="3" /><path d="M16 21.500C4 18 4 8 14 3.500M10.800 3l3.600.3-1 3.500" /></>,
  right: <><path d="M9.500 21V9" strokeWidth="3" /><path d="M8 21.500C20 18 20 8 10 3.500M13.200 3l-3.600.3 1 3.500" /></>,
  trampoline: <><path d="M3 14.500h18M5 14.500 4 21M19 14.500l1 6.500M12 14.500V21" /><path d="M7 9.500c1.500-6 8.500-6 10 0" />{ball(17.200, 10.800, 1.9)}</>,
  goal: <><path d="M3.500 20V6h17v14" /><path d="M8 6v11M12 6v11M16 6v11M3.500 10.500h17M3.500 15h17" strokeWidth="1" /></>,
  window: <><path d="M4 4h16v15H4zM12 4v15M4 11.500h8" />{ball(16, 11.500, 2.3)}</>,
  bowl: <><path d="M3.500 12.500h17C20 18 16.500 20.500 12 20.500S4 18 3.500 12.500Z" /><circle cx="9" cy="8.500" r="1.700" /><circle cx="13.500" cy="6" r="2.200" /></>,
  house: <path d="M3 11 12 3.500 21 11M5.500 9v11.500h13V9M10 20.500v-6h4v6" />,
  untouched: <><path d="M8.600 5.600 5 8.200l1.800 2.700 1.600-1V20h7.200V9.900l1.600 1L19 8.200l-3.600-2.600c-1.600 2-5.200 2-6.800 0Z" /><path d="M3 21 21 3" /></>,
});
export const Dare = ({ icon, size = 30 }: { icon: StarIcon; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{D[icon]}</svg>;

const STAR = "M12 1.900l3.100 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.800l-6.300 3.500L7 14.200 1.800 9.300l7.100-.9z";
export const Star = ({ size = 24, on }: { size?: number; on: boolean }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={on ? "mw-star on" : "mw-star"}><path d={STAR} strokeLinejoin="round" /></svg>;

const line = (d: ReactNode, size = 26) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.100" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>;
export const Again = ({ size }: { size?: number }) => line(<><path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500" /><path d="M19.800 3.200v4.300h-4.300" /></>, size);
export const Loud = ({ on }: { on: boolean }) => line(<><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500H4Z" fill="currentColor" />{on ? <path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11" /> : <path d="m16 9.500 5 5M21 9.500l-5 5" />}</>);
export const Back = () => line(<path d="M14.500 5 8 12l6.500 7" />, 24);
export const Eye = () => line(<path d="M8 5.500v13l10.500-6.500L8 5.500Z" fill="currentColor" />, 18);
/** The little ball you put spin on. */
export const SpinBall = () => (
  <svg viewBox="-50 -50 100 100" width="100%" height="100%" aria-hidden>
    <defs><radialGradient id="mwb" cx=".38" cy=".3" r=".8"><stop offset="0" stopColor="#fffaf0" /><stop offset=".6" stopColor="#e4d9c6" /><stop offset="1" stopColor="#7d705c" /></radialGradient><clipPath id="mwc"><circle r="44" /></clipPath></defs>
    <circle r="44" fill="url(#mwb)" />
    <g clipPath="url(#mwc)" fill="#1d1a17" stroke="#1d1a17" strokeWidth="1.500" strokeLinejoin="round">
      <path d="M0-15 14.300-4.600 8.800 12.100H-8.800L-14.300-4.600Z" />
      {[0, 72, 144, 216, 288].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M0-15V-29" fill="none" /><path d="M-9-36 0-29 9-36 7-50H-7Z" /><path d="M0-29-13-33M0-29 13-33" fill="none" strokeWidth="0" /></g>)}
    </g>
    <circle r="44" fill="none" stroke="rgba(0,0,0,.35)" strokeWidth="1.500" />
  </svg>
);
