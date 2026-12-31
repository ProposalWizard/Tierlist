/**
 * "A PICTURE OF THIS PLAYER, THIS POSE" WITHOUT 3D: the one front door (Harry, 30 Dec 2026, card E8). Any screen that would
 * show the 3D player asks here when 3D is off, too slow or not ready:
 *     stillOf(career, "back")               your player, from behind, as he is in that save
 *     stillOfLook(headshotLook)             any man on a card, head to waist
 *     const canvas = await still(ask)       him, on clear; null only when his pictures cannot be fetched
 * components/star/StillPlayer.tsx is the same thing ready to put on a screen. Painted once per look, kept while the page lives.
 */
import type { HeadshotFrame, HeadshotLook } from "../headshot3d/look";
import { allowedHead } from "../people/allowedLooks";
import { TOON_BUILD_SCALE, TOON_OLDER_HEADS, TOON_PLAYER_HEADS, type ToonBody, type ToonHead } from "../style3d/toon/bodies";
import type { CareerState } from "../types";
import { youLook, type YouLook } from "../youPicture/look";
import type { Stage } from "../menu/career/look";
import { YOU_BOX } from "../menu/career/box";
import { STILL_FRAME, SUIT_HEADS, waistUp, type StillPose } from "./format";
import { paintStill, type StillWear } from "./paint";

/** A part of a pose's picture, in its own dots. */
export interface StillCut { x: number; y: number; w: number; h: number }
export interface StillAsk { head: ToonHead; body: ToonBody; pose: StillPose; wear: StillWear; cut?: StillCut; /** From behind, at a place your career has reached: in that place's light, in the main menu's own frame. */ place?: Stage; /** The grass's soft shadow under him, and his ball by his foot (standing at home only). */ ground?: boolean; ball?: boolean }

const HEADS: readonly ToonHead[] = [...TOON_PLAYER_HEADS, ...TOON_OLDER_HEADS];
/** The head whose pictures he gets: his own when it is one that was drawn. */
export function stillHead(head: ToonHead, pose: StillPose): ToonHead {
  const h = allowedHead(head);
  if (pose === "suit") return SUIT_HEADS.includes(h) ? h : "h6";
  return HEADS.includes(h) && (pose === "bust" || TOON_PLAYER_HEADS.includes(h)) ? h : "h10";
}

/** Your 3D picture's own frame (youPicture/make.ts YOU_FRAME: just over his head to his shins) cut out of the standing pose. */
export const YOU_CUT: StillCut = { x: 35, y: -3, w: 451, h: 604 };
/** The cards' frames cut out of the head-to-waist one (headshot3d/look.ts). From his own bones: the head bone is 0.756 m over the hips, and the picture covers 1.106 m. */
export const BUST_CUT: Record<HeadshotFrame, StillCut> = { talk: { x: 0, y: 0, w: 480, h: 480 }, card: { x: 15, y: 30, w: 450, h: 450 }, head: { x: 120, y: 8, w: 237, h: 237 } };

/** His ball in the standing pose's frame (scripts/still3d/bake.mjs --ball prints it), and the line his boots stand on. */
const BALL_AT: StillCut = { x: 150, y: 760, w: 100, h: 102 }, BOOTS_Y = 837;
/** From behind he is cut at the shins: the ground is this far down, under the picture (menu/career/you3d.ts CAM: its bottom edge is 0.45 m up). */
const BACK_FEET_Y = STILL_FRAME.back.h + (0.45 / (1.76 * 0.9)) * STILL_FRAME.back.h;

