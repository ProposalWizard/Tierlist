"use client";

/**
 * TRANSITION CLIPS — the test page (Harry, 28 Nov 2026: "tiny cut scenes directly for those specific
 * loading screen transitions"; lib/star/transitions/plan.ts).
 *
 * Each clip with Play, on one of two made-up careers that differ in everything the clip is dressed
 * from: what you wear, your barber's cut, your cap and shades, your car, your house. Clips are ON
 * here by default (in the career they are behind Settings → "Transition clips", off).
 *
 * URL for stills and films: ?kind=garden-car|bay-out|front-door&career=a|b&play=1 (plays at once, full
 * screen), &t=1.8 holds that second; window.__frameStep steps it frame by frame (scripts/film/frames3d.mjs).
 */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage } from "@/components/admin/broadcast/BroadcastPage";
import TransitionClip from "@/components/star/TransitionClip";
import { makeInitialCareer } from "@/lib/star/careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "@/lib/star/clubs";
import { LIFESTYLE_LEVELS, BOOT_LEVELS, baseIdOf } from "@/lib/star/shopDefaults";
import { packHair, yourHairLook3d } from "@/lib/star/barber";
import { setToonYou, yourToonHead, yourToonBody } from "@/lib/star/style3d/toon/bodies";
import { skinToneHex, hairColourHex } from "@/lib/star/playerIdentity";
import { bootLookOf } from "@/lib/star/wearables";
import { TRANSITION_KINDS, TRANSITION_LABEL, nativeFor, type TransitionKind } from "@/lib/star/transitions/plan";
import { transitionsOn, setTransitionsOn } from "@/lib/star/transitions/flag";
import { DRIVE_CARS } from "@/lib/star/drive3d/cars";
import type { CareerState, StarPlayer } from "@/lib/star/types";

const own = (base: string, level: number) => {
  const it = LIFESTYLE_LEVELS.find((l) => baseIdOf(l) === base && (l.level ?? 1) === level);
  return it ? [{ ...it }] : [];
};

/** Two careers that differ in every native thing. */
function testCareer(which: "a" | "b"): CareerState {
  const a = which === "a";
  const player = {
    firstName: a ? "Jamie" : "Kwame", lastName: a ? "Hart" : "Mensah", age: 23, skinTone: a ? "light" : "dark", hairColour: a ? "brown" : "black",
    club: a ? "Arsenal" : "Manchester City", clubBadge: null, position: "ST", nationality: "England", startYear: 2027, head3d: a ? "h1" : "h5", body3d: a ? "c1" : "c2",
  } as unknown as StarPlayer;
  const c: CareerState = makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier");
  c.ownedItems = a
    ? [...own("cap", 3), ...own("shades", 2), ...own("smartwatch", 2)]
    : [...own("car-4", 3), ...own("car-3", 2), ...own("villa", 1), ...own("gold", 3), ...own("silver", 4)];
  c.outfit = a ? { wear: "casual", casual: "hoodie", kit: "home", boots: "own" } : { wear: "casual", casual: "shirt", kit: "home", boots: "own" };
  const boot = BOOT_LEVELS.find((b) => baseIdOf(b) === (a ? "speed" : "elite") && (b.level ?? 1) === 3);
  if (boot) c.currentBoot = { ...boot };
  c.hair = packHair({ style: a ? "fade" : "cornrows", texture: a ? "straight" : "coily", beard0: a ? 0 : 3, cutWeek: 0, shaveWeek: null } as never);
  c.squadNumber = a ? 9 : 10;
  return c;
}

export default function TransitionsTestPage() {
  return <Suspense><TransitionsTest /></Suspense>;
}

