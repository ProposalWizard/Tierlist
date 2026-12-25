/**
 * WHICH CUT SCENE A STORY MOMENT PLAYS (job I, 28 Nov 2026). Pure: the story player asks, then plays
 * the scene through the one director (components/star/life/StoryCutscene.tsx) and carries on.
 *
 * Harry, 28 Nov 2026: "It's not always cut scenes. It can actually be more so 3D scenes where you're
 * talking to someone. Sometimes the options you pick will lead to different cut scenes." So talks stay
 * live; a cut scene is a short moment hung off a CHOICE:
 *   - an outcome's `cutscene` (a talk ending or a card choice): after the choice, before its text;
 *   - a reply's `cutscene`: after the reply, before the next line (an outcome's own wins);
 *   - a beat's `cutscene`: as the beat opens (rare: the opening of a story).
 * Nothing goes in the save, so old saves are untouched.
 */
import type { CareerState } from "../types";
import type { ArcOutcome, CastSlot } from "./types";
import type { BeatLive } from "./arcs";
import type { CareerContext, Role } from "../cutscene/types";
import { kitsOf } from "../kits";
import { skinToneHex, resolveHairStyle, hairColourHex } from "../playerIdentity";
import type { StorySceneCtx } from "../cutscene/storyScenes";
import { arcById, beatOf } from "./arcBook";
import { personInfo } from "./people";
import { herCast } from "./women";
import { STORY_SCENE_IDS, storySceneInfo } from "../cutscene/storySceneIds";
import { PLACES } from "./places";

/** A story role → who the people presets cast for it in a cut scene. */
const ROLE_OF: Partial<Record<string, Role>> = {
  kitman: "mentor", legend: "mentor", groundsman: "mentor", coach: "manager", manager: "manager", referee: "manager",
  physio: "physio", reporter: "journalist", tabloid: "journalist", broadsheet: "journalist", agent: "agent", sponsor: "agent",
  dad: "family", mum: "family", brother: "family", sister: "family", partner: "family",
  pal: "teammate", squad: "teammate", rival: "rival", chairman: "chairman", fan: "fan", kidfan: "fan", neighbour: "fan", canteen: "fan",
};

const known = (id: string | undefined): string | null => (id && STORY_SCENE_IDS.has(id) ? id : null);

/** The cut scene a choice leads to: the outcome's, else the reply's. `b` is the beat as it was when
 *  the reply was picked (its node holds the reply). */
export function choiceCutscene(b: BeatLive, replyId: string | null, outcome?: ArcOutcome | null): string | null {
  const o = known(outcome?.cutscene);
  if (o) return o;
  if (!replyId) return null;
  return known(b.event.talk?.nodes[b.node]?.replies?.find((r) => r.id === replyId)?.cutscene);
}

/** A standalone cut-scene beat (Harry, 28 Nov 2026: "cut scenes can also start outside of conversations"):
 *  a beat with a cutscene, no talk and one choice. The scene is the beat; its one outcome lands after it. */
export function isStandalone(b: Pick<BeatLive, "arc" | "beat" | "event">): boolean {
  const beat = beatOf(arcById(b.arc)!, b.beat);
  return !!known(beat?.cutscene) && !b.event.talk && b.event.choices.length === 1;
}

/** The cut scene a beat opens with (once, on its first round). */
export function beatCutscene(b: BeatLive): string | null {
  if (b.round > 1) return null;
  const beat = beatOf(arcById(b.arc)!, b.beat);
  return known(beat?.cutscene);
}

/** The sets a hand-over can stand in (storyBeats.ts MEET). */
const HAND_OVER_SETS = new Set(["training-ground", "garden", "dressing-room", "tunnel", "pitch", "street"]);

/** The first thing someone says in quotes in a line ("…"), for a call or a text's caption. */
const firstQuote = (t: string | undefined): string | null => {
  const m = /"([^"]{4,110})"/.exec(t ?? "");
  return m ? m[1] : null;
};

/** The scene filled in from the moment: who the other person is, a call's or text's first line. */
export function sceneCtxFor(career: CareerState, b: BeatLive, id: string, text?: string): StorySceneCtx {
  const arc = arcById(b.arc);
  const speaker = b.event.speaker ?? b.event.cast[0]?.slot ?? arc?.owner;
  const slot: CastSlot | undefined = arc?.cast.find((c) => c.slot === speaker);
  const who = personInfo(career, b.cast[speaker ?? ""] ?? "")?.short ?? "";
  const her = herCast(career, b.cast[speaker ?? ""]);
  const ctx: StorySceneCtx = { otherRole: ROLE_OF[slot?.pick ?? ""] ?? ROLE_OF[speaker ?? ""] ?? "teammate", seed: (b.opened % 97) + 1, ...(her ? { otherLook: her } : {}) };
  // a hand-over plays in the story's own place when that place is one of the sets it can stand in
  if (storySceneInfo(id)?.handOver) {
    const area = PLACES.find((p) => p.depicts.test(b.event.place))?.area;
    if (area?.kind === "director" && HAND_OVER_SETS.has(area.set.location)) ctx.at = area.set.location;
  }
  const said = firstQuote(text) ?? firstQuote(b.event.talk?.nodes[b.node]?.say?.join(" ")) ?? firstQuote(b.event.setup.join(" "));
  if ((id === "cs-drive-call" || id === "cs-sofa-text") && said) ctx.lines = [{ who: id === "cs-sofa-text" ? `Text from ${who || "your phone"}` : who || "On the phone", text: said }];
  return ctx;
}

/** Your look and your club's colours for the director (the same words job H's talk3d.ts careerContext
 *  uses, so you look the same in the talk and the cut scene; one of the two can go once both land). */
export function careerLook(c: CareerState): CareerContext {
  const kit = kitsOf(c.player.club, c.clubKits?.[c.player.club]).home;
  return {
    player: { name: `${c.player.firstName} ${c.player.lastName}`, surname: c.player.lastName, number: c.squadNumber ?? 9, skin: skinToneHex(c.player.skinTone), hair: hairColourHex(c.player.hairColour), hairStyle: resolveHairStyle(c.player.hairStyle) },
    club: { name: c.player.club, shirt: kit.shirt, trim: kit.trim },
    manager: { name: c.manager?.name },
    home: true,
  };
}