/** Your player, as he is in this save. Null for a save that cannot say who he is. */
export function stillOf(career: CareerState | null | undefined, pose: StillPose, o: Pick<StillAsk, "cut" | "ground" | "ball"> = {}): StillAsk | null {
  const l = youLook(career);
  return l && stillOfYou(l, pose, o);
}
/** The same from a look already read (youPicture/look.ts). */
export function stillOfYou(l: YouLook, pose: StillPose, o: Pick<StillAsk, "cut" | "ground" | "ball" | "place"> = {}): StillAsk {
  return { head: stillHead(l.you.head, pose), body: l.you.body, pose, ...o, wear: { skin: l.you.skin, hair: l.you.hair, shaven: (l.you.hairLook?.cut.beard ?? 0) >= 0.5, ...l.kit, number: l.number, name: l.you.name ?? null, boots: l.boots } };
}
/** You from behind on the main menu, where the moving 3D man would be (components/star/menu/career/YouStanding.tsx). */
export const stillOnMenu = (l: YouLook): StillAsk => stillOfYou(l, "back", { place: l.ground });
/** The legends' place stands him to the left of the ball he lifts (box.ts YOU_ASIDE). The picture has no ball: back to the middle. */
const LEG_OVER = 0.11;
/** A man on a card, in his kit or his suit. */
export function stillOfLook(l: HeadshotLook, frame: HeadshotFrame = "head"): StillAsk {
  if (l.suit) return { head: stillHead(l.head, "suit"), body: l.body, pose: "suit", cut: BUST_CUT[frame], wear: { skin: l.skin, hair: l.hair, shaven: Number(l.cut?.split(",")[1] ?? 0) >= 0.5, shirt: l.suit.coat, trim: l.suit.shirt, shorts: l.suit.trousers, socks: l.suit.tie } };
  return { head: stillHead(l.head, "bust"), body: l.body, pose: "bust", cut: BUST_CUT[frame], wear: { skin: l.skin, hair: l.hair, shaven: Number(l.cut?.split(",")[1] ?? 0) >= 0.5, shirt: l.shirt, trim: l.trim, shorts: l.shorts } };
}

/** Any player on his feet, in this kit (the front three-quarter picture). */
export function stillStanding(l: HeadshotLook, number: number | null = null): StillAsk {
  return { head: stillHead(l.head, "home"), body: l.body, pose: "home", wear: { skin: l.skin, hair: l.hair, shaven: Number(l.cut?.split(",")[1] ?? 0) >= 0.5, shirt: l.shirt, trim: l.trim, shorts: l.shorts, socks: l.shirt, number } };
}
export const stillKey = (a: StillAsk): string => [a.head, a.body, a.pose, a.cut ? `${a.cut.x},${a.cut.y},${a.cut.w}` : "", a.ground ? "g" : "", a.place ?? "", a.ball ? "b" : "", ...[a.wear.skin, a.wear.hair, a.wear.shirt, a.wear.trim, a.wear.shorts, a.wear.socks, a.wear.number, a.wear.name, a.wear.shaven ? 1 : 0], a.wear.boots ? `${a.wear.boots.upper}${a.wear.boots.sole}${a.wear.boots.accent}${a.wear.boots.studs}` : ""].join("|");

/** How many painted men are kept (a page of cards is about twenty). */
const KEEP = 40;
const done = new Map<string, HTMLCanvasElement>(), making = new Map<string, Promise<HTMLCanvasElement | null>>(), urls = new Map<string, string>();
/** One at a time, with the page given a turn between them. */
let line: Promise<unknown> = Promise.resolve();

export const stillFromMemory = (a: StillAsk | null): HTMLCanvasElement | null => (a ? done.get(stillKey(a)) ?? null : null);

export function still(a: StillAsk): Promise<HTMLCanvasElement | null> {
  const key = stillKey(a), had = done.get(key);
  if (had) return Promise.resolve(had);
  const going = making.get(key);
  if (going) return going;
  const p = line.then(() => new Promise((r) => setTimeout(r, 0))).then(() => Promise.all([paintStill(a.head, a.pose, a.wear), a.ball && a.pose === "home" ? picture("/star/still3d/ball.webp") : null])).then(([c, ball]) => {
    if (!c) return null;
    const out = built(c, a, ball);
    done.set(key, out);
    if (done.size > KEEP) done.delete(done.keys().next().value as string);
    return out;
  }).catch(() => null).finally(() => making.delete(key));
  line = p;
  making.set(key, p);
  return p;
}
/** The same picture as an address, for a plain <img>. */
export async function stillUrl(a: StillAsk): Promise<string | null> {
  const key = stillKey(a), had = urls.get(key);
  if (had) return had;
  const c = await still(a);
  if (!c) return null;
  const b = await new Promise<Blob | null>((r) => { try { c.toBlob(r, "image/png"); } catch { r(null); } });
  if (!b) return null;
  const u = URL.createObjectURL(b);
  urls.set(key, u);
  return u;
}

