"use client";
/**
 * GOAL RECREATION v2 TEST PAGE — the matchday highlights v2 (TV cameras with a
 * switch of angle on the finish, a slow replay from behind the goal, and short
 * comedy inserts). Test page only (RUL-UI-002): listed nowhere, not in the career.
 * v1 (/star-goal-recreate-dev) is unchanged.
 *
 *   /star-goal-recreate2-dev?goal=0&take=main     build-up (broadcast) → Pro Clubs → goal-line → hero
 *   /star-goal-recreate2-dev?goal=0&take=replay   the slow replay from high behind the goal
 *   /star-goal-recreate2-dev?gag=bench|slip|boss  a comedy insert
 *   &at=2.5  one moment   &g=<base64 goals.json>  another match
 * Filmed by scripts/matchday/highlights2.sh.
 */
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const GoalRecreate3Dv2 = dynamic(() => import("@/components/star/GoalRecreate3Dv2"), { ssr: false });
const GoalGag3D = dynamic(() => import("@/components/star/GoalGag3D"), { ssr: false });

export default function GoalRecreate2Dev() {
  const [q, setQ] = useState<URLSearchParams | null>(null);
  useEffect(() => setQ(new URLSearchParams(location.search)), []);
  if (!q) return null;
  const gag = q.get("gag");
  if (gag === "bench" || gag === "slip" || gag === "boss") {
    return <div className="fixed inset-0 bg-black" style={{ zIndex: 2147483000 }}><GoalGag3D gag={gag} /></div>;
  }
  const goal = Number(q.get("goal") ?? 0) || 0;
  const take = q.get("take") === "replay" ? "replay" : "main";
  return (
    <div className="fixed inset-0 bg-black" style={{ zIndex: 2147483000 }}>
      <GoalRecreate3Dv2 goalIndex={goal} take={take} />
    </div>
  );
}
