"use client";
/**
 * WHERE THE STORY'S FOOTBALL GOES: components/star/storyMode/match/StoryMatch.tsx (the real match engine, set chances).
 * It opens on its score card (match/Cards.tsx): a still of the place, up at once, over the scene's own.
 */
import dynamic from "next/dynamic";
import type { FlagValue, StoryMatch as Match } from "@/lib/star/storyMode/types";
import type { BackCard } from "./match/StoryMatch";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { fetchPicture } from "./pictures";

const load = () => import("./match/StoryMatch");
const StoryMatch = dynamic(load, { ssr: false });
/** Fetched while somebody is still talking, so the first kick is not a wait: the match, and the still on its card. */
export const fetchMatch = (m: Match) => { void load().catch(() => {}); fetchPicture(`place-${m.place}-${m.mood}`);
  void document.fonts?.load?.(`400 40px ${pitchFont.style?.fontFamily ?? "Anton"}`).catch(() => {}); // (its letters too: the card is never up without its words)
};

export interface MatchSlotProps {
  match: Match;
  flags: Record<string, FlagValue>;
  onDone: (results: Record<string, boolean>, back?: BackCard) => void;
}
export default function MatchSlot({ match, flags, onDone }: MatchSlotProps) { return <StoryMatch match={match} flags={flags} onDone={onDone} />; }
