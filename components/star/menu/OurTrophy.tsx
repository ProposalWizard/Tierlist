/**
 * ONE OF KNOWITBALL'S OWN TROPHIES, drawn flat (Harry, 28 Nov 2026: "Remember to use our trophies and not real
 * life ones"). The same shapes and numbers the 3D trophy cabinet and the menu's held trophy are built from
 * (lib/star/home3d/trophyGeo.ts), in the cabinet's metal (home3d/trophies.ts trophyShape / trophyMetal). An inline
 * picture: no download, on the menu's first frame. Never a real trophy's picture (the honours screens' photo set
 * shows real-world shapes; the menu does not use it).
 */
import type { CSSProperties } from "react";
import { trophyShape, trophyMetal, type TrophyShape } from "@/lib/star/home3d/trophies";
import {
  TROPHY_BASE, CUP_BODY, JUG_BODY, BALL_STEM, GLOBE_STEM, CUP_HANDLE, JUG_HANDLE, BALL_HEAD, GLOBE_HEAD, STAR_HEAD,
  TROPHY_HEIGHT, type Profile,
} from "@/lib/star/home3d/trophyGeo";

/** Half its width (metres), handles and rings included: the picture is cut to it. */
const HALF: Record<TrophyShape, number> = { cup: 0.12, jug: 0.155, ball: 0.078, globe: 0.085, boot: 0.108, plaque: 0.088, star: 0.088 };

/** How tall it is drawn against the others (the cabinet's sizes, kept within a range so a boot still reads). */
export function trophyDrawScale(name: string): number {
  return Math.max(0.62, Math.min(1.05, TROPHY_HEIGHT[trophyShape(name)] / 0.29));
}

const METAL = {
  gold: { stops: ["#5c3b05", "#a8740f", "#ffe9a3", "#f2c75a", "#c58f1c", "#6e4706"], ball: ["#fff4c4", "#f2c75a", "#a8740f", "#4a2f03"], line: "#3a2502" },
  silver: { stops: ["#3c4248", "#7b838b", "#f6f9fb", "#d3d8de", "#959ca4", "#474d54"], ball: ["#ffffff", "#d3d8de", "#7b838b", "#2c3136"], line: "#24282c" },
} as const;

/** A lathe profile as a flat outline (both sides). y is flipped (the picture's y runs down). */
function outline(p: Profile, H: number): string {
  const right = p.map(([r, y]) => `${r.toFixed(4)},${(H - y).toFixed(4)}`);
  const left = [...p].reverse().map(([r, y]) => `${(-r).toFixed(4)},${(H - y).toFixed(4)}`);
  return `M${right.join("L")}L${left.join("L")}Z`;
}