function TransitionsTest() {
  const q = useSearchParams();
  const [which, setWhich] = useState<"a" | "b">(q.get("career") === "b" ? "b" : "a");
  const [playing, setPlaying] = useState<TransitionKind | null>(q.get("play") === "1" ? ((q.get("kind") as TransitionKind) ?? "garden-car") : null);
  const [last, setLast] = useState<string>("");
  const [on, setOn] = useState(true);
  useEffect(() => setOn(transitionsOn(true)), []);
  // ?car=hatch|family|suv|sports|classic|super: this car instead (the measure goes through all six)
  const carQ = q.get("car");
  const career = useMemo(() => {
    const c = testCareer(which);
    const shop = carQ ? (DRIVE_CARS as Record<string, { shopId: string }>)[carQ]?.shopId : null;
    if (carQ) c.ownedItems = [...c.ownedItems.filter((it) => !["car-1", "car-2", "car-3", "car-4", "suv", "classic"].includes(baseIdOf(it))), ...(shop ? own(shop, 1) : [])];
    return c;
  }, [which, carQ]);
  // your look on the 3D player, as the career page sets it (app/star-dev/page.tsx): head, build, skin, hair, the barber's cut
  useEffect(() => {
    const p = career.player;
    setToonYou({ body: yourToonBody(p), head: yourToonHead(p), skin: skinToneHex(p.skinTone), hair: hairColourHex(p.hairColour), name: p.lastName, boots: bootLookOf(career.currentBoot ?? null) });
    setToonYou({ hairLook: yourHairLook3d(career, yourToonHead(p)) });
  }, [career]);
  const holdAt = q.get("t") !== null ? Number(q.get("t")) : undefined;
  const btn: React.CSSProperties = { height: 34, padding: "0 14px", borderRadius: 999, border: "1px solid rgba(255,255,255,.2)", background: "rgba(255,255,255,.06)", color: "#fff", fontWeight: 800, fontSize: 13 };
  const sel: React.CSSProperties = { ...btn, background: "#fbbf24", color: "#111", border: "1px solid #fbbf24" };

  return (
    <>
    <BroadcastPage title="Transition clips" sub="Tiny cut scenes for the walk between places, played while the next place loads. Your own player, clothes, cut, car and front door." width={720}>
    <div style={{ color: "#fff", fontFamily: "system-ui, sans-serif", padding: 16 }} data-transitions-dev>
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <button style={which === "a" ? sel : btn} onClick={() => setWhich("a")} data-career="a">Career A</button>
        <button style={which === "b" ? sel : btn} onClick={() => setWhich("b")} data-career="b">Career B</button>
        <button style={btn} onClick={() => { setTransitionsOn(!on); setOn(!on); }} data-transitions-toggle>Transition clips: {on ? "On" : "Off"}</button>
      </div>
      <div style={{ fontSize: 12, color: "rgba(255,255,255,.6)", marginBottom: 14 }}>
        {career.player.firstName} {career.player.lastName} · {career.player.club} · car {DRIVE_CARS[nativeFor(career, "garden-car").car].name} · home {nativeFor(career, "front-door").tier} · wears {nativeFor(career, "garden-car").worn.kind === "casual" ? (nativeFor(career, "garden-car").worn as { set: { id: string } }).set.id : "kit"} · cut {career.hair?.split(".")[0]}
      </div>
      <div style={{ display: "grid", gap: 10, maxWidth: 520 }}>
        {TRANSITION_KINDS.map((k) => (
          <div key={k} style={{ display: "flex", alignItems: "center", gap: 10, padding: 12, borderRadius: 14, background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)" }}>
            <div style={{ flex: 1, fontWeight: 800, fontSize: 14 }}>{TRANSITION_LABEL[k]}</div>
            <button style={sel} onClick={() => setPlaying(k)} data-play={k}>Play ▶</button>
          </div>
        ))}
      </div>
      {last && <div style={{ marginTop: 12, fontSize: 12, color: "rgba(255,255,255,.6)" }} data-last>{last}</div>}
      {playing && !on && <div style={{ marginTop: 12, fontSize: 12 }}>Transition clips are Off on this device.</div>}
    </div>
    </BroadcastPage>
    {/* outside the admin frame: the clip covers the whole phone, as in the game */}
    {playing && on && <TransitionClip key={`${playing}-${which}`} career={career} kind={playing} holdAt={holdAt} noPlace onDone={(r) => { setLast(`${TRANSITION_LABEL[playing]}: ${r.skipped ? "skipped" : "played to the end"}`); setPlaying(null); }} />}
    <PageGuide page="/star-transitions-dev" corner="bottom-left" />
    </>
  );
}
