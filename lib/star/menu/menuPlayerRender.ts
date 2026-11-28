/**
 * MAKE THE MENU'S PLAYER PICTURE (28 Nov 2026; Harry: "still keep your player next to whatever the start screen
 * has changed too"). Loaded only after the menu is on screen (components/star/menu/MainMenu.tsx imports it
 * lazily), and only when no kept picture matches (menuPlayerStore.ts). Never on the menu's first frame.
 *
 * ONE SYSTEM: the picture is a frame of the cut-scene director (lib/star/cutscene/director.ts), the same
 * trophy lift and the same you every place draws (home3d/wear.ts buildWearer: your head, build, skin, hair,
 * the barber's cut, your club kit, boots, cap, shades, watch and chain), drawn as a cut-out (DirectorOptions
 * .cutout: only you and what you hold, on a clear background). Its own small see-through renderer, off screen,
 * thrown away as soon as the frame is read. The tier's light is the scene's mood and key (menuPlayer.ts
 * MENU_LIGHT).
 *
 * Any failure (no WebGL, a file that will not load, too slow) answers null: the menu keeps the drawn player.
 */
import type { CareerState } from "../types";
import type { CutsceneScript, Track, Vec3 } from "../cutscene/types";
import type { MenuTier } from "./mainMenu";
import { MENU_LIGHT, type MenuHeld, type MenuPose } from "./menuPlayer";
import { menuPlayerLook } from "./menuPlayerLook";
import { putMenuPlayer, type MenuPlayerPic } from "./menuPlayerStore";

/** The picture's frame, in CSS pixels before the phone's pixel ratio (3:5, he fills its height with the cup up). */
export const MENU_PLAYER_FRAME = { w: 300, h: 500 } as const;
/** The moment of the clip that is kept (the cup settled over his head; the proud stance settled). */
export const MENU_PLAYER_AT = { lift: 3.3, hold: 2.2, proud: 2.2 } as const;
/** Where he stands (the pitch set's podium mark, facing the camera) and the camera: a long lens at his shoulders, three quarters on (from lower down the cup sat on his head). */
const SPOT: Vec3 = [0, 0, 40];
export const MENU_PLAYER_CAMERA = { pos: [1.35, 1.5, 33.8] as Vec3, look: [0, 1.42, 40] as Vec3, lens: 85 };

/** The scene: you alone on the podium, lifting what you hold, or standing proud. Pure (tested). */
export function menuPlayerScript(pose: MenuPose, held: MenuHeld | null, tier: Exclude<MenuTier, "first">): CutsceneScript {
  const light = MENU_LIGHT[tier];
  const D = 5;
  const tracks: Track[] = [
    { type: "place", actor: "you", at: 0, to: SPOT, yaw: 180 } as Track,
    { type: "clip", actor: "you", at: 0, clip: "idle", loop: true } as Track,
    { type: "look", actor: "you", at: 0, dur: D, target: { point: [1.2, 2.2, 30] }, amount: 0.6 } as Track,
  ];
  if (pose === "hold" && held) {
    tracks.push(
      { type: "pose", actor: "you", at: 0, dur: D, pose: "trophy-chest", prop: "trophy", blendIn: 0.1 } as Track,
      { type: "face", actor: "you", at: 0, expression: "proud", amount: 1 } as Track,
    );
  } else if (pose === "lift" && held) {
    tracks.push(
      { type: "pose", actor: "you", at: 0, dur: 1.6, pose: "trophy-chest", prop: "trophy", blendIn: 0.1 } as Track,
      { type: "pose", actor: "you", at: 1.4, dur: D - 1.4, pose: "trophy-overhead", prop: "trophy", blendIn: 0.35 } as Track,
      { type: "face", actor: "you", at: 0, expression: "proud", dur: 1.5 } as Track,
      { type: "face", actor: "you", at: 1.5, expression: "elated", amount: 1 } as Track,
    );
  } else {
    tracks.push(
      { type: "pose", actor: "you", at: 0, dur: D, pose: "hands-on-hips", blendIn: 0.2 } as Track,
      { type: "face", actor: "you", at: 0, expression: "proud", amount: 1 } as Track,
    );
  }
  tracks.push({ type: "camera", at: 0, dur: D, name: "Your player", cut: "cut", shot: { preset: "medium", subject: { actor: "you" }, fixed: { ...MENU_PLAYER_CAMERA } } } as Track);
  return {
    id: `menu-player-${pose}`, title: "The main menu's player", duration: D,
    set: { location: "pitch", mood: light.mood },
    cast: [{ id: "you", role: "teammate", mark: SPOT, face: 180 }],
    // the Golden Ball statue at the size of the real one (its prop is made for an awards night's small statue)
    props: pose !== "proud" && held ? [{ id: "trophy", kind: held.prop, ...(held.color ? { color: held.color } : {}), ...(held.prop === "award-statue" ? { scale: 1.7 } : {}), at: undefined }] : [],
    tracks, seed: 7, beats: [],
    source: { kind: "fixture", event: { kind: "won-trophy", stakes: 0.9, emotion: "joy", intensity: 0.8 } },
  } as CutsceneScript;
}

