/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE LIGHT PAGE for scripts/people-options.mjs (docs/plans/PEOPLE_OPTIONS.md). The same as
 * scripts/material-shots-harness.ts (one 3D area full-screen, the sample career, no Next.js, no React),
 * plus the people test's own address words: ?place=…&ppl=A&pset=<presets> (storyPlaces/peopleTest.ts) and
 * the kart test cameras (?kart=1&kcam=close|side|front, ?kdriver=box: the old box figures).
 * Only for stills; the game never loads it.
 */
import { makeInitialCareer } from "@/lib/star/careerFlow";
import { NATIONAL_LEAGUE_CLUBS } from "@/lib/star/clubs";
import { LIFESTYLE_ALL_LEVELS } from "@/lib/star/shopData";
import { freshItem } from "@/lib/star/fame";
import { kartDrivers } from "@/lib/star/karting/drivers";
import { placeOptions } from "@/lib/star/world3d/storyPlaces/cast";
import { peopleTestFromUrl } from "@/lib/star/world3d/storyPlaces/peopleTest";
import type { CareerState, StarPlayer } from "@/lib/star/types";

/** app/star-life-dev/page.tsx sampleCareer(3). */
function sampleCareer(): CareerState {
  const player = { firstName: "Sam", lastName: "Carter", age: 22, skinTone: "light", club: NATIONAL_LEAGUE_CLUBS[2], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
  const c = makeInitialCareer(player, [...NATIONAL_LEAGUE_CLUBS], "national_league");
  const squad = c.squad.map((p, i) => ({ ...p, age: p.age ?? [17, 29, 24, 31, 21, 26, 18, 33, 23, 27, 20, 25, 19, 30, 22, 28, 32, 24, 26, 21][i % 20], overall: p.overall ?? 58 + ((i * 7) % 20) }));
  const car = LIFESTYLE_ALL_LEVELS.find((i) => i.category === "vehicle" && (i.level ?? 1) === 3) ?? LIFESTYLE_ALL_LEVELS.find((i) => i.category === "vehicle");
  return { ...c, squad, season: 3, week: 12, fame: 42, energy: 62, weekActions: 3, clubAppearances: 48, money: c.contract.wage * 40, relationships: { ...c.relationships, boss: 58, team: 61, fans: 55 }, ownedItems: car ? [freshItem(car)] : [], horse: null };
}

async function main() {
  const host = document.getElementById("host")!;
  const q = new URLSearchParams(window.location.search);
  const career = sampleCareer();
  const kart = q.get("kart"), place = q.get("place");
  if (kart) {
    const { startKartRace } = await import("@/lib/star/karting/scene3d");
    const b = q.get("bot");
    (window as any).__kart = await startKartRace(host, { onHud: () => {}, onDone: () => {} }, { drivers: kartDrivers(career, career.squad[0]?.id), seed: 7, banner: "KART TRACK", bot: b === null ? null : Number(b) });
  } else if (place) {
    const { startStoryPlace } = await import("@/lib/star/world3d/storyPlaces/scene");
    const opts = placeOptions(career, place as any, { time: (q.get("time") as any) || undefined, atSpot: q.get("spot") === "1" });
    const c = await startStoryPlace(host, { onCard: () => {} }, { ...opts, moment: null, peopleTest: peopleTestFromUrl(q) });
    (window as any).__storyPlace = c;
  }
  (window as any).__lightReady = true;
}
main().catch((e) => { console.error("light page failed", e); (window as any).__lightError = String(e?.message ?? e); });
