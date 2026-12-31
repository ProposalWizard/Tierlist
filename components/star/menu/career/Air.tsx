"use client";

/**
 * What moves in the air of the main menu: rain, dust in the low sun, smoke, confetti, camera flashes, and lamps that breathe
 * (Glow). CSS only: each speck is one element that moves by transform or opacity, so the phone's graphics chip does it and
 * no code runs. With "reduce motion" on there is none.
 */
import { memo, useMemo, type CSSProperties } from "react";
import { spot, type KitDesign, type Place, type Stage } from "@/lib/star/menu/career/look";

/** The lamps and the sun in each photograph: across, down (0 to 1 of the tall picture), size (of its width), colour. */
const LAMPS: Record<Stage, [number, number, number, string][]> = {
  new: [[0.67, 0.302, 0.62, "255,190,110"]],
  non: [[0.113, 0.098, 0.34, "255,214,170"], [0.87, 0.144, 0.3, "255,214,170"]],
  lea: [[0.08, 0.06, 0.46, "226,238,255"], [0.93, 0.063, 0.46, "226,238,255"], [0.247, 0.158, 0.24, "226,238,255"], [0.75, 0.158, 0.24, "226,238,255"]],
  top: [[0.61, 0.127, 0.72, "255,196,104"]],
  leg: [[0.85, 0.07, 0.42, "255,206,110"]],
};

export function Glow({ stage, wide }: { stage: Stage; wide: boolean }) {
  const [x0] = spot(stage, wide, 0, 0), [x1] = spot(stage, wide, 1, 0);
  return <>{LAMPS[stage].map(([u, v, r, c], i) => {
    const [x, y] = spot(stage, wide, u, v);
    return <i key={i} className="cm-lamp" style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${r * (x1 - x0) * 100}%`, "--c": c, "--d": `${i * -1.7}s` } as CSSProperties} />;
  })}</>;
}

interface Mix { rain?: boolean; dust?: number; smoke?: number; confetti?: number; flashes?: [number, number, number] }
const AIR: Record<Stage, Mix> = {
  new: { dust: 20 }, non: { rain: true }, lea: { smoke: 3, dust: 7, flashes: [0.36, 0.52, 5] }, top: { dust: 18, confetti: 10, flashes: [0.2, 0.55, 8] }, leg: { confetti: 30, flashes: [0.3, 0.62, 12] },
};
/** The same scatter every time (the picture must not jump when something redraws). */
const at = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + 7) * 43758.5453; return v - Math.floor(v); };

function Air({ stage, place, kit }: { stage: Stage; place: Place; kit: KitDesign | null }) {
  const { x: px, y: py, w: pw, h: ph, wide } = place, air = AIR[stage], more = wide ? 1.6 : 1;
  const bits = useMemo(() => {
    const out: { cls: string; style: CSSProperties }[] = [], n = (k = 0) => Math.round(k * more), y = (v: number) => (py + spot(stage, wide, 0.5, v)[1] * ph).toFixed(0);
    for (let i = 0; i < n(air.smoke); i++) out.push({ cls: "cm-smoke", style: { left: `${at(i, 1) * 90}%`, top: `${26 + at(i, 2) * 26}%`, "--t": `${15 + at(i, 3) * 9}s`, "--d": `${-24 * at(i, 4)}s`, "--o": 0.09 + at(i, 5) * 0.09 } as CSSProperties });
    for (let i = 0; i < n(air.dust); i++) { const z = at(i, 6); out.push({ cls: "cm-dust", style: { left: `${at(i, 7) * 100}%`, top: `${12 + at(i, 8) * 62}%`, width: 3 + z * z * 13, "--c": stage === "lea" ? "226,234,248" : "255,214,150", "--x": `${14 + z * 46}px`, "--y": `${-16 - z * 58}px`, "--t": `${7 + at(i, 9) * 8}s`, "--d": `${-15 * at(i, 10)}s`, "--o": 0.3 + at(i, 11) * 0.6 } as CSSProperties }); }
    if (air.flashes) { const [a, b, k] = air.flashes; for (let i = 0; i < n(k); i++) out.push({ cls: "cm-flash", style: { left: `${at(i, 12) * 100}%`, top: `${y(a + at(i, 13) * (b - a))}px`, width: 18 + at(i, 14) * 24, "--t": `${5 + at(i, 15) * 6}s`, "--d": `${-10 * at(i, 16)}s` } as CSSProperties }); }
    const cols = ["#ffe08a", "#f3b93a", "#c98a16", "#fff3c9", "#f7cf63", ...(kit ? [kit.a, kit.b] : [])];
    for (let i = 0; i < n(air.confetti); i++) { const z = at(i, 17); out.push({ cls: "cm-conf", style: { left: `${at(i, 18) * 104 - 2}%`, width: 3 + z * z * 8, background: cols[i % cols.length], "--x": `${-50 + at(i, 19) * 100}px`, "--t": `${17 - z * 9}s`, "--d": `${-17 * at(i, 20)}s`, "--r": `${(at(i, 21) > 0.5 ? 1 : -1) * (1100 + at(i, 22) * 1500)}deg`, "--o": 0.55 + z * 0.4 } as CSSProperties }); }
    return out;
  }, [air, stage, py, ph, wide, more, kit]);
  return (
    <div className="cm-air" style={{ left: -px, top: -py }}>
      {air.rain && [0, 1, 2].map((i) => <i key={i} className={`cm-rain cm-rain-${i}`} />)}
      {bits.map((b, i) => <i key={i} className={b.cls} style={b.style} />)}
    </div>
  );
}
export default memo(Air);
