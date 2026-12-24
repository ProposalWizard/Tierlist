"use client";
/**
 * THE PHONE RINGS (story shapes, job L, 28 Nov 2026). A phone-shaped story opens on an incoming call or
 * text, and nothing happens unless you pick up (lib/star/life/shapes.ts, talk.ts ringAnswer):
 *   - Answer / Read it: the talk opens (colder if you let it ring once already).
 *   - Let it ring / Leave it on read: the story never happens, or it rings again in a few weeks and
 *     they remember.
 * Harry, 28 Nov: "some might start from accepting a text".
 */
import type { CareerState } from "@/lib/star/types";
import type { BeatLive } from "@/lib/star/life/arcs";
import { arcsOf, storyStrip } from "@/lib/star/life/arcs";
import { arcById, beatOf } from "@/lib/star/life/arcBook";
import { personInfo } from "@/lib/star/life/people";
import { callerSlot } from "@/lib/star/life/shapes";
import { StoryBar } from "./Telltale";
import { StoryFace } from "./StoryCards";

const ROLE_WORDS: Record<string, string> = {
  dad: "Dad", mum: "Mum", brother: "Your brother", sister: "Your sister", partner: "Home", pal: "Your mate", agent: "Your agent",
  manager: "The gaffer", kitman: "Kit man", groundsman: "Groundsman", physio: "Physio", coach: "Coach", chairman: "The chairman",
  reporter: "Press", tabloid: "Press", broadsheet: "Press", legend: "Club legend", canteen: "Canteen", fan: "Fan", kidfan: "Fan",
  neighbour: "Next door", rival: "Unknown", sponsor: "Sponsor", referee: "Referee", teammate: "Team-mate",
};

export default function RingScreen({ career, b, onAnswer }: { career: CareerState; b: BeatLive; onAnswer: (a: "answer" | "ignore") => void }) {
  const arc = arcById(b.arc);
  const beat = arc && beatOf(arc, b.beat);
  const slot = arc && beat ? callerSlot(arc, beat) : "";
  const id = b.cast[slot] ?? "";
  const info = id ? personInfo(career, id) : null;
  const text = b.event.template === "text-thread";
  const again = (arcsOf(career)[b.arc]?.rg ?? 0) > 0;
  const strip = storyStrip(b);
  return (
    <div className="dd" data-ring={text ? "text" : "call"} style={{ background: "radial-gradient(120% 70% at 50% 25%,#1b2a44 0%,#070b14 70%)", minHeight: "100%", position: "relative", display: "flex", flexDirection: "column" }}>
      <StoryBar story={{ title: strip.title, beat: strip.beat, when: b.when }} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: "90px 16px 24px" }}>
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase", color: "rgba(255,255,255,.55)" }}>
          {again ? (text ? "Another text" : "Ringing again") : text ? "New message" : "Incoming call"}
        </div>
        <div style={{ position: "relative" }} data-ring-face>
          {!text && <span aria-hidden style={{ position: "absolute", inset: -14, borderRadius: "50%", border: "2px solid rgba(74,222,128,.35)", animation: "ringPulse 1.6s ease-out infinite" }} />}
          <StoryFace career={career} id={id} size={96} />
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 26, fontWeight: 900 }}>{info?.short ?? "Unknown number"}</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#9fb3c8", marginTop: 2 }}>{ROLE_WORDS[info?.role ?? ""] ?? "Mobile"}</div>
        </div>
        {again && <div style={{ fontSize: 13, color: "#ffb4ab", fontWeight: 700, textAlign: "center", maxWidth: 280 }} data-ring-again>You let it ring last time. They noticed.</div>}
      </div>
      <div style={{ display: "flex", justifyContent: "space-around", padding: "0 28px 44px" }}>
        <RingButton colour="#ef4444" label={text ? "Leave it on read" : "Let it ring"} icon={text ? "✕" : "☎"} onClick={() => onAnswer("ignore")} tilt id="ignore" />
        <RingButton colour="#22c55e" label={text ? "Read it" : "Answer"} icon={text ? "✉" : "☎"} onClick={() => onAnswer("answer")} id="answer" />
      </div>
      <style>{"@keyframes ringPulse{0%{transform:scale(.9);opacity:.9}100%{transform:scale(1.35);opacity:0}}"}</style>
    </div>
  );
}

function RingButton({ colour, label, icon, onClick, tilt, id }: { colour: string; label: string; icon: string; onClick: () => void; tilt?: boolean; id: string }) {
  return (
    <button type="button" onClick={onClick} data-choice={id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, background: "none", border: 0, color: "#fff", minWidth: 110 }}>
      <span style={{ width: 68, height: 68, borderRadius: "50%", background: colour, display: "grid", placeItems: "center", fontSize: 28, transform: tilt && icon === "☎" ? "rotate(135deg)" : undefined, boxShadow: `0 8px 24px ${colour}55` }}>{icon}</span>
      <span style={{ fontSize: 13, fontWeight: 800 }}>{label}</span>
    </button>
  );
}
