/**
 * YOUR PLAYER ON THE MAIN MENU: what he looks like, read from the save (pure apart from nothing; no 3D here).
 * The same reads app/star-dev/page.tsx makes for every 3D place (setToonYou): your head and build, skin, hair
 * colour, the barber's cut, your shop boots, the watch / chain / cap / shades you wear (wearables.ts), your
 * club's home kit, your number and the name on your shirt. menuPlayerKey (menuPlayer.ts) turns it into the
 * key his picture is kept under.
 */
import type { CareerState } from "../types";
import { yourToonBody, yourToonHead, type ToonPick } from "../style3d/toon/bodies";
import { skinToneHex, hairColourHex } from "../playerIdentity";
import { yourHairLook3d, hairLookKey } from "../barber";
import { bootLookOf, wornExtras, type AccessoryLook, type ExtrasChoice } from "../wearables";
import { kitsOf } from "../kits";
import { hasClub } from "../calendar";
import { menuHeld, menuPose, menuPlayerKey, TRIAL_KIT, type MenuHeld, type MenuPose } from "./menuPlayer";
import type { MenuTier } from "./mainMenu";

export interface MenuPlayerLook {
  key: string;
  you: ToonPick;
  kit: { shirt: string; trim: string; shorts?: string; socks?: string };
  away: { shirt: string; trim: string; shorts?: string; socks?: string };
  number: number;
  extras: AccessoryLook[];
  held: MenuHeld | null;
  pose: MenuPose;
  club: string;
}

export function menuPlayerLook(c: CareerState, tier: MenuTier): MenuPlayerLook {
  const p = c.player;
  const head = yourToonHead(p), body = yourToonBody(p);
  const hairLook = yourHairLook3d(c, head);
  const boots = bootLookOf(c.currentBoot?.id ? c.currentBoot : null);
  const extras = wornExtras({ ownedItems: c.ownedItems ?? [] }, (c.outfit as { extras?: ExtrasChoice } | undefined)?.extras, []);
  const club = hasClub(c) ? p.club : "";
  const kits = club ? kitsOf(club) : null;
  const kit = kits ? kits.home : { ...TRIAL_KIT };
  const away = kits ? kits.away : { ...TRIAL_KIT };
  const number = c.squadNumber ?? 9;
  const name = p.nickname ?? p.lastName ?? "";
  const held = menuHeld(c);
  const pose = menuPose(c) ?? "proud";
  const you: ToonPick = { body, head, skin: skinToneHex(p.skinTone), hair: hairColourHex(p.hairColour), name, boots, hairLook };
  const key = menuPlayerKey({
    tier, club: club || "trial", number, name, head, body, skin: you.skin, hair: you.hair, hairLook: hairLookKey(hairLook),
    boots: `${boots.family}:${boots.level}`, extras: extras.map((e) => `${e.kind}${e.level}`).join(","), held, pose,
  });
  return { key, you, kit, away, number, extras, held, pose, club };
}
