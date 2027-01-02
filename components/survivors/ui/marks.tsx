/** Small marks for the clock, the count and the money. Two inks: `currentColor` and cream. */
const Ball = ({ x, y, r }: { x: number; y: number; r: number }) => { const p = (k: number, a: number) => `${(x + Math.sin(a) * r * k).toFixed(2)},${(y - Math.cos(a) * r * k).toFixed(2)}`, A = [0, 1, 2, 3, 4].map((i) => (i * 2 * Math.PI) / 5); return <g><circle cx={x} cy={y} r={r} fill="#fdf8ea" stroke="#171416" strokeWidth={1.8} /><polygon points={A.map((a) => p(0.4, a)).join(" ")} fill="#171416" />{A.map((a) => <path key={a} d={`M${p(0.4, a)}L${p(0.78, a)}`} stroke="#171416" strokeWidth={r * 0.13} />)}{A.map((a) => <polygon key={a} points={[p(0.72, a), p(0.93, a - 0.34), p(0.96, a + 0.34)].join(" ")} fill="#171416" />)}</g>; };
const L = { fill: "none", stroke: "currentColor", strokeWidth: 4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
/** a man from the front, in one piece */
const Man = ({ x, y, k = 1, fill = "currentColor" }: { x: number; y: number; k?: number; fill?: string }) => <path transform={`translate(${x} ${y}) scale(${k})`} fill={fill} d="M-4.200-16a4.200 4.200 0 1 0 8.400 0a4.200 4.200 0 1 0-8.400 0ZM-6-10q6-3 12 0l2 11-3 1-1.500-6V5l1 14H1L0 8l-1 11h-3.500l1-14v-9L-5 2l-3-1Z" />;
const ART: Record<"coins" | "downs" | "goals" | "bosses" | "time" | "men" | "star" | "tick" | "lock" | "door", JSX.Element> = {
  coins: <><circle cx={24} cy={24} r={19} fill="currentColor" /><circle cx={24} cy={24} r={14} fill="none" stroke="#fdf8ea" strokeWidth={2.500} /><path fill="none" stroke="#fdf8ea" strokeWidth={3.600} d="M30 18q-2-4-6-3.500-5 .5-4.500 6l1 6q0 4-3 6h13M16 24.500h10" /></>,
  downs: <><path {...L} strokeWidth={3.500} d="M3 42h42" /><g transform="rotate(-72 20 34)"><Man x={24} y={32} k={1.05} /></g><path {...L} strokeWidth={3} d="M28 8l3 6M37 9l-3 6M42 16l-6 3" /></>,
  goals: <><path {...L} strokeWidth={4} d="M5 42V9h38v33" /><path stroke="currentColor" strokeWidth={1.600} d="M12 11v27M19 11v27M29 11v27M36 11v27M7 18h34M7 26h34M7 34h34" /><Ball x={25} y={31} r={9} /></>,
  bosses: <Man x={24} y={27} k={1.32} />,
  time: <><circle cx={24} cy={27} r={17} {...L} /><path {...L} d="M24 17v10l6 5M19 4h10M24 4v6" /></>,
  men: <><Man x={15} y={29} k={1} /><Man x={33} y={29} k={1} /></>,
  star: <path fill="currentColor" d="M24 3l6 14 15 1-11.500 10L37 43 24 35 11 43l3.500-15L3 18l15-1Z" />,
  tick: <path {...L} strokeWidth={7} d="M8 26l11 12L41 11" />,
  door: <><path {...L} strokeWidth={6} d="M7 43V22a17 17 0 0 1 34 0v21" /><path fill="currentColor" d="M24 18l9 11h-5v12h-8V29h-5Z" /></>,
  lock: <><path fill="currentColor" d="M9 22h30v22H9Z" /><path {...L} strokeWidth={5} d="M15 22v-7a9 9 0 0 1 18 0v7" /></>,
};
export type Art = keyof typeof ART;
export const Patch = ({ art }: { art: Art }) => <svg className="sv-art" viewBox="0 0 48 48" aria-hidden="true">{ART[art]}</svg>;
export const Arrow = () => <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 2l17 21H38v8H26v-8H15Z" fill="#fdf8ea" stroke="#171416" strokeWidth={3} strokeLinejoin="round" /></svg>;
export const Hand = () => <svg viewBox="0 0 60 72" aria-hidden="true"><path d="M22 38V10q0-6 5.500-6T33 10v20l14 4q7 2 6 10l-3 16q-1 8-9 8H28q-6 0-9-5L7 44q-2-5 2-7 4-1 7 2Z" fill="#fdf8ea" stroke="#171416" strokeWidth={3} strokeLinejoin="round" /></svg>;
