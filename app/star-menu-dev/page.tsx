"use client";

/**
 * MAIN MENU CHOICES — the test page (card E1; Harry, 28 Dec 2026: "the homescreen sucks rn - I like the idea of a
 * changing homescreen per career but it has to look amazing"). Three looks for a main menu that grows with your career,
 * each at every step of one, in any club's colours, or for your own save on this device (read, never written).
 * The game keeps its own menu (components/star/menu/MainMenu.tsx) until Harry picks.
 *   ?bare=1&look=you|ball|name&menu=none|trial|nonleague|championship|premier|legend|mine[&club=][&skin=][&hair=][&hairColour=][&name=][&number=]
 * that one menu full screen (stills, filming).
 */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Btn, Label, Note, Pill } from "@/components/admin/broadcast/BroadcastPage";
import CareerMenu from "@/components/star/menu/career/CareerMenu";
import { CAREER_LOOKS, type CareerLook } from "@/lib/star/menu/career/look";
import { sampleMenuCareer, sampleMenuSaves, type SampleMenuCareer } from "@/lib/star/menu/sampleCareers";
import { HAIR_COLOURS, SKIN_TONES } from "@/lib/star/playerIdentity";
import { ANON_SCOPE, loadActiveSlot, peekSlotCareer } from "@/lib/star/storage";
import { createClient } from "@/lib/supabase/client";
import type { CareerState } from "@/lib/star/types";

type Step = SampleMenuCareer | "trial" | "mine";
const STEPS: { id: Step; label: string }[] = [
  { id: "none", label: "No save yet" }, { id: "trial", label: "On trial" }, { id: "nonleague", label: "Non-league" }, { id: "championship", label: "Football League" },
  { id: "premier", label: "Premier League" }, { id: "legend", label: "Golden Ball" }, { id: "mine", label: "My save here" },
];
const CLUBS = ["", "Arsenal", "Chelsea", "Newcastle United", "Sheffield United", "Tottenham Hotspur", "Aston Villa", "Queens Park Rangers", "Blackburn Rovers", "Wolverhampton Wanderers", "Norwich City", "Plymouth Argyle", "Barnet", "Chester"];
const HAIR = [["", "His own"], ["crew.s.0..", "Short"], ["buzz.s.0..", "Buzz"], ["afro.k.0..", "Afro"], ["locsShort.k.0..", "Locs"], ["manBun.w.0..", "Bun"]];

export default function MenuDevPage() {
  return <Suspense><MenuDev /></Suspense>;
}

function MenuDev() {
  const q = useSearchParams();
  const [step, setStep] = useState<Step>("premier"), [club, setClub] = useState(""), [skin, setSkin] = useState(""), [hair, setHair] = useState(""), [hairColour, setHairColour] = useState("");
  if (q.get("bare") === "1") return <Bare q={q} />;
  const url = (look: CareerLook) => `/star-menu-dev?${new URLSearchParams({ bare: "1", look, menu: step, ...(club && { club }), ...(skin && { skin }), ...(hair && { hair }), ...(hairColour && { hairColour }) })}`;
  const field = { height: 44, borderRadius: 8, padding: "0 8px", fontSize: 14 } as const;
  return (
    <>
      <BroadcastPage title="Main menu choices" sub="Three looks for a main menu that grows with your career. The game keeps its own menu until one is picked." width={1400}>
        <Label>Where the career is</Label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "6px 0 14px" }}>{STEPS.map((s) => <Pill key={s.id} on={step === s.id} onClick={() => setStep(s.id)}>{s.label}</Pill>)}</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
          <select aria-label="Club" value={club} onChange={(e) => setClub(e.target.value)} style={field}>{CLUBS.map((c) => <option key={c} value={c}>{c || "His own club"}</option>)}</select>
          <select aria-label="Skin tone" value={skin} onChange={(e) => setSkin(e.target.value)} style={field}><option value="">His own skin tone</option>{SKIN_TONES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
          <select aria-label="Hair" value={hair} onChange={(e) => setHair(e.target.value)} style={field}>{HAIR.map(([v, l]) => <option key={v} value={v}>{v ? l : "His own hair"}</option>)}</select>
          <select aria-label="Hair colour" value={hairColour} onChange={(e) => setHairColour(e.target.value)} style={field}><option value="">His own hair colour</option>{HAIR_COLOURS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
        </div>
        <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
          {CAREER_LOOKS.map((l) => (
            <div key={l.id}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}><b style={{ fontSize: 18 }}>{l.label}</b><Btn onClick={() => window.open(url(l.id), "_self")} title="This menu full screen, on this device">Full screen</Btn></div>
              <div style={{ width: 312, height: 675, overflow: "hidden", borderRadius: 26, background: "#000" }}>
                <iframe key={url(l.id)} src={url(l.id)} title={l.label} style={{ width: 390, height: 844, border: 0, transform: "scale(.8)", transformOrigin: "0 0" }} />
              </div>
            </div>
          ))}
        </div>
        <Note>Nothing here is saved. &quot;My save here&quot; reads the career you last played on this device and never changes it.</Note>
      </BroadcastPage>
      <PageGuide page="/star-menu-dev" corner="bottom-left" />
    </>
  );
}