/** How long the last picture took on this device (the test page shows it; window.__menuPlayer too). */
export const menuPlayerStats = { makeMs: [] as number[], failed: 0 };

let making: Promise<MenuPlayerPic | null> | null = null;

/** Make (and keep) the picture for this career and tier. One at a time; null on any failure. */
export function makeMenuPlayer(career: CareerState, tier: Exclude<MenuTier, "first">): Promise<MenuPlayerPic | null> {
  const run = async (): Promise<MenuPlayerPic | null> => {
    const t0 = performance.now();
    const look = menuPlayerLook(career, tier);
    const host = document.createElement("div");
    host.setAttribute("aria-hidden", "true");
    host.style.cssText = `position:fixed;left:0;top:0;width:${MENU_PLAYER_FRAME.w}px;height:${MENU_PLAYER_FRAME.h}px;opacity:0;pointer-events:none;z-index:-1;overflow:hidden`;
    document.body.appendChild(host);
    let dir: import("../cutscene/director").Director | null = null;
    try {
      // you, as every place draws you (the page sets the same on a real career; the test page's made-up ones need it)
      const { setToonYou } = await import("../style3d/toon/bodies");
      setToonYou({ body: look.you.body, head: look.you.head, skin: look.you.skin, hair: look.you.hair, name: look.you.name, boots: look.you.boots });
      setToonYou({ hairLook: look.you.hairLook });
      const { createDirector } = await import("../cutscene/director");
      const { quality3dTier } = await import("../three3d/quality");
      const light = MENU_LIGHT[tier];
      const script = menuPlayerScript(look.pose, look.held, tier);
      const at = MENU_PLAYER_AT[look.pose];
      const youWear = {
        worn: { kind: "kit", kit: "home", boots: look.you.boots?.upper ?? "#141416", bootLook: look.you.boots, extras: look.extras },
        kits: { home: look.kit, away: look.away }, number: null, skin: look.you.skin, hair: look.you.hair,
        cloth: true, outline: 0, castShadow: false,
      };
      dir = await createDirector(host, script, {
        camera: "old", cutout: { keep: ["you", "trophy"] }, youWear, holdAt: at,
        tier: quality3dTier() === "low" ? "low" : "medium",
        career: { club: { name: look.club || "Trial", shirt: look.kit.shirt, trim: look.kit.trim }, player: { name: `${career.player.firstName} ${career.player.lastName}`, number: look.number } },
      });
      dir.setEdit({ keyColor: light.key, keyLight: light.keyLight, exposure: light.exposure });
      // two frames for the textures (kit, face) to land, then the one that is kept, read straight after its draw
      for (let i = 0; i < 3; i++) { dir.frameSeek(at); await new Promise((r) => setTimeout(r, 40)); }
      dir.frameSeek(at);
      const gl = host.querySelector("canvas");
      if (!gl || !gl.width) throw new Error("no canvas");
      const out = document.createElement("canvas");
      out.width = gl.width; out.height = gl.height;
      const g = out.getContext("2d", { willReadFrequently: true });
      if (!g) throw new Error("no 2d");
      g.drawImage(gl, 0, 0);
      dir.dispose(); dir = null;
      // where he touches the ground and the top of the cup (the menu stands him on the plinth's line by these)
      const px = g.getImageData(0, 0, out.width, out.height).data;
      let top = -1, foot = -1;
      for (let y = 0; y < out.height && top < 0; y++) for (let x = 0; x < out.width; x++) if (px[(y * out.width + x) * 4 + 3] > 24) { top = y; break; }
      for (let y = out.height - 1; y >= 0 && foot < 0; y--) for (let x = 0; x < out.width; x++) if (px[(y * out.width + x) * 4 + 3] > 24) { foot = y; break; }
      if (top < 0 || foot < 0 || foot - top < out.height * 0.3) throw new Error("empty picture");
      const blob = await new Promise<Blob | null>((res) => out.toBlob(res, "image/webp", 0.9));
      if (!blob) throw new Error("no picture");
      const pic = await putMenuPlayer(look.key, blob, { foot: (foot + 1) / out.height, top: top / out.height, w: out.width, h: out.height });
      menuPlayerStats.makeMs.push(Math.round(performance.now() - t0));
      return pic;
    } catch (e) {
      console.warn("menu player picture", e);
      menuPlayerStats.failed++;
      return null;
    } finally {
      dir?.dispose();
      host.remove();
    }
  };
  const p = (making ?? Promise.resolve(null)).then(run, run);
  making = p;
  return p;
}
