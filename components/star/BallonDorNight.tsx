"use client";

/**
 * THE BALLON D'OR NIGHT — the ceremony (STAR_ROADMAP.md #7: "A real
 * ceremony: your player walks up, a famous player hosts and calls the winner
 * up, the final three on podiums. Today it is text that pops up.").
 *
 *   New (Settings → Look → "Ballon d'Or night", the default): the stage —
 *     the host at his lectern, the final three walk up onto podiums (one by
 *     one as he calls each name when you are one of them; together, shorter,
 *     when you are not), "And the winner is…", a pause, the name, the golden
 *     ball over him, gold light and confetti, then your place. 3D when the
 *     phone can (lib/star/ballonDor3d.ts), a drawn stage with the same beats
 *     when it can't. Skip any time. Then the result page (BallonDor.tsx's
 *     last page: your season, the top ten, Continue).
 *   Old: components/star/BallonDor.tsx exactly as it was.
 *
 * Timing for both: lib/star/ballonDorNight.ts. The host is nobody real.
 */
import { BallNightStill } from "./StageStill";
import { useEffect, useMemo, useRef, useState } from "react";
import { setMusicScene, clearMusicScene, preloadMusic } from "@/lib/star/gameMusic";
import type { CareerState } from "@/lib/star/types";
import { computeBallonDorShortlist, type BallonDorResult } from "@/lib/star/ballonDor";
import { nightPlan, beatAt, callingAt, placeWord, type NightPlan } from "@/lib/star/ballonDorNight";
import { useBallonDorNightLook } from "@/lib/star/ballonDorNightLook";
import type { NightSceneHandle } from "@/lib/star/ballonDor3d";
import { kitsOf, type Kit } from "@/lib/star/kits";
import { shortClub } from "@/lib/star/media/grammar";
import { playCrowdSwell } from "@/lib/star/matchSound";
import BallonDor, { type AfterBallonDor } from "./BallonDor";
import ClubBadge, { drawnBadgeUrl } from "./ClubBadge";
import { getClubLogoMap, lookupClubLogo } from "@/lib/star/clubLogos";
import { useBadgeLook } from "@/lib/star/badgeLook";
import { useBadgeOverrides } from "@/lib/star/badgeOverrides";
import TrophyImage from "./TrophyImage";
import { signing3dBlocker } from "./SigningScene3D";
import { useYouLook } from "./Farewell";
import { nightSuitOf } from "@/lib/star/wearables";
import { Burst, KitStyles } from "./ui";
import LoadingCurtain from "./loading/LoadingCurtain";
import FacePic from "./FacePic";

const GOLD = "#fbbf24";
/** The longest the 3D may take to load before the drawn stage takes over. */
const LOAD_LIMIT_MS = 20000;

/** The Ballon d'Or night: the New ceremony then the result page, or the Old screen. */
export default function BallonDorNight({ career, onContinue, next }: { career: CareerState; onContinue: (userWon: boolean) => void; next?: AfterBallonDor }) {
  const look = useBallonDorNightLook();
  const result = useMemo(() => computeBallonDorShortlist(career), [career]);
  const [stage, setStage] = useState<"ceremony" | "result">("ceremony");
  // Game music: the main tune, small, while the names are read; huge if it is you (lib/star/gameMusic.ts).
  const youWon = result.playerNominated && result.playerRank === 1;
  const ceremonyShown = look !== "old" && stage === "ceremony" && result.entries.length >= 3;
  useEffect(() => {
    setMusicScene("bdor", { kind: "ballon-dor", won: ceremonyShown ? null : youWon }, 10);
  }, [ceremonyShown, youWon]);
  useEffect(() => { if (youWon) preloadMusic(["24-golden-ball"]); return () => clearMusicScene("bdor"); }, [youWon]);
  if (look === "old") return <BallonDor career={career} next={next} onContinue={onContinue} />;
  // Fewer than three on the list: no podiums to fill, straight to the result.
  if (stage === "result" || result.entries.length < 3) return <BallonDor career={career} next={next} onContinue={onContinue} startAt="result" result={result} />;
  return <BallonDorCeremony career={career} result={result} onDone={() => setStage("result")} />;
}

