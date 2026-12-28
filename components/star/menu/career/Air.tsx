"use client";

/**
 * What moves in the air of the career menu: rain, dust in the low sun, smoke, confetti, camera flashes, lamps that
 * breathe (Glow), and the lights that write your name over the ground. CSS only, like the rest of the menu: each speck
 * is one element that moves by transform or opacity, so the phone's graphics chip does it and no code runs. The lights
 * are drawn once, in swarms, and the swarms move. With "reduce motion" on, only the lights are there, and still.
 */
import { memo, useEffect, useMemo, useRef, type CSSProperties } from "react";
import { NAME_BOX, spot, type CareerLook, type KitDesign, type Place, type Stage } from "@/lib/star/menu/career/look";
import { lightsFor } from "@/lib/star/menu/career/paint";

/** The lamps and the sun in each photograph: across, down (0 to 1 of the tall picture), size (of its width), colour. */
const LAMPS: Record<CareerLook, Record<Stage, [number, number, number, string][]>> = {
  you: {
    new: [[0.67, 0.302, 0.62, "255,190,110"]],
    non: [[0.113, 0.098, 0.34, "255,214,170"], [0.87, 0.144, 0.3, "255,214,170"]],
    lea: [[0.08, 0.06, 0.46, "226,238,255"], [0.93, 0.063, 0.46, "226,238,255"], [0.247, 0.158, 0.24, "226,238,255"], [0.75, 0.158, 0.24, "226,238,255"]],
    top: [[0.61, 0.127, 0.72, "255,196,104"]],
    leg: [[0.775, 0.062, 0.36, "255,214,120"], [0.84, 0.037, 0.2, "255,246,214"]],
  },
  ball: {
    new: [[0.98, 0.2, 0.7, "255,200,130"]],
    non: [[0.21, 0.002, 0.42, "226,236,255"]],
    lea: [[0.226, 0.08, 0.46, "226,238,255"], [0.45, 0.177, 0.2, "226,238,255"], [0.86, 0.157, 0.24, "226,238,255"]],
    top: [[0.3, 0.02, 0.8, "255,206,120"], [0.33, 0.11, 0.3, "255,230,180"]],
    leg: [[0.07, 0.2, 0.4, "226,238,255"], [0.93, 0.2, 0.4, "226,238,255"], [0.72, 0.4, 0.22, "255,240,200"]],
  },
  name: {
    new: [[0.258, 0.31, 0.5, "255,176,80"]],
    non: [[0.62, 0.122, 0.36, "226,236,255"], [0.33, 0.3, 0.5, "255,190,110"], [0.72, 0.3, 0.5, "255,190,110"]],
    lea: [[0.258, 0.31, 0.5, "255,176,80"], [0.69, 0.142, 0.14, "255,236,200"]],
    top: [[0.03, 0.08, 0.4, "255,232,190"], [0.95, 0.08, 0.4, "255,232,190"]],
    leg: [[0.5, 0.685, 0.6, "255,190,100"]],
  },
};

