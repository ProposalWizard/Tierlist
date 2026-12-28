"use client";
/**
 * WHERE THE STORY'S FOOTBALL GOES: components/star/storyMode/match/StoryMatch.tsx (the real match engine, set chances).
 * It opens on its score card (match/Cards.tsx): a still of the place, up at once, over the scene's own.
 */
import dynamic from "next/dynamic";
import type { FlagValue, StoryMatch as Match } from "@/lib/star/storyMode/types";
import type { Tale } from "@/lib/star/storyMode/run";
import type { BackCard } from "./match/StoryMatch";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { fetchPicture } from "./pictures";
import { preloadAllowed, prefetch3d } from "@/lib/star/three3d/perf";

const load = () => import("./match/StoryMatch");
let early = false;
/** The 3D match's code and moves, once a visit, while people still talk. Fetched only: nothing is built. Not on Save-Data or 2G. */
function fetchMatch3d() {
  if (early || !preloadAllowed()) return;
  early = true;
  const ok = (p: Promise<unknown>) => { p.catch(() => {}); };
  ok(import("@/lib/star/style3d/engineView")); ok(import("@/lib/star/style3d/real/look")); ok(import("@/lib/star/style3d/real/ball"));
  ok(import("@/lib/star/storyMode/match/ground3d")); ok(import("@/lib/star/storyMode/match/rec3d"));
  ok(import("@/lib/star/three3d/footballAnims").then((m) => prefetch3d([m.ANIMS3D_FILES.football.people, m.MOCAP_FILES.people])));
}
const StoryMatch = dynamic(load, { ssr: false });
/** Fetched while somebody is still talking, so the first kick is not a wait: the match, and the still on its card. */
export const fetchMatch = (m: Match) => { void load().catch(() => {}); fetchMatch3d(); fetchPicture(`place-${m.place}-${m.mood}`);
  void document.fonts?.load?.(`400 40px ${pitchFont.style?.fontFamily ?? "Anton"}`).catch(() => {}); // (its letters too: the card is never up without its words)
};

export interface MatchSlotProps {
  match: Match;
  flags: Record<string, FlagValue>;
  onDone: (results: Record<string, boolean>, back?: BackCard, tale?: Tale) => void;
}
export default function MatchSlot({ match, flags, onDone }: MatchSlotProps) { return <StoryMatch match={match} flags={flags} onDone={onDone} />; }
