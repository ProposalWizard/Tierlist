"use client";

/**
 * MSS OVERLAY (Mikey, 4 Dec 2026): the Mini Soccer Star extras that are plain
 * screen furniture, drawn over the match on /star-mss-dev only: a coach hint
 * bubble and a pointing hand, the Win / Draw target bar, the rewind button,
 * and save / share for the goal picture. It reads the match through the HUD
 * store and the page's own counts, and writes nothing into the match.
 */
import { useMssHud } from "@/lib/star/style3d/mss/hud";

export type ChanceMark = "goal" | "miss";
export const MATCH_CHANCES = 3, WIN_GOALS = 2, DRAW_GOALS = 1;

export function hintFor(phase: string, kind: string): string | null {
  if (phase === "aim" && (kind === "header" || kind === "volley")) return null; // the match says how, on its own card
  if (phase === "aim") return kind === "free_kick" ? "Adjust free kick power based on distance" : "Drag back from the ball to aim, then let go";
  if (phase === "contact") {
    if (kind === "free_kick") return "Tap the bottom-left of the ball to curl it over the wall";
    if (kind === "one_on_one" || kind === "long_range" || kind === "tight_angle") return "Tap the bottom of the ball to chip it over the keeper";
    return "Tap where on the ball to hit it";
  }
  return null;
}

const bubble: React.CSSProperties = { position: "absolute", left: "50%", transform: "translateX(-50%)", maxWidth: "86%", padding: "7px 12px", borderRadius: 999, background: "rgba(13,110,118,.96)", border: "2px solid #7ee0e8", color: "#fff", fontSize: 12, fontWeight: 800, textAlign: "center", boxShadow: "0 3px 10px rgba(0,0,0,.4)", pointerEvents: "none", zIndex: 40 };

function Token({ state }: { state: "todo" | "goal" | "miss" }) {
  const bg = state === "goal" ? "#22c55e" : state === "miss" ? "#ef4444" : "#f5b942";
  return <span style={{ width: 22, height: 22, borderRadius: 6, background: bg, border: "2px solid rgba(255,255,255,.85)", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 900, fontSize: 13 }}>{state === "goal" ? "✓" : state === "miss" ? "✕" : ""}</span>;
}

