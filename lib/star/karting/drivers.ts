/**
 * Who races (job N, 28 Nov 2026): you, the story's team-mate (the fastest in the squad: "I've never lost")
 * and three more of the squad, each with his own colour. Pure.
 */
import type { CareerState } from "../types";
import { personInfo } from "../life/people";
import type { Driver } from "./sim";
import { kitsOf } from "../kits";
import { surnameOf } from "@/lib/surname";

const COLOURS = ["#2f7dd1", "#f6c453", "#3fa34d", "#8e44ad", "#e67e22", "#16a085"];
const HELMETS = ["#f4f4f0", "#1b1c1f", "#d8322c", "#f4f4f0", "#1b1c1f", "#f6c453"];

/** The drivers for a race: you first, then `mateId` (if any) as the fastest, then the squad's next three. */
export function kartDrivers(c: CareerState, mateId?: string | null, n = 5): Driver[] {
  const out: Driver[] = [{ id: "you", name: "You", colour: kitsOf(c.player.club, c.clubKits?.[c.player.club]).home.shirt, helmet: "#f4f4f0", you: true, skill: 1 }];
  const squad = (c.squad ?? []).filter((p) => p.id !== mateId);
  const mate = mateId ? personInfo(c, mateId) : null;
  if (mate) out.push({ id: mate.id, name: mate.short, colour: COLOURS[0], helmet: HELMETS[0], skill: 0.93 });
  const rest = squad.slice().sort((a, b) => (b.overall ?? 0) - (a.overall ?? 0)).slice(0, n - out.length);
  rest.forEach((p, i) => {
    const short = surnameOf(p.name ?? "Mate");
    out.push({ id: p.id, name: short, colour: COLOURS[(i + 1) % COLOURS.length], helmet: HELMETS[(i + 1) % HELMETS.length], skill: 0.72 + ((i * 7) % 4) * 0.04 });
  });
  while (out.length < n) { const i = out.length; out.push({ id: `kart-${i}`, name: ["Kai", "Ollie", "Reece", "Dan"][i % 4], colour: COLOURS[i % COLOURS.length], helmet: HELMETS[i % HELMETS.length], skill: 0.74 }); }
  return out;
}
