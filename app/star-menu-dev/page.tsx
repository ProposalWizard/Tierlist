"use client";

/**
 * THE MAIN MENU — the test page (cards E1 and E2; Harry, 30 Dec 2026: "You … use your current players model (also has to match
 * where you are in your career)"; "bits at the bottom shouldnt take up 2 lines. mock up some new designs"). The menu the game
 * has, at every step of a career, in any club's colours and for any head, or for your own save on this device (read, never
 * written), in its three layouts. The game shows MENU_DESIGN (lib/star/menu/career/line.ts) until Harry picks.
 *   ?bare=1&design=1|2|3&menu=none|trial|nonleague|championship|premier|legend|mine[&club=][&head=h12][&skin=][&hair=][&hairColour=][&first=][&name=][&number=]
 *   [&story=0][&hall=0][&play=1][&guest=1][&wont=1][&waiting=1][&opening=1 (the opening first)]: that one menu full screen (stills, filming).
 */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Btn, Label, Note, Pill } from "@/components/admin/broadcast/BroadcastPage";
import CareerMenu from "@/components/star/menu/career/CareerMenu";
import { DESIGNS, MENU_DESIGN, type Design } from "@/lib/star/menu/career/line";
import { sampleMenuCareer, sampleMenuSaves, type SampleMenuCareer } from "@/lib/star/menu/sampleCareers";
import { HAIR_COLOURS, SKIN_TONES } from "@/lib/star/playerIdentity";
import { ANON_SCOPE, loadActiveSlot, peekSlotCareer } from "@/lib/star/storage";
import { createClient } from "@/lib/supabase/client";
import { TOON_HEAD_LABEL, TOON_PLAYER_HEADS } from "@/lib/star/style3d/toon/bodies";
import BootScreen from "@/components/star/loading/BootScreen";
import { introStage, nextIntroChange, type IntroClock } from "@/lib/star/loading/intro";
import { introHolds, openIntroGate } from "@/lib/star/loading/introGate";
import type { CareerState } from "@/lib/star/types";

type Step = SampleMenuCareer | "trial" | "mine";
const STEPS: { id: Step; label: string }[] = [
  { id: "none", label: "No save yet" }, { id: "trial", label: "On trial" }, { id: "nonleague", label: "Non-league" }, { id: "championship", label: "Football League" },
  { id: "premier", label: "Premier League" }, { id: "legend", label: "Golden Ball" }, { id: "mine", label: "My save here" },
];
const CLUBS = ["", "Arsenal", "Chelsea", "Newcastle United", "Sheffield United", "Tottenham Hotspur", "Aston Villa", "Queens Park Rangers", "Blackburn Rovers", "Wolverhampton Wanderers", "Norwich City", "Plymouth Argyle", "Barnet", "Chester"];
export default function MenuDevPage() {
  return <Suspense><MenuDev /></Suspense>;
}

