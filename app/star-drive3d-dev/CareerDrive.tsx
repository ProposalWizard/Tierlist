"use client";

/**
 * THE CAREER'S DRIVE, ON THE TEST PAGE (?career=1; free driving, 3 Dec 2026). The real career screen
 * (components/star/DriveToTraining.tsx) with a made-up Arsenal career, so the whole trip can be checked without
 * a save: your house → the training compound → "‹ Drive home" → the map → the high street. Where the career
 * would open another screen (the garden, the casino, the gym) this page says so; the high street opens the real
 * 3D shopping street and the gym door opens the real 3D gym. ?leg=in|compound|back. Nothing is saved.
 */
import { useMemo, useState } from "react";
import DriveToTraining from "@/components/star/DriveToTraining";
import Street3D from "@/components/star/Street3D";
import Gym3D from "@/components/star/Gym3D";
import { makeInitialCareer } from "@/lib/star/careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "@/lib/star/clubs";
import type { CareerState, StarPlayer } from "@/lib/star/types";

export default function CareerDrive({ start: start0 }: { start: "in" | "compound" | "back" }) {
  const first = useMemo<CareerState>(() => {
    const player = { firstName: "Test", lastName: "Driver", age: 18, skinTone: "light", club: "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
    return { ...makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS]), unlocks: undefined } as CareerState;
  }, []);
  const [career, setCareer] = useState(first);
  const [at, setAt] = useState<string | null>(null);
  // The gym is the real 3D gym, as the career wires it ("‹ Outside" brings you back to the compound), so the
  // tap-to-move check (scripts/star-sandbox/tap-to-move.mjs) can walk in and out of it.
  const [start, setStart] = useState(start0);
  if (at === "gym") return <Gym3D career={career} backLabel="Outside" onBack={() => { setStart("compound"); setAt(null); }} onCareer={setCareer} />;
  if (at === "highstreet") return <Street3D career={career} arrive="gate" onBack={() => setAt("the garden (Back from the street)")} onDoor={(id) => setAt(`the ${id} (the career opens it)`)} />;
  if (at) return <div data-career-went style={{ position: "fixed", inset: 0, display: "grid", placeItems: "center", background: "#0b0d12", color: "#fff", fontWeight: 900, fontSize: 20, textAlign: "center", padding: 24 }}>The career opens: {at}</div>;
  return (
    <DriveToTraining key={start} career={career} start={start} onCareer={setCareer}
      onGym={() => setAt("gym")} onBack={() => setAt("the training page")}
      onFork={(f) => setAt(f === "home" ? "the garden" : f === "casino" ? "the casino" : "the shop")}
      onHighStreet={() => setAt("highstreet")} />
  );
}
