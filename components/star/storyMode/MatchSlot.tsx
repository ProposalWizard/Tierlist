"use client";
/**
 * WHERE THE STORY'S FOOTBALL GOES. The real thing is components/star/storyMode/match/StoryMatch.tsx (the real match
 * engine, set chances). Until it is merged this asks how each chance went, so the whole story can be played.
 */
import { useState } from "react";
import type { FlagValue, StoryMatch } from "@/lib/star/storyMode/types";
import { nameOf } from "./player";

export interface MatchSlotProps { match: StoryMatch; flags: Record<string, FlagValue>; onDone: (results: Record<string, boolean>) => void }

export default function MatchSlot({ match, onDone }: MatchSlotProps) {
  const [res, setRes] = useState<Record<string, boolean>>({});
  const i = Object.keys(res).length, m = match.moments[i];
  const say = (yes: boolean) => { const r = { ...res, [m.id]: yes }; if (i + 1 >= match.moments.length) onDone(r); else setRes(r); };
  if (!m) return null;
  return (
    <div className="sty-match" data-sty-page="match" data-match={match.id} data-moment={m.id}>
      <div>
        <h3 className="sty-display">{match.title}</h3>
        <small>{match.start} · {m.minute}{/^\d+$/.test(m.minute) ? " min" : ""} · you are {nameOf(m.as)} · chance {i + 1} of {match.moments.length}</small>
        <p>{m.what}</p>
        <div className="two">
          <button type="button" className="sty-go" onClick={() => say(true)} data-went="in"><b className="sty-display">It went in</b></button>
          <button type="button" className="sty-second" onClick={() => say(false)} data-went="out">It didn&apos;t</button>
        </div>
      </div>
    </div>
  );
}
