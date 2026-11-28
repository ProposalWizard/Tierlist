"use client";
/**
 * THE PLACE A TALK HAPPENS, DRAWN (job H, Harry 28 Nov 2026: "just where you are standing and talking
 * to people matters. I don't know why there's just this image of a tree on 95% of the stories").
 *
 * For a beat whose place has no 3D set (lib/star/life/places.ts): the canteen, the kit room, your
 * living room, the car, the pub … drawn in flat shapes, with the person IN it: he walks up to you (or
 * is already behind the counter / at the table), drawn in his own colours (seeded from his id: the
 * same person looks the same every time) and dressed for his role. The upper half of the phone is the
 * scene; the talk sits under it.
 */
import type { CSSProperties, ReactNode } from "react";
import type { PlaceKind } from "@/lib/star/life/places";

const W = 390, H = 844;

function hash(s: string): number { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

const SKINS = ["#f1c9a5", "#e0ac69", "#c68642", "#a36a3e", "#8d5524", "#5c3a1e"];
const HAIRS = ["#17110d", "#3b2414", "#6b4a2a", "#a0522d", "#c9a36b", "#9ca3af", "#e5e7eb"];
const WOMEN = new Set(["mum", "partner", "sister", "physio", "reporter", "kidfan", "neighbour", "broadsheet", "canteen"]);

export interface DrawnPersonLook { skin: string; hair: string; top: string; trim: string; suit: boolean; apron: boolean; long: boolean; grey: boolean; kid: boolean }

/** How a person is drawn, from his id and role (and your club's colours for staff and team-mates). */
export function drawnLook(id: string, role: string, club: { shirt: string; trim: string }): DrawnPersonLook {
  const h = hash(id);
  const old = ["kitman", "groundsman", "legend", "chairman", "dad", "canteen", "neighbour"].includes(role);
  const suit = ["manager", "chairman", "agent", "sponsor", "tabloid", "broadsheet"].includes(role);
  const staff = ["kitman", "groundsman", "coach", "physio"].includes(role);
  const casual = ["#1e3a8a", "#7c2d12", "#14532d", "#334155", "#6b21a8", "#9f1239", "#0f766e"];
  return {
    skin: SKINS[h % SKINS.length],
    hair: old && h % 3 ? HAIRS[5 + (h % 2)] : HAIRS[(h >> 3) % 5],
    top: suit ? (h % 2 ? "#1f2937" : "#1e293b") : staff || role === "teammate" ? club.shirt : role === "rival" ? "#1d4ed8" : role === "referee" ? "#111827" : casual[(h >> 5) % casual.length],
    trim: suit ? "#f8fafc" : staff || role === "teammate" ? club.trim : "#e5e7eb",
    suit, apron: role === "canteen", long: WOMEN.has(role) && role !== "canteen" ? true : role === "canteen", grey: old && h % 3 !== 0, kid: role === "kidfan",
  };
}

/** A drawn person from the waist up, facing you. (cx, top) is the top of his head; `s` his size. */
function Person({ look, cx, top, s }: { look: DrawnPersonLook; cx: number; top: number; s: number }) {
  const k = look.kid ? 0.8 : 1;
  const r = 34 * s * k; // head radius
  const hy = top + r;
  const sh = hy + r * 1.35; // shoulders
  const bw = r * 3.1; // shoulder width
  return (
    <g data-drawn-person>
      {/* body */}
      <path d={`M${cx - bw / 2},${sh + r * 0.4} Q${cx - bw / 2},${sh} ${cx - bw * 0.3},${sh - r * 0.1} L${cx + bw * 0.3},${sh - r * 0.1} Q${cx + bw / 2},${sh} ${cx + bw / 2},${sh + r * 0.4} L${cx + bw * 0.55},${sh + r * 4.2} L${cx - bw * 0.55},${sh + r * 4.2} Z`} fill={look.top} />
      {look.suit && <path d={`M${cx - r * 0.42},${sh - r * 0.1} L${cx},${sh + r * 1.5} L${cx + r * 0.42},${sh - r * 0.1} Z`} fill={look.trim} />}
      {look.suit && <path d={`M${cx - r * 0.1},${sh + r * 0.1} L${cx + r * 0.1},${sh + r * 0.1} L${cx + r * 0.16},${sh + r * 1.3} L${cx},${sh + r * 1.5} L${cx - r * 0.16},${sh + r * 1.3} Z`} fill="#7a1d2b" />}
      {!look.suit && <path d={`M${cx - r * 0.5},${sh - r * 0.08} Q${cx},${sh + r * 0.5} ${cx + r * 0.5},${sh - r * 0.08}`} stroke={look.trim} strokeWidth={r * 0.16} fill="none" />}
      {look.apron && <path d={`M${cx - r * 0.9},${sh + r * 0.9} L${cx + r * 0.9},${sh + r * 0.9} L${cx + r * 1.1},${sh + r * 4.2} L${cx - r * 1.1},${sh + r * 4.2} Z`} fill="#f8fafc" opacity={0.92} />}
      {/* neck and head */}
      <rect x={cx - r * 0.32} y={hy + r * 0.6} width={r * 0.64} height={r * 0.9} fill={look.skin} />
      {look.long && <path d={`M${cx - r * 1.05},${hy - r * 0.2} Q${cx - r * 1.2},${hy + r * 1.6} ${cx - r * 0.6},${hy + r * 1.9} L${cx + r * 0.6},${hy + r * 1.9} Q${cx + r * 1.2},${hy + r * 1.6} ${cx + r * 1.05},${hy - r * 0.2} Z`} fill={look.hair} />}
      <ellipse cx={cx} cy={hy} rx={r * 0.86} ry={r} fill={look.skin} />
      <path d={`M${cx - r * 0.9},${hy - r * 0.1} Q${cx - r * 0.9},${hy - r * 1.15} ${cx},${hy - r * 1.08} Q${cx + r * 0.9},${hy - r * 1.15} ${cx + r * 0.9},${hy - r * 0.1} Q${cx + r * 0.5},${hy - r * 0.62} ${cx},${hy - r * 0.6} Q${cx - r * 0.5},${hy - r * 0.62} ${cx - r * 0.9},${hy - r * 0.1} Z`} fill={look.grey ? "#c7c9cc" : look.hair} />
      <ellipse cx={cx - r * 0.86} cy={hy + r * 0.1} rx={r * 0.14} ry={r * 0.22} fill={look.skin} />
      <ellipse cx={cx + r * 0.86} cy={hy + r * 0.1} rx={r * 0.14} ry={r * 0.22} fill={look.skin} />
      <ellipse cx={cx - r * 0.32} cy={hy + r * 0.05} rx={r * 0.09} ry={r * 0.12} fill="#1f2937" />
      <ellipse cx={cx + r * 0.32} cy={hy + r * 0.05} rx={r * 0.09} ry={r * 0.12} fill="#1f2937" />
      <path d={`M${cx - r * 0.45},${hy - r * 0.2} l${r * 0.28},${-r * 0.05} M${cx + r * 0.45},${hy - r * 0.2} l${-r * 0.28},${-r * 0.05}`} stroke={look.grey ? "#9ca3af" : look.hair} strokeWidth={r * 0.08} strokeLinecap="round" />
      <path d={`M${cx},${hy + r * 0.1} l${-r * 0.08},${r * 0.26} l${r * 0.12},0`} stroke="#00000033" strokeWidth={r * 0.05} fill="none" />
      <path d={`M${cx - r * 0.25},${hy + r * 0.55} Q${cx},${hy + r * 0.66} ${cx + r * 0.25},${hy + r * 0.55}`} stroke="#7f1d1d" strokeWidth={r * 0.07} fill="none" strokeLinecap="round" />
    </g>
  );
}

// ── The places (each a few flat shapes; the floor line at about 56% of the phone) ──

const FLOOR = 470;
const R = (x: number, y: number, w: number, h: number, fill: string, extra: Record<string, unknown> = {}) => {
  const { key, ...rest } = extra;
  return <rect key={key as string | undefined} x={x} y={y} width={w} height={h} fill={fill} {...rest} />;
};

function room(wall: string, floor: string, extra: ReactNode, wall2?: string) {
  return (
    <>
      <defs><linearGradient id="wallg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={wall2 ?? wall} /><stop offset="1" stopColor={wall} /></linearGradient></defs>
      {R(0, 0, W, FLOOR, "url(#wallg)")}
      {R(0, FLOOR, W, H - FLOOR, floor)}
      {R(0, FLOOR - 4, W, 6, "#00000033")}
      {extra}
    </>
  );
}

/** Behind the person (and in front of him, `front`: a counter, a table, a dashboard). */
const PLACES: Record<PlaceKind, { back: ReactNode; front?: ReactNode; personY?: number; personS?: number }> = {
  canteen: {
    back: room("#e8dcc4", "#9ca3af", <>
      {R(20, 120, 350, 210, "#cbd5e1")}{R(30, 130, 330, 190, "#f1f5f9")}
      {[0, 1, 2, 3, 4].map((i) => <g key={i}>{R(42 + i * 64, 150, 52, 26, "#d1d5db")}{R(46 + i * 64, 154, 44, 18, ["#f59e0b", "#84cc16", "#ef4444", "#a16207", "#fde68a"][i])}</g>)}
      {R(60, 92, 270, 26, "#1f2937")}<text x={195} y={111} textAnchor="middle" fontSize={15} fontWeight={900} fill="#fde68a">CANTEEN · TODAY: PIE</text>
    </>, "#f5ecd8"),
    front: <>{R(0, 292, W, 22, "#64748b")}{R(0, 314, W, 160, "#94a3b8")}{R(60, 274, 70, 18, "#e5e7eb", { rx: 4 })}{R(250, 276, 60, 16, "#fef3c7", { rx: 4 })}</>,
    personY: 128, personS: 1.05,
  },
  "kit-room": {
    back: room("#5b6b7a", "#3f3f46", <>
      {[0, 1, 2].map((r) => <g key={r}>{R(10, 80 + r * 120, 370, 8, "#a16207")}{[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${24 + i * 52},${92 + r * 120} l40,0 l6,22 l-8,0 l0,70 l-36,0 l0,-70 l-8,0 Z`} fill={i % 2 ? "#dc2626" : "#f8fafc"} opacity={0.9} />)}</g>)}
    </>),
    front: <>{R(0, 430, W, 60, "#78350f")}{[0, 1, 2, 3].map((i) => <ellipse key={i} cx={60 + i * 90} cy={432} rx={26} ry={10} fill="#111827" />)}</>,
  },
  "physio-room": {
    back: room("#dbeafe", "#cbd5e1", <>
      {R(250, 90, 110, 150, "#f8fafc", { stroke: "#94a3b8", strokeWidth: 3 })}<path d="M262 110 h86 M262 140 h60 M262 170 h74" stroke="#64748b" strokeWidth={5} />
      {R(20, 360, 210, 30, "#0f766e", { rx: 6 })}{R(30, 390, 12, 80, "#334155")}{R(200, 390, 12, 80, "#334155")}
    </>),
  },
  corridor: {
    back: room("#e2e8f0", "#475569", <>
      <path d={`M0,0 L150,200 L240,200 L390,0 Z`} fill="#cbd5e1" />{R(150, 200, 90, 160, "#94a3b8")}<path d={`M0,${FLOOR} L150,360 L240,360 L390,${FLOOR} Z`} fill="#64748b" />
      {R(30, 150, 70, 210, "#1e40af", { opacity: 0.8 })}{R(300, 150, 60, 210, "#1e40af", { opacity: 0.8 })}{R(170, 220, 50, 34, "#facc15")}
    </>, "#f8fafc"),
  },
  "car-park": {
    back: <>
      {R(0, 0, W, 300, "#a5c8e8")}{R(0, 220, W, 90, "#d6d3d1")}{R(30, 150, 200, 80, "#9ca3af")}{R(40, 160, 40, 30, "#cbd5e1")}{R(100, 160, 40, 30, "#cbd5e1")}{R(160, 160, 40, 30, "#cbd5e1")}
      {R(0, 300, W, H - 300, "#4b5563")}{[0, 1, 2, 3].map((i) => R(20 + i * 100, 330, 6, 140, "#f8fafc"))}
      <path d="M250 380 q10 -40 60 -40 h40 q30 0 40 40 v30 h-140 Z" fill="#0f172a" /><circle cx={280} cy={412} r={14} fill="#111" /><circle cx={360} cy={412} r={14} fill="#111" />
    </>,
  },
  "living-room": {
    back: room("#d6c5a8", "#8b5e3c", <>
      {R(240, 80, 120, 150, "#9bc2e6", { stroke: "#f8fafc", strokeWidth: 8 })}<path d="M300 80 v150 M240 155 h120" stroke="#f8fafc" strokeWidth={5} />
      {R(30, 110, 120, 80, "#111827", { rx: 4 })}{R(36, 116, 108, 68, "#1e3a8a")}{R(70, 190, 40, 30, "#57534e")}
      <ellipse cx={330} cy={250} rx={18} ry={22} fill="#15803d" />{R(322, 268, 16, 30, "#a16207")}
    </>, "#e7dcc6"),
    front: <><path d="M-10 380 q0 -40 40 -40 h330 q40 0 40 40 v100 h-410 Z" fill="#475569" />{R(-10, 380, 410, 40, "#334155")}<ellipse cx={80} cy={372} rx={36} ry={20} fill="#64748b" /><ellipse cx={320} cy={372} rx={36} ry={20} fill="#64748b" /></>,
    personY: 112,
  },
  kitchen: {
    back: room("#fef3c7", "#d6d3d1", <>
      {R(10, 60, 370, 110, "#e7e5e4")}{[0, 1, 2, 3].map((i) => R(20 + i * 92, 70, 82, 92, "#f5f5f4", { stroke: "#a8a29e", strokeWidth: 2 }))}
      {R(150, 190, 90, 90, "#bae6fd", { stroke: "#f8fafc", strokeWidth: 6 })}{R(300, 200, 70, 140, "#e5e7eb")}{R(20, 230, 60, 50, "#78716c", { rx: 6 })}
    </>, "#fffbeb"),
    front: <>{R(0, 360, W, 24, "#a8a29e")}{R(0, 384, W, 100, "#e7e5e4")}<ellipse cx={110} cy={356} rx={22} ry={8} fill="#f8fafc" />{R(98, 330, 24, 26, "#f8fafc", { rx: 4 })}</>,
  },
  bedroom: {
    back: room("#c7d2fe", "#6b7280", <>{R(250, 90, 100, 120, "#1e1b4b", { stroke: "#e0e7ff", strokeWidth: 6 })}<circle cx={315} cy={130} r={14} fill="#fef9c3" /></>),
    front: <>{R(0, 380, W, 100, "#e0e7ff")}{R(0, 360, W, 30, "#a5b4fc", { rx: 10 })}</>,
  },
  "front-door": {
    back: <>
      {R(0, 0, W, FLOOR, "#9a3412")}{[...Array(14)].map((_, r) => [...Array(7)].map((__, c) => R(((r % 2) * 28) + c * 56 - 10, r * 34, 52, 30, "#b45309", { key: `${r}-${c}` })))}
      {R(120, 120, 150, 350, "#1e3a8a")}{R(132, 132, 126, 140, "#1d4ed8")}<circle cx={245} cy={300} r={7} fill="#facc15" />{R(175, 180, 40, 10, "#facc15")}
      {R(0, FLOOR, W, H - FLOOR, "#57534e")}
    </>,
    personY: 112,
  },
  street: {
    back: <>
      {R(0, 0, W, 300, "#bfdbfe")}{[0, 1, 2, 3, 4].map((i) => R(i * 80 - 10, 80 + (i % 3) * 30, 76, 260, ["#78716c", "#a8a29e", "#92400e", "#57534e", "#b45309"][i]))}
      {[0, 1, 2, 3, 4].map((i) => [0, 1, 2].map((r) => R(i * 80 + 6, 110 + (i % 3) * 30 + r * 60, 40, 34, "#e0f2fe", { key: `${i}-${r}` })))}
      {R(0, 340, W, 130, "#d6d3d1")}{R(0, FLOOR, W, H - FLOOR, "#374151")}
    </>,
  },
  car: {
    back: <>
      {R(0, 0, W, H, "#0f172a")}<path d="M-20 70 Q195 20 410 70 L380 330 L10 330 Z" fill="#7dd3fc" />
      <path d="M10 330 L120 210 L270 210 L380 330 Z" fill="#6b7280" /><path d="M190 210 L180 330 M200 210 L210 330" stroke="#f8fafc" strokeWidth={4} strokeDasharray="18 16" />
      {R(-20, 40, 430, 34, "#111827")}<path d="M-20 70 L30 330" stroke="#111827" strokeWidth={26} /><path d="M410 70 L360 330" stroke="#111827" strokeWidth={26} />
    </>,
    front: <><path d="M-20 400 Q195 330 410 400 L410 500 L-20 500 Z" fill="#1f2937" /><circle cx={110} cy={470} r={70} fill="none" stroke="#111827" strokeWidth={18} /><rect x={250} y={410} width={90} height={50} rx={8} fill="#0ea5e9" opacity={0.6} /></>,
    personY: 118, personS: 0.9,
  },
  coach: {
    back: <>{R(0, 0, W, H, "#1e293b")}{R(0, 60, W, 140, "#93c5fd")}{[0, 1, 2].map((i) => R(-10 + i * 140, 60, 12, 140, "#0f172a"))}{[0, 1].map((i) => R(10 + i * 260, 240, 110, 120, "#1d4ed8", { rx: 16 }))}</>,
    front: <>{R(0, 380, W, 120, "#1e3a8a")}</>,
  },
  hotel: {
    back: room("#e7e5e4", "#7f1d1d", <>{R(30, 100, 140, 180, "#d4d4d8")}{R(40, 110, 120, 160, "#fafaf9")}{R(220, 90, 140, 100, "#a16207", { rx: 4 })}<circle cx={290} cy={70} r={20} fill="#fde68a" />{R(0, 420, W, 50, "#991b1b")}</>, "#f5f5f4"),
  },
  pub: {
    back: room("#7c2d12", "#3f2a1d", <>
      {R(20, 80, 350, 140, "#451a03")}{[...Array(9)].map((_, i) => R(34 + i * 38, 100 + (i % 2) * 6, 18, 50, ["#16a34a", "#b45309", "#7c2d12", "#ca8a04"][i % 4], { rx: 4, key: i }))}
      {[...Array(9)].map((_, i) => R(34 + i * 38, 170, 18, 36, ["#fde68a", "#a16207", "#f59e0b"][i % 3], { rx: 4, key: `b${i}` }))}
    </>, "#9a3412"),
    front: <>{R(0, 350, W, 26, "#78350f")}{R(0, 376, W, 110, "#451a03")}{[0, 1, 2].map((i) => <g key={i}>{R(60 + i * 110, 300, 10, 50, "#d4d4d8")}<circle cx={65 + i * 110} cy={296} r={10} fill="#111827" /></g>)}{R(250, 320, 28, 32, "#f59e0b", { rx: 3 })}</>,
  },
  cafe: {
    back: room("#fde68a", "#a16207", <>
      {R(20, 70, 350, 60, "#1f2937")}<text x={195} y={110} textAnchor="middle" fontSize={22} fontWeight={900} fill="#f8fafc">TEA · TOAST · BACON</text>
      {R(30, 160, 130, 120, "#bae6fd", { stroke: "#f8fafc", strokeWidth: 6 })}{R(230, 160, 130, 120, "#bae6fd", { stroke: "#f8fafc", strokeWidth: 6 })}
    </>, "#fef3c7"),
    front: <><ellipse cx={195} cy={390} rx={170} ry={28} fill="#e5e7eb" />{R(185, 400, 20, 90, "#6b7280")}<circle cx={140} cy={378} r={12} fill="#f8fafc" /><circle cx={250} cy={378} r={12} fill="#f8fafc" /></>,
    personY: 112,
  },
  hall: {
    back: room("#e7e5e4", "#b45309", <>{[0, 1, 2, 3].map((i) => R(30 + i * 90, 70, 60, 200, "#bfdbfe", { stroke: "#f8fafc", strokeWidth: 5 }))}{R(0, 300, W, 8, "#d6d3d1")}{[0, 1, 2, 3, 4, 5, 6].map((i) => R(10 + i * 56, 310, 8, 160, "#a16207"))}</>),
  },
  ward: {
    back: room("#e0f2fe", "#cbd5e1", <>{R(240, 100, 120, 110, "#bae6fd", { stroke: "#f8fafc", strokeWidth: 6 })}{R(20, 330, 220, 60, "#f8fafc", { rx: 8 })}{R(20, 300, 60, 40, "#e2e8f0", { rx: 8 })}{R(300, 250, 8, 140, "#94a3b8")}<circle cx={304} cy={244} r={16} fill="#38bdf8" opacity={0.6} /></>),
  },
  studio: {
    back: room("#1f2937", "#111827", <>{R(20, 80, 350, 110, "#334155")}{[...Array(12)].map((_, i) => R(30 + i * 28, 100, 20, 70, i % 3 ? "#475569" : "#ef4444", { key: i }))}<circle cx={300} cy={260} r={20} fill="#ef4444" /><text x={300} y={266} textAnchor="middle" fontSize={14} fontWeight={900} fill="#fff">ON AIR</text></>),
    front: <>{R(0, 380, W, 100, "#0f172a")}{R(170, 300, 10, 80, "#9ca3af")}<ellipse cx={175} cy={296} rx={14} ry={20} fill="#111827" /></>,
  },
  yard: {
    back: <>{R(0, 0, W, 300, "#cbd5e1")}{R(20, 120, 200, 200, "#78716c")}{R(40, 180, 60, 140, "#44403c")}{R(250, 200, 120, 120, "#a8a29e")}{R(0, 300, W, H - 300, "#57534e")}{[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx={40 + i * 65} cy={460} rx={24} ry={10} fill="#111827" />)}</>,
  },
  // the 3D sets, drawn for a phone that cannot run 3D (and for a woman, until there is a woman's 3D body)
  "training-ground": {
    back: <>{R(0, 0, W, 260, "#93c5fd")}<ellipse cx={80} cy={250} rx={140} ry={50} fill="#4d7c0f" /><ellipse cx={330} cy={256} rx={150} ry={46} fill="#3f6212" />{R(0, 250, W, H - 250, "#3f8f3a")}{[...Array(8)].map((_, i) => R(0, 270 + i * 70, W, 35, "#367f33", { key: i }))}<path d="M140 300 h110 v-50 h-110 Z" fill="none" stroke="#f8fafc" strokeWidth={5} />{[0, 1, 2, 3].map((i) => <path key={i} d={`M${40 + i * 18},${430 - i * 8} l8,-18 l8,18 Z`} fill="#f97316" />)}</>,
  },
  "park-pitch": {
    back: <>{R(0, 0, W, 260, "#cbd5e1")}{R(0, 200, W, 60, "#57534e")}{R(0, 250, W, H - 250, "#4d7c0f")}<path d="M150 300 h90 v-46 h-90 Z" fill="none" stroke="#f8fafc" strokeWidth={4} />{[...Array(20)].map((_, i) => R(i * 20, 170, 3, 90, "#9ca3af", { key: i }))}</>,
  },
  stadium: {
    back: <>{R(0, 0, W, 300, "#0b1220")}<path d="M-20 120 L410 120 L410 300 L-20 300 Z" fill="#7f1d1d" />{[...Array(40)].map((_, i) => <circle key={i} cx={(i * 47) % 400} cy={140 + ((i * 29) % 150)} r={4} fill={["#fca5a5", "#fde68a", "#f8fafc"][i % 3]} opacity={0.7} />)}{[30, 360].map((x) => <circle key={x} cx={x} cy={60} r={28} fill="#fffbe6" opacity={0.9} />)}{R(0, 300, W, H - 300, "#2f7a3a")}</>,
  },
  "dressing-room": {
    back: room("#1e3a8a", "#475569", <>{[0, 1, 2, 3, 4, 5].map((i) => <g key={i}>{R(10 + i * 64, 100, 54, 8, "#a16207")}<path d={`M${16 + i * 64},${110} l42,0 l6,24 l-8,0 l0,90 l-38,0 l0,-90 l-8,0 Z`} fill="#dc2626" /><text x={37 + i * 64} y={180} textAnchor="middle" fontSize={20} fontWeight={900} fill="#fff">{[2, 5, 7, 9, 10, 11][i]}</text></g>)}{R(0, 360, W, 40, "#a16207")}</>, "#2a4aa8"),
  },
  office: {
    back: room("#e7d7bd", "#7c5a3a", <>{R(60, 70, 270, 170, "#93c5fd", { stroke: "#f8fafc", strokeWidth: 8 })}<path d="M60 200 h270" stroke="#2f7a3a" strokeWidth={60} opacity={0.8} />{R(20, 260, 60, 200, "#a16207")}</>),
    front: <>{R(20, 380, 350, 30, "#78350f")}{R(40, 410, 310, 70, "#451a03")}{R(150, 364, 90, 14, "#f8fafc")}</>,
  },
  tunnel: {
    back: <>{R(0, 0, W, H, "#1f2937")}<path d="M0 0 L140 260 L250 260 L390 0 Z" fill="#374151" />{R(140, 160, 110, 100, "#a7f3d0")}<path d="M0 844 L140 260 L250 260 L390 844 Z" fill="#4b5563" />{R(150, 230, 90, 30, "#2f7a3a")}</>,
  },
  garden: {
    back: <>{R(0, 0, W, 300, "#fcd9a8")}<ellipse cx={320} cy={200} rx={70} ry={90} fill="#3f6212" />{R(312, 260, 16, 60, "#78350f")}{R(0, 280, W, H - 280, "#65a30d")}{R(0, 270, W, 20, "#a16207")}</>,
  },
};

const anim = `
@keyframes kibWalkUp { 0% { transform: translateY(-14%) scale(.42); opacity: 0 } 15% { opacity: 1 } 100% { transform: none; opacity: 1 } }
@keyframes kibBreathe { 0%,100% { transform: none } 50% { transform: translateY(.6%) } }
`;

/** A place, drawn, with the person in it (walking up to you unless he is `seated`). */
export default function PlaceScene({ kind, look, walk = true, style }: { kind: PlaceKind; look: DrawnPersonLook | null; walk?: boolean; style?: CSSProperties }) {
  const p = PLACES[kind];
  const s = p.personS ?? 1.15;
  const pStyle: CSSProperties = { transformOrigin: "50% 60%", transformBox: "fill-box", animation: walk ? "kibWalkUp 2.6s cubic-bezier(.3,.7,.3,1) both, kibBreathe 4s 2.6s ease-in-out infinite" : "kibBreathe 4s ease-in-out infinite" };
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: "#0b1220", ...style }} data-place={kind}>
      <style>{anim}</style>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMin slice" className="absolute inset-0 h-full w-full">
        {p.back}
        {look && <g style={pStyle}><Person look={look} cx={W / 2} top={p.personY ?? 118} s={s} /></g>}
        {p.front}
      </svg>
    </div>
  );
}