export function Glow({ look, stage, wide }: { look: CareerLook; stage: Stage; wide: boolean }) {
  const [x0] = spot(look, stage, wide, 0, 0), [x1] = spot(look, stage, wide, 1, 0);
  return <>{LAMPS[look][stage].map(([u, v, r, c], i) => {
    const [x, y] = spot(look, stage, wide, u, v);
    return <i key={i} className="cm-lamp" style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${r * (x1 - x0) * 100}%`, "--c": c, "--d": `${i * -1.7}s` } as CSSProperties} />;
  })}</>;
}

interface Mix { rain?: boolean; dust?: number; smoke?: number; confetti?: number; flashes?: [number, number, number] }
const AIR: Record<CareerLook, Record<Stage, Mix>> = {
  you: { new: { dust: 20 }, non: { rain: true }, lea: { smoke: 3, dust: 7, flashes: [0.36, 0.52, 5] }, top: { dust: 18, confetti: 10, flashes: [0.2, 0.55, 8] }, leg: { confetti: 30, flashes: [0.3, 0.62, 12] } },
  ball: { new: { dust: 18 }, non: { rain: true }, lea: { smoke: 3, dust: 9 }, top: { dust: 12, confetti: 15, flashes: [0.18, 0.28, 7] }, leg: { confetti: 28, flashes: [0.32, 0.5, 9] } },
  name: { new: { dust: 14 }, non: { rain: true }, lea: { dust: 16 }, top: { smoke: 5, confetti: 22, flashes: [0.17, 0.75, 9] }, leg: {} },
};
/** The same scatter every time (the picture must not jump when something redraws). */
const at = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + 7) * 43758.5453; return v - Math.floor(v); };

function Air({ look, stage, place, name, number, kit, root }: { look: CareerLook; stage: Stage; place: Place; name: string; number: number; kit: KitDesign | null; root: React.RefObject<HTMLDivElement> }) {
  const { x: px, y: py, w: pw, h: ph, wide } = place, air = AIR[look][stage], more = wide ? 1.6 : 1;
  const bits = useMemo(() => {
    const out: { cls: string; style: CSSProperties }[] = [], n = (k = 0) => Math.round(k * more), y = (v: number) => (py + spot(look, stage, wide, 0.5, v)[1] * ph).toFixed(0);
    for (let i = 0; i < n(air.smoke); i++) out.push({ cls: "cm-smoke", style: { left: `${at(i, 1) * 90}%`, top: `${26 + at(i, 2) * 26}%`, "--t": `${15 + at(i, 3) * 9}s`, "--d": `${-24 * at(i, 4)}s`, "--o": 0.09 + at(i, 5) * 0.09 } as CSSProperties });
    for (let i = 0; i < n(air.dust); i++) { const z = at(i, 6); out.push({ cls: "cm-dust", style: { left: `${at(i, 7) * 100}%`, top: `${12 + at(i, 8) * 62}%`, width: 3 + z * z * 13, "--c": stage === "lea" && look !== "name" ? "226,234,248" : "255,214,150", "--x": `${14 + z * 46}px`, "--y": `${-16 - z * 58}px`, "--t": `${7 + at(i, 9) * 8}s`, "--d": `${-15 * at(i, 10)}s`, "--o": 0.3 + at(i, 11) * 0.6 } as CSSProperties }); }
    if (air.flashes) { const [a, b, k] = air.flashes; for (let i = 0; i < n(k); i++) out.push({ cls: "cm-flash", style: { left: `${at(i, 12) * 100}%`, top: `${y(a + at(i, 13) * (b - a))}px`, width: 18 + at(i, 14) * 24, "--t": `${5 + at(i, 15) * 6}s`, "--d": `${-10 * at(i, 16)}s` } as CSSProperties }); }
    const cols = ["#ffe08a", "#f3b93a", "#c98a16", "#fff3c9", "#f7cf63", ...(kit ? [kit.a, kit.b] : [])];
    for (let i = 0; i < n(air.confetti); i++) { const z = at(i, 17); out.push({ cls: "cm-conf", style: { left: `${at(i, 18) * 104 - 2}%`, width: 3 + z * z * 8, background: cols[i % cols.length], "--x": `${-50 + at(i, 19) * 100}px`, "--t": `${17 - z * 9}s`, "--d": `${-17 * at(i, 20)}s`, "--r": `${(at(i, 21) > 0.5 ? 1 : -1) * (1100 + at(i, 22) * 1500)}deg`, "--o": 0.55 + z * 0.4 } as CSSProperties }); }
    return out;
  }, [air, look, stage, py, ph, wide, more, kit]);
  return (
    <>
      <div className="cm-air" style={{ left: -px, top: -py }}>
        {air.rain && [0, 1, 2].map((i) => <i key={i} className={`cm-rain cm-rain-${i}`} />)}
        {bits.map((b, i) => <i key={i} className={b.cls} style={b.style} />)}
      </div>
      {look === "name" && stage === "leg" && <Lights place={place} name={name} number={number} root={root} />}
    </>
  );
}
export default memo(Air);

/** How many swarms the lights fly in, and how many lights there are. */
const SWARMS = 9, LIGHTS = 460;

/** Your name in lights over the ground: they rise from it, find their places, and every so often turn into your number. */
function Lights({ place, name, number, root }: { place: Place; name: string; number: number; root: React.RefObject<HTMLDivElement> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [l, t, r, b] = NAME_BOX.leg, [x0, y0] = spot("name", "leg", place.wide, l, t), [x1, y1] = spot("name", "leg", place.wide, r, b);
  const w = Math.round((x1 - x0) * place.w), h = Math.round((y1 - y0) * place.h), [, gy] = spot("name", "leg", place.wide, 0.5, 0.685);
  useEffect(() => {
    const el = ref.current;
    if (!el || !root.current) return;
    const fam = `${getComputedStyle(root.current).getPropertyValue("--font-pitch").trim() || "Impact"}, Impact, sans-serif`;
    const size = Math.max(3.4, w / 62), pad = size * 2, k = Math.min(2, window.devicePixelRatio || 1);
    const bulb = document.createElement("canvas"); bulb.width = bulb.height = 48;
    const bg = bulb.getContext("2d")!, ball = (rad: number, stops: [number, string][]) => { const f = bg.createRadialGradient(24, 24, 0, 24, 24, rad); stops.forEach(([o, c]) => f.addColorStop(o, c)); bg.fillStyle = f; bg.fillRect(0, 0, 48, 48); };
    ball(24, [[0, "rgba(255,190,80,.6)"], [0.4, "rgba(255,176,60,.2)"], [1, "rgba(255,170,50,0)"]]); ball(9, [[0, "rgba(255,250,232,1)"], [0.5, "rgba(255,236,186,.95)"], [1, "rgba(255,214,120,0)"]]);
    const kids: HTMLElement[] = [];
    [name.toUpperCase(), String(number)].forEach((word, which) => {
      const all = lightsFor(word, fam, LIGHTS, w / h);
      for (let s = 0; s < SWARMS; s++) {
        const c = document.createElement("canvas"); c.width = Math.round((w + pad * 2) * k); c.height = Math.round((h + pad * 2) * k);
        const g = c.getContext("2d")!; g.scale(k, k); g.globalCompositeOperation = "lighter";
        // a swarm is lights from all over the word, so it fills in everywhere at once
        all.forEach(([u, v], i) => { if (Math.floor(at(i, 30 + which) * SWARMS) === s) g.drawImage(bulb, pad + u * w - size * 1.6, pad + v * h - size * 1.6, size * 3.2, size * 3.2); });
        const fly = document.createElement("i"); fly.className = which ? "cm-swarm cm-swarm-b" : "cm-swarm";
        Object.assign(c.style, { left: `${-pad}px`, top: `${-pad}px`, width: `${w + pad * 2}px`, height: `${h + pad * 2}px` });
        for (const [key, v] of Object.entries({ "--k": s, "--x": `${(at(s, 40) - 0.5) * 60}px`, "--y": `${(at(s, 41) - 0.5) * 60}px`, "--tw": `${1.5 + at(s, 42) * 1.9}s` })) fly.style.setProperty(key, String(v));
        fly.append(c); kids.push(fly);
      }
    });
    el.replaceChildren(...kids);
  }, [name, number, w, h, root]);
  return <div ref={ref} className="cm-lights" style={{ left: x0 * place.w, top: y0 * place.h, width: w, height: h, "--up": `${(gy * place.h - y0 * place.h - h / 2).toFixed(0)}px` } as CSSProperties} />;
}
