/**
 * YOUR 3D PLAYER AS A PICTURE: who he is, read from one save (Harry, 29 Dec 2026, card D1: "make it so it's your 3d
 * character at that time in the save"). Pure: no 3D here. The same reads Home makes (ToonHomePlayer.tsx, app/star-dev/
 * page.tsx setToonYou): the head and build you chose, skin, hair colour, the barber's cut and how far it has grown, your
 * beard, your age, your club's home kit in THAT save, your number, the boots you had on. `ground` is the place he stands in
 * (lib/star/menu/career/look.ts stageOf) and only sets the light on him.
 */
import type { CareerState } from "../types";
import { yourHairLook3d, hairLookKey } from "../barber";
import { hasClub } from "../calendar";
import { kitsOf } from "../kits";
import { stageOf, type Stage } from "../menu/career/look";
import { hairColourHex, skinToneHex } from "../playerIdentity";
import { yourToonBody, yourToonHead, type ToonHead, type ToonPick } from "../style3d/toon/bodies";
import { bootLookOf, type BootLook } from "../wearables";

/** The plain training kit before there is a club: a white shirt, dark trim. */
export const TRIAL_KIT = { shirt: "#e9e9e6", trim: "#1d2433" } as const;

/** Change this when the drawing itself changes (pose, light, frame): every kept picture is then made again. */
export const YOU_PICTURE_VERSION = 1;

export interface YouLook {
  key: string;
  ground: Stage;
  /** Your look, as the 3D places take it. `own`: the head you chose (a haircut may be worn on another). */
  you: ToonPick;
  own: ToonHead;
  kit: { shirt: string; trim: string; shorts?: string; socks?: string };
  number: number | null;
  boots: BootLook;
  /** All of him, boots too (the Hall of Fame's plinths): make.ts YOU_WHOLE instead of the picture cut at the shins. */
  whole?: true;
}

/** The same man, all of him. */
export const wholeYou = (l: YouLook | null): YouLook | null => l && { ...l, whole: true, key: `${l.key}|whole` };

/** Null when the save cannot say who he is (a very old or broken one): the painted player stands there instead. */
export function youLook(c: CareerState | null | undefined, ground?: Stage): YouLook | null {
  if (!c?.player) return null;
  try {
    const p = c.player, own = yourToonHead(p), hairLook = yourHairLook3d(c, own), boots = bootLookOf(c.currentBoot?.id ? c.currentBoot : null);
    const club = hasClub(c) ? p.club : "";
    const k = club ? kitsOf(club, c.clubKits?.[club]).home : { ...TRIAL_KIT };
    const kit = { shirt: k.shirt, trim: k.trim, shorts: (k as { shorts?: string }).shorts, socks: (k as { socks?: string }).socks };
    const number = club ? c.squadNumber ?? 9 : null, at = ground ?? stageOf(c, club || null);
    const you: ToonPick = { body: yourToonBody(p), head: hairLook.head, skin: skinToneHex(p.skinTone), hair: hairColourHex(p.hairColour), name: p.nickname?.trim() || p.lastName || "", boots, hairLook };
    const key = [`v${YOU_PICTURE_VERSION}`, at, own, you.body, you.skin, you.hair, hairLookKey(hairLook), kit.shirt, kit.trim, kit.shorts, kit.socks, number, `${boots.family}${boots.level}`].join("|");
    return { key, ground: at, you, own, kit, number, boots };
  } catch { return null; }
}
