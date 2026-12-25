/**
 * Onion Bag: the keepers. It is a greengrocer's league, so they are all veg.
 * Drawn as vectors: one body each, and the same arms, gloves, eyes and mouth.
 * Arms, eyes and mouth move with CSS (`data-pose`), never with a drawing loop.
 */
import type { CSSProperties, ReactNode } from "react";

export type Pose = "ready" | "reach" | "cheer" | "sad";
const INK = "#2a170b";

interface Veg {
  /** drawn behind the arms and body: stalks, leaves */
  back?: ReactNode;
  body: ReactNode;
  /** hats and hair, over the face */
  top?: ReactNode;
  /** under the eyes and mouth */
  mask?: ReactNode;
  face: [number, number, number];
  brow: string;
  brows?: number;
  arms: [number, number, number, number, number];
  limb: string;
  glove: string;
  cuff: string;
  legs: [number, number, number];
}

const O = { stroke: INK, strokeWidth: 5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const thin = (c: string, w = 3, o = 1) => ({ fill: "none", stroke: c, strokeWidth: w, strokeLinecap: "round" as const, opacity: o });
const Grad = ({ id, a, b, c, x = "34%", y = "28%" }: { id: string; a: string; b: string; c: string; x?: string; y?: string }) => (
  <radialGradient id={id} cx={x} cy={y} r="82%"><stop offset="0" stopColor={a} /><stop offset=".5" stopColor={b} /><stop offset="1" stopColor={c} /></radialGradient>
);

const SQUASH = "M77 44c0-20 46-20 46 0 1 26-3 44 14 62 27 28 19 82-37 82s-64-54-37-82c17-18 13-36 14-62z";
const SPUD = "M92 42c34-9 66 10 75 42 8 26 5 52-7 72-15 24-41 34-70 31-34-3-58-22-61-54-2-25 5-41 17-58 11-16 27-28 46-33z";
const SWEDE = "M100 44c44 0 70 26 70 64 0 36-22 60-48 70-7 3-12 8-16 20-1 4-11 4-12 0-4-12-9-17-16-20-26-10-48-34-48-70 0-38 26-64 70-64z";
const BEAN = "M88 20c14-6 27 0 31 15 5 21-3 38 2 60 5 21 12 40 5 64-5 19-17 32-31 30-15-2-19-17-17-36 2-21-6-36-8-58-3-29 0-67 18-75z";
const CAB = "M100 40c22-6 44 2 54 18 20 8 28 30 24 50 6 26-6 50-26 60-14 16-36 22-52 18-18 4-40-2-52-18-22-10-32-34-26-60-4-20 4-42 24-50 10-16 32-24 54-18z";
const BONNET = "M60 62c12-12 26-12 40-6 14-6 30-6 42 6 24 6 34 28 28 50 4 24-8 40-26 46-10 16-26 24-44 30-18-6-34-14-44-30-18-6-32-22-26-46-6-22 6-44 30-50z";
const AUB = "M100 34c26 0 38 20 42 44 4 20 22 34 22 62 0 32-26 50-64 50s-64-18-64-50c0-28 18-42 22-62 4-24 16-44 42-44z";
const NEEP = "M100 50c42-4 72 20 72 56 0 38-28 64-60 76-6 3-8 8-10 16-1 3-5 3-6 0-2-8-4-13-10-16-32-12-58-38-58-76 0-36 30-60 72-56z";

const VEG: Record<string, Veg> = {
  // Monday: a butternut squash with butter on his gloves
  butters: {
    body: <><defs><Grad id="v-sq" a="#ffe9b8" b="#f2bd6d" c="#c77f33" /></defs><path d={SQUASH} fill="url(#v-sq)" {...O} /><path d="M72 128c-8 16-6 34 6 44M100 24c-2 14-2 30 0 40" {...thin("#fff6dc", 5, 0.7)} /><path d="M126 116c14 14 16 34 6 50" {...thin("#a9621f", 3, 0.5)} /></>,
    top: <path d="M92 30c-2-10-8-14-6-20 6-2 18-2 24 1 3 6-4 10-5 19z" fill="#8a9a45" {...O} />,
    face: [100, 88, 0.86], brow: "#a9621f", arms: [68, 122, 132, 122, 56], limb: "#e0a04a", glove: "#ffd84a", cuff: "#fff3d3", legs: [84, 116, 184],
  },
  // Tuesday: a big potato
  spud: {
    body: <><defs><Grad id="v-sp" a="#f2d6a4" b="#cf9f5f" c="#8d5f2c" /></defs><path d={SPUD} fill="url(#v-sp)" {...O} />{[[58, 72], [148, 82], [52, 142], [142, 150], [96, 168], [126, 58]].map(([x, y], i) => <path key={i} d={`M${x - 6} ${y}q6 6 12 0`} {...thin("#7a4e20", 3.5, 0.75)} />)}<path d="M50 104c0-20 10-36 24-46" {...thin("#fff1d0", 6, 0.6)} /></>,
    top: <g {...O}><path d="M88 44c-4-14-14-14-16-24 10 0 18 6 20 16 0-14 6-22 14-26 4 8 2 18-6 28 8-8 18-10 24-6-4 8-14 10-22 13z" fill="#b8d06a" /></g>,
    face: [98, 98, 1.06], brow: "#7a4e20", brows: 1, arms: [38, 118, 164, 118, 58], limb: "#c08c4c", glove: "#e5482f", cuff: "#fff3d3", legs: [76, 124, 184],
  },
  // Wednesday: Sven, a swede
  sven: {
    back: <g {...O}><path d="M94 52C78 30 60 28 52 12c20-4 40 8 48 32z" fill="#5fa33c" /><path d="M106 52c16-22 34-24 42-40-20-4-40 8-48 32z" fill="#6fb646" /><path d="M96 50C90 30 94 14 100 2c8 12 12 28 6 48z" fill="#7fc453" /></g>,
    body: <><defs><linearGradient id="v-sw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8d5290" /><stop offset=".34" stopColor="#a8689f" /><stop offset=".5" stopColor="#efce8c" /><stop offset="1" stopColor="#d79a45" /></linearGradient></defs><path d={SWEDE} fill="url(#v-sw)" {...O} /></>,
    top: <><path d="M41 72c30 12 88 12 118 0 5 6 8 11 9 17-38 13-98 13-136 0 1-6 4-11 9-17z" fill="#2f6fd0" {...O} /><path d="M90 81h18v16H90z" fill="#ffd23e" /><path d="M35 83c40 13 90 13 130 0" {...thin("#ffd23e", 5)} /></>,
    mask: <><path d="M40 126c2 20 12 38 26 50 10 9 22 14 34 14s24-5 34-14c14-12 24-30 26-50-6 14-18 22-30 22-12 1-20-4-30-4s-18 5-30 4c-12 0-24-8-30-22z" fill="#ffdf85" {...O} /><path d="M60 158c4 8 8 13 14 18M140 158c-4 8-8 13-14 18M100 172v14" {...thin("#c98f28", 3.500, 0.8)} /></>,
    face: [100, 124, 0.92], brow: "#e8b93c", arms: [34, 124, 166, 124, 56], limb: "#d79a45", glove: "#2f6fd0", cuff: "#ffd23e", legs: [80, 120, 184],
  },
  // Thursday: a runner bean
  bean: {
    body: <><defs><linearGradient id="v-be" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#b6e06a" /><stop offset=".45" stopColor="#7dbb3a" /><stop offset="1" stopColor="#43781d" /></linearGradient></defs><path d={BEAN} fill="url(#v-be)" {...O} /><path d="M82 40c-6 22 2 46 6 62 4 18-2 34 0 52" {...thin("#f0ffc8", 4.500, 0.6)} /><path d="M112 108c8 8 10 18 6 24M110 140c8 6 9 16 3 24" {...thin("#33611a", 3, 0.55)} /></>,
    top: <path d="M92 24C88 10 78 8 74-2c14-2 24 6 28 22z" fill="#5c8f2a" {...O} />,
    face: [102, 72, 0.74], brow: "#33611a", arms: [82, 98, 122, 98, 84], limb: "#7dbb3a", glove: "#ff8a1f", cuff: "#fff3d3", legs: [90, 108, 184],
  },
  // Friday: The Savoy, a cabbage who used to be a hotel doorman
  savoy: {
    back: <g {...O}><path d="M44 74C18 62 4 84 12 108c-14 20-4 48 20 52z" fill="#4f9a45" /><path d="M156 74c26-12 40 10 32 34 14 20 4 48-20 52z" fill="#458c3d" /></g>,
    body: <><defs><Grad id="v-ca" a="#e3f7b0" b="#94ca62" c="#417f34" /></defs><path d={CAB} fill="url(#v-ca)" {...O} /><path d="M100 184c-2-24-20-34-44-40M100 184c2-24 20-34 44-40M100 184v-34M66 70c-18 10-24 30-20 50M134 70c18 10 24 30 20 50M72 160c-10-2-18-8-24-18M128 160c10-2 18-8 24-18" {...thin("#f3ffd8", 4, 0.75)} /></>,
    top: <><path d="M64 52c20 8 52 8 72 0l-4-44c-20-6-44-6-64 0z" fill="#23252f" {...O} /><path d="M65 40c22 8 48 8 70 0l1 12c-20 8-52 8-72 0z" fill="#c9a227" /><path d="M46 56c30 14 78 14 108 0 6 8-20 20-54 20S40 64 46 56z" fill="#2f323f" {...O} /></>,
    mask: <g {...O} strokeWidth={4}><path d="M100 158l-24-12v26zM100 158l24-12v26z" fill="#c9302c" /><circle cx="100" cy="158" r="6" fill="#e8504a" /></g>,
    face: [100, 104, 0.94], brow: "#2c5a24", arms: [32, 122, 168, 122, 56], limb: "#6cae4c", glove: "#ffffff", cuff: "#23252f", legs: [80, 120, 184],
  },
  // Saturday: a Scotch bonnet
  bonnet: {
    body: <><defs><Grad id="v-bo" a="#ffc36b" b="#f4511e" c="#a01c0c" /></defs><path d={BONNET} fill="url(#v-bo)" {...O} /><path d="M66 78c-14 6-20 20-18 38" {...thin("#ffe3b5", 7, 0.75)} /><path d="M100 60c-6 10-8 18-8 26M142 74c12 8 16 20 14 34M84 176c8 6 24 6 32 0" {...thin("#7e1408", 3.500, 0.5)} /></>,
    top: <><path d="M34 56C32 24 66 10 102 10s68 12 66 44c-20 16-114 18-134 2z" fill="#1f6b4a" {...O} /><path d="M52 30c30 20 70 22 100 0M40 48c40 14 80 14 122-2M84 12c-6 18-6 36 0 54M118 12c6 18 6 34 2 52" {...thin("#e23b2e", 3.500, 0.9)} /><path d="M62 20c30 14 50 14 78 0" {...thin("#ffd23e", 2.500, 0.9)} /><circle cx="102" cy="8" r="12" fill="#ff8a1f" {...O} /><path d="M44 58c30 12 82 12 114-2l3 11c-34 14-86 14-119 2z" fill="#164f37" {...O} /></>,
    face: [100, 106, 0.98], brow: "#8a1f0a", brows: 1.500, arms: [34, 116, 168, 116, 58], limb: "#d63c14", glove: "#1f6b4a", cuff: "#ffd23e", legs: [82, 118, 178],
  },
  // Sunday: Professor Aubergine, who knows his onions
  prof: {
    body: <><defs><Grad id="v-au" a="#a783d9" b="#5b2f8f" c="#25103f" /></defs><path d={AUB} fill="url(#v-au)" {...O} /><path d="M62 118c-12 12-14 34-2 50M74 72c-3 14-7 22-12 30" {...thin("#d9c2ff", 7, 0.7)} /></>,
    top: <><path d="M56 60c2-22 20-34 44-34s42 12 44 34c-10-8-18-6-22 4-6-10-16-12-22 0-6-12-16-10-22 0-4-10-12-12-22-4z" fill="#69a83c" {...O} /><path d="M100 4l56 20-56 20-56-20z" fill="#262a3a" {...O} /><path d="M148 26v26" {...thin("#ffd23e", 4)} /><path d="M142 50h12l3 16h-18z" fill="#ffd23e" {...O} strokeWidth={3.500} /></>,
    mask: <g fill="#ffffff2e" stroke="#ffe08a" strokeWidth="5"><circle cx="78" cy="96" r="21" /><circle cx="122" cy="96" r="21" /><path d="M99 94q1-4 2 0" /></g>,
    face: [100, 98, 1], brow: "#c9a6ff", arms: [40, 130, 160, 130, 58], limb: "#5b2f8f", glove: "#ffd23e", cuff: "#fff3d3", legs: [80, 120, 184],
  },
  // a mate's dare: whoever sent it is a turnip
  mate: {
    back: <g {...O}><path d="M96 56C76 40 56 42 44 26c22-10 48 2 56 24z" fill="#5fa33c" /><path d="M104 56c20-16 40-14 52-30-22-10-48 2-56 24z" fill="#6fb646" /><path d="M97 54C88 34 92 16 102 4c10 14 12 32 3 50z" fill="#8bce5c" /></g>,
    body: <><defs><linearGradient id="v-ne" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c04c8f" /><stop offset=".3" stopColor="#dc86b4" /><stop offset=".52" stopColor="#fbf1ea" /><stop offset="1" stopColor="#e2cdbb" /></linearGradient></defs><path d={NEEP} fill="url(#v-ne)" {...O} /><path d="M42 98c0 24 10 42 26 56" {...thin("#fff", 6, 0.7)} /></>,
    face: [100, 112, 1.02], brow: "#8a2f63", arms: [32, 118, 168, 118, 56], limb: "#e2b9a6", glove: "#3fae5a", cuff: "#fff3d3", legs: [80, 120, 180],
  },
};
export const KEEPER_LOOKS = Object.keys(VEG);

function Glove({ fill, cuff }: { fill: string; cuff: string }) {
  return (
    <g>
      <path d="M-12-1c-7-9-10-20-8-27 1-5 8-6 10-1l3 9-2-17c-1-7 9-8 10-1l2 15 3-16c2-7 11-5 10 2l-3 18c4-5 11-3 9 3-3 9-8 15-14 19-6 3-15 2-20-4z" fill={fill} {...O} strokeWidth={4.500} />
      <path d="M-11 0h22l1 11h-24z" fill={cuff} {...O} strokeWidth={4} />
    </g>
  );
}
const MOUTH: Record<Pose, ReactNode> = {
  ready: <path d="M-13 28q13 9 26-1" {...thin(INK, 5)} />,
  reach: <ellipse cx="0" cy="31" rx="8" ry="10" fill="#6b1712" stroke={INK} strokeWidth="4.500" />,
  cheer: <><path d="M-20 22q20 6 40 0-2 24-20 24t-20-24z" fill="#6b1712" stroke={INK} strokeWidth="4.500" strokeLinejoin="round" /><path d="M-15 25q15 4 30 0l-1 6q-14 3-28 0z" fill="#fff" /></>,
  sad: <path d="M-14 36q14-12 28 0" {...thin(INK, 5)} />,
};
const ARM: Record<Pose, [number, number]> = { ready: [-62, 62], reach: [-10, 10], cheer: [-28, 28], sad: [-152, 152] };
const BROW: Record<Pose, [number, number]> = { ready: [8, 0], reach: [-6, -7], cheer: [-10, -7], sad: [-18, -2] };

/** `look`: a keeper's id. `gaze` moves his eyes, -1 to 1 each way. */
export function Keeper({ look, pose = "ready", gaze = [0, 0], className = "", style, holding }: { look: string; pose?: Pose; gaze?: [number, number]; className?: string; style?: CSSProperties; holding?: ReactNode }) {
  const v = VEG[look] ?? VEG.mate, [fx, fy, fs] = v.face, [lx, ly, rx, ry, len] = v.arms, [la, ra] = ARM[pose], [bt, by] = BROW[pose];
  const arm = (x: number, y: number, a: number, k: "l" | "r") => (
    <g className={`ob-arm ${k}`} style={{ transformOrigin: `${x}px ${y}px`, transform: `rotate(${a}deg)` }}>
      <path d={`M${x} ${y}v${-len}`} stroke={INK} strokeWidth="19" strokeLinecap="round" /><path d={`M${x} ${y}v${-len}`} stroke={v.limb} strokeWidth="10" strokeLinecap="round" />
      <g transform={`translate(${x} ${y - len - 6}) scale(${k === "l" ? -1.12 : 1.12} 1.12)`}><Glove fill={v.glove} cuff={v.cuff} /></g>
    </g>
  );
  return (
    <svg viewBox="0 -14 200 254" className={`ob-keeper ${className}`} data-pose={pose} style={{ overflow: "visible", display: "block", ...style }} aria-hidden>
      <g className="ob-legs" fill="none">{[v.legs[0], v.legs[1]].map((x, i) => <g key={i}><path d={`M${x} ${v.legs[2] - 6}V218`} stroke={INK} strokeWidth="19" strokeLinecap="round" /><path d={`M${x} ${v.legs[2] - 6}V218`} stroke={v.limb} strokeWidth="10" strokeLinecap="round" /><path d={i ? `M${x - 9} 232c-2-12 0-19 9-20 12 0 24 9 25 20z` : `M${x + 9} 232c2-12 0-19-9-20-12 0-24 9-25 20z`} fill="#20232e" {...O} strokeWidth={4} /></g>)}</g>
      <g className="ob-torso">
        {v.back}
        <g className="ob-shift">{v.body}</g>
        <g transform={`translate(${fx} ${fy}) scale(${fs})`}>
          {[-22, 22].map((x) => <ellipse key={x} cx={x} cy="-2" rx="15" ry="18" fill="#fff" stroke={INK} strokeWidth="4.500" />)}
          <g className="ob-eyes" style={{ transform: `translate(${gaze[0] * 6}px, ${gaze[1] * 8}px)` }}>{[-21, 21].map((x) => <g key={x}><circle cx={x} cy="0" r="7.500" fill={INK} /><circle cx={x + 2.500} cy="-3" r="2.600" fill="#fff" /></g>)}</g>
          {[-1, 1].map((s) => <path key={s} className="ob-brow" d="M-13 0q13-8 26 0" {...thin(v.brow, 7 * (v.brows ?? 1))} style={{ transform: `translate(${s * 22}px, ${-25 + by}px) rotate(${s * bt}deg)` }} />)}
        </g>
        {v.mask && <g>{v.mask}</g>}
        <g transform={`translate(${fx} ${fy}) scale(${fs})`}>{MOUTH[pose]}</g>
        {v.top}
        {arm(lx, ly, la, "l")}{arm(rx, ry, ra, "r")}
        {holding}
      </g>
    </svg>
  );
}