/** The career you last played on this device: signed in or not. Read only. */
function useMine(on: boolean): CareerState | null | undefined {
  const [c, setC] = useState<CareerState | null | undefined>(on ? undefined : null);
  useEffect(() => {
    if (!on) return;
    const read = (scope: string) => peekSlotCareer(scope, loadActiveSlot(scope));
    createClient().auth.getSession().then(({ data }) => (data.session ? read(data.session.user.id) : null)).catch(() => null).then((mine) => setC(mine ?? read(ANON_SCOPE)));
  }, [on]);
  return c;
}

function Bare({ q }: { q: { get: (k: string) => string | null } }) {
  const step = (q.get("menu") ?? "premier") as Step, look = (q.get("look") ?? "you") as CareerLook;
  const mine = useMine(step === "mine");
  const sample = step === "mine" ? null : step === "trial" ? "nonleague" : step;
  const over = ["club", "skin", "hair", "hairColour", "name", "number"].map((k) => q.get(k) ?? "").join("|");
  const career = useMemo(() => {
    let c = sample ? sampleMenuCareer(sample) : mine ?? null;
    if (!c) return null;
    const [club, skin, hair, hairColour, name, number] = over.split("|");
    if (step === "trial") c = { ...c, player: { ...c.player, club: "" }, league: [] };
    const player = { ...c.player, ...(club && { club }), ...(skin && { skinTone: skin }), ...(hairColour && { hairColour }), ...(name && { lastName: name }) } as CareerState["player"];
    return { ...c, player, ...(hair && { hair }), ...(number && { squadNumber: Number(number) }) } as CareerState;
  }, [sample, mine, over, step]);
  const saves = useMemo(() => sampleMenuSaves(sample ?? "none"), [sample]);
  const [note, setNote] = useState<string | null>(null);
  const say = (w: string) => () => { setNote(w); window.setTimeout(() => setNote(null), 1600); };
  if (step === "mine" && mine === undefined) return null;
  return (
    <>
      <CareerMenu
        look={look} career={career} saves={saves} activeSlot={1} forceIn
        onContinue={say("Continue: into the game")}
        onNewGameInSlot={(s) => say(`New career in save ${s}`)()}
        onLoadSlot={(s) => say(`Load save ${s}`)()}
        onDeleteSlot={(s) => say(`Delete save ${s}`)()}
        onReplaceSlot={async (s) => { say(`Replace save ${s}`)(); return true; }}
        onSettings={say("Settings")} onStory={say("Story mode")} onHallOfFame={say("Hall of Fame")}
        fetchOnline={async () => ({ check: "ok", slots: [] })}
      />
      {note && <div style={{ position: "fixed", left: "50%", top: 12, transform: "translateX(-50%)", zIndex: 200, padding: "8px 14px", borderRadius: 999, background: "rgba(0,0,0,.8)", color: "#fff", font: "800 13px system-ui" }}>{note}</div>}
    </>
  );
}
