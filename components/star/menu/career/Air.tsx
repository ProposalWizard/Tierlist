"use client";

/**
 * What moves in the air of the career menu: rain, dust in the low sun, smoke, confetti, camera flashes, and the lights
 * that write your name over the ground. ONE small canvas (a phone's plain resolution, 30 pictures a second, stopped
 * when the tab is hidden), and a few lamps that breathe in CSS (Glow). Nothing here with "reduce motion" on, except
 * your name in lights, which is then simply there.
 */
import { useEffect, useRef, type CSSProperties } from "react";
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

interface Bit { x: number; y: number; vx: number; vy: number; s: number; a: number; p: number; w: number; c: string }
const AIR: Record<CareerLook, Record<Stage, { rain?: number; dust?: number; smoke?: number; confetti?: number; flashes?: [number, number, number] }>> = {
  you: { new: { dust: 34 }, non: { rain: 70 }, lea: { smoke: 5, dust: 12, flashes: [0.36, 0.52, 0.5] }, top: { dust: 30, confetti: 12, flashes: [0.2, 0.55, 1] }, leg: { confetti: 46, flashes: [0.3, 0.62, 2.4] } },
  ball: { new: { dust: 30 }, non: { rain: 70 }, lea: { smoke: 4, dust: 14 }, top: { dust: 22, confetti: 20, flashes: [0.18, 0.28, 1] }, leg: { confetti: 40, flashes: [0.32, 0.5, 1.6] } },
  name: { new: { dust: 22 }, non: { rain: 44 }, lea: { dust: 26 }, top: { smoke: 7, confetti: 30, flashes: [0.17, 0.75, 1.4] }, leg: {} },
};

