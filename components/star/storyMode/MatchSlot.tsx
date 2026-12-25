"use client";
/**
 * WHERE THE STORY'S FOOTBALL GOES: components/star/storyMode/match/StoryMatch.tsx (the real match engine, set chances),
 * and the two joins either side of it. `join`: the kick starts in the very place the scene stands in (player.ts joins),
 * so its card is passed over and the scene's last picture holds until the match is really there; then the match's last
 * picture holds until the scene is.
 */
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef } from "react";
import type { FlagValue, StoryMatch as Match } from "@/lib/star/storyMode/types";
import { lastOfMatch, type HeldPicture } from "./held";

const load = () => import("./match/StoryMatch");
const StoryMatch = dynamic(load, { ssr: false });
/** Fetched while somebody is still talking, so the first kick is not a wait. */
export const fetchMatch = () => { void load().catch(() => {}); };

export interface MatchSlotProps {
  match: Match;
  flags: Record<string, FlagValue>;
  join: boolean;
  held: HeldPicture | null;
  onDone: (results: Record<string, boolean>) => void;
}

export default function MatchSlot({ match, flags, join, held, onDone }: MatchSlotProps) {
  const done = useRef(onDone); done.current = onDone;
  const over = useRef(false);
  useEffect(() => {
    if (!held) return;
    let passed = false;
    const t = setInterval(() => {
      const m = document.querySelector<HTMLElement>("[data-story-match-root]"), at = m?.dataset.stage;
      if (!m || !at) return;
      if (at === "card" && join && !passed) { passed = true; m.querySelector<HTMLElement>("[data-sm-card=kickoff]")?.click(); }
      if (at !== "card" || !join) { clearInterval(t); held.lift(at === "card" ? 0 : 0.3); }
    }, 40);
    // the match ends by putting the ball back on its spot: the picture that is held is the one before that
    const k = join ? setInterval(() => {
      if (document.querySelector<HTMLElement>("[data-story-match-root]")?.dataset.stage === "after") requestAnimationFrame(() => { if (!over.current) held.keep(document.querySelector<HTMLCanvasElement>("[data-story-match-root] [data-real3d] canvas")); });
    }, 200) : null;
    return () => { clearInterval(t); if (k) clearInterval(k); };
  }, [held, join]);
  const end = useCallback((r: Record<string, boolean>) => {
    if (over.current) return;
    over.current = true;
    if (!join || !held || held.takeKept()) { done.current(r); return; }
    void lastOfMatch(held).finally(() => done.current(r));
  }, [join, held]);
  return <StoryMatch match={match} flags={flags} onDone={end} />;
}
