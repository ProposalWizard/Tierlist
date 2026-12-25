"use client";
/**
 * Settings → Updates → "Leo's 26 Oct update" (admins only; the 24 Oct update plus the 25-26 Oct fixes and weather). One switch for
 * the whole update, then one per part (lib/star/leoUpdate.ts). Off = the game
 * as players have it. Parts made live (LEO_LIVE) are not listed. Per device.
 */
import { useEffect, useState } from "react";
import { LEO_FEATURES, LEO_LIVE, GOAL_VIDEO_LOOKS, goalVideoLookChoice, keeperLookChoice, leoUpdateOn, setGoalVideoLookChoice, setKeeperLookChoice, setLeoFeature, setLeoUpdate, type LeoFeature } from "@/lib/star/leoUpdate";
import { KEEPER_LOOKS } from "@/lib/star/keeperShow";
import LiveChancesSettings from "./LiveChancesSettings";
import { SetCard, SetHead, SetNote, SetToggle } from "./settingsKit";

const TEST_PAGES: [string, string][] = [
  ["/star-real-goals-dev", "Real Goals (paths, bangers, daily goal)"],
  ["/star-shootout-dev", "Shootout keeper that reads you"],
  ["/star-live-chances-dev", "Live chances"],
  ["/star-weather-dev", "Weather and pitch"],
  ["/star-season-reel-dev", "Season video"],
  ["/star-awards-night-dev", "Awards night"],
  ["/star-goals-gallery-dev", "Goals list"],
];

/** Live parts are decided: they are in the game for everyone, with no switch here. */
const PARTS = LEO_FEATURES.filter((f) => !LEO_LIVE.includes(f.id));

export default function LeoUpdateCard({ glow }: { glow: string }) {
  const [, bump] = useState(0);
  useEffect(() => {
    const r = () => bump((n) => n + 1);
    window.addEventListener("kib-leo-update", r);
    return () => window.removeEventListener("kib-leo-update", r);
  }, []);
  const on = leoUpdateOn();
  const partOn = (f: LeoFeature) => leoUpdateOn(f);
  return (
    <SetCard tone={glow} data-leo-update>
      <SetHead>Leo&apos;s 26 Oct update</SetHead>
      <SetNote>Admins only, this phone only. These parts are not live yet. Off = the game as every player has it. Turn it on to try them all; each part has its own switch.</SetNote>
      <div className="mt-2">
        <SetToggle label={on ? "On: the update is in your game" : "Off: the game as players have it"} on={on} onClick={() => setLeoUpdate(!on)} last={!on} />
        {on && PARTS.map((f, i) => (
          <div key={f.id} data-leo-feature={f.id}>
            <SetToggle label={f.label} on={partOn(f.id)} onClick={() => setLeoFeature(f.id, !partOn(f.id))} last={i === PARTS.length - 1} />
            <p className="-mt-1 mb-1 pl-1 text-[10.5px] font-semibold leading-snug text-white/70">{f.line}</p>
            {f.id === "keeperCatch" && partOn("keeperCatch") && (
              <div className="mb-2 flex flex-wrap gap-1.5 pl-1" data-keeper-look>
                {KEEPER_LOOKS.map((l) => (
                  <button key={l.id} type="button" onClick={() => setKeeperLookChoice(l.id)} title={l.line}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${keeperLookChoice() === l.id ? "bg-white text-black" : "bg-white/10 text-white"}`}>{l.label}</button>
                ))}
              </div>
            )}
            {f.id === "videos2d" && partOn("videos2d") && (
              <div className="mb-2 flex flex-wrap gap-1.5 pl-1" data-goal-video-look>
                {GOAL_VIDEO_LOOKS.map((l) => (
                  <button key={l.id} type="button" onClick={() => setGoalVideoLookChoice(l.id)} title={l.line} data-goal-video-look-pick={l.id}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${goalVideoLookChoice() === l.id ? "bg-white text-black" : "bg-white/10 text-white"}`}>{l.label}</button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-3"><LiveChancesSettings /></div>
      <SetNote dim className="mt-2 text-[11px]">Test pages (no switch needed; they never touch your career):</SetNote>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {TEST_PAGES.map(([href, label]) => (
          <a key={href} href={href} className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white">{label} →</a>
        ))}
      </div>
    </SetCard>
  );
}
