"use client";

/**
 * THE 3D CASINO (Harry, 8 Oct 2026: "start work on making the casino 3D and
 * adding it to the garden/shop walkable area").
 *
 * The 3D is lib/star/casino3d/scene.ts; this is the screen around it: the
 * stick (or tap where to go), Home, your money, and a small card when you
 * walk up to a station. Roulette, Slots, Blackjack and Horse racing play AT
 * THEIR TABLE (Harry, 8 Oct 2026: "having the games actually run in 3D"):
 * the camera glides in, the buttons sit along the bottom
 * (./Casino3DTable.tsx) and the wheel, reels, cards and race screen show
 * each round. Bets and Goalie Mode open the casino's flat game over the
 * room (components/star/Casino.tsx, opened straight into that one game).
 * Leaving a game brings you back to the room where you stood. The rules and
 * payouts are the flat casino's, exactly.
 *
 *   Roulette table  → Roulette        Slot machines   → Slots
 *   Blackjack table → Blackjack       Racing screen   → Horse racing
 *   Betting counter → Competition bets
 *   Arcade cabinet  → Goalie Mode
 *
 * You get here two ways: walk through the casino's doors in the 3D garden,
 * or Home → Casino when Settings → Look → "Casino" is 3D (lib/star/casino3d/
 * look.ts). The doors at the back of you lead out into the garden, at the
 * casino's doors. If the phone can't run the 3D, the classic casino menu
 * shows instead, so nothing is lost.
 */
import { lightMode } from "@/lib/star/three3d/webglProbe";
import { softwareDrawing } from "@/lib/star/three3d/webglProbe";
import Reload3dPill from "./Reload3d";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import type { CasinoController, CasinoStation, CasinoCallbacks } from "@/lib/star/casino3d/scene";
import type { CasinoGameId } from "./Casino";
import { kitsOf } from "@/lib/star/kits";
import { formatMoney, MONEY_SIGN } from "@/lib/star/money";
import { shop3dPlayerLook } from "@/lib/star/signing3d";
import { skinToneHex, resolveHairStyle, hairColourHex } from "@/lib/star/playerIdentity";
import { quality3dTier, parseQuality3d } from "@/lib/star/three3d/quality";
import { people3dLook, fallBackToOldPeople } from "@/lib/star/look3d";
import { Stick, pill } from "./Shop3D";
import Casino3DTable from "./Casino3DTable";
import { isInRoomGame } from "@/lib/star/casino3d/plan";
import { CASINO_ON_SERVER } from "@/lib/star/casinoRules";
import LoadingCurtain from "./loading/LoadingCurtain";
import ViewToggle3D from "./ViewToggle3D";
import ClockPill, { useLiveClock } from "./ClockPill";
import { leaveAt } from "@/lib/star/life/clock";
import { wornAt } from "@/lib/star/home3d/outfits";
import { afterLoss, healReset, newHealState } from "@/lib/star/three3d/autoHeal";

const INK = "#f7f1e8";
const GOLD = "#facc15";
const q0 = (k: string) => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get(k));

/** What each station is called and shows on its card. */
export const CASINO_STATIONS: Record<CasinoStation, { icon: string; label: string }> = {
  roulette: { icon: "🎡", label: "Roulette" },
  blackjack: { icon: "🃏", label: "Blackjack" },
  slots: { icon: "🎰", label: "Slots" },
  horses: { icon: "🐎", label: "Horse racing" },
  bets: { icon: "🏆", label: "Bets" },
  goalie: { icon: "🧤", label: "Goalie Mode" },
};

