/** Beyond the fence: what is still to come, as evening turns to night. Drawn, so it costs no download. */
import type { ReactNode } from "react";
import type { SetId } from "../../lib/toss/types";
import { WORLDS } from "../../lib/toss/worlds";
import { shell } from "./shell";
import { ART } from "./worlds";

const W = 390, STEP = 172, TOP = 210;
/** Each is drawn standing on y = 0, going up to about -120; `lit` are the lamps and windows. */
interface Far { d: string; line?: string; lit?: [number, number, number, number][]; more?: ReactNode }
/** The first of these stands for the world after the last one that is built. */
const FAR: Far[] = [
  // The Stadium: floodlit
  { d: "M36 0V-46Q195-92 354-46V0ZM60-50 66-118H72L70-52ZM330-50 324-118H318L320-52ZM126-68 129-126H134L133-70ZM264-68 261-126H256L257-70ZM54-128H84V-114H54ZM306-128H336V-114H306ZM118-136H146V-122H118ZM244-136H272V-122H244Z", more: <><path d="M48-44Q195-84 342-44L330-36Q195-70 60-36Z" fill="#fff3d0" opacity=".85" /></>, lit: [[56, -126, 26, 10], [308, -126, 26, 10], [120, -134, 24, 10], [246, -134, 24, 10]] },
];
/** Lower ones are nearer and still catch the sunset; higher ones are far off in the dark. */
const mix = (a: number[], b: number[], k: number) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k)).join(" ")})`;
const tone = (i: number) => mix([38, 30, 44], [15, 18, 33], 0.6 + i * 0.2);
const DOTS = Array.from({ length: 46 }, (_, i) => [(i * 137.5) % W, ((i * i * 53.3) % 760) + 6, 0.5 + ((i * 7) % 5) * 0.16]);

/** `next`: the place on the way of the first world that is only a shape. */
export function Beyond({ next, go, near }: { next: number; go: (w: SetId) => void; /** how close the secret world is, 1 = open */ near: number }) {
  const moon = WORLDS.find((w) => w.secret && w.levels.length && ART[w.id]), open = near >= 1;
  const skip = 0, N = Math.min(FAR.length, WORLDS.filter((w, i) => i >= next && !w.secret).length), H = TOP + STEP * N + 190, base = (i: number) => TOP + STEP * (N - (i - skip)) - 20, far = FAR.map((f, i) => ({ f, i })).slice(0, N);
  return <div className="mw-far">
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
      <defs>
        <linearGradient id="mwsky" x2="0" y2="1"><stop offset="0" stopColor="#0b1024" /><stop offset=".3" stopColor="#1d2140" /><stop offset=".52" stopColor="#54395a" /><stop offset=".7" stopColor="#a65f4b" /><stop offset=".84" stopColor="#d99a5b" /><stop offset=".925" stopColor="#c99a62" /><stop offset="1" stopColor="#b98f5c" stopOpacity="0" /></linearGradient>
        <radialGradient id="mwlamp"><stop offset="0" stopColor="#fff2cc" stopOpacity=".75" /><stop offset=".3" stopColor="#ffdf9e" stopOpacity=".22" /><stop offset="1" stopColor="#ffd890" stopOpacity="0" /></radialGradient>
        {FAR.map((_, i) => <linearGradient key={i} id={`mwf${i}`} x2="0" y2="1"><stop offset="0" stopColor={tone(i)} /><stop offset="1" stopColor={tone(i)} stopOpacity="0" /></linearGradient>)}
      </defs>
      <rect width={W} height={H} fill="url(#mwsky)" />
      {DOTS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.7 * (1 - y / 800)} />)}
      {moon && <g>
        <circle cx="286" cy="150" r="104" fill="url(#mwlamp)" opacity={0.2 + 0.5 * near} />
        <circle cx="286" cy="150" r="50" fill={open ? "#f4ecd8" : "#3b4058"} />
        <g fill={open ? "#d8ccb2" : "#31364c"}><circle cx="268" cy="136" r="11" /><circle cx="300" cy="126" r="7" /><circle cx="304" cy="164" r="13" /><circle cx="276" cy="172" r="6" /><circle cx="322" cy="143" r="5" /></g>
        {!open && <circle cx="286" cy="150" r="58" fill="none" stroke="#ffc24a" strokeWidth="4" pathLength="1" strokeDasharray={`${near} 1`} transform="rotate(-90 286 150)" />}
      </g>}
      {[...far].reverse().map(({ f, i }) => <g key={i} transform={`translate(0 ${base(i)})`} fill={tone(i)}>
        {i === 0 && [70, 131, 259, 321].map((x) => <circle key={x} cx={x} cy="-124" r="86" fill="url(#mwlamp)" />)}
        <path d={f.d} />{f.line && <path d={f.line} fill="none" stroke={tone(i)} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />}<rect y="-1" width={W} height="96" fill={`url(#mwf${i})`} />
        {f.lit?.map(([x, y, w, h], k) => <rect key={k} x={x} y={y} width={w} height={h} fill="#fff6dc" opacity=".92" />)}{f.more}
      </g>)}
    </svg>
    {moon && open && <button className="mw-moonway" style={{ top: `${(92 / H) * 100}%` }} onClick={() => go(moon.id)}>{moon.name}</button>}
    {far.map(({ i }) => { const w = WORLDS[next + i], style = { top: `${((base(i) + 12) / H) * 100}%` }; return w.levels.length && ART[w.id] ? <button key={w.id} style={style} onClick={() => go(w.id)}>{w.name}</button> : /* the shops do not take an app that names things it has not got */ shell() ? null : <b key={w.id} style={style}>{w.name}</b>; })}
  </div>;
}
