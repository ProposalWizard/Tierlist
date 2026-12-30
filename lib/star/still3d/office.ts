/**
 * THE SIGNING WITHOUT 3D (Harry, 30 Dec 2026, card E8): the 3D office itself, seen from across its desk with nobody in it
 * (scripts/still3d/bake.mjs --office), and the two men who sign, standing behind the desk as their 3D selves (still.ts).
 * SigningScene.tsx lays the real contract, the pen and the words over it, as it did over the drawn office.
 */
import type { CareerState } from "../types";
import { gafferLook } from "../storyPeople";
import { youLook } from "../youPicture/look";
import { still, stillOfLook, stillOfYou } from "./still";
import { STILL_VERSION } from "./format";
import { linearOf } from "./tone";

/** The stage, in the drawn one's units (SigningScene.tsx SW): the picture's own shape, and where its desk starts. */
export const OFFICE = { w: 360, h: 750, desk: 475, paper: { x: 59, y: 496 } } as const;
export interface OfficeMen { room: HTMLImageElement; you: HTMLCanvasElement | null; boss: HTMLCanvasElement | null }

/** The room and both men. Null when the room's picture cannot be fetched (the drawn office is used). */
export async function officeMen(career: CareerState, kit: { shirt: string; trim: string }, managerName: string): Promise<OfficeMen | null> {
  const room = new Image(), l = youLook(career);
  room.src = `/star/still3d/office.webp?v=${STILL_VERSION}`;
  // (the club you sign for: its shirt, not the one in your save)
  const me = l && stillOfYou({ ...l, kit: { shirt: kit.shirt, trim: kit.trim, shorts: kit.trim, socks: kit.shirt } }, "bust");
  // (a white shirt makes a tie nobody can see: the club's other colour then)
  const g = gafferLook(managerName, kit), pale = linearOf(kit.shirt).every((v) => v > 0.6), boss_ = stillOfLook({ ...g, suit: { ...g.suit!, tie: pale ? kit.trim : kit.shirt } }, "talk");
  const [ok, you, boss] = await Promise.all([room.decode().then(() => true, () => false), me ? still(me) : null, still(boss_)]);
  return ok ? { room, you, boss } : null;
}

/** Both men behind the desk: him a step back, you nearer and on the left. */
export function paintOfficeStill(g: CanvasRenderingContext2D, m: OfficeMen) {
  const { w, h, desk } = OFFICE;
  g.imageSmoothingQuality = "high";
  g.drawImage(m.room, 0, 0, w, h);
  g.save();
  g.beginPath(); g.rect(0, 0, w, desk + 0.5); g.clip();
  for (const [man, x, size] of [[m.boss, 262, 330], [m.you, 104, 348]] as const) {
    if (!man) continue;
    const c = document.createElement("canvas"), k = c.getContext("2d")!; c.width = man.width; c.height = man.height;
    k.drawImage(man, 0, 0);
    k.globalCompositeOperation = "source-atop"; k.fillStyle = "rgba(255,150,50,.10)"; k.fillRect(0, 0, c.width, c.height); // (the low sun behind them)
    g.drawImage(c, x - size / 2, desk - size + 4, size, size);
    c.width = c.height = 0;
  }
  g.restore();
  // where they stand over the desk's far edge
  const s = g.createLinearGradient(0, desk, 0, desk + 26); s.addColorStop(0, "rgba(40,14,2,.55)"); s.addColorStop(1, "rgba(40,14,2,0)");
  g.fillStyle = s; g.fillRect(0, desk, w, 26);
}
