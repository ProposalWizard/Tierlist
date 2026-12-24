"use client";
/**
 * KARTING ON SCREEN (job N, 28 Nov 2026): the race full screen (lib/star/karting). Two ways in:
 *  - the-karting story's team day ("Ten laps … I've never lost"): the activity host opens it (`mode: "karting"`)
 *    and the result goes back to the talk: won = first over the line;
 *  - your own kart track once you have bought it (lib/star/life/builds.ts): race the squad any time.
 * Hold the left or right half of the bottom to steer (arrow keys on a computer); the throttle is always on.
 */
import { useEffect, useRef, useState } from "react";
import type { KartController, KartHud } from "@/lib/star/karting/scene3d";
import type { Driver, KartOut } from "@/lib/star/karting/sim";
import "./decision.css";

export interface KartRaceProps {
  drivers: Driver[];
  laps?: number;
  seed?: number;
  title: string;
  sub?: string;
  banner?: string;
  /** The story's race: one go, the result goes back. Your own track: race again as often as you like. */
  story?: boolean;
  onDone: (r: KartOut) => void;
  onClose?: () => void;
  allowDice?: boolean;
  onDice?: () => void;
  /** Stills / the test page: the bot drives (0..1). */
  bot?: number | null;
}

const ordinal = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;

export default function KartRace(p: KartRaceProps) {
  const host = useRef<HTMLDivElement>(null);
  const ctrl = useRef<KartController | null>(null);
  const [hud, setHud] = useState<KartHud | null>(null);
  const [res, setRes] = useState<KartOut | null>(null);
  const [run, setRun] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const held = useRef({ l: false, r: false });
  const doneRef = useRef(p.onDone); doneRef.current = p.onDone;
  const push = () => ctrl.current?.steer((held.current.r ? 1 : 0) - (held.current.l ? 1 : 0));

  useEffect(() => {
    let dead = false;
    const el = host.current; if (!el) return;
    setRes(null); setHud(null); setErr(null);
    import("@/lib/star/karting/scene3d").then(({ startKartRace }) => startKartRace(el, {
      onHud: (h) => { if (!dead) setHud(h); },
      onDone: (r) => { if (!dead) setRes(r); },
    }, { drivers: p.drivers, laps: p.laps, seed: (p.seed ?? 7) + run, banner: p.banner, bot: p.bot ?? null })).then((c) => { if (dead) c.dispose(); else ctrl.current = c; })
      .catch((e) => { if (!dead) setErr(String(e?.message ?? e)); });
    const kd = (e: KeyboardEvent) => { if (e.key === "ArrowLeft" || e.key === "a") held.current.l = true; if (e.key === "ArrowRight" || e.key === "d") held.current.r = true; push(); };
    const ku = (e: KeyboardEvent) => { if (e.key === "ArrowLeft" || e.key === "a") held.current.l = false; if (e.key === "ArrowRight" || e.key === "d") held.current.r = false; push(); };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    return () => { dead = true; window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); ctrl.current?.dispose(); ctrl.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  const pad = (side: "l" | "r") => ({
    onPointerDown: (e: React.PointerEvent) => { held.current[side] = true; (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); push(); },
    onPointerUp: () => { held.current[side] = false; push(); },
    onPointerCancel: () => { held.current[side] = false; push(); },
  });
  const count = hud && hud.phase === "count" ? Math.ceil(hud.count) : 0;
  return (
    <div className="dd" data-kart-race style={{ position: "fixed", inset: 0, zIndex: 90, background: "#0b0d10", overflow: "hidden", userSelect: "none" }}>
      <div ref={host} style={{ position: "absolute", inset: 0 }} />
      {/* the top: who, the lap, your place */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, padding: "max(10px, env(safe-area-inset-top)) 12px 10px", background: "linear-gradient(180deg, rgba(0,0,0,.6), rgba(0,0,0,0))", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <div style={{ display: "flex", gap: 6 }}>
          {!res && <button type="button" className="dd-ghost" data-stop style={{ height: 34, padding: "0 12px", fontSize: 12, borderRadius: 999 }} onClick={() => { const r = ctrl.current?.quit(); if (p.story && r) doneRef.current(r); else p.onClose?.(); }}>✕ {p.story ? "Stop" : "Leave"}</button>}
          {p.allowDice && p.story && !res && <button type="button" className="dd-ghost" data-dice style={{ height: 34, padding: "0 10px", fontSize: 11, borderRadius: 999 }} onClick={p.onDice}>🎲 Roll</button>}
        </div>
        <div style={{ textAlign: "right" }}>
          <div className="dd-anton" style={{ fontSize: 21, lineHeight: 1, textTransform: "uppercase", color: "#fff" }}>{p.title}</div>
          <div className="dd-kick" style={{ color: "#f5b942", marginTop: 4, letterSpacing: ".14em" }}>{hud ? `LAP ${hud.lap}/${hud.laps} · ${ordinal(hud.place)} OF ${hud.of}` : p.sub ?? ""}</div>
        </div>
      </div>
      {hud && hud.phase !== "count" && !res && (
        <div style={{ position: "absolute", top: 70, left: 12, padding: "6px 10px", borderRadius: 10, background: "rgba(8,10,14,.6)", color: "#fff", fontSize: 12, fontWeight: 700, lineHeight: 1.5 }}>
          {hud.order.map((o, i) => <div key={i} style={{ color: o.you ? "#86efac" : "rgba(255,255,255,.85)" }}>{i + 1}. {o.name}</div>)}
          <div style={{ marginTop: 2, color: "#f5b942" }}>{hud.t.toFixed(1)} s</div>
        </div>
      )}
      {count > 0 && count < 5 && <div className="dd-anton" style={{ position: "absolute", top: "34%", left: 0, right: 0, textAlign: "center", fontSize: 96, color: "#fff", textShadow: "0 4px 20px rgba(0,0,0,.6)" }}>{count}</div>}
      {hud && hud.phase === "race" && hud.t < 0.9 && <div className="dd-anton" style={{ position: "absolute", top: "34%", left: 0, right: 0, textAlign: "center", fontSize: 88, color: "#86efac", textShadow: "0 4px 20px rgba(0,0,0,.6)" }}>GO!</div>}
      {/* the two steering pads */}
      {!res && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "34%", display: "flex", gap: 10, padding: "0 12px max(16px, env(safe-area-inset-bottom))", alignItems: "flex-end" }}>
          {(["l", "r"] as const).map((s) => (
            <div key={s} data-pad={s} {...pad(s)} style={{ flex: 1, height: "72%", borderRadius: 18, background: "rgba(255,255,255,.08)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.18)", display: "grid", placeItems: "center", color: "rgba(255,255,255,.75)", fontSize: 40, fontWeight: 900, touchAction: "none" }}>{s === "l" ? "◀" : "▶"}</div>
          ))}
        </div>
      )}
      {err && <div style={{ position: "absolute", left: 16, right: 16, top: "40%", padding: 14, borderRadius: 12, background: "rgba(127,29,29,.85)", color: "#fff", fontWeight: 700 }}>{err}</div>}
      {res && (
        <div className="dd-fade-in" data-mode-result={res.won ? "won" : "lost"} style={{ position: "absolute", left: 12, right: 12, bottom: "max(18px, env(safe-area-inset-bottom))", padding: "18px 16px", borderRadius: 16, background: res.won ? "linear-gradient(180deg,rgba(34,197,94,.3),rgba(6,17,12,.94))" : "linear-gradient(180deg,rgba(239,68,68,.28),rgba(6,17,12,.94))", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.14)", textAlign: "center" }}>
          <div className="dd-anton" style={{ fontSize: 34, lineHeight: 1, color: res.won ? "#86efac" : "#fca5a5", textTransform: "uppercase" }}>{res.abandoned ? "Stopped" : res.won ? "You won" : `${ordinal(res.place)} of ${res.of}`}</div>
          <div style={{ marginTop: 10, fontSize: 14, fontWeight: 700, color: "rgba(255,255,255,.88)" }}>{res.time.toFixed(1)} s{res.barrier ? ` · ${res.barrier} in the tyres` : ""}</div>
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            {!p.story && <button type="button" className="dd-ghost" data-again style={{ flex: 1, height: 46, borderRadius: 12, fontWeight: 900 }} onClick={() => setRun((n) => n + 1)}>Race again</button>}
            <button type="button" className="dd-main" data-continue style={{ flex: 1, height: 46, borderRadius: 12, fontWeight: 900, fontSize: 15 }} onClick={() => (p.story ? doneRef.current(res) : p.onClose?.())}>{p.story ? "Continue" : "Leave"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
