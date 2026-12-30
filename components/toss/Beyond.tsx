/** Beyond the fence: the nine worlds still to come, as evening turns to night. Drawn, so it costs no download. */
import type { ReactNode } from "react";
import type { SetId } from "../../lib/toss/types";
import { WORLDS } from "../../lib/toss/worlds";
import { shell } from "./shell";
import { ART } from "./worlds";

const W = 390, STEP = 172, TOP = 210;
/** Each is drawn standing on y = 0, going up to about -120; `lit` are the lamps and windows. */
interface Far { d: string; line?: string; lit?: [number, number, number, number][]; more?: ReactNode }
const terrace = (x: number, n: number, w: number, h: number) => { let d = ""; for (let i = 0; i < n; i++) { const a = x + i * w; d += `M${a} 0V${-h}L${a + w / 2} ${-h - 24}L${a + w} ${-h}V0ZM${a + w * 0.72} ${-h}V${-h - 32}h9V${-h}Z`; } return d; };
/** One of the row of dummies you bend free kicks round. */
const dummy = (x: number) => `M${x - 9}-6 ${x - 11}-44Q${x - 11}-56 ${x - 4}-58Q${x - 8}-72 ${x}-73Q${x + 8}-72 ${x + 4}-58Q${x + 11}-56 ${x + 11}-44L${x + 9}-6Z`;
const FAR: Far[] = [
  // Playground: swings, a slide, a climbing dome
  { d: "M0 0V-10H390V0Z", line: "M196-10 212-92M228-10 212-92M212-92H296M280-10 296-92M312-10 296-92M234-92V-38M250-92V-38M232-37h20M330-10V-78h16M346-78c4 30 18 60 40 68M330-60h16M330-44h16M330-28h16M268-92V-44M282-92V-50M267-43h17M128-10a34 34 0 0 1 68 0M162-44V-10M137-32c14 10 36 10 50 0M145-40 179-10M179-40 145-10" },
  // The Street: a terrace, a lamp post
  { d: `${terrace(150, 4, 62, 58)}M112 0V-104q0-10 12-10h12v4h-12q-7 0-7 7V0Z`, lit: [[164, -46, 13, 17], [226, -46, 13, 17], [312, -22, 12, 15], [350, -46, 13, 17], [128, -110, 12, 4]] },
  // Rooftops: chimneys, aerials, a water tank
  { d: "M118 0V-52H170V-74H176V-52H214V-88H262V-104H270V-88H282V-104H290V-88H306V-44H338V-66L364-84 390-66V0ZM222-88V-110H252V-88Z", line: "M140-52V-96M130-90H152M133-82H149M350-76V-112M338-106H362M342-98H358", lit: [[228, -68, 9, 12], [246, -68, 9, 12], [264, -44, 9, 12], [350, -52, 9, 11], [134, -36, 9, 12]] },
  // The Pier: a big wheel, a hall on legs
  { d: "M120-26H390V-34H120ZM252-34V-62H262Q286-98 310-62H372V-34ZM282-84 286-104 290-84Z", line: "M132-26V0M160-26V0M188-26V0M216-26V0M244-26V0M272-26V0M300-26V0M328-26V0M356-26V0M384-26V0M232-78a42 42 0 1 0-84 0a42 42 0 1 0 84 0M190-120V-36M148-78H232M160-108 220-48M220-108 160-48M190-78 170-32M190-78 210-32", lit: [[270, -54, 6, 9], [284, -54, 6, 9], [298, -54, 6, 9], [326, -52, 6, 8], [346, -52, 6, 8]] },
  // The Station: a glass arch and a clock
  { d: "M126 0V-40H156V-96L168-112 180-96V-40Q262-128 344-40H390V0ZM196 0H328V-22Q262-84 196-22Z", line: "M218-44V0M240-56V0M262-60V0M284-56V0M306-44V0", lit: [[163, -92, 10, 10]] },
  // Sunday Park: bare goal, tall trees
  { d: "M0 0V-6H390V0ZM112-6V-40q-22-2-18-24-8-22 12-28 10-24 30-12 24 0 20 24 12 18-6 30-10 14-30 10V-6ZM330-6V-46q-26 2-24-24-10-24 14-32 10-26 34-14 24-2 22 24 14 20-6 34-12 16-32 12V-6Z", line: "M196-6V-46H284V-6M196-46 208-14M284-46 272-14" },
  // Training Ground: a wall of men, cones, one low light mast
  { d: `M0 0V-6H390V0Z${[142, 170, 198, 226].map(dummy).join("")}M268-6 276-24 284-6ZM300-6 308-24 316-6ZM346-6V-112H352V-6ZM334-120H364V-108H334Z`, lit: [[336, -118, 7, 8], [346, -118, 7, 8], [356, -118, 7, 8]] },
  // The Tunnel: a dark mouth with the light at the far end
  { d: "M100 0V-104H390V0Z", more: <><path d="M176 0V-52Q176-88 245-88T314-52V0Z" fill="#090b13" /><path d="M224 0V-28Q224-44 245-44T266-28V0Z" fill="#ffe9b8" opacity=".95" /><path d="M224 0H266L306 0 176 0Z" fill="#ffe9b8" opacity=".3" /><path d="M224 0 184 0 236-30ZM266 0 306 0 254-30Z" fill="#ffdc9a" opacity=".12" /></> },
  // The Stadium: floodlit
  { d: "M36 0V-46Q195-92 354-46V0ZM60-50 66-118H72L70-52ZM330-50 324-118H318L320-52ZM126-68 129-126H134L133-70ZM264-68 261-126H256L257-70ZM54-128H84V-114H54ZM306-128H336V-114H306ZM118-136H146V-122H118ZM244-136H272V-122H244Z", more: <><path d="M48-44Q195-84 342-44L330-36Q195-70 60-36Z" fill="#fff3d0" opacity=".85" /></>, lit: [[56, -126, 26, 10], [308, -126, 26, 10], [120, -134, 24, 10], [246, -134, 24, 10]] },
];
/** Lower ones are nearer and still catch the sunset; higher ones are far off in the dark. */
const mix = (a: number[], b: number[], k: number) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k)).join(" ")})`;
const tone = (i: number) => (i < 4 ? mix([62, 40, 26], [38, 30, 44], i / 4) : mix([38, 30, 44], [15, 18, 33], (i - 4) / 4));
const DOTS = Array.from({ length: 46 }, (_, i) => [(i * 137.5) % W, ((i * i * 53.3) % 760) + 6, 0.5 + ((i * 7) % 5) * 0.16]);

/** `skip`: how many worlds after the garden are real already and need no shape. */
export function Beyond({ skip, go, near }: { skip: number; go: (w: SetId) => void; /** how close the secret world is, 1 = open */ near: number }) {
  const moon = WORLDS.find((w) => w.secret && w.levels.length && ART[w.id]), open = near >= 1;
  const N = FAR.length - skip, H = TOP + STEP * N + 190, base = (i: number) => TOP + STEP * (N - (i - skip)) - 20, far = FAR.map((f, i) => ({ f, i })).slice(skip);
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
        {i === 8 && [70, 131, 259, 321].map((x) => <circle key={x} cx={x} cy="-124" r="86" fill="url(#mwlamp)" />)}{i === 6 && <circle cx="349" cy="-114" r="60" fill="url(#mwlamp)" />}{i === 1 && <circle cx="134" cy="-108" r="44" fill="url(#mwlamp)" />}
        <path d={f.d} fillRule={i === 4 ? "evenodd" : "nonzero"} />{f.line && <path d={f.line} fill="none" stroke={tone(i)} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />}<rect y="-1" width={W} height="96" fill={`url(#mwf${i})`} />
        {f.lit?.map(([x, y, w, h], k) => <rect key={k} x={x} y={y} width={w} height={h} fill={i > 5 ? "#fff6dc" : "#ffcf7d"} opacity=".92" />)}{f.more}
      </g>)}
    </svg>
    {moon && open && <button className="mw-moonway" style={{ top: `${(92 / H) * 100}%` }} onClick={() => go(moon.id)}>{moon.name}</button>}
    {far.map(({ i }) => { const w = WORLDS[i + 1], style = { top: `${((base(i) + 12) / H) * 100}%` }; return w.levels.length && ART[w.id] ? <button key={w.id} style={style} onClick={() => go(w.id)}>{w.name}</button> : /* the shops do not take an app that names things it has not got */ shell() ? null : <b key={w.id} style={style}>{w.name}</b>; })}
  </div>;
}
