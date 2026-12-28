"use client";

/**
 * MY CAREERS CHOICES: the test page (card D1; Harry, 28 Dec 2026: "in general D is confusing and looks bad - think it
 * needs a big revamp"). Three looks for the My careers page, one flow, and every rare message about a save in the one
 * design. Made-up careers only (lib/star/myCareers/sample.ts): nothing here reads, writes or sends a save.
 *   ?bare=1&look=grounds|pegs|colours&set=full|two|first|guest|signal|broken|clash[&mode=replace][&from=menu]   one look, full screen
 *   ?bare=messages   every message, side by side
 */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Btn, Label, Note, Pill } from "@/components/admin/broadcast/BroadcastPage";
import CareerMenu from "@/components/star/menu/career/CareerMenu";
import { sampleMenuSaves } from "@/lib/star/menu/sampleCareers";
import MyCareers from "@/components/star/careers/MyCareers";
import SaveMessage from "@/components/star/careers/SaveMessage";
import { TwoSides } from "@/components/star/careers/parts";
import { GroundPicture } from "@/components/star/careers/pictures";
import type { CareerState } from "@/lib/star/types";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { CAREERS_LOOKS, CAREERS_TRY_KEY, careersLook, type CareersLook } from "@/lib/star/myCareers/look";
import { askDelete, matchLeft, notSaving, otherDevice, putBack, twoVersions, wontOpen } from "@/lib/star/myCareers/messages";
import { careerPlace, version } from "@/lib/star/myCareers/cards";
import { SAMPLE_SETS, sampleCareers, type SampleSet } from "@/lib/star/myCareers/sample";
import { sampleMenuCareer } from "@/lib/star/menu/sampleCareers";

export default function CareersDevPage() {
  return <Suspense><CareersDev /></Suspense>;
}

function CareersDev() {
  const q = useSearchParams();
  const [set, setSet] = useState<SampleSet>("full"), [replace, setReplace] = useState(false);
  const [inGame, setInGame] = useState<CareersLook | null>(null);
  useEffect(() => setInGame(careersLook()), []);
  const tryIt = (l: CareersLook | null) => { try { if (l) localStorage.setItem(CAREERS_TRY_KEY, l); else localStorage.removeItem(CAREERS_TRY_KEY); } catch { /* not kept */ } setInGame(careersLook()); };
  if (q.get("bare") === "messages") return <Messages />;
  if (q.get("bare") === "1") return <Bare look={(q.get("look") ?? "grounds") as CareersLook} set={(q.get("set") ?? "full") as SampleSet} replace={q.get("mode") === "replace"} from={q.get("from")} />;
  const url = (look: CareersLook) => `/star-careers-dev?${new URLSearchParams({ bare: "1", look, set, ...(replace && { mode: "replace" }) })}`;
  return (
    <>
      <BroadcastPage title="My careers choices" sub="Three looks for the page that holds your careers. The game keeps the saves it has until one is picked." width={1400}>
        <Label>What is saved</Label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "6px 0 18px" }}>
          {SAMPLE_SETS.map((s) => <Pill key={s.id} on={set === s.id} onClick={() => setSet(s.id)}>{s.label}</Pill>)}
          <Pill on={replace} onClick={() => setReplace(!replace)}>New career, all taken</Pill>
        </div>
        <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
          {CAREERS_LOOKS.map((l) => (
            <div key={l.id}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}><b style={{ fontSize: 18 }}>{l.label}</b><Btn onClick={() => window.open(url(l.id), "_self")} title="This look full screen, on this device">Full screen</Btn><Pill on={inGame === l.id} onClick={() => tryIt(inGame === l.id ? null : l.id)}>In my game</Pill></div>
              <div style={{ width: 312, height: 675, overflow: "hidden", borderRadius: 26, background: "#000" }}>
                <iframe key={url(l.id)} src={url(l.id)} title={l.label} style={{ width: 390, height: 844, border: 0, transform: "scale(.8)", transformOrigin: "0 0" }} />
              </div>
            </div>
          ))}
        </div>
        <div style={{ margin: "22px 0 8px" }}><Btn onClick={() => window.open("/star-careers-dev?bare=messages", "_self")} title="Every message about a save, side by side">See every message</Btn></div>
        <Note>Made-up careers here. &quot;In my game&quot; shows that look in the real game, with your own careers, on this device only. Tap it again to go back.</Note>
      </BroadcastPage>
      <PageGuide page="/star-careers-dev" corner="bottom-left" />
    </>
  );
}