export interface Casino3DProps {
  career: CareerState;
  /** Home (the top-left button). */
  onBack: () => void;
  backLabel?: string;
  /** Walked out through the doors: into the garden at the casino's doors. */
  onDoor?: () => void;
  /** One game over the room (`game`), or the whole classic casino when the
   *  3D can't run (`game` undefined). `done` closes it. The page keeps all
   *  the casino's money handling (app/star-dev/page.tsx). */
  renderGame: (game: CasinoGameId | undefined, done: () => void) => React.ReactNode;
  /** Bank a game played at its table in the room (page.tsx handleCasinoBank,
   *  the same as leaving a flat game). Without it every station opens its
   *  flat game, as before. */
  onBank?: (bank: number) => void;
  /** The career clock (components/star/ClockPill.tsx): its minutes to the career, and "Go to the match". */
  onTime?: (mins: number) => void;
  onMatch?: () => void;
}

export default function Casino3D({ career, onBack, backLabel = "Home", onDoor, renderGame, onBank, onTime, onMatch }: Casino3DProps) {
  const holder = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<CasinoController | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [near, setNear] = useState<CasinoStation | null>(null);
  const [open, setOpen] = useState<CasinoStation | null>(null);
  const [leaving, setLeaving] = useState(false);
  /** The station's game is the flat screen (Bets, Goalie Mode, a stable
   *  visit, or no in-room version possible) rather than at the table. */
  const [flat, setFlat] = useState(false);
  /** The bank while a table game is on (the money pill shows it). */
  const [liveBank, setLiveBank] = useState<number | null>(null);
  const atTable = open !== null && !flat && isInRoomGame(open) && !!onBank && !CASINO_ON_SERVER && status === "ready";
  // the career clock, top middle; it waits while a game is open
  const live = useLiveClock(career, onTime, { paused: status !== "ready" || open !== null });
  const doorRef = useRef(onDoor);
  doorRef.current = onDoor;

  // built once per visit (the money changes as you play; the room doesn't)
  const opts = useMemo(() => ({
    kit: kitsOf(career.player.club).home,
    number: career.squadNumber ?? 10,
    player: {
      look: q0("player") === "old" || q0("player") === "new" ? (q0("player") as "old" | "new") : shop3dPlayerLook(),
      skin: skinToneHex(career.player.skinTone),
      hair: hairColourHex(career.player.hairColour),
      hairStyle: resolveHairStyle(career.player.hairStyle),
      // the clothes from your home's wardrobe, as in the garden and the shop (3D places audit P5)
      worn: wornAt(career, "casino"),
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  useEffect(() => {
    document.body.classList.add("knowitball-immersive");
    return () => document.body.classList.remove("knowitball-immersive");
  }, []);

  // The phone took the 3D away, or the build failed: rebuilt silently (Low after the first), up to
  // autoHeal.ts AUTO_REBUILDS times a minute, as the garden and the house (3D places audit P3);
  // only then the classic casino with "Tap to reload 3D".
  const heal = useRef(newHealState());
  const [restarts, setRestarts] = useState(0);
  const [retry, setRetry] = useState(0);
  /** The walk out of the doors waits 0.35 s for the fade: cleared if you leave first (audit P6). */
  const doorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (doorTimer.current) clearTimeout(doorTimer.current); doorTimer.current = null; }, []);
  useEffect(() => {
    // The browser is drawing 3D the slow way: the classic casino.
    if (softwareDrawing()) { setStatus("error"); return; }
    let dead = false;
    const el = holder.current;
    if (!el) return;
    if (lightMode()) { setStatus("error"); return; } // (no 3D here: his picture in the place, at once)
    (async () => {
      try {
        const mod = await import("@/lib/star/casino3d/scene");
        const tier = restarts > 0 ? "low" : parseQuality3d(q0("q")) ?? quality3dTier();
        const cbs: CasinoCallbacks = {
          onNear: (s) => setNear(s),
          onArrive: (s) => { if (!dead) setOpen(s); },
          onFps: (f) => { (window as unknown as { __casino3dFps?: number }).__casino3dFps = f; },
          onDoor: () => {
            if (dead || !doorRef.current) return;
            setLeaving(true);
            if (doorTimer.current) return; // one walk out per visit
            doorTimer.current = setTimeout(() => { doorTimer.current = null; if (!dead) doorRef.current?.(); }, 350);
          },
          onContextLost: () => {
            if (dead) return;
            console.error("3D casino: the phone took the 3D away");
            ctrlRef.current?.dispose();
            ctrlRef.current = null;
            if (afterLoss(heal.current, Date.now()) === "give-up") { setStatus("error"); return; }
            setStatus("loading");
            setRestarts((n) => n + 1);
          },
        };
        const fixedStep = q0("film") === "1" ? 1 / 30 : undefined;
        const start = () => mod.startCasino(el, onDoor ? cbs : { ...cbs, onDoor: undefined }, { ...opts, quality: tier, fixedStep, isDead: () => dead });
        let c: CasinoController;
        try {
          c = await start();
        } catch (e1) {
          if (dead || people3dLook() !== "new") throw e1;
          console.error("3D casino: one body failed, retrying with the old body", e1);
          fallBackToOldPeople();
          el.replaceChildren();
          c = await start();
        }
        if (dead) { c.dispose(); return; }
        ctrlRef.current = c;
        (window as unknown as { __casino3d?: CasinoController }).__casino3d = c;
        setStatus("ready");
      } catch (e) {
        if (dead) return; // closed mid-load (three3d/perf.ts isAbandonedScene): nothing to show or log
        console.error("3D casino failed to load", e);
        // tried again by itself on a fresh renderer (three3d/autoHeal.ts) before the classic casino and its tap
        if (afterLoss(heal.current, Date.now()) === "rebuild") { const m = await import("@/lib/star/three3d/perf"); if (dead) return; m.dropSharedRenderer(); el.replaceChildren(); setRestarts((n) => n + 1); return; }
        setStatus("error");
      }
    })();
    return () => {
      dead = true;
      ctrlRef.current?.dispose();
      ctrlRef.current = null;
      delete (window as unknown as { __casino3d?: CasinoController }).__casino3d;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restarts, retry]);

  // a game over the room: the room stops drawing until it closes. Closing
  // it, he cheers if the money went up while it was open, groans if it fell.
  const moneyNow = useRef(career.money);
  moneyNow.current = career.money;
  const moneyAtOpen = useRef<number | null>(null);
  useEffect(() => {
    const c = ctrlRef.current;
    c?.setPaused(open !== null && !atTable);
    if (open !== null) {
      // at its table: the camera glides in (and back out when it closes)
      if (atTable && isInRoomGame(open)) c?.focus(open);
      if (moneyAtOpen.current === null) moneyAtOpen.current = moneyNow.current;
      return;
    }
    c?.focus(null);
    setFlat(false);
    setLiveBank(null);
    const before = moneyAtOpen.current;
    moneyAtOpen.current = null;
    if (before !== null) c?.react(Math.sign(moneyNow.current - before));
  }, [open, atTable]);

  const drag = useRef<{ id: number; x: number; y: number; moved: number } | null>(null);

  if (status === "error") return <>{renderGame(undefined, onBack)}<Reload3dPill onReload={() => { healReset(heal.current); setRestarts(0); setStatus("loading"); setRetry((n) => n + 1); }} /></>;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 80, background: "#14070b", color: INK, overflow: "hidden", touchAction: "none", userSelect: "none" }} data-casino3d>
      <div
        ref={holder}
        style={{ position: "absolute", inset: 0 }}
        onPointerDown={(e) => { drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; (e.target as Element).setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          if (holder.current?.dataset.pinching) { d.moved += 99; d.x = e.clientX; d.y = e.clientY; return; } // two fingers: the zoom (three3d/followCam.ts), not a look-round
          d.moved += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y);
          ctrlRef.current?.orbit(e.clientX - d.x, e.clientY - d.y);
          d.x = e.clientX; d.y = e.clientY;
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (d && d.id === e.pointerId && d.moved < 10) ctrlRef.current?.tap(e.clientX, e.clientY);
        }}
        onPointerCancel={() => { drag.current = null; }}
      />

      <div style={{ position: "absolute", top: 0, left: 0, right: 0, display: "flex", alignItems: "center", gap: 8, padding: "max(12px, env(safe-area-inset-top)) 12px 0", pointerEvents: "none" }}>
        <button onClick={() => { if (doorTimer.current) { clearTimeout(doorTimer.current); doorTimer.current = null; } onBack(); }} aria-label="Back" disabled={atTable} style={{ ...pill, pointerEvents: "auto", cursor: "pointer", gap: 4, paddingLeft: 10, opacity: atTable ? 0 : 1 }}>
          <span style={{ fontSize: 20, lineHeight: 1, marginTop: -2 }}>&#8249;</span>{backLabel}
        </button>
        <div style={{ flex: 1 }} />
        <div style={{ ...pill, gap: 6 }} aria-label="Money">
          <span aria-hidden style={{ fontSize: 15 }}>{MONEY_SIGN}</span><b style={{ color: GOLD }}>{formatMoney(liveBank ?? career.money)}</b>
        </div>
      </div>

      {!open && <ClockPill career={career} abs={live.abs} held={live.abs >= leaveAt(career)} onMatch={onMatch} title="Casino" />}

      {status === "loading" && (
        <div style={{ position: "absolute", inset: 0, background: "#14070b" /* opaque: the first frames (still building) are drawn under it, not seen (three3d/perf.ts awaitSmoothFrame) */ }} />
      )}
      {/* the loading screen: keepie-uppies in the casino (components/star/loading) */}
      <LoadingCurtain section="casino" loading={status === "loading"} />

      {status === "ready" && !open && ctrlRef.current?.setView && <ViewToggle3D onChange={(m) => ctrlRef.current?.setView?.(m)} />}
      {status === "ready" && !open && <Stick onMove={(x, y) => ctrlRef.current?.setStick(x, y)} />}

      {status === "ready" && !open && near && (
        <div
          style={{
            position: "absolute", right: 12, bottom: "max(24px, calc(env(safe-area-inset-bottom) + 16px))", maxWidth: "min(62vw, 300px)",
            background: "rgba(20,8,12,0.88)", border: "1px solid rgba(250,204,21,0.3)", borderRadius: 18, padding: 12,
            backdropFilter: "blur(8px)", boxShadow: "0 16px 36px -14px rgba(0,0,0,.85)", display: "flex", alignItems: "center", gap: 10,
          }}
          data-casino-card={near}
        >
          <span aria-hidden style={{ fontSize: 26 }}>{CASINO_STATIONS[near].icon}</span>
          <button onClick={() => setOpen(near)} style={{ height: 40, padding: "0 16px", borderRadius: 12, border: "none", background: GOLD, color: "#111", fontWeight: 900, fontSize: 15, cursor: "pointer" }}>
            {CASINO_STATIONS[near].label} &#8250;
          </button>
        </div>
      )}

      {/* a game at its table, in the room */}
      {atTable && ctrlRef.current && isInRoomGame(open) && (
        <Casino3DTable
          key={open}
          game={open}
          ctrl={ctrlRef.current}
          career={career}
          bankStart={career.money}
          onBank={setLiveBank}
          onLeave={(bank) => { onBank!(bank); setOpen(null); }}
          onStable={open === "horses" ? (bank) => { onBank!(bank); setLiveBank(null); setFlat(true); } : undefined}
        />
      )}

      {/* the station's game, over the room (the flat screen) */}
      {open && !atTable && (
        <div style={{ position: "fixed", inset: 0, zIndex: 95, overflowY: "auto", touchAction: "auto", userSelect: "auto", background: "#05080f" }} data-casino-game={open}>
          {renderGame(open, () => setOpen(null))}
        </div>
      )}

      <div style={{ position: "absolute", inset: 0, background: "#120e0b", opacity: leaving ? 1 : 0, transition: "opacity 0.35s ease", pointerEvents: "none" }} />
    </div>
  );
}
