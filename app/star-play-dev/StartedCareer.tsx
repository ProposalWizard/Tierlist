"use client";

/**
 * A CAREER THAT HAS ALREADY STARTED, WITH THE 3D MATCH ON (Harry, 31 Dec 2026). /star-play-dev?match=career
 *
 * Test builds only: it writes a made-up career into this address's first save place when that place is empty (never over
 * a save), turns the 3D match on for this phone, and goes to the game.
 */
import { useEffect, useState } from "react";
import { makeInitialCareer } from "@/lib/star/careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "@/lib/star/clubs";
import { offlineDevPlayEnabled } from "@/lib/star/devMode";
import { setMatchView3d } from "@/lib/star/matchView3d";
import { generateSquad } from "@/lib/star/squadData";
import { ANON_SCOPE, peekSlotCareer, saveActiveSlot, saveCareer, slotScope, unopenedSave } from "@/lib/star/storage";
import type { StarPlayer } from "@/lib/star/types";

const TEST_BUILD = process.env.NEXT_PUBLIC_KIB_TEST_BUILD === "1";

export default function StartedCareer() {
  const [no, setNo] = useState(false);
  useEffect(() => {
    if (!TEST_BUILD && !offlineDevPlayEnabled()) { setNo(true); return; }
    if (!peekSlotCareer(ANON_SCOPE, 1) && !unopenedSave(ANON_SCOPE, 1)) {
      const player = { firstName: "Test", lastName: "Player", age: 19, skinTone: "medium", club: "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2026 } as unknown as StarPlayer;
      const c = makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier");
      c.squad = generateSquad(7);
      c.money = 50000;
      delete (c as { unlocks?: unknown }).unlocks; // everything open, no first-day tour
      saveCareer(c, slotScope(ANON_SCOPE, 1));
      saveActiveSlot(ANON_SCOPE, 1);
    }
    setMatchView3d("on");
    window.location.replace("/star-dev" + window.location.search.replace(/[?&]match=career/, "").replace(/^&/, "?"));
  }, []);
  return <div style={{ position: "fixed", inset: 0, background: "#0d1420", color: "#fff", display: "grid", placeItems: "center", fontWeight: 700 }}>{no ? "This only works on a test link." : "Opening the game"}</div>;
}
