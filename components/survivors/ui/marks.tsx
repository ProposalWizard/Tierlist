/** Little drawings sewn on the wool: one for every move and everything else you can pick. Two threads: `currentColor` and cream. */
import type { MoveId, PassiveId } from "@/lib/survivors/data";
const Ball = ({ x, y, r }: { x: number; y: number; r: number }) => { const p = (k: number, a: number) => `${(x + Math.sin(a) * r * k).toFixed(2)},${(y - Math.cos(a) * r * k).toFixed(2)}`, A = [0, 1, 2, 3, 4].map((i) => (i * 2 * Math.PI) / 5); return <g><circle cx={x} cy={y} r={r} fill="#fdf8ea" stroke="#171416" strokeWidth={1.8} /><polygon points={A.map((a) => p(0.4, a)).join(" ")} fill="#171416" />{A.map((a) => <path key={a} d={`M${p(0.4, a)}L${p(0.78, a)}`} stroke="#171416" strokeWidth={r * 0.13} />)}{A.map((a) => <polygon key={a} points={[p(0.72, a), p(0.93, a - 0.34), p(0.96, a + 0.34)].join(" ")} fill="#171416" />)}</g>; };
const L = { fill: "none", stroke: "currentColor", strokeWidth: 4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
/** a man from the front, in one piece */
const Man = ({ x, y, k = 1, fill = "currentColor" }: { x: number; y: number; k?: number; fill?: string }) => <path transform={`translate(${x} ${y}) scale(${k})`} fill={fill} d="M-4.200-16a4.200 4.200 0 1 0 8.400 0a4.200 4.200 0 1 0-8.400 0ZM-6-10q6-3 12 0l2 11-3 1-1.500-6V5l1 14H1L0 8l-1 11h-3.500l1-14v-9L-5 2l-3-1Z" />;
const ART: Record<MoveId | PassiveId | "coins" | "downs" | "goals" | "bosses" | "time" | "orange", JSX.Element> = {
  strike: <><path {...L} d="M5 14h13M3 24h12M5 34h13" /><Ball x={31} y={24} r={12} /></>,
  curler: <><path {...L} d="M9 40C2 20 14 6 28 8c12 2 14 18 3 21" /><path {...L} d="M37 21l-7 8 10 3" /><Ball x={12} y={38} r={7.5} /></>,
  freekick: <><Man x={9} y={27} k={0.95} /><Man x={39} y={27} k={0.95} /><g transform="rotate(38 24 14)"><Man x={24} y={18} k={0.8} /></g><Ball x={24} y={36} r={9} /></>,
  volley: <><path fill="currentColor" d="M24 46l-4-7-8 4 2-8-10-1 8-6-6-5 9-1 1-5h16l1 5 9 1-6 5 8 6-10 1 2 8-8-4Z" /><path {...L} strokeWidth={3} d="M14 3v7M34 3v7" /><Ball x={24} y={19} r={10.5} /></>,
  header: <><path fill="currentColor" d="M12 46c0-6 3-8 6-9v-4c-5-3-6-12-3-16 4-5 14-5 18 0 3 4 2 13-3 16v4c3 1 6 3 6 9Z" /><path {...L} strokeWidth={3} d="M4 20l5 3M44 20l-5 3M8 9l4 4M40 9l-4 4" /><Ball x={24} y={9} r={7.5} /></>,
  slide: <><path {...L} strokeWidth={3.500} d="M3 43h42M4 35h7M3 27h6" /><circle cx={16} cy={17} r={4.6} fill="currentColor" /><path fill="currentColor" d="M12 23l8-1 6 8 10 3 6-1 1 5-9 2-14-3-3 3h-6l4-6Z" /><path {...L} strokeWidth={3} d="M14 25l-6 9" /><Ball x={40} y={23} r={6} /></>,
  ups: <><circle cx={24} cy={24} r={15.500} {...L} strokeWidth={3} strokeDasharray="6 6" /><Man x={24} y={25} k={0.72} /><Ball x={24} y={8} r={6} /><Ball x={10} y={32} r={6} /><Ball x={38} y={32} r={6} /></>,
  onetwo: <><path {...L} d="M8 41L20 12l9 24L41 9" /><circle cx={20} cy={11} r={5} fill="currentColor" /><circle cx={29} cy={37} r={5} fill="currentColor" /><Ball x={39} y={11} r={7.5} /></>,
  power: <><path fill="currentColor" d="M13 3h14l-1 16 4 11 12 3q3 1 3 6v4H13l-2-16Z" /><path stroke="#fdf8ea" strokeWidth={2.600} fill="none" d="M12 24l15-3M29 33l5-3M34 35l4-3M13 38h32" /></>,
  pace: <><path fill="currentColor" d="M14 12l9-2 5 9 14 5q4 2 3 8l-1 3H15Z" /><path stroke="#fdf8ea" strokeWidth={2.600} fill="none" d="M26 21l5-3M31 24l4-4M15 30h30" /><path {...L} strokeWidth={3.500} d="M3 16h7M2 24h8M4 32h7" /><path fill="currentColor" d="M17 37h4v5h-4ZM27 37h4v5h-4ZM37 37h4v5h-4Z" /></>,
  stamina: <><path fill="currentColor" d="M3 18h42a21 21 0 0 1-42 0Z" /><path fill="#fdf8ea" d="M7 20h34a17 17 0 0 1-34 0Z" /><path fill="currentColor" d="M23 22v13q-6-1-9-5ZM25 22v13q6-1 9-5ZM21 21H10q0 4 3 7ZM27 21h11q0 4-3 7Z" /></>,
  touch: <><path {...L} strokeWidth={7} d="M9 7v14a13 13 0 0 0 26 0V7" transform="translate(2 0)" /><path stroke="#fdf8ea" strokeWidth={7} d="M11 5v7M37 5v7" /><Ball x={24} y={20} r={7.5} /><path {...L} strokeWidth={3} d="M24 40v5M13 38l-3 4M35 38l3 4" /></>,
  bag: <><path {...L} strokeWidth={3} d="M24 3q-5 5 0 9q5-4 0-9M24 12C10 16 5 26 7 36q2 9 17 9t17-9c2-10-3-20-17-24" /><Ball x={17} y={34} r={7.5} /><Ball x={31} y={34} r={7.5} /><Ball x={24} y={22} r={7.5} /></>,
  quick: <><path fill="currentColor" d="M12 22c-5-1-7-9-4-15s9-4 10 2-1 14-6 13ZM9 26l8 1q1 8-4 8-5-1-4-9ZM35 32c-5-1-7-9-4-15s9-4 10 2-1 14-6 13ZM32 36l8 1q1 8-4 8-5-1-4-9Z" /></>,
  coins: <><circle cx={24} cy={24} r={19} fill="currentColor" /><circle cx={24} cy={24} r={14} fill="none" stroke="#fdf8ea" strokeWidth={2.500} /><path fill="none" stroke="#fdf8ea" strokeWidth={3.600} d="M30 18q-2-4-6-3.500-5 .5-4.500 6l1 6q0 4-3 6h13M16 24.500h10" /></>,
  downs: <><path {...L} strokeWidth={3.500} d="M3 42h42" /><g transform="rotate(-72 20 34)"><Man x={24} y={32} k={1.05} /></g><path {...L} strokeWidth={3} d="M28 8l3 6M37 9l-3 6M42 16l-6 3" /></>,
  goals: <><path {...L} strokeWidth={4} d="M5 42V9h38v33" /><path stroke="currentColor" strokeWidth={1.600} d="M12 11v27M19 11v27M29 11v27M36 11v27M7 18h34M7 26h34M7 34h34" /><Ball x={25} y={31} r={9} /></>,
  bosses: <Man x={24} y={27} k={1.32} />,
  time: <><circle cx={24} cy={27} r={17} {...L} /><path {...L} d="M24 17v10l6 5M19 4h10M24 4v6" /></>,
  orange: <><circle cx={24} cy={26} r={18} fill="currentColor" /><path fill="#7fa04a" d="M24 9q2-7 10-6-1 7-10 6Z" /></>,
};
export type Art = keyof typeof ART;
export const Patch = ({ art }: { art: Art }) => <svg className="sv-art" viewBox="0 0 48 48" aria-hidden="true">{ART[art]}</svg>;
export const Arrow = () => <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 2l17 21H38v8H26v-8H15Z" fill="#fdf8ea" stroke="#171416" strokeWidth={3} strokeLinejoin="round" /></svg>;
export const Hand = () => <svg viewBox="0 0 60 72" aria-hidden="true"><path d="M22 38V10q0-6 5.500-6T33 10v20l14 4q7 2 6 10l-3 16q-1 8-9 8H28q-6 0-9-5L7 44q-2-5 2-7 4-1 7 2Z" fill="#fdf8ea" stroke="#171416" strokeWidth={3} strokeLinejoin="round" /></svg>;
