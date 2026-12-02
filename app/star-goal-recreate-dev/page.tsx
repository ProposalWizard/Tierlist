"use client";
/**
 * GOAL RECREATION TEST PAGE — a real match's goals played in our 3D world
 * with the Pro Clubs camera. Test page only (RUL-UI-002): listed nowhere, not
 * in the career.
 *
 *   /star-goal-recreate-dev?goal=0&take=main     the goal, Pro Clubs camera
 *   /star-goal-recreate-dev?goal=0&take=replay   the slow-motion replay angle
 *   &play=1  play it in real time   &at=2.5  one moment   &plain=1  the plain drill pitch (no stadium)
 *   &g=<base64 goals.json>  another match (scripts/matchday/goals.mjs); the
 *   filming script hands it over as window.__goalRecreate instead.
 * Filmed by scripts/matchday/highlights.sh (scripts/film/frames3d.mjs).
 */
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const GoalRecreate3D = dynamic(() => import("@/components/star/GoalRecreate3D"), { ssr: false });

export default function GoalRecreateDev() {
  const [q, setQ] = useState<URLSearchParams | null>(null);
  useEffect(() => setQ(new URLSearchParams(location.search)), []);
  if (!q) return null;
  const goal = Number(q.get("goal") ?? 0) || 0;
  const take = q.get("take") === "replay" ? "replay" : "main";
  return (
    <div className="fixed inset-0 bg-black" style={{ zIndex: 2147483000 }}>
      <GoalRecreate3D goalIndex={goal} take={take} plain={q.get("plain") === "1"} />
    </div>
  );
}
