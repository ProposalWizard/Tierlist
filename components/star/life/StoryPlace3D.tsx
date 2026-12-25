"use client";
/**
 * A STORY PLACE ON SCREEN (job N, 28 Nov 2026): one of the walk-around 3D places stories talk in
 * (lib/star/world3d/storyPlaces), full screen, with the line being said, the tap card and a way out.
 * Opened from the story (/star-life-dev "Story places", and a talk whose place word has a 3D place).
 * Stories are OFF in the real career (lib/star/life/flag.ts); this is reached only from the test page.
 */
import { useEffect, useRef, useState } from "react";
import type { InteractCard } from "@/lib/star/world3d/interact";
import type { StoryPlaceController, StoryPlaceOptions } from "@/lib/star/world3d/storyPlaces/scene";
import { STORY_PLACES } from "@/lib/star/world3d/storyPlaces/plan";
import type { StoryMoment } from "@/lib/star/world3d/storyStage";
import { Stick } from "../Shop3D";
import "./decision.css";

export interface StoryPlace3DProps {
  opts: StoryPlaceOptions;
  /** A story's talk held here: who he is and the lines (in order). */
  talk?: { with: string; lines: { who: "him" | "you" | "none"; text: string }[] } | null;
  moment?: StoryMoment | null;
  /** A thing's own button (the ball bag's "Do his hundred"). */
  onUse?: (id: string) => void;
  /** The talk has ended (the story carries on). */
  onTalkEnd?: () => void;
  onClose: () => void;
  /** Stills: hide the chrome. */
  bare?: boolean;
  /** Inside a story screen (LivePlace3D): fills its box instead of the whole screen, no chrome, no caption. */
  embedded?: boolean;
  /** It is on the screen. */
  onReady?: () => void;
  /** Hold the talk camera on him or on you (the story's own words are shown by the story screen). */
  hold?: { with: string; who: "him" | "you" } | null;
}