function MenuDev() {
  const q = useSearchParams();
  const [step, setStep] = useState<Step>("premier"), [club, setClub] = useState(""), [head, setHead] = useState(""), [skin, setSkin] = useState(""), [hairColour, setHairColour] = useState("");
  const [design, setDesign] = useState<Design>(MENU_DESIGN), [wide, setWide] = useState(false);
  if (q.get("bare") === "1") return <Bare q={q} />;
  const url = `/star-menu-dev?${new URLSearchParams({ bare: "1", design: String(design), menu: step, ...(club && { club }), ...(head && { head }), ...(skin && { skin }), ...(hairColour && { hairColour }) })}`;
  const field = { height: 44, borderRadius: 8, padding: "0 8px", fontSize: 14 } as const, row = { display: "flex", gap: 8, flexWrap: "wrap", margin: "6px 0 14px" } as const;
  const [w, h, k] = wide ? [1440, 900, 0.62] : [390, 844, 0.85], now = DESIGNS.find((d) => d.id === design)!;
  return (
    <>
      <BroadcastPage title="Main menu" sub="Your own 3D player at the place your career has reached, in three layouts. The game shows the one marked In the game." width={1400}>
        <Label>Layout</Label>
        <div style={row}>{DESIGNS.map((d) => <Pill key={d.id} on={design === d.id} onClick={() => setDesign(d.id)}>{d.id}. {d.label}{d.id === MENU_DESIGN ? " (In the game)" : ""}</Pill>)}</div>
        <Label>Where the career is</Label>
        <div style={row}>{STEPS.map((s) => <Pill key={s.id} on={step === s.id} onClick={() => setStep(s.id)}>{s.label}</Pill>)}</div>
        <div style={{ ...row, gap: 10 }}>
          <select aria-label="Club" value={club} onChange={(e) => setClub(e.target.value)} style={field}>{CLUBS.map((c) => <option key={c} value={c}>{c || "His own club"}</option>)}</select>
          <select aria-label="Head" value={head} onChange={(e) => setHead(e.target.value)} style={field}><option value="">His own head</option>{TOON_PLAYER_HEADS.map((x) => <option key={x} value={x}>{TOON_HEAD_LABEL[x]}</option>)}</select>
          <select aria-label="Skin tone" value={skin} onChange={(e) => setSkin(e.target.value)} style={field}><option value="">His own skin tone</option>{SKIN_TONES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
          <select aria-label="Hair colour" value={hairColour} onChange={(e) => setHairColour(e.target.value)} style={field}><option value="">His own hair colour</option>{HAIR_COLOURS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
          <Pill on={!wide} onClick={() => setWide(false)}>Phone</Pill><Pill on={wide} onClick={() => setWide(true)}>Computer</Pill>
          <Btn onClick={() => window.open(url, "_self")} title="This menu full screen, on this device">Full screen</Btn><Btn onClick={() => window.open(`${url}&opening=1`, "_self")} title="The opening first, then the menu, as in the game">With the opening</Btn><span style={{ fontSize: 14 }}>{now.line}</span>
        </div>
        <div style={{ width: w * k, maxWidth: "100%", height: h * k, overflow: "hidden", borderRadius: wide ? 12 : 26, background: "#000" }}>
          <iframe key={url} src={url} title={now.label} style={{ width: w, height: h, border: 0, transform: `scale(${k})`, transformOrigin: "0 0" }} />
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
  const step = (q.get("menu") ?? "premier") as Step, design = (Number(q.get("design")) || MENU_DESIGN) as Design;
  const mine = useMine(step === "mine");
  const sample = step === "mine" ? null : step === "trial" ? "nonleague" : step;
  const over = ["club", "skin", "hair", "hairColour", "name", "number", "head", "first"].map((k) => q.get(k) ?? "").join("|");
  const wont = q.get("wont") === "1", off = (k: string) => q.get(k) === "0";
  const career = useMemo(() => {
    const c = wont ? null : sample ? sampleMenuCareer(sample) : mine ?? null;
    if (!c) return null;
    const [club, skin, hair, hairColour, name, number, head, first] = over.split("|");
    const player = { ...c.player, ...(step === "trial" && { club: "" }), ...(club && { club }), ...(skin && { skinTone: skin }), ...(hairColour && { hairColour }), ...(name && { lastName: name }), ...(first && { firstName: first }), ...(head && { head3d: head }) } as CareerState["player"];
    return { ...c, ...(step === "trial" && { league: [] }), player, ...(hair && { hair }), ...(number && { squadNumber: Number(number) }) } as CareerState;
  }, [sample, mine, over, step, wont]);
  const saves = useMemo(() => (wont ? [{ slot: 1, empty: false, wontOpen: true }, { slot: 2, empty: true }, { slot: 3, empty: true }] : sampleMenuSaves(sample ?? "none")), [sample, wont]);
  const [note, setNote] = useState<string | null>(null);
  const say = (w: string) => () => { setNote(w); window.setTimeout(() => setNote(null), 1600); };
  if (step === "mine" && mine === undefined) return null;
  return (
    <>
      <CareerMenu
        design={design} career={career} saves={saves} activeSlot={1} forceIn={q.get("opening") !== "1"}
        onContinue={say("Continue: into the game")}
        onNewGameInSlot={(s) => say(`New career in save ${s}`)()}
        onCareers={(m) => say(m === "play" ? "Load: your careers" : "All three are taken: pick one to replace")()}
        onSettings={say("Settings")} onStory={off("story") ? undefined : say("Story mode")}
        onHallOfFame={off("hall") ? undefined : say("Hall of Fame")} hallCount={step === "legend" ? 1 : 0} showPlayArea={q.get("play") === "1"}
        onSignIn={q.get("guest") === "1" ? say("Sign in") : undefined} waitingCareer={q.get("waiting") === "1" ? { name: "Danny Ashworth", onOpen: say("Pick a save") } : null}
      />
      {q.get("opening") === "1" && <Opening />}
      {note && <div style={{ position: "fixed", left: "50%", top: 12, transform: "translateX(-50%)", zIndex: 200, padding: "8px 14px", borderRadius: 999, background: "rgba(0,0,0,.8)", color: "#fff", font: "800 13px system-ui" }}>{note}</div>}
    </>
  );
}

/** The game's opening over the menu, on its own clock (as app/star-dev/page.tsx Boot runs it), to watch the step between the two. */
function Opening() {
  const [clock, setClock] = useState<IntroClock>(() => ({ readyAt: performance.now(), skippedAt: null, holdForTap: true }));
  const stage = introStage(clock, performance.now());
  useEffect(() => { if (stage === "tap") introHolds(); if (stage === "fading" || stage === "gone") openIntroGate(); }, [stage]);
  useEffect(() => {
    const now = performance.now(), nx = nextIntroChange(clock, now);
    if (nx === null) return;
    const id = window.setTimeout(() => setClock((c) => ({ ...c })), Math.max(0, nx - now) + 4);
    return () => clearTimeout(id);
  }, [clock]);
  return stage === "gone" ? null : <BootScreen stage={stage} onTap={() => { if (stage === "tap") setClock((c) => ({ ...c, startedAt: performance.now() })); }} />;
}