/**
 * The ceremony on its own (the test page shows it with made-up results).
 * `drawn` forces the drawn stage whatever the phone can do.
 */
export function BallonDorCeremony({ career, result, onDone, drawn = false }: {
  career: CareerState; result: BallonDorResult; onDone: () => void; drawn?: boolean;
}) {
  const yourRank = result.playerNominated ? result.playerRank : 0;
  const plan = useMemo(
    () => nightPlan(result.entries, yourRank, (career.player.startYear ?? 0) * 31 + career.season),
    [result, yourRank, career.player.startYear, career.season],
  );
  const [mode, setMode] = useState<"3d" | "drawn">(() => (drawn || (typeof window !== "undefined" && signing3dBlocker()) ? "drawn" : "3d"));
  // The night's clock: starts when the stage is ready (the drawn one at once).
  const startRef = useRef<number | null>(null);
  const frozenRef = useRef<number | null>(null);
  const clock = useRef(() => (frozenRef.current ?? (startRef.current === null ? 0 : (performance.now() - startRef.current) / 1000))).current;
  const [t, setT] = useState(0);
  const [ready, setReady] = useState(mode === "drawn");
  useEffect(() => { if (mode === "drawn") setReady(true); }, [mode]);
  useEffect(() => {
    if (!ready) return;
    if (startRef.current === null) startRef.current = performance.now();
    const id = window.setInterval(() => setT(clock()), 100);
    return () => window.clearInterval(id);
  }, [ready, clock]);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const finished = useRef(false);
  const finish = () => { if (!finished.current) { finished.current = true; doneRef.current(); } };
  // On to the result page a moment after the end.
  useEffect(() => {
    if (frozenRef.current === null && t >= plan.end + 1.5) finish();
  }, [t, plan.end]);
  // The room: a swell as the winner is named.
  const revealed = t >= plan.revealAt;
  useEffect(() => { if (revealed && frozenRef.current === null) playCrowdSwell("cheer"); }, [revealed]);
  useEffect(() => {
    if (revealed) setMusicScene("bdor", { kind: "ballon-dor", won: result.playerNominated && result.playerRank === 1 }, 10);
  }, [revealed, result]);

  // Stills for checking: window.__bdorNight.seek(t) holds the night at t.
  const handleRef = useRef<NightSceneHandle | null>(null);
  useEffect(() => {
    const w = window as unknown as { __bdorNight?: { seek(t: number): void; plan: NightPlan; mode: string } };
    w.__bdorNight = {
      plan, mode,
      seek(at: number) { frozenRef.current = at; setT(at); handleRef.current?.debugSeek(at); },
    };
    return () => { delete w.__bdorNight; };
  }, [plan, mode]);

  const ownKit = kitsOf(career.player.club, career.clubKits?.[career.player.club]).home;
  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#070912] text-white" data-bdor-night={mode}>
      <KitStyles />
      {mode === "3d"
        ? <Stage3D career={career} plan={plan} kit={ownKit} clock={clock} handleRef={handleRef} onReady={() => setReady(true)} onFail={() => setMode("drawn")} />
        : <BallNightStill career={career} plan={plan} t={t} kitOf={(club, isYou) => (isYou ? ownKit : kitsOf(club, career.clubKits?.[club]).home)} />}
      <Captions career={career} plan={plan} t={t} loading={!ready} />
      {/* the loading screen while the room is built: the gala (components/star/loading) */}
      <LoadingCurtain section="ballon-dor" loading={!ready} ctx={{ gala: { title: "The Golden Ball", name: `${career.player.firstName} ${career.player.lastName}`.trim(), season: career.season } }} />
      {revealed && (
        <div className="pointer-events-none absolute inset-0 z-20">
          <Burst trigger={1} colors={["#fde047", "#fbbf24", "#ffffff", "#f59e0b", "#fef3c7"]} count={44} spread={2.3} className="left-1/2 top-[34%]" />
          <Burst trigger={1} colors={["#fde047", "#fbbf24", "#ffffff"]} count={28} spread={1.5} round className="left-1/2 top-[26%]" />
        </div>
      )}
      <button
        onClick={finish}
        className="kib-press absolute bottom-[calc(18px+env(safe-area-inset-bottom))] right-4 z-30 px-4 py-2.5 text-[13px] font-black uppercase tracking-wide text-gray-950"
        style={{ background: "linear-gradient(180deg, #fde047, #f59e0b)", borderRadius: 2 }}
        data-bdor-skip
      >
        {t >= plan.end ? "Continue ›" : "Skip ›"}
      </button>
    </div>
  );
}