export default function StoryPlace3D({ opts, talk, moment, onUse, onTalkEnd, onClose, bare, embedded, hold, onReady }: StoryPlace3DProps) {
  const host = useRef<HTMLDivElement>(null);
  const ctrl = useRef<StoryPlaceController | null>(null);
  const [card, setCard] = useState<InteractCard | null>(null);
  const [line, setLine] = useState<{ who: string; name: string; text: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const holdRef = useRef(hold);
  holdRef.current = hold;
  // the story's speaker changed: the camera cuts to him or to you
  useEffect(() => { if (ready && hold) ctrl.current?.talk(hold.with, [{ who: hold.who, text: "" }]); }, [ready, hold?.with, hold?.who]); // eslint-disable-line react-hooks/exhaustive-deps
  const readyCb = useRef(onReady); readyCb.current = onReady;
  const talkRef = useRef(talk);
  talkRef.current = talk;
  const endRef = useRef(onTalkEnd);
  endRef.current = onTalkEnd;
  const useRefCb = useRef(onUse);
  useRefCb.current = onUse;
  const key = `${opts.place}|${opts.time ?? ""}|${opts.people.map((p) => p.id + p.spot).join(",")}|${moment?.id ?? ""}`;

  useEffect(() => {
    let dead = false;
    const el = host.current;
    if (!el) return;
    setReady(false); setErr(null);
    import("@/lib/star/world3d/storyPlaces/scene").then(({ startStoryPlace }) => startStoryPlace(el, {
      onCard: (c) => setCard(c),
      onLine: (l) => setLine(l),
      onUse: (id) => useRefCb.current?.(id),
      onContextLost: () => setErr("The 3D view was lost (the phone ran out of memory)."),
    }, { ...opts, moment: moment ?? null })).then((c) => {
      if (dead) { c.dispose(); return; }
      ctrl.current = c;
      const w = window as unknown as { __storyPlace?: unknown; __storyPlaceSeek?: unknown };
      w.__storyPlace = c; w.__storyPlaceSeek = c.seek;
      setReady(true); readyCb.current?.();
      const t = talkRef.current;
      if (t && !moment) c.talk(t.with, t.lines);
      else if (holdRef.current) c.talk(holdRef.current.with, [{ who: holdRef.current.who, text: "" }]);
    }).catch((e) => { if (!dead) setErr(String(e?.message ?? e)); });
    return () => {
      dead = true;
      const w = window as unknown as { __storyPlace?: unknown; __storyPlaceSeek?: unknown };
      if (ctrl.current && w.__storyPlace === ctrl.current) { delete w.__storyPlace; delete w.__storyPlaceSeek; }
      ctrl.current?.dispose(); ctrl.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const nextLine = () => { const c = ctrl.current; if (!c) return; if (!c.next()) endRef.current?.(); };
  const place = STORY_PLACES[opts.place];
  // the walking stick (3 Dec 2026): whenever you are free to walk, as in the house and the garden
  const stickUp = ready && !err && !bare && !embedded && !talk && !moment && !hold && !card && !(line && line.text);
  useEffect(() => { if (!stickUp) ctrl.current?.setStick(0, 0); }, [stickUp]);
  return (
    <div className="dd" data-story-place={opts.place} style={{ position: embedded ? "absolute" : "fixed", inset: 0, zIndex: embedded ? undefined : 80, background: "#0b0d10", overflow: "hidden" }}>
      <div ref={host} style={{ position: "absolute", inset: 0, touchAction: "none" }} />
      {!bare && (
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, padding: "max(10px, env(safe-area-inset-top)) 12px 8px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, background: "linear-gradient(180deg, rgba(0,0,0,.55), rgba(0,0,0,0))", pointerEvents: "none" }}>
          <div style={{ pointerEvents: "auto" }}>
            <div className="dd-anton" style={{ fontSize: 20, lineHeight: 1, textTransform: "uppercase", color: "#fff" }}>{place.name}</div>
            <div className="dd-kick" style={{ color: "#f5b942", marginTop: 4, letterSpacing: ".12em", fontSize: 9 }}>{talk ? "Tap to carry on" : moment ? "A story moment" : "Tap to walk · tap someone to talk"}</div>
          </div>
          <button type="button" className="dd-ghost" data-close style={{ pointerEvents: "auto", height: 36, padding: "0 14px", borderRadius: 999, fontSize: 13 }} onClick={onClose}>✕ Leave</button>
        </div>
      )}
      {stickUp && <Stick onMove={(x, y) => ctrl.current?.setStick(x, y)} />}
      {!ready && !err && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "rgba(255,255,255,.7)", fontWeight: 700 }}>Loading {place.name.toLowerCase()}…</div>}
      {err && <div style={{ position: "absolute", left: 16, right: 16, top: "40%", padding: 14, borderRadius: 12, background: "rgba(127,29,29,.85)", color: "#fff", fontWeight: 700 }}>{err}</div>}
      {line && line.text && !embedded && (
        <div data-line onClick={talk ? nextLine : undefined} style={{ position: "absolute", left: 12, right: 12, bottom: "max(18px, env(safe-area-inset-bottom))", padding: "12px 14px", borderRadius: 14, background: "rgba(8,10,14,.78)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.12)", backdropFilter: "blur(6px)" }}>
          {line.name && <div className="dd-kick" style={{ color: line.who === "you" ? "#86efac" : "#f5b942", fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase" }}>{line.name}</div>}
          <div style={{ marginTop: line.name ? 4 : 0, fontSize: 16, fontWeight: 700, color: "#fff", lineHeight: 1.3, fontStyle: line.name ? "normal" : "italic" }}>{line.text}</div>
          {talk && <div style={{ marginTop: 6, fontSize: 11, color: "rgba(255,255,255,.55)", textAlign: "right" }}>Tap ▸</div>}
        </div>
      )}
      {card && !line && !embedded && (
        <div data-card style={{ position: "absolute", left: 12, right: 12, bottom: "max(18px, env(safe-area-inset-bottom))", padding: "12px 14px", borderRadius: 14, background: "rgba(8,10,14,.86)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.14)" }}>
          {card.sub && <div className="dd-kick" style={{ color: "#f5b942", fontSize: 9, letterSpacing: ".14em" }}>{card.sub}</div>}
          <div style={{ fontSize: 17, fontWeight: 900, color: "#fff" }}>{card.title}</div>
          {card.lines.map((l, i) => <div key={i} style={{ marginTop: 4, fontSize: 14, color: "rgba(255,255,255,.85)", fontWeight: 600 }}>{l}</div>)}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            {card.actions.map((a) => <button key={a.id} type="button" data-act={a.id} className={a.primary ? "dd-main" : "dd-ghost"} style={{ flex: 1, height: 42, borderRadius: 11, fontWeight: 800, fontSize: 14 }} onClick={() => ctrl.current?.act(a.id)}>{a.label}</button>)}
          </div>
        </div>
      )}
    </div>
  );
}
