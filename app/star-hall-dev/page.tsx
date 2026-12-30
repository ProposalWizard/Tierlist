"use client";

/**
 * HALL OF FAME CHOICES — the test page (card E5; Harry, 30 Dec 2026: "This dead 2d golden ball has to go, the whole hall of
 * fame could look way better - need options"). Three looks for the Hall, each empty, with one legend or with six, made-up
 * players or your own Hall on this device (read, never written). The game keeps its Hall until one is picked
 * (lib/star/hall/look.ts HALL_LOOK).
 *   ?bare=1&look=museum|wall|cards|now&hall=empty|fresh|one|six|mine[&open=sample-1]   that one Hall full screen
 */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Btn, Label, Note, Pill } from "@/components/admin/broadcast/BroadcastPage";
import CareerOverview from "@/components/star/CareerOverview";
import { HallOfFameList } from "@/components/star/HallOfFame";
import { CompareFlow } from "@/components/star/LegendShare";
import NewHall from "@/components/star/hall/NewHall";
import { hallRoom, type Legend } from "@/lib/star/hall/legend";
import { HALL_LOOKS, type HallLook } from "@/lib/star/hall/look";
import { HALL_SAMPLES, sampleHall, type HallSample } from "@/lib/star/hall/sample";
import { loadHall, type HallEntry } from "@/lib/star/hallOfFame";
import { ANON_SCOPE, loadActiveSlot, peekSlotCareer } from "@/lib/star/storage";
import { createClient } from "@/lib/supabase/client";
import type { CareerState } from "@/lib/star/types";

type Which = HallSample | "mine";
type Look = HallLook | "now";
const LOOKS: { id: Look; label: string }[] = [...HALL_LOOKS, { id: "now", label: "Today's Hall" }];

export default function HallDevPage() {
  return <Suspense><HallDev /></Suspense>;
}

function HallDev() {
  const q = useSearchParams();
  const [which, setWhich] = useState<Which>("six"), [pc, setPc] = useState(false);
  if (q.get("bare") === "1") return <Bare look={(q.get("look") ?? "museum") as Look} which={(q.get("hall") ?? "six") as Which} open={q.get("open")} />;
  const url = (look: Look) => `/star-hall-dev?${new URLSearchParams({ bare: "1", look, hall: which })}`;
  const [w, h, k] = pc ? [1440, 900, 0.44] : [390, 844, 0.8];
  return (
    <>
      <BroadcastPage title="Hall of Fame choices" sub="Three looks for the Hall. The game keeps its own Hall until one is picked." width={1400}>
        <Label>Who is in it</Label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "6px 0 14px" }}>{[...HALL_SAMPLES, { id: "mine" as const, label: "My Hall here" }].map((s) => <Pill key={s.id} on={which === s.id} onClick={() => setWhich(s.id)}>{s.label}</Pill>)}</div>
        <Label>Screen</Label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "6px 0 18px" }}><Pill on={!pc} onClick={() => setPc(false)}>Phone</Pill><Pill on={pc} onClick={() => setPc(true)}>Computer</Pill></div>
        <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
          {LOOKS.map((l) => (
            <div key={l.id} style={{ maxWidth: "100%" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}><b style={{ fontSize: 18 }}>{l.label}</b><Btn onClick={() => window.open(url(l.id), "_self")} title="This Hall full screen, on this device">Full screen</Btn></div>
              <div style={{ width: w * k, maxWidth: "100%", height: h * k, overflow: "hidden", borderRadius: pc ? 10 : 26, background: "#000" }}>
                <iframe key={url(l.id) + pc} src={url(l.id)} title={l.label} loading="lazy" style={{ width: w, height: h, border: 0, transform: `scale(${k})`, transformOrigin: "0 0" }} />
              </div>
            </div>
          ))}
        </div>
        <Note>Nothing here is saved. &quot;My Hall here&quot; reads the finished careers on this device and never changes them.</Note>
      </BroadcastPage>
      <PageGuide page="/star-hall-dev" corner="bottom-left" />
    </>
  );
}

/** Your own Hall and the career you last played here: signed in or not. Read only. */
function useMine(on: boolean): { entries: HallEntry[]; playing: CareerState | null } | null {
  const [got, setGot] = useState<{ entries: HallEntry[]; playing: CareerState | null } | null>(null);
  useEffect(() => {
    if (!on) return;
    const read = (scope: string) => ({ entries: loadHall(scope).entries, playing: peekSlotCareer(scope, loadActiveSlot(scope)) });
    createClient().auth.getSession().then(({ data }) => (data.session ? read(data.session.user.id) : null)).catch(() => null)
      .then((mine) => setGot(mine && (mine.entries.length || mine.playing) ? mine : read(ANON_SCOPE)));
  }, [on]);
  return got;
}

function Bare({ look, which, open }: { look: Look; which: Which; open: string | null }) {
  const mine = useMine(which === "mine");
  const hall = useMemo(() => (which === "mine" ? mine : sampleHall(which)), [which, mine]);
  const room = useMemo(() => (hall ? hallRoom(hall.entries, hall.playing) : null), [hall]);
  const [on, setOn] = useState<string | null>(open), [whole, setWhole] = useState<Legend | null>(null), [compare, setCompare] = useState<{ start?: string } | null>(null), [note, setNote] = useState<string | null>(null);
  const say = (w: string) => () => { setNote(w); window.setTimeout(() => setNote(null), 1600); };
  if (!hall || !room) return null;
  if (compare) return <CompareFlow mine={hall.entries} start={compare.start} onClose={() => setCompare(null)} />;
  if (whole) return <CareerOverview career={whole.career} actions={[{ icon: "‹", label: "Back", onClick: () => setWhole(null) }]} />;
  return (
    <>
      {look === "now"
        ? <HallOfFameList entries={hall.entries} onOpen={say("His whole career")} onBack={say("Back to the menu")} onBoard={say("The leaderboard")} onCompare={() => setCompare({})} />
        : <NewHall look={look} room={room} open={on} onOpen={setOn} onBack={say("Back to the menu")} onBoard={say("The leaderboard")} onCompare={(id) => setCompare({ start: id })} onWhole={setWhole} onRemove={say("Asks first, then takes him out")} />}
      {note && <div style={{ position: "fixed", left: "50%", top: 12, transform: "translateX(-50%)", zIndex: 200, padding: "8px 14px", borderRadius: 10, background: "rgba(0,0,0,.85)", color: "#fff", font: "800 14px system-ui" }}>{note}</div>}
    </>
  );
}