// ── The words over the stage ───────────────────────────────────────────────

function Captions({ career, plan, t, loading }: { career: CareerState; plan: NightPlan; t: number; loading: boolean }) {
  const beat = beatAt(plan, t);
  const winner = plan.finalists[0];
  const calling = callingAt(plan, t);
  const youWon = plan.yourRank === 1;
  const top = (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 px-4 pt-5 text-center" style={{ background: "linear-gradient(180deg, rgba(0,0,0,.6), transparent)" }}>
      <div className="text-[11px] font-black uppercase tracking-[0.3em] text-amber-200">Season {career.season}</div>
      <h1 className="text-[30px] uppercase leading-none text-white" style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,.8))" }}>Golden Ball</h1>
    </div>
  );
  let line: React.ReactNode = null;
  if (loading) {
    line = <Lower small="The doors open">Taking your seats…</Lower>;
  } else if (beat === "host") {
    line = <Lower small="Your host tonight">A legend of the game</Lower>;
  } else if (beat === "walk") {
    line = calling
      ? <Lower small={`From ${shortClub(calling.entry.club)}…`}>{calling.entry.name}!</Lower>
      : <Lower small="Please welcome">The final three</Lower>;
  } else if (beat === "call") {
    line = <Lower small="The host opens the envelope">And the winner is…</Lower>;
  } else if (beat === "pause") {
    line = <div className="kib-bd-dots text-[44px] font-black leading-none text-amber-200">…</div>;
  } else if (beat === "reveal" || beat === "yours" || beat === "done") {
    line = (
      <div className="kib-bd-name text-center" data-bdor-winner>
        <div className="flex items-center justify-center gap-1.5">
          <ClubBadge club={winner.entry.club} size={18} />
          <span className="text-[12px] font-black uppercase tracking-widest text-amber-200">{shortClub(winner.entry.club)}</span>
        </div>
        <div className={`${beat === "yours" ? "text-[30px]" : "text-[42px]"} font-black uppercase leading-none`} style={{ color: GOLD, textShadow: "0 0 22px rgba(251,191,36,.6), 0 2px 4px #000" }}>
          {youWon ? "You!" : winner.entry.name}
        </div>
        <div className="mt-1 text-[13px] font-black uppercase tracking-wide text-white">
          {youWon ? `${winner.entry.name} wins the Golden Ball` : "wins the Golden Ball"}
        </div>
      </div>
    );
  }
  const yours = beat === "yours" || (beat === "done" && plan.yourRank !== 1);
  return (
    <>
      {top}
      <style>{`
        @keyframes kibBdIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
        @keyframes kibBdName { 0% { opacity: 0; transform: scale(.7); letter-spacing: .3em; } 60% { opacity: 1; transform: scale(1.06); } 100% { transform: scale(1); } }
        @keyframes kibBdDots { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
        .kib-bd-in { animation: kibBdIn .45s ease-out both; }
        .kib-bd-name { animation: kibBdName .8s cubic-bezier(.2,.9,.3,1.2) both; }
        .kib-bd-dots { animation: kibBdDots .9s ease-in-out infinite; }
        .kib-bd-arm { animation: kibBdArm .5s ease-in-out infinite alternate; }
        @keyframes kibBdArm { from { margin-top: 0; } to { margin-top: -4px; } }
        .kib-bd-guest { animation: kibBdGuest 2.6s ease-in-out infinite alternate; }
        .kib-bd-cheer .kib-bd-guest { animation: kibBdCheer .32s ease-in-out infinite alternate; }
        @keyframes kibBdGuest { from { transform: translateY(0) rotate(-2deg); } to { transform: translateY(-1px) rotate(2deg); } }
        @keyframes kibBdCheer { from { transform: translateY(0); } to { transform: translateY(-5px); } }
        @media (prefers-reduced-motion: reduce) { .kib-bd-in, .kib-bd-name, .kib-bd-dots, .kib-bd-arm, .kib-bd-guest { animation: none !important; } }
      `}</style>
      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-10 flex flex-col items-center gap-3 px-4">
        <div key={`${beat}-${calling?.rank ?? 0}`} className="kib-bd-in">{line}</div>
        {yours && (
          <div className="kib-bd-in px-3 py-1.5 text-[15px] font-black uppercase tracking-wide" style={{ background: "rgba(0,0,0,.65)", borderRadius: 2, boxShadow: "inset 0 0 0 1px rgba(251,191,36,.5)" }} data-bdor-yours>
            {plan.yourRank > 0 ? <>You finished <span style={{ color: GOLD }}>{placeWord(plan.yourRank)}</span></> : "You were not on the list this year"}
          </div>
        )}
      </div>
    </>
  );
}

