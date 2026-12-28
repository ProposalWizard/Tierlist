"use client";
/** Every score card, one after the other (the test page's ?page=card): a tap goes to the next. &match=firsthalf starts there, &to=3-0 is the way back with the number turning. */
import { useState } from "react";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { boardAt, parseStart } from "@/lib/star/storyMode/match/score";
import { setupFor } from "@/lib/star/storyMode/match/teams";
import type { StoryBook } from "@/lib/star/storyMode/types";
import { ScoreCard } from "./match/Cards";
import "./storyMode.css";
import "./match/storyMatch.css";

export default function CardPage({ book, match, to }: { book: StoryBook; match?: string | null; to?: string | null }) {
  const all = Object.keys(book.matches), [i, setI] = useState(Math.max(0, all.indexOf(match ?? "")));
  const m = book.matches[all[i % all.length]], s = setupFor(m.id), b = boardAt(m, {}, m.moments[0].id, {});
  return (
    <div className="sty"><div className={`sm ${pitchFont.variable}`} key={i}>
      <ScoreCard kind={to ? "back" : "kickoff"} was={to ? b.score : undefined} onSkip={() => setI(i + 1)}
        card={{ board: s.board, us: s.us, them: s.them, where: s.where, title: m.title, place: m.place, mood: m.mood, minute: m.moments[0].minute, score: to ? parseStart(to) : b.score, said: to ? undefined : b.said }} />
    </div></div>
  );
}
