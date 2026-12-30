"use client";

/**
 * THE NEW HALL OF FAME (card E5; Harry, 30 Dec 2026: "This dead 2d golden ball has to go, the whole hall of fame could look
 * way better - need options"). One Hall, three looks (lib/star/hall/look.ts). This file knows which page you are on; the
 * looks draw it. What the buttons do is the caller's (HallOfFame.tsx in the game, /star-hall-dev on the test page), so no
 * look can store or remove anything by itself.
 */
import { useEffect, useState } from "react";
import type { HallLook } from "@/lib/star/hall/look";
import type { HallRoom, Legend, LegendMoment } from "@/lib/star/hall/legend";
import { seasonStartYear } from "@/lib/star/calendar";
import { getClip } from "@/lib/star/goalClip/store";
import { pitchFont } from "../ui/pitchFont";
import { GoalSheet } from "../CareerGoalsGallery";
import { ShareCardSheet } from "../ShareCard";
import Museum, { MuseumLegend } from "./Museum";
import Wall, { WallLegend } from "./Wall";
import Cards, { CardLegend } from "./Cards";
import type { HallWays, LegendWays } from "./parts";
import "./hall.css";

export interface NewHallProps {
  look: HallLook;
  room: HallRoom;
  /** One line when the Hall is not in the account yet. */
  note?: string | null;
  backLabel?: string;
  onBack: () => void;
  onBoard: () => void;
  onCompare: (id?: string) => void;
  /** The whole career, all its pages (CareerOverview). */
  onWhole: (l: Legend) => void;
  /** Asks first, then takes him out. Left out: no such line. */
  onRemove?: (l: Legend) => void;
  /** Open on this legend's own page. */
  open?: string | null;
  onOpen?: (id: string | null) => void;
}

export default function NewHall({ look, room, note, backLabel = "Back", onBack, onBoard, onCompare, onWhole, onRemove, open: given, onOpen }: NewHallProps) {
  const [own, setOwn] = useState<string | null>(null), [last, setLast] = useState<string | undefined>(given ?? undefined), [goal, setGoal] = useState<{ l: Legend; m: LegendMoment; here: boolean } | null>(null), [card, setCard] = useState<Legend | null>(null);
  const open = given === undefined ? own : given, l = open ? room.legends.find((x) => x.id === open) : undefined;
  const show = (id: string | null) => { if (id) setLast(id); setOwn(id); onOpen?.(id); };
  // Escape: one step back, from wherever you are
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key !== "Escape") return; if (goal) setGoal(null); else if (card) setCard(null); else if (l) show(null); else onBack(); };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  });
  const ways: HallWays = { onBack, backLabel, onBoard, onCompare };
  const mine: LegendWays | null = l ? {
    onBack: () => show(null), onShare: () => setCard(l), onWhole: () => onWhole(l), onCompare: () => onCompare(l.id), onRemove: onRemove ? () => onRemove(l) : undefined,
    onGoal: (m) => { const id = m.goal?.clipId; void (id ? getClip(id).catch(() => null) : Promise.resolve(null)).then((clip) => setGoal({ l, m, here: !!clip })); },
  } : null;
  const Page = { museum: MuseumLegend, wall: WallLegend, cards: CardLegend }[look];
  return (
    <div className={`hf-root ${pitchFont.variable}`} data-new-hall={look}>
      {l && mine ? <Page key={l.id} l={l} ways={mine} />
        : look === "museum" ? <Museum room={room} start={last} ways={ways} onOpen={show} note={note} />
          : look === "wall" ? <Wall room={room} ways={ways} onOpen={show} note={note} />
            : <Cards room={room} start={last} ways={ways} onOpen={show} note={note} />}
      {goal?.m.goal && <GoalSheet goal={goal.m.goal} startYear={seasonStartYear(goal.l.entry?.card.firstYear ?? 2027, 1)} here={goal.here} onClose={() => setGoal(null)} />}
      {card && <ShareCardSheet career={card.career} onClose={() => setCard(null)} />}
    </div>
  );
}
