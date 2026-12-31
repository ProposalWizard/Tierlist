"use client";
/**
 * OUT OF THE CAR: the buttons and the street moment's words (3 Dec 2026; lib/star/drive3d/footScene.ts,
 * docs/plans/FREE_DRIVE_AND_MAP.md "On foot and by bike").
 *
 * Drawn over the free drive by Drive3D. Bottom right: Get out / Get in / Bike / Ride / Step off. A street
 * moment's talk is two reply lines in the Telltale look (life/decision.css: the words low on the screen, each
 * reply with its tone's colour and word). Nothing here decides anything: every button calls the scene.
 */
import React from "react";
import type { Foot, FootUi } from "@/lib/star/drive3d/footScene";
import { TONE_LOOK } from "@/lib/star/life/decision";
import "./life/decision.css";

const pill = (bg: string, fg: string): React.CSSProperties => ({ padding: "9px 13px", borderRadius: 999, background: bg, color: fg, fontSize: 13, fontWeight: 900, border: "none", cursor: "pointer", boxShadow: "0 6px 18px rgba(0,0,0,.35)" });
const stop = (e: React.PointerEvent) => e.stopPropagation();

export default function DriveFootHud({ foot, c, bayOpen, thumbDown }: { foot: FootUi; c: Foot | null; bayOpen: boolean; thumbDown: boolean }) {
  const m = foot.moment;
  const talking = !!m && (m.stage === "talk" || m.stage === "answer");
  const playing = !!m && m.stage === "play";
  const tapPlay = playing && (m!.play === "keepups" || m!.play === "shot");
  return (
    <>
      {/* a photo's flash */}
      {m?.flash && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: 0.85, pointerEvents: "none" }} />}

      {/* bottom right: how you get about */}
      {!talking && !tapPlay && foot.ready && (
        <div data-foot-buttons style={{ position: "absolute", right: 12, bottom: bayOpen ? 168 : m && m.stage === "result" ? 150 : 86, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
          {foot.mode === "car" && foot.canGetOut && <button data-foot-out onPointerDown={stop} onClick={() => c?.getOut()} style={{ ...pill("rgba(8,10,16,.6)", "#f8fafc"), fontSize: 12, padding: "8px 11px" }}>🚶 Get out</button>}
          {foot.mode === "foot" && foot.nearCar && <button data-foot-in onPointerDown={stop} onClick={() => c?.getIn()} style={pill("#facc15", "#111")}>🚗 Get in</button>}
          {foot.mode === "foot" && <button data-foot-bike onPointerDown={stop} onClick={() => c?.bike()} style={pill(foot.nearBike ? "#facc15" : "rgba(8,10,16,.82)", foot.nearBike ? "#111" : "#f8fafc")}>🚲 {foot.nearBike ? "Ride" : "Bike"}</button>}
          {foot.mode === "bike" && <button data-foot-bike onPointerDown={stop} onClick={() => c?.bike()} disabled={!foot.canStepOff} style={{ ...pill("rgba(8,10,16,.82)", "#f8fafc"), opacity: foot.canStepOff ? 1 : 0.45 }}>🚶 Step off</button>}
        </div>
      )}

      {/* what the stick does, the first time you are out */}
      {foot.mode === "foot" && !m && !thumbDown && !foot.walkingTo && !bayOpen && !foot.toast && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: "17%", display: "flex", justifyContent: "center", pointerEvents: "none" }}>
          <div style={{ padding: "8px 14px", borderRadius: 14, background: "rgba(8,10,16,.55)", color: "#fff", fontSize: 13, fontWeight: 800, lineHeight: 1.45, textAlign: "center" }}>
            Drag to walk, further to jog<br />Tap to walk there
          </div>
        </div>
      )}

      {foot.toast && !talking && (
        <div data-foot-toast style={{ position: "absolute", left: 16, right: 16, top: 104, textAlign: "center", pointerEvents: "none" }}>
          <span style={{ display: "inline-block", padding: "8px 13px", borderRadius: 12, background: "rgba(8,10,16,.82)", color: "#f8fafc", fontSize: 13.5, fontWeight: 800, lineHeight: 1.3 }}>{foot.toast}</span>
        </div>
      )}

      {/* someone is waiting for you */}
      {m && (m.stage === "waiting" || m.stage === "called") && !bayOpen && (
        <div data-moment-wait={m.id} style={{ position: "absolute", left: 12, bottom: 86, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8 }}>
          <span style={{ ...pill("#facc15", "#111"), cursor: "default" }}>❗ {m.title} · {m.distM} m</span>
          {foot.mode !== "foot" && m.distM < 12 && <span style={{ ...pill("rgba(8,10,16,.82)", "#f8fafc"), cursor: "default", fontSize: 12 }}>{foot.mode === "car" ? "Get out to talk" : "Step off to talk"}</span>}
          {m.canTalk && <button data-moment-talk onPointerDown={stop} onClick={() => c?.talk()} style={pill("#f8fafc", "#111")}>💬 Say hello</button>}
        </div>
      )}

      {/* the talk: their words, your two replies */}
      {m && talking && (
        <div className="dd" data-moment-talk-card={m.id} onPointerDown={stop} style={{ position: "absolute", left: 14, right: 14, bottom: 18, maxWidth: 460, margin: "0 auto", display: "flex", flexDirection: "column", gap: 8 }}>
          {m.stage === "talk" ? (
            <>
              <div className="dd-sub" style={{ fontSize: 16.5, marginBottom: 4 }}><b>{m.who}</b>{m.lines.map((l, i) => <span key={i} style={{ display: "block" }}>{l}</span>)}</div>
              {m.replies.map((r, i) => {
                const look = TONE_LOOK[r.tone];
                return (
                  <button key={i} type="button" data-moment-reply={i} className="dd-line" style={{ "--tone": look.color } as React.CSSProperties} onClick={() => c?.reply(i)}>
                    <span>{r.label}</span><span className="t">{look.word}</span>
                  </button>
                );
              })}
            </>
          ) : (
            <>
              <div className="dd-sub" style={{ fontSize: 14, opacity: 0.8 }}>{m.replies[m.picked]?.label}</div>
              <div className="dd-sub" style={{ fontSize: 17 }}><b>{m.who}</b>{m.answer}</div>
            </>
          )}
        </div>
      )}

      {/* the small play */}
      {m && playing && (
        <>
          {m.hint && <div data-moment-hint style={{ position: "absolute", left: 16, right: 16, top: 104, textAlign: "center", pointerEvents: "none" }}><span style={{ display: "inline-block", padding: "8px 13px", borderRadius: 12, background: "rgba(8,10,16,.82)", color: "#fde047", fontSize: 13.5, fontWeight: 900 }}>{m.hint}</span></div>}
          {m.play === "keepups" && <div data-moment-count style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", color: "#fff", fontSize: 40, fontWeight: 900, textShadow: "0 3px 14px rgba(0,0,0,.7)", pointerEvents: "none" }}>{m.count} <span style={{ fontSize: 20, opacity: 0.8 }}>/ {m.need}</span></div>}
          {m.play === "race" && m.countdown > 0 && <div data-moment-count style={{ position: "absolute", left: 0, right: 0, top: "30%", textAlign: "center", color: "#fde047", fontSize: 84, fontWeight: 900, textShadow: "0 4px 18px rgba(0,0,0,.7)", pointerEvents: "none" }}>{m.countdown}</div>}
          {tapPlay && (
            <button data-moment-tap onPointerDown={(e) => { e.stopPropagation(); c?.act(); }} style={{ position: "absolute", left: "50%", bottom: 40, transform: "translateX(-50%)", width: 132, height: 132, borderRadius: 66, border: m.tap ? "4px solid #fde047" : "4px solid rgba(255,255,255,.35)", background: m.tap ? "rgba(250,204,21,.92)" : "rgba(8,10,16,.55)", color: m.tap ? "#111" : "#f8fafc", fontSize: 20, fontWeight: 900, cursor: "pointer" }}>
              {m.play === "shot" ? "SHOOT" : "TAP"}
            </button>
          )}
        </>
      )}

      {/* how it went */}
      {m && m.stage === "result" && (
        <div data-moment-result={m.id} onPointerDown={stop} style={{ position: "absolute", left: 12, right: 12, bottom: 18, maxWidth: 420, margin: "0 auto", padding: "12px 14px", borderRadius: 16, background: "rgba(8,10,16,.92)", color: "#f8fafc", borderTop: "3px solid #facc15", boxShadow: "0 10px 30px rgba(0,0,0,.45)" }}>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 1.4, textTransform: "uppercase", color: "#facc15" }}>{m.title}</div>
          <div style={{ fontSize: 15, fontWeight: 800, lineHeight: 1.35, marginTop: 4 }}>{m.result}</div>
          {m.effect && <div data-moment-effect style={{ fontSize: 12.5, fontWeight: 900, color: "#86efac", marginTop: 6 }}>{m.effect}</div>}
          <button data-moment-ok onClick={() => c?.next()} style={{ width: "100%", height: 40, marginTop: 10, borderRadius: 11, border: "none", background: "#facc15", color: "#111", fontWeight: 900, fontSize: 14, cursor: "pointer" }}>Carry on</button>
        </div>
      )}
    </>
  );
}