let soft: HTMLCanvasElement | null = null;
/** One soft round dot, white, drawn once and used for every speck, puff and light. */
function dot() {
  if (soft) return soft;
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d")!, f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, "rgba(255,255,255,1)"); f.addColorStop(0.25, "rgba(255,255,255,.55)"); f.addColorStop(0.6, "rgba(255,255,255,.12)"); f.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = f; g.fillRect(0, 0, 64, 64);
  return (soft = c);
}
function tinted(rgb: string) { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!; g.drawImage(dot(), 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = `rgb(${rgb})`; g.fillRect(0, 0, 64, 64); return c; }

export default function Air({ look, stage, place, name, number, kit, root }: { look: CareerLook; stage: Stage; place: Place; name: string; number: number; kit: KitDesign | null; root: React.RefObject<HTMLDivElement> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { x: px, y: py, w: pw, h: ph, wide } = place;
  const lights = look === "name" && stage === "leg";
  useEffect(() => {
    const cv = ref.current, r = root.current;
    if (!cv || !r) return;
    const still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (still && !lights) return;
    const W = r.clientWidth, H = r.clientHeight, dpr = lights ? Math.min(1.5, window.devicePixelRatio || 1) : 1;
    cv.width = W * dpr; cv.height = H * dpr; Object.assign(cv.style, { left: `${-px}px`, top: `${-py}px`, width: `${W}px`, height: `${H}px` });
    const g = cv.getContext("2d");
    if (!g) return;
    g.scale(dpr, dpr);
    const R = Math.random, air = AIR[look][stage], many = Math.min(2.2, Math.max(1, (W * H) / (390 * 844) / 1.4)), n = (k = 0) => Math.round(k * many);
    const bits = (k: number | undefined, f: () => Bit) => Array.from({ length: n(k) }, f);
    const rain = bits(air.rain, () => { const z = R(); return { x: R() * W * 1.2, y: R() * H, vx: -70 - z * 50, vy: 760 + z * 620, s: 10 + z * 20, a: 0.08 + z * 0.2, p: 0, w: 0.7 + z * 0.7, c: "" }; });
    const dust = bits(air.dust, () => { const z = R(); return { x: R() * W, y: R() * H * 0.8, vx: 3 + z * 9, vy: -3 - z * 7, s: 2 + z * z * 13, a: 0.12 + R() * 0.4, p: R() * 6.3, w: 0.5 + R(), c: "" }; });
    const smoke = bits(air.smoke, () => ({ x: R() * W, y: H * (0.25 + R() * 0.35), vx: 6 + R() * 10, vy: -4 - R() * 4, s: 170 + R() * 200, a: 0.05 + R() * 0.05, p: R() * 6.3, w: 0.2 + R() * 0.2, c: "" }));
    const cols = ["#ffe08a", "#f3b93a", "#c98a16", "#fff3c9", ...(kit ? [kit.a, kit.b, kit.a] : [])];
    const conf = bits(air.confetti, () => { const z = R(); return { x: R() * W, y: R() * H, vx: -8 + R() * 16, vy: 26 + z * 60, s: 3 + z * z * 8, a: 0.55 + z * 0.4, p: R() * 6.3, w: 1.4 + R() * 2.6, c: cols[(R() * cols.length) | 0] }; });
    const flash: { x: number; y: number; t: number; s: number }[] = [];
    const warm = tinted(stage === "non" ? "214,226,240" : "255,214,150"), white = dot();
    // one light of a drone: a hot middle in a gold halo, on one small picture
    const bulb = document.createElement("canvas"); bulb.width = bulb.height = 32;
    { const b = bulb.getContext("2d")!; b.globalAlpha = 0.6; b.drawImage(tinted("255,184,64"), 0, 0, 32, 32); b.globalAlpha = 1; b.drawImage(tinted("255,240,200"), 9, 9, 14, 14); b.drawImage(tinted("255,250,235"), 11, 11, 10, 10); }

    // your name in lights: each one leaves the ground, finds its place, and holds it on the wind
    const box = NAME_BOX.leg, [bx, by] = spot(look, stage, wide, box[0], box[1]), [bx1, by1] = spot(look, stage, wide, box[2], box[3]), [gx, gy] = spot(look, stage, wide, 0.5, 0.685);
    const bw = (bx1 - bx) * pw, bh = (by1 - by) * ph, L = px + bx * pw, T = Math.max(H > W ? 118 : 60, py + by * ph);
    type Fly = { x: number; y: number; d: number; p: number; to: [number, number][] };
    let flies: Fly[] = [], size = 3; const HOLD = 9, MOVE = 2.6;
    if (lights) {
      const fam = `${getComputedStyle(r).getPropertyValue("--font-pitch").trim() || "Impact"}, Impact, sans-serif`;
      const N = 460, words = [name.toUpperCase(), String(number)], sets = words.map((w) => lightsFor(w, fam, N, bw / bh));
      const most = Math.max(...sets.map((s) => s.length)); size = Math.max(3.4, bw / 62);
      flies = Array.from({ length: most }, (_, i) => ({ x: px + gx * pw + (R() - 0.5) * pw * 0.2, y: py + gy * ph, d: 0, p: R() * 6.3, to: sets.map((s) => { const q = s[Math.floor((i * s.length) / most)]; return [L + q[0] * bw, T + q[1] * bh] as [number, number]; }) }));
      flies.forEach((f) => { f.d = ((f.to[0][0] - L) / bw) * 0.9 + R() * 0.35; });
    }

    let raf = 0, last = 0, t = 0;
    const draw = (now: number) => {
      raf = still ? 0 : requestAnimationFrame(draw);
      if (now - last < 30 && last) return;
      const dt = Math.min(0.06, last ? (now - last) / 1000 : 0.016); last = now; t += dt;
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      for (const b of smoke) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.x > W + b.s / 2) b.x = -b.s / 2; if (b.y < H * 0.1) b.y = H * 0.6; g.globalAlpha = b.a * (0.7 + 0.3 * Math.sin(t * b.w + b.p)); g.drawImage(white, b.x - b.s / 2, b.y - b.s / 2, b.s, b.s); }
      for (const b of dust) { b.x += (b.vx + Math.sin(t * b.w + b.p) * 6) * dt; b.y += b.vy * dt; if (b.y < -20) b.y = H * 0.8; if (b.x > W + 20) b.x = -20; g.globalAlpha = b.a * (0.45 + 0.55 * Math.sin(t * b.w * 1.3 + b.p)) ** 2; g.drawImage(warm, b.x - b.s / 2, b.y - b.s / 2, b.s, b.s); }
      if (rain.length) { g.strokeStyle = "#cfe0f2"; for (const b of rain) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > H + 30) { b.y = -30; b.x = R() * W * 1.2; } g.globalAlpha = b.a; g.lineWidth = b.w; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - (b.vx / b.vy) * -b.s, b.y - b.s); g.stroke(); } }
      if (air.flashes) {
        const [y0, y1, rate] = air.flashes;
        if (R() < rate * dt * many * 1.6) { const v = y0 + R() * (y1 - y0), [, y] = spot(look, stage, wide, 0.5, v); flash.push({ x: R() * W, y: py + y * ph, t: 0, s: 16 + R() * 26 }); }
        for (let i = flash.length - 1; i >= 0; i--) { const f = flash[i]; f.t += dt; if (f.t > 0.42) { flash.splice(i, 1); continue; } g.globalAlpha = (1 - f.t / 0.42) ** 2; g.drawImage(white, f.x - f.s / 2, f.y - f.s / 2, f.s, f.s); }
      }
      if (lights) {
        const cycle = HOLD + MOVE, turn = Math.floor(Math.max(0, t - 3.4) / cycle), into = Math.max(0, t - 3.4) - turn * cycle;
        const a = turn % 2, b = (turn + 1) % 2;
        for (const f of flies) {
          let x: number, y: number, on = 1;
          const rise = still ? 1 : Math.min(1, Math.max(0, (t - f.d) / 2.1)), e = 1 - (1 - rise) ** 3;
          if (e < 1) { x = f.x + (f.to[0][0] - f.x) * e + Math.sin(e * 3.14 + f.p) * 26 * (1 - e); y = f.y + (f.to[0][1] - f.y) * e; on = Math.min(1, rise * 4); }
          else {
            const m = Math.min(1, Math.max(0, (into - HOLD - (f.d - 0.3) * 0.5) / 1.7)), q = m * m * (3 - 2 * m);
            x = f.to[a][0] + (f.to[b][0] - f.to[a][0]) * q + Math.sin(q * 3.14) * Math.cos(f.p) * 34; y = f.to[a][1] + (f.to[b][1] - f.to[a][1]) * q + Math.sin(q * 3.14) * Math.sin(f.p) * 34;
          }
          x += Math.sin(t * 0.9 + f.p) * 0.7; y += Math.cos(t * 0.7 + f.p * 2) * 0.9;
          const tw = 0.85 + 0.2 * Math.sin(t * 2.1 + f.p * 3) + 0.5 * Math.max(0, 1 - Math.abs(((t * 0.32) % 2.4) - 0.6 - (x - L) / bw) * 7);
          g.globalAlpha = Math.min(1, tw * on); g.drawImage(bulb, x - size * 1.6, y - size * 1.6, size * 3.2, size * 3.2);
        }
      }
      g.globalCompositeOperation = "source-over";
      for (const b of conf) {
        b.x += (b.vx + Math.sin(t * b.w + b.p) * 18) * dt; b.y += b.vy * dt; if (b.y > H + 12) { b.y = -12; b.x = R() * W; }
        const turn = Math.cos(t * b.w * 1.7 + b.p); g.globalAlpha = b.a; g.save(); g.translate(b.x, b.y); g.rotate(b.p + t * b.w * 0.4); g.scale(1, 0.18 + 0.82 * Math.abs(turn));
        g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.66); if (turn > 0.8) { g.globalAlpha = (turn - 0.8) * 4 * b.a; g.fillStyle = "#fff"; g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.66); }
        g.restore();
      }
      g.globalAlpha = 1;
    };
    if (still) t = 60;
    raf = requestAnimationFrame(draw);
    const seen = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = 0; raf = requestAnimationFrame(draw); } };
    document.addEventListener("visibilitychange", seen);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", seen); };
  }, [look, stage, px, py, pw, ph, wide, lights, name, number, kit, root]);
  return <canvas ref={ref} className="cm-air" />;
}