function Lower({ small, children }: { small: string; children: React.ReactNode }) {
  return (
    <div className="text-center">
      <div className="text-[12px] font-black uppercase tracking-[0.2em] text-amber-200" style={{ textShadow: "0 1px 3px #000" }}>{small}</div>
      <div className="text-[30px] font-black uppercase leading-none text-white" style={{ textShadow: "0 2px 8px rgba(0,0,0,.9)" }}>{children}</div>
    </div>
  );
}

// ── The 3D stage ───────────────────────────────────────────────────────────

function Stage3D({ career, plan, kit, clock, handleRef, onReady, onFail }: {
  career: CareerState; plan: NightPlan; kit: Kit; clock: () => number;
  handleRef: React.MutableRefObject<NightSceneHandle | null>; onReady: () => void; onFail: () => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const you = useYouLook(career, kit);
  const badgeLook = useBadgeLook();
  const badgeOverrides = useBadgeOverrides();
  const cb = useRef({ onReady, onFail });
  cb.current = { onReady, onFail };
  useEffect(() => {
    const el = wrap.current;
    if (!el || !you) return;
    let disposed = false;
    let handle: NightSceneHandle | null = null;
    const limit = window.setTimeout(() => { if (!handle && !disposed) { console.warn("[ballon d'or night] 3D took too long; drawn instead"); cb.current.onFail(); } }, LOAD_LIMIT_MS);
    (async () => {
      try {
        const { createNightScene } = await import("@/lib/star/ballonDor3d");
        const kits: Record<number, { shirt: string; trim: string }> = {};
        for (const f of plan.finalists) {
          const k = f.entry.isPlayer ? kit : kitsOf(f.entry.club, career.clubKits?.[f.entry.club]).home;
          kits[f.rank] = { shirt: k.shirt, trim: k.trim };
        }
        // The crest on each shirt: the same picture ClubBadge shows (New: the
        // drawn badge; Old: the real crest when there is one, else drawn).
        let logos: Map<string, string> | null = null;
        if (badgeLook !== "new") {
          logos = await Promise.race([
            getClubLogoMap().catch(() => null),
            new Promise<null>((r) => window.setTimeout(() => r(null), 2500)),
          ]);
        }
        const crests: Record<number, string> = {};
        for (const f of plan.finalists) {
          const club = f.entry.isPlayer ? career.player.club : f.entry.club;
          if (!club) continue;
          crests[f.rank] = (logos && lookupClubLogo(logos, club)) || drawnBadgeUrl(club, badgeOverrides[club]);
        }
        const h = await createNightScene(el, { plan, you: { ...you, suit: nightSuitOf(career) ?? undefined }, kits, crests, seed: (career.player.startYear ?? 0) * 31 + career.season, clock });
        if (disposed) { h.dispose(); return; }
        handle = h;
        handleRef.current = h;
        window.clearTimeout(limit);
        (window as unknown as { __bdorNight3dReady?: boolean }).__bdorNight3dReady = true;
        cb.current.onReady();
      } catch (e) {
        console.warn("[ballon d'or night] 3D failed; drawn instead:", e);
        if (!disposed) cb.current.onFail();
      }
    })();
    return () => {
      disposed = true;
      window.clearTimeout(limit);
      handle?.dispose();
      handleRef.current = null;
      (window as unknown as { __bdorNight3dReady?: boolean }).__bdorNight3dReady = false;
    };
    // built once, when your look is known
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [you]);
  return <div ref={wrap} className="absolute inset-0" />;
}
