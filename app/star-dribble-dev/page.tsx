"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import FirstPersonDribble from "@/components/star/FirstPersonDribble";
import FirstPersonRoam from "@/components/star/FirstPersonRoam";
import PageGuide from "@/components/admin/PageGuide";
import TakeOnTest from "./TakeOnTest";
import { offlineDevPlayEnabled } from "@/lib/star/devMode";

/**
 * RUNNING WITH THE BALL (30 Dec 2026, RUL-3D-033) is the first tab: the new dribble, in the match's own chances (TakeOnTest.tsx).
 * It is only here until Harry has played it. The other two tabs are the older tries, kept to compare.
 *
 * Standalone sandbox for the two first-person dribbling modes — admin-only,
 * not linked in nav, matching the `/star-match-dev` / `/star-scenario-dev`
 * pattern. Neither mode is wired into a real career or touches
 * `lib/star/dribble.ts` beyond READING it unmodified (the open-run mode).
 *
 * The sliders exist specifically because there was no way to visually
 * verify either mode this session (no Supabase credentials, no live
 * browser) — feel (horizon height, telegraph/swipe readability, flick
 * threshold, bob intensity) has to be tuned live once this reaches the
 * real app.
 */
export default function StarDribbleDevPage() {
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");

  useEffect(() => {
    if (offlineDevPlayEnabled()) { setState("ok"); return; } // a developer's own machine, never the live site
    if (process.env.NEXT_PUBLIC_KIB_TEST_BUILD === "1") { setState("ok"); return; } // a Vercel test link: already private (DevGate.tsx, Harry 3 Dec 2026)
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { setState("denied"); return; }
      try {
        const res = await fetch("/api/profile/admin-check");
        const d = res.ok ? await res.json() : { isAdmin: false };
        setState(d.isAdmin || d.isTester ? "ok" : "denied");
      } catch {
        setState("denied");
      }
    });
  }, []);

  const [mode, setMode] = useState<"take" | "duel" | "roam">("take");

  const [pace, setPace] = useState(60);
  const [oppStrength, setOppStrength] = useState(55);
  const [count, setCount] = useState(3);
  const [assist, setAssist] = useState(false);
  const [useFixedSeed, setUseFixedSeed] = useState(false);
  const [seed, setSeed] = useState(1);

  // Chase-cam tuning (duel mode only) — see FirstPersonDribble.tsx's own
  // header on why the camera moved off eyes-level, and its DEFAULT_CHASE_*
  // constants for what these default to.
  const [chaseEye, setChaseEye] = useState(3.2);
  const [chasePitchDeg, setChasePitchDeg] = useState(15);
  const [chaseOffset, setChaseOffset] = useState(4.5);

  // Dribble-feel tuning — see FirstPersonDribble.tsx's own header (the
  // camera-lag + ball-touch-spring rework) and its DEFAULT_CAMERA_FOLLOW_RATE/
  // DEFAULT_BALL_TOUCH_REACH constants for what these default to.
  const [cameraFollowRate, setCameraFollowRate] = useState(5.5);
  const [ballTouchReach, setBallTouchReach] = useState(0.9);

  if (state === "loading") {
    return <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center text-sm">Loading…</div>;
  }
  if (state === "denied") {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center text-center px-4">
        <div>
          <div className="text-lg font-black mb-1">Admin only</div>
          <div className="text-sm text-gray-400">This is a development sandbox.</div>
        </div>
      </div>
    );
  }

  if (mode === "take") {
    return (
      <div className="min-h-screen bg-gray-950 text-white">
        <TakeOnTest onOlder={() => setMode("duel")} />
        <PageGuide page="/star-dribble-dev" />
      </div>
    );
  }

  // Remounts the active mode's component whenever a slider changes, so a
  // fresh run always reflects the current settings.
  const runKey = `${mode}-${pace}-${oppStrength}-${count}-${assist}-${useFixedSeed ? seed : "random"}-${chaseEye}-${chasePitchDeg}-${chaseOffset}-${cameraFollowRate}-${ballTouchReach}`;

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="mx-auto max-w-5xl px-3 py-4 flex flex-col lg:flex-row gap-6">
        {/* The run fills the column's width: centring it let it shrink to
            its content, a 177 px pitch on a 390 px phone. */}
        <div className="flex-1 flex flex-col items-center gap-3 [&>*:last-child]:w-full">
          <div className="flex rounded-lg bg-white/10 p-1">
            <button onClick={() => setMode("take")} className="min-h-[40px] px-4 py-1.5 rounded-md text-sm font-bold text-white/70">Take him on</button>
            <button
              onClick={() => setMode("duel")}
              className={`min-h-[40px] px-4 py-1.5 rounded-md text-sm font-bold ${mode === "duel" ? "bg-emerald-500 text-emerald-950" : "text-white/70"}`}
            >
              One-on-one duels
            </button>
            <button
              onClick={() => setMode("roam")}
              className={`min-h-[40px] px-4 py-1.5 rounded-md text-sm font-bold ${mode === "roam" ? "bg-sky-500 text-sky-950" : "text-white/70"}`}
            >
              Open run (classic dribble)
            </button>
          </div>

          {mode === "duel" ? (
            <FirstPersonDribble
              key={runKey}
              pace={pace}
              oppStrength={oppStrength}
              rounds={count}
              assist={assist}
              seed={useFixedSeed ? seed : undefined}
              chaseEye={chaseEye}
              chasePitchDeg={chasePitchDeg}
              chaseOffset={chaseOffset}
              cameraFollowRate={cameraFollowRate}
              ballTouchReach={ballTouchReach}
              // The chase dials above tune the old camera, so this page keeps it.
              camera="today"
            />
          ) : (
            <FirstPersonRoam
              key={runKey}
              pace={pace}
              oppStrength={oppStrength}
              chasers={count}
              seed={useFixedSeed ? seed : undefined}
            />
          )}
        </div>

        <div className="w-full lg:w-72 shrink-0 space-y-4">
          <div className="text-lg font-black">Tuning</div>
          <p className="text-xs text-white/50">
            Changing any of these starts a fresh run.
          </p>

          <Slider label="Pace" value={pace} onChange={setPace} />
          <Slider label="Opponent strength" value={oppStrength} onChange={setOppStrength} />

          <div>
            <div className="text-xs font-bold text-white/70 mb-1">
              {mode === "duel" ? "Waves (1-4 men each)" : "Chasers"}
            </div>
            <div className="flex gap-2">
              {[1, 2, 3, 4].map(n => (
                <button
                  key={n}
                  onClick={() => setCount(n)}
                  className={`min-h-[40px] flex-1 rounded-lg py-1.5 text-sm font-bold ${
                    count === n ? "bg-emerald-500 text-emerald-950" : "bg-white/10 text-white/70"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {mode === "duel" && (
            <>
              <label className="flex items-center justify-between text-xs font-bold text-white/70">
                Open-side assist glow (shows the answer — off by default now)
                <input type="checkbox" checked={assist} onChange={e => setAssist(e.target.checked)} />
              </label>

              <div className="pt-2 border-t border-white/10 space-y-3">
                <div className="text-[10px] font-black uppercase tracking-widest text-white/40">Chase-cam</div>
                <Slider label="Height (m)" value={chaseEye} onChange={setChaseEye} min={2} max={10} step={0.25} />
                <Slider label="Tilt down (°)" value={chasePitchDeg} onChange={setChasePitchDeg} min={0} max={60} step={1} />
                <Slider label="Distance behind (m)" value={chaseOffset} onChange={setChaseOffset} min={1} max={12} step={0.25} />
              </div>

              <div className="pt-2 border-t border-white/10 space-y-3">
                <div className="text-[10px] font-black uppercase tracking-widest text-white/40">Dribble feel</div>
                <Slider label="Camera follow speed" value={cameraFollowRate} onChange={setCameraFollowRate} min={1} max={15} step={0.5} />
                <Slider label="Ball touch reach (m)" value={ballTouchReach} onChange={setBallTouchReach} min={0.2} max={2} step={0.1} />
              </div>
            </>
          )}

          <label className="flex items-center justify-between text-xs font-bold text-white/70">
            Fixed seed (replay the same run)
            <input type="checkbox" checked={useFixedSeed} onChange={e => setUseFixedSeed(e.target.checked)} />
          </label>
          {useFixedSeed && (
            <input
              type="number"
              value={seed}
              onChange={e => setSeed(Number(e.target.value) || 1)}
              className="w-full rounded-lg bg-white/10 px-2 py-1 text-sm"
            />
          )}
        </div>
      </div>
      <PageGuide page="/star-dribble-dev" />
    </div>
  );
}

function Slider({
  label, value, onChange, min = 0, max = 100, step = 1,
}: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs font-bold text-white/70 mb-1">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full"
      />
    </div>
  );
}