function Bare({ look, set, replace, from }: { look: CareersLook; set: SampleSet; replace: boolean; from: string | null }) {
  const s = useMemo(() => sampleCareers(set), [set]);
  const [n, setN] = useState(0);
  const [on, setOn] = useState<string | null>(null), [slot, setSlot] = useState(0);
  const saves = useMemo(() => s.saves(), [s, n]); // eslint-disable-line react-hooks/exhaustive-deps
  const bump = () => setN((v) => v + 1);
  const [menu, setMenu] = useState(from === "menu");
  if (menu) { const no = () => {}; return <CareerMenu look="you" forceIn career={s.careers.get(1) ?? null} saves={sampleMenuSaves("premier")} activeSlot={1} onCareers={() => setMenu(false)} onContinue={no} onNewGameInSlot={no} onLoadSlot={no} onDeleteSlot={no} onReplaceSlot={async () => false} onSettings={no} fetchOnline={async () => ({ check: "ok", slots: [] })} />; }
  if (on) return <Playing words={on} career={s.careers.get(slot)} onBack={() => setOn(null)} />;
  const name = (slot: number) => { const c = s.careers.get(slot); return c ? `${c.player.firstName} ${c.player.lastName}` : "New career"; };
  return (
    <MyCareers look={look} scope="test-page" saves={saves} activeSlot={1} currentCareer={s.careers.get(1) ?? null} ways={s.ways} mode={replace ? "replace" : "play"}
      onPlay={(n_) => { setSlot(n_); setOn(name(n_)); }} onNew={() => { setSlot(0); setOn("New career"); }} onDelete={(slot) => { s.remove(slot); bump(); }}
      onReplace={async (slot) => { s.remove(slot); setOn("New career"); return true; }} onRestored={bump} onSavesChanged={bump}
      onSignIn={() => setOn("Sign in with Google")} onClose={() => (from === "menu" ? setMenu(true) : setOn("The main menu"))} />
  );
}

/** What a tap opens, in one word: the test page has no game behind it. */
function Playing({ words, career, onBack }: { words: string; career?: CareerState; onBack: () => void }) {
  return (
    <button type="button" data-playing-now onClick={onBack} className={`mm-root ${pitchFont.variable}`} style={{ display: "grid", placeItems: "center", border: 0, width: "100%", background: "radial-gradient(90% 60% at 50% 40%, #3a240c, #080502)", cursor: "pointer" }}>
      {career && <GroundPicture p={careerPlace(1, career)} wide={false} />}
      <span style={{ position: "relative", alignSelf: "end", padding: "70px 0 60px", width: "100%", textShadow: "0 2px 10px #000", background: career ? "linear-gradient(0deg, #080401, transparent)" : undefined }}><b className="mm-display" style={{ display: "block", fontSize: 40, color: "#ffd24a" }}>{words}</b><small style={{ fontSize: 15, fontWeight: 700 }}>opens here. Tap to go back</small></span>
    </button>
  );
}

function Messages() {
  const no = () => {};
  const theo = sampleMenuCareer("premier")!, now = Date.UTC(2026, 11, 28, 18, 30);
  const far = { ...theo, careerStats: { ...theo.careerStats, appearances: 96, goals: 41 } }, near = { ...theo, careerStats: { ...theo.careerStats, appearances: 92, goals: 39 } };
  const full = notSaving({ id: 1, reason: "quota", signedIn: false, message: "" }, "phone", "Theo Brennan");
  const list = [wontOpen("Theo Brennan"), full, putBack(["money"], 50_000), matchLeft(63, "Man City"), otherDevice({ device: "computer" }), askDelete("Theo Brennan")];
  return (
    <div className={pitchFont.variable} data-messages style={{ minHeight: "100vh", padding: 34, background: "#0a0603", color: "#fff", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ display: "flex", gap: 26, flexWrap: "wrap", alignItems: "flex-start", justifyContent: "center" }}>
        <TwoSides bare m={twoVersions("Theo Brennan", true, false)} a={version(1, far, "This phone", now - 2 * 3600_000, now)} b={version(1, near, "Your computer", now - 26 * 3600_000, now)} onKeep={no} onLater={no} />
        <div style={{ flex: "1 1 360px", maxWidth: 1252, display: "flex", flexWrap: "wrap", gap: 26, justifyContent: "center" }}>
          {list.map((m) => <SaveMessage key={m.id} bare m={m} onMain={no} onQuiet={no} />)}
        </div>
      </div>
    </div>
  );
}