/** His build (drawn slim: a build is a scale of the whole man, feet on the ground), his ground and ball, and the part of the picture asked for. */
function built(c: HTMLCanvasElement, a: StillAsk, ball: HTMLImageElement | null): HTMLCanvasElement {
  const cut = a.cut ?? { x: 0, y: 0, ...STILL_FRAME[a.pose] }, k = TOON_BUILD_SCALE[a.body] ?? TOON_BUILD_SCALE.c1, sx = k[0] / TOON_BUILD_SCALE.c1[0];
  const sy = waistUp(a.pose) ? 1 : k[1] / TOON_BUILD_SCALE.c1[1]; // (a card is framed on his own head: it does not see how tall he is)
  if (sx === 1 && sy === 1 && !a.place && !a.cut && !a.ground && !ball) return c;
  const out = document.createElement("canvas"); out.width = cut.w; out.height = cut.h;
  const g = out.getContext("2d")!, B = BALL_AT;
  g.imageSmoothingQuality = "high";
  if (a.pose === "back") { // (the menu's frame for that place: the last one is taller, with room for the ball he lifts there)
    g.resetTransform(); if (a.place) out.height = Math.round((c.height * (1 - YOU_BOX[a.place][1])) / 0.9);
    g.imageSmoothingQuality = "high"; g.translate(c.width * (a.place === "leg" ? 0.5 + LEG_OVER : 0.5), out.height - c.height + BACK_FEET_Y); g.scale(sx, sy); g.drawImage(c, -c.width / 2, -BACK_FEET_Y);
    if (a.place) inPlace(out, a.place);
    return out;
  }
  g.translate(-cut.x, -cut.y);
  if (a.ground) { shade(g, c.width / 2, BOOTS_Y, 200, 26); if (ball) shade(g, B.x + B.w / 2, B.y + B.h - 6, 66, 12); }
  g.save();
  g.translate(c.width / 2, BOOTS_Y); g.scale(sx, sy); g.drawImage(c, -c.width / 2, -BOOTS_Y);
  g.restore();
  if (ball) g.drawImage(ball, B.x, B.y, B.w, B.h);
  return out;
}
/** Each place's light on him, and the air in front of him (you3d.ts YOU_LIGHT, as two washes over the plain-lit picture). */
const PLACE: Record<Stage, { tint: string; air: string; haze: number }> = {
  new: { tint: "#ffcfa0", air: "#ffb27a", haze: 0.06 }, non: { tint: "#c4d2ee", air: "#5d7a9c", haze: 0.05 }, lea: { tint: "#d3dcf6", air: "#6d84b8", haze: 0.04 },
  top: { tint: "#ffdaa8", air: "#ffb45a", haze: 0.05 }, leg: { tint: "#f8d59a", air: "#d99a3a", haze: 0.05 },
};
function inPlace(c: HTMLCanvasElement, at: Stage) {
  const g = c.getContext("2d")!, L = PLACE[at], him = document.createElement("canvas");
  him.width = c.width; him.height = c.height; him.getContext("2d")!.drawImage(c, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = "multiply"; g.fillStyle = L.tint; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = "source-over"; g.globalAlpha = L.haze; g.fillStyle = L.air; g.fillRect(0, 0, c.width, c.height);
  g.globalAlpha = 1; g.globalCompositeOperation = "destination-in"; g.drawImage(him, 0, 0); // (a wash colours the empty dots too)
  g.globalCompositeOperation = "source-over";
}
/** A soft dark patch on the grass (homeSet3d.ts makeHomeSet: the same three steps). */
function shade(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  g.save(); g.translate(x, y); g.scale(1, ry / rx);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  r.addColorStop(0, "rgba(0,0,0,.55)"); r.addColorStop(0.55, "rgba(0,0,0,.26)"); r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
}
async function picture(src: string): Promise<HTMLImageElement | null> { const i = new Image(); i.src = src; try { await i.decode(); return i; } catch { return null; } }