export default function OurTrophy({ name, height, className, style }: { name: string; height: number; className?: string; style?: CSSProperties }) {
  const shape = trophyShape(name);
  const metal = METAL[trophyMetal(name)];
  const H = TROPHY_HEIGHT[shape] + 0.012;
  const half = HALF[shape];
  const id = `ot-${shape}-${trophyMetal(name)}`;
  const fill = `url(#${id}-m)`;
  const edge = { stroke: metal.line, strokeOpacity: 0.55, strokeWidth: 0.0028, strokeLinejoin: "round" as const };
  const y = (v: number) => H - v;
  const ring = (h: { x: number; y: number; r: number }, s: 1 | -1) =>
    `M${(s * h.x).toFixed(4)},${y(h.y + h.r).toFixed(4)}A${h.r},${h.r} 0 0 ${s > 0 ? 1 : 0} ${(s * h.x).toFixed(4)},${y(h.y - h.r).toFixed(4)}`;
  const parts: JSX.Element[] = [];
  const base = <path key="base" d={outline(TROPHY_BASE, H)} fill={fill} {...edge} />;
  if (shape === "cup" || shape === "jug") {
    const h = shape === "jug" ? JUG_HANDLE : CUP_HANDLE;
    for (const s of [1, -1] as const) parts.push(<path key={`h${s}`} d={ring(h, s)} fill="none" stroke={fill} strokeWidth={0.016} strokeLinecap="round" />);
    parts.push(base, <path key="body" d={outline(shape === "jug" ? JUG_BODY : CUP_BODY, H)} fill={fill} {...edge} />);
    // the rim's lip catches the light
    const top = (shape === "jug" ? JUG_BODY : CUP_BODY).at(-2)!;
    parts.push(<ellipse key="lip" cx={0} cy={y(top[1])} rx={top[0]} ry={0.008} fill={`url(#${id}-b)`} opacity={0.9} />);
  } else if (shape === "ball" || shape === "globe") {
    const head = shape === "ball" ? BALL_HEAD : GLOBE_HEAD;
    parts.push(base, <path key="stem" d={outline(shape === "ball" ? BALL_STEM : GLOBE_STEM, H)} fill={fill} {...edge} />);
    parts.push(<circle key="head" cx={0} cy={y(head.y)} r={head.r} fill={`url(#${id}-b)`} {...edge} />);
    if (shape === "ball") {
      // the panels of a ball, faint
      parts.push(<path key="panels" d={`M0,${y(head.y + 0.025)}l0.024,0.017l-0.009,0.028h-0.03l-0.009,-0.028z`} fill={metal.line} opacity={0.22} />);
    } else {
      parts.push(<ellipse key="r1" cx={0} cy={y(head.y)} rx={GLOBE_HEAD.ring} ry={0.022} fill="none" stroke={fill} strokeWidth={0.008} transform={`rotate(-24 0 ${y(head.y)})`} />);
      parts.push(<ellipse key="r2" cx={0} cy={y(head.y)} rx={0.026} ry={GLOBE_HEAD.ring} fill="none" stroke={fill} strokeWidth={0.008} transform={`rotate(18 0 ${y(head.y)})`} />);
    }
  } else if (shape === "boot") {
    parts.push(
      <rect key="sole" x={-0.085} y={y(0.05)} width={0.17} height={0.05} rx={0.006} fill={fill} {...edge} />,
      <rect key="foot" x={-0.085} y={y(0.11)} width={0.15} height={0.06} rx={0.012} fill={fill} {...edge} />,
      <rect key="ankle" x={-0.08} y={y(0.18)} width={0.06} height={0.08} rx={0.008} fill={fill} {...edge} />,
      <ellipse key="toe" cx={0.06} cy={y(0.08)} rx={0.046} ry={0.03} fill={fill} {...edge} />,
    );
  } else if (shape === "plaque") {
    parts.push(
      <rect key="foot" x={-0.085} y={y(0.03)} width={0.17} height={0.03} rx={0.004} fill={fill} {...edge} />,
      <rect key="plate" x={-0.075} y={y(0.23)} width={0.15} height={0.2} rx={0.006} fill={fill} {...edge} />,
      <circle key="disc" cx={0} cy={y(0.15)} r={0.035} fill={`url(#${id}-b)`} {...edge} />,
    );
  } else {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? STAR_HEAD.inner : STAR_HEAD.outer;
      return `${(Math.cos(a) * r).toFixed(4)},${y(STAR_HEAD.y + Math.sin(a) * r).toFixed(4)}`;
    });
    parts.push(base, <rect key="col" x={-0.017} y={y(0.15)} width={0.034} height={0.1} fill={fill} {...edge} />,
      <path key="star" d={`M${pts.join("L")}Z`} fill={`url(#${id}-b)`} {...edge} />);
  }
  return (
    <svg className={className} style={style} height={height} width={(height * 2 * half) / H} viewBox={`${-half} 0 ${2 * half} ${H}`} role="img" aria-label={name} data-our-trophy={shape}>
      <defs>
        <linearGradient id={`${id}-m`} x1="0" x2="1" y1="0" y2="0">
          {metal.stops.map((c, i) => <stop key={i} offset={[0, 0.18, 0.36, 0.52, 0.78, 1][i]} stopColor={c} />)}
        </linearGradient>
        <radialGradient id={`${id}-b`} cx="0.36" cy="0.32" r="0.75">
          {metal.ball.map((c, i) => <stop key={i} offset={[0, 0.3, 0.72, 1][i]} stopColor={c} />)}
        </radialGradient>
      </defs>
      {parts}
    </svg>
  );
}
