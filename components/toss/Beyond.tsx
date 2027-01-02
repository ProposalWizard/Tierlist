/** Beyond the fence: what is still to come, as evening turns to night. Drawn, so it costs no download. */
import type { ReactNode } from "react";
import type { SetId } from "../../lib/toss/types";
import { WORLDS } from "../../lib/toss/worlds";
import { Chest, Star } from "./icons";
import { shell } from "./shell";
import { ART } from "./worlds";

const W = 390, STEP = 172, TOP = 330;
/** Each is drawn standing on y = 0, going up to about -120; `lit` are the lamps and windows. */
interface Far { d: string; line?: string; lit?: [number, number, number, number][]; more?: ReactNode }
/** The first of these stands for the world after the last one that is built. */
const FAR: Far[] = []; // none just now: every world on the way is built
/** Lower ones are nearer and still catch the sunset; higher ones are far off in the dark. */
const mix = (a: number[], b: number[], k: number) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k)).join(" ")})`;
const tone = (i: number) => mix([38, 30, 44], [15, 18, 33], 0.6 + i * 0.2);
const DOTS = Array.from({ length: 46 }, (_, i) => [(i * 137.5) % W, ((i * i * 53.3) % 760) + 6, 0.5 + ((i * 7) % 5) * 0.16]);

/** `next`: the place on the way of the first world that is only a shape. */
export function Beyond({ next, go, near, open, left }: { next: number; go: (w: SetId) => void; /** how close the secret world is, 0 to 1 */ near: number; /** it can be seen */ open: boolean; /** what it still wants */ left: { stars: number; hidden: number } }) {
  const moon = WORLDS.find((w) => w.secret && w.levels.length && ART[w.id]);
  const skip = 0, N = Math.min(FAR.length, WORLDS.filter((w, i) => i >= next && !w.secret).length), H = TOP + STEP * N + 190, base = (i: number) => TOP + STEP * (N - (i - skip)) - 20, far = FAR.map((f, i) => ({ f, i })).slice(0, N);
  return <div className="mw-far">
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
      <defs>
        <linearGradient id="mwsky" x2="0" y2="1"><stop offset="0" stopColor="#0b1024" /><stop offset=".3" stopColor="#1d2140" /><stop offset=".52" stopColor="#54395a" /><stop offset=".7" stopColor="#a65f4b" /><stop offset=".84" stopColor="#d99a5b" /><stop offset=".925" stopColor="#c99a62" /><stop offset="1" stopColor="#b98f5c" stopOpacity="0" /></linearGradient>
        <radialGradient id="mwlamp"><stop offset="0" stopColor="#fff2cc" stopOpacity=".75" /><stop offset=".3" stopColor="#ffdf9e" stopOpacity=".22" /><stop offset="1" stopColor="#ffd890" stopOpacity="0" /></radialGradient>
        <radialGradient id="mwray" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="166"><stop offset=".42" stopColor="#ffe7b0" stopOpacity=".5" /><stop offset="1" stopColor="#ffd890" stopOpacity="0" /></radialGradient>
        {FAR.map((_, i) => <linearGradient key={i} id={`mwf${i}`} x2="0" y2="1"><stop offset="0" stopColor={tone(i)} /><stop offset="1" stopColor={tone(i)} stopOpacity="0" /></linearGradient>)}
      </defs>
      <rect width={W} height={H} fill="url(#mwsky)" />
      {DOTS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.7 * (1 - y / 800)} />)}
      {moon && open && <g transform="translate(195 160)">
        <circle r="150" fill="url(#mwlamp)" opacity=".7" /><circle r="72" fill="#f4ecd8" />
        <g fill="#d8ccb2"><circle cx="-26" cy="-20" r="16" /><circle cx="20" cy="-35" r="10" /><circle cx="26" cy="20" r="19" /><circle cx="-14" cy="32" r="9" /><circle cx="52" cy="-10" r="7" /></g>
      </g>}
      {/* until then: a black shape in front of a light, and nobody says what it is */}
      {moon && !open && <g transform="translate(195 160)">
        <circle className="mw-halo" r="176" fill="url(#mwlamp)" /><g className="mw-rays">{Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 128 : 166; return <path key={i} d={`M${Math.cos(a - 0.09) * 72} ${Math.sin(a - 0.09) * 72}L${Math.cos(a) * r} ${Math.sin(a) * r}L${Math.cos(a + 0.09) * 72} ${Math.sin(a + 0.09) * 72}Z`} fill="url(#mwray)" />; })}</g>
        <circle className="mw-dark" r="76" fill="#05070f" /><circle r="76" fill="none" stroke="#fff3d6" strokeOpacity=".28" strokeWidth="2" />
        <circle r="76" fill="none" stroke="#ffc24a" strokeWidth="6" pathLength="1" strokeDasharray={`${near} 1`} transform="rotate(-90)" />
      </g>}
      {[...far].reverse().map(({ f, i }) => <g key={i} transform={`translate(0 ${base(i)})`} fill={tone(i)}>
        {i === 0 && [70, 131, 259, 321].map((x) => <circle key={x} cx={x} cy="-124" r="86" fill="url(#mwlamp)" />)}
        <path d={f.d} />{f.line && <path d={f.line} fill="none" stroke={tone(i)} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />}<rect y="-1" width={W} height="96" fill={`url(#mwf${i})`} />
        {f.lit?.map(([x, y, w, h], k) => <rect key={k} x={x} y={y} width={w} height={h} fill="#fff6dc" opacity=".92" />)}{f.more}
      </g>)}
    </svg>
    {moon && open && <button className="mw-moonway" style={{ top: `${(70 / H) * 100}%` }} onClick={() => go(moon.id)}>{moon.name}</button>}
    {moon && !open && <p className="mw-left" style={{ top: `${(262 / H) * 100}%` }} aria-label={`Something is hidden here. ${left.stars} stars and ${left.hidden} hidden things left.`}><span>{left.stars}<Star size={34} on /></span><span>{left.hidden}<Chest size={36} /></span><small>left</small></p>}
    {far.map(({ i }) => { const w = WORLDS[next + i], style = { top: `${((base(i) + 12) / H) * 100}%` }; return w.levels.length && ART[w.id] ? <button key={w.id} style={style} onClick={() => go(w.id)}>{w.name}</button> : /* the shops do not take an app that names things it has not got */ shell() ? null : <b key={w.id} style={style}>{w.name}</b>; })}
  </div>;
}
