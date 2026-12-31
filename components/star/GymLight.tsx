"use client";
/**
 * THE GYM WITHOUT 3D (Harry, 30 Dec 2026, card E8): the picture of the gym with you in it, every machine as a button, and the
 * same thumb games over it (lib/star/gym/games.ts, GymHud). The sets, the gains and the save are the 3D gym's own (Gym3D passes
 * its `onExercise`): only the walk to the machine is missing.
 */
import { useEffect, useRef, useState } from "react";
import { GAME_NAMES, GYM_GAME_KINDS, HOW_TO, MAX_SECS, resultOf, startGame, stepGame, type GameResult, type GameState, type GymGameKind } from "@/lib/star/gym/games";
import { gapOf, gymOf, gymView, levelOf, STAT_NAMES, STAT_OF, type ExerciseOut } from "@/lib/star/gym/progress";
import { homeGymKinds } from "@/lib/star/gym/homeGym";
import { stillOf } from "@/lib/star/still3d/still";
import type { HomeTier } from "@/lib/star/home3d/homes";
import type { CareerState } from "@/lib/star/types";
import { GymHud, type GymHudHandle } from "./GymHud";
import StillPlayer from "./StillPlayer";
import { pitchFont } from "./ui/pitchFont";

/** "Get ready", then "Go!", and the moment after the last rep (s), as in the 3D gym. */
const COUNT = 1.1, END = 1.1;
const GOLD_BTN: React.CSSProperties = { minHeight: 50, padding: "6px 10px", borderRadius: 14, border: 0, boxShadow: "inset 0 0 0 1.5px rgba(255,210,90,.75), 0 6px 14px -6px #000", background: "linear-gradient(180deg, rgba(52,32,14,.95), rgba(28,16,7,.95))", color: "#fff3d6", fontWeight: 800, fontSize: 15, cursor: "pointer" };