export default function MssOverlay({ marks, hints, motm, rewindsLeft, canRewind, onRewind, onNewMatch }: {
  marks: ChanceMark[]; hints: boolean; motm: boolean; rewindsLeft: number; canRewind: boolean; onRewind: () => void; onNewMatch: () => void;
}) {
  const hud = useMssHud();
  const goals = marks.filter((m) => m === "goal").length;
  const done = marks.length >= MATCH_CHANCES;
  const hint = hints && !done ? hintFor(hud.phase, hud.kind) : null;
  const verdict = goals >= WIN_GOALS ? "WIN" : goals >= DRAW_GOALS ? "DRAW" : "LOSS";
  const tokens = Array.from({ length: MATCH_CHANCES }, (_, i) => (marks[i] ?? "todo") as "todo" | "goal" | "miss");
  const share = async () => {
    if (!hud.goalPic) return;
    try {
      const blob = await (await fetch(hud.goalPic)).blob();
      const file = new File([blob], "goal.jpg", { type: "image/jpeg" });
      const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
      if (nav.canShare?.({ files: [file] })) { await nav.share({ files: [file], title: "My goal" }); return; }
    } catch { /* fall through to a plain save */ }
    save();
  };
  const save = () => { if (!hud.goalPic) return; const a = document.createElement("a"); a.href = hud.goalPic; a.download = "goal.jpg"; a.click(); };
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 40 }} data-mss-overlay>
      {/* One thing at a time at the bottom of the pitch: a button, else a hint, else the match's own commentary;
          the match's own coach line (a new career's first chance) goes before this page's hint. */}
      <style>{`${hint || canRewind || hud.goalPic ? "[data-match-lines]{display:none}" : ""}
body:has([data-first-chance-coach],[data-first-header-coach],[data-first-use-coach],[data-live-hint]) [data-mss-hint]{display:none}`}</style>
      {hint && !canRewind && <div data-mss-hint style={{ ...bubble, bottom: hud.phase === "contact" ? "4%" : "8%" }}>{hint}</div>}
      {hint && hud.phase === "contact" && <div style={{ position: "absolute", left: "50%", top: "73%", fontSize: 38, transform: "translateX(-10%)", animation: "mssTap 1s ease-in-out infinite", pointerEvents: "none" }}>👆</div>}
      <style>{"@keyframes mssTap{0%,100%{transform:translate(-10%,0)}50%{transform:translate(-10%,-10px)}}"}</style>
      {/* the target bar */}
      <div style={{ position: "absolute", left: 8, right: 8, top: 44, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, padding: "6px 10px", borderRadius: 10, background: "rgba(20,60,140,.88)", border: "1px solid rgba(255,255,255,.25)", color: "#fff", fontSize: 11, fontWeight: 800, pointerEvents: "none" }} data-mss-bar>
        <span style={{ display: "flex", gap: 5 }}>{tokens.map((t, i) => <Token key={i} state={t} />)}</span>
        <span style={{ color: "#7ee0e8" }}>WIN {Math.min(goals, WIN_GOALS)}/{WIN_GOALS}{goals >= WIN_GOALS ? " ✓" : ""}</span>
        <span style={{ color: "#fde68a" }}>DRAW {Math.min(goals, DRAW_GOALS)}/{DRAW_GOALS}{goals >= DRAW_GOALS ? " ✓" : ""}</span>
      </div>
      {/* rewind after a miss */}
      {canRewind && (
        <button onClick={onRewind} style={{ position: "absolute", left: "50%", bottom: "9%", transform: "translateX(-50%)", pointerEvents: "auto", padding: "10px 16px", borderRadius: 14, background: "#1f4fb5", border: "2px solid #93c5fd", color: "#fff", fontWeight: 900, fontSize: 14 }} data-mss-rewind>
          ⏪ Rewind to try again ({rewindsLeft} left)
        </button>
      )}
      {/* the picture of the goal */}
      {hud.goalPic && (
        <div style={{ position: "absolute", right: 8, bottom: "8%", display: "flex", gap: 6, pointerEvents: "auto" }}>
          <button onClick={share} style={{ padding: "8px 12px", borderRadius: 10, background: "#334155", border: "1px solid #94a3b8", color: "#fff", fontWeight: 800, fontSize: 12 }} data-mss-share>Share</button>
          <button onClick={save} style={{ padding: "8px 12px", borderRadius: 10, background: "#334155", border: "1px solid #94a3b8", color: "#fff", fontWeight: 800, fontSize: 12 }} data-mss-save>Save picture</button>
        </div>
      )}
      {/* the end of the three chances */}
      {done && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, background: "rgba(5,10,25,.55)", pointerEvents: "auto" }} data-mss-done>
          {motm && verdict === "WIN" && <div style={{ padding: "5px 16px", borderRadius: 8, background: "linear-gradient(180deg,#fde047,#f59e0b)", color: "#422006", fontWeight: 900, fontSize: 15, letterSpacing: 1.5, border: "2px solid #fff7ae" }} data-mss-motm>★ MAN OF THE MATCH ★</div>}
          <div style={{ padding: "6px 22px", borderRadius: 10, background: verdict === "LOSS" ? "#b91c1c" : "#16a34a", color: "#fff", fontWeight: 900, fontSize: 26, letterSpacing: 2 }}>{verdict}</div>
          <div style={{ color: "#fff", fontWeight: 800 }}>{goals} goal{goals === 1 ? "" : "s"} from {MATCH_CHANCES} chances</div>
          <button onClick={onNewMatch} style={{ padding: "10px 20px", borderRadius: 12, background: "#facc15", color: "#422006", fontWeight: 900, border: "2px solid #fde68a" }}>NEW MATCH</button>
        </div>
      )}
    </div>
  );
}