export default function GymLight({ career, home, note, backLabel, onBack, onExercise, onReload }: {
  career: CareerState; home?: HomeTier; note: string; backLabel: string; onBack: () => void; onExercise: (r: GameResult) => ExerciseOut | null; /** The phone can do 3D and only lost it: the way back to it. */ onReload?: () => void;
}) {
  const hud = useRef<GymHudHandle>(null), hold = useRef(false), quit = useRef(false);
  const [set, setSet] = useState<{ kind: GymGameKind; n: number } | null>(null);
  const [done, setDone] = useState<{ kind: GymGameKind; title: string; lines: string[] } | null>(null);
  const save = useRef(onExercise); save.current = onExercise;
  const levels = useRef(career); levels.current = career;

  useEffect(() => {
    if (!set) return;
    const kind = set.kind;
    let game: GameState = startGame(kind, levelOf(gymOf(levels.current).points[STAT_OF[kind]]), 7 + Math.floor(Math.random() * 1000));
    let phase: "count" | "play" | "end" = "count", t = 0, was = performance.now(), raf = 0;
    hold.current = false; quit.current = false;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - was) / 1000); was = now; t += dt;
      if (quit.current && phase !== "end") { phase = "end"; t = END - 0.3; }
      if (phase === "count" && t >= COUNT) { phase = "play"; t = 0; }
      else if (phase === "play") { game = stepGame(game, dt, hold.current); if (game.done) { phase = "end"; t = 0; } }
      else if (phase === "end" && t >= END) {
        hud.current?.frame({ kind: null, title: "", how: "", phase: "none", count: 0, fade: 0, game: null, left: 0, hold: false });
        const r = resultOf(game), out = save.current(r);
        setSet(null);
        setDone({ kind, title: r.failed ? (kind === "treadmill" ? "Off the back!" : "Too fast!") : quit.current ? "Stopped early" : "Set done", lines: [`${r.headline}.`, ...(out ? [out.words] : [])] });
        return;
      }
      hud.current?.frame({ kind, title: GAME_NAMES[kind], how: HOW_TO[kind], phase, count: phase === "count" ? COUNT - t : 0, fade: 0, game, left: Math.max(0, MAX_SECS[kind] - game.t), hold: game.done ? false : hold.current });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const key = (on: boolean) => (e: KeyboardEvent) => { if (e.code === "Space") { e.preventDefault(); hold.current = on; } };
    const kd = key(true), ku = key(false);
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
  }, [set]);

  const now = gapOf(career), kinds = home ? homeGymKinds(home) : GYM_GAME_KINDS;
  const start = (kind: GymGameKind) => { setDone(null); setSet((s) => ({ kind, n: (s?.n ?? 0) + 1 })); };
  return (
    <div data-still-place="gym" data-gym-light={set?.kind ?? "machines"} style={{ position: "fixed", inset: 0, zIndex: 80, background: "#15110d url(/star/still3d/gym.webp?v=1) 50% 40% / cover no-repeat", color: "#f8fafc", overflow: "hidden", display: "flex", flexDirection: "column", userSelect: "none" }}>
      <div style={{ position: "relative", zIndex: 2, display: "flex", alignItems: "center", gap: 10, padding: "max(12px, env(safe-area-inset-top)) 12px 26px", background: "linear-gradient(180deg, rgba(0,0,0,.6), transparent)", visibility: set ? "hidden" : undefined }}>
        <button type="button" onClick={onBack} data-gym-back style={{ minHeight: 44, padding: "0 16px", borderRadius: 999, border: 0, boxShadow: "inset 0 0 0 1px rgba(255,226,160,.4)", background: "rgba(24,14,6,.82)", color: "#fff3d6", fontWeight: 800, fontSize: 15, cursor: "pointer" }}>‹ {backLabel}</button>
        <div className={pitchFont.className} style={{ fontSize: 28, textTransform: "uppercase", color: "#ffd24a", textShadow: "0 2px 6px rgba(0,0,0,.8)" }}>Gym</div>
      </div>
      <div style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "flex-end", justifyContent: "center", paddingTop: 66, paddingBottom: set ? 130 : 4 }}>
        <div style={{ height: set ? "min(56vh, 520px)" : "min(40vh, 380px)", maxHeight: "100%", aspectRatio: "26 / 45", filter: "drop-shadow(0 6px 10px rgba(0,0,0,.35))" }}><StillPlayer ask={stillOf(career, "home", { ground: true })} /></div>
      </div>
      {!set && (
        <div style={{ position: "relative", zIndex: 2, padding: "14px 14px max(18px, env(safe-area-inset-bottom))", background: "linear-gradient(0deg, rgba(0,0,0,.78) 65%, transparent)" }}>
          <div style={{ maxWidth: 460, margin: "0 auto" }}>
            {done ? (
              <div data-gym-done style={{ borderRadius: 16, padding: 14, background: "rgba(24,14,6,.94)", boxShadow: "inset 0 0 0 1px rgba(255,210,90,.6)" }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#ffd24a" }}>{GAME_NAMES[done.kind]}</div>
                <div style={{ fontSize: 20, fontWeight: 900 }}>{done.title}</div>
                {done.lines.map((l) => <div key={l} style={{ fontSize: 15, lineHeight: 1.35, marginTop: 4 }}>{l}</div>)}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
                  <button type="button" onClick={() => start(done.kind)} style={GOLD_BTN}>Go again</button>
                  <button type="button" onClick={() => setDone(null)} style={{ ...GOLD_BTN, background: "linear-gradient(180deg, #ffe07a, #f2a516)", color: "#2a1602" }}>OK</button>
                </div>
              </div>
            ) : (
              <div data-gym-machines style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(2, minmax(0, 1fr))", maxHeight: "32vh", overflowY: "auto", overscrollBehavior: "contain" }}>
                {kinds.map((k) => (
                  <button key={k} type="button" data-gym-machine={k} onClick={() => start(k)} style={{ ...GOLD_BTN, lineHeight: 1.15 }}>
                    {GAME_NAMES[k]}<span style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#ffd24a", marginTop: 2 }}>{STAT_NAMES[STAT_OF[k]]}</span>
                  </button>
                ))}
                {onReload && <button type="button" onClick={onReload} style={{ ...GOLD_BTN, gridColumn: "1 / -1", boxShadow: "inset 0 0 0 1px rgba(255,226,160,.3)" }}>Back to full 3D</button>}
              </div>
            )}
          </div>
        </div>
      )}
      <GymHud ref={hud} inGame note={note} body={null} fitness={{ ...gymView(gymOf(career), now), week: now.week, body: null }} onHold={(on) => { hold.current = on; }} onAct={(id) => { if (id === "gym:quit") quit.current = true; }} />
    </div>
  );
}
