"use client";

/**
 * A goal of the story that matters, celebrated close up (lib/star/storyMode/match/party.ts). Built behind the cut
 * before the kick and held, unseen and undrawn; if he does not score it is thrown away; if it is not ready, or the
 * phone cannot, the match plays its own. A tap ends it.
 */
import { useEffect, useRef } from "react";
import type { Director } from "@/lib/star/cutscene/director";
import { cutsceneSoundFor } from "@/lib/star/cutscene/sounds";
import { partyFor } from "@/lib/star/storyMode/match/party";
import { sfxOn, sfxUrl } from "@/lib/star/sfx";

export interface PartyProps { matchId: string; momentId: string; as: "you" | "marv" | "ellis"; yours: number; play: boolean; /** The test page: stood still, to be stepped through (window.__smParty). */ still?: boolean; onReady: () => void; onFail?: () => void; onDone: () => void }

/** Between the goal by the road and the camera, and all round it (metres of the scene's Rec). */
const clearOfHim = (way: [number, number][]): [number, number] | null => (way.some(([x, z]) => x > -17.5 && x < 7 && z > -13 && z < 1) ? null : [0, 0]);

export default function Party({ matchId, momentId, as, yours, play, still, onReady, onFail, onDone }: PartyProps) {
  const el = useRef<HTMLDivElement>(null), dir = useRef<Director | null>(null), on = useRef(play), cb = useRef({ onReady, onFail, onDone }), heard = useRef(new Set<HTMLAudioElement>());
  cb.current = { onReady, onFail, onDone }; on.current = play;
  useEffect(() => {
    let dead = false;
    const go = window.setTimeout(async () => {
      const p = partyFor(matchId, momentId, as, yours);
      if (!p || !el.current) return;
      try {
        const { createDirector } = await import("@/lib/star/cutscene/director");
        if (dead) return;
        const t0 = performance.now();
        const d = await createDirector(el.current, p.script, {
          // its own canvas: every 3D place shares one, and the match is using it (three3d/perf.ts)
          ownRenderer: true, career: p.career, wallClock: true, holdAt: 0, light: "soft" as const, ...(p.soft ? { camera: "old" as const } : {}),
          onSound: (cue, vol) => {
            const name = cutsceneSoundFor(cue);
            // (nobody sings at the Rec: the ground's own noise is there already)
            if (!name || !on.current || !sfxOn() || (p.soft && cue.startsWith("crowd")) || (p.soft && cue.startsWith("fans"))) return;
            try { const a = new Audio(sfxUrl(name)); a.volume = Math.min(1, Math.max(0, vol)); heard.current.add(a); a.onended = () => heard.current.delete(a); void a.play().catch(() => {}); } catch { /* no sound */ }
          },
          onEnd: () => { if (!dead && on.current) cb.current.onDone(); },
        });
        if (dead) { d.dispose(); return; }
        // the men who are always running about at the Rec keep out of his way, and so does the dog
        if (p.soft) (await import("@/lib/star/cutscene/storySetsOut")).outsideControls()?.call("room", { move: clearOfHim });
        if (dead) { d.dispose(); return; }
        dir.current = d; d.frameSeek(0);
        if (p.light) el.current.dataset.light = p.light;
        if (still) (window as unknown as { __smParty?: Director }).__smParty = d;
        el.current.dataset.built = String(Math.round(performance.now() - t0));
        cb.current.onReady();
      } catch (e) { console.warn("[story] no close-up for this goal:", (e as Error)?.message ?? e); if (!dead) cb.current.onFail?.(); }
    }, 0);
    const sounds = heard.current;
    return () => { dead = true; window.clearTimeout(go); dir.current?.dispose(); dir.current = null; sounds.forEach((a) => a.pause()); sounds.clear(); };
  }, [matchId, momentId, as, yours, still]);
  useEffect(() => { if (play && !still) dir.current?.play(); }, [play, still]);
  return (
    <div className="sm-party" data-sm-party={play ? "on" : "held"} onClick={play ? () => cb.current.onDone() : undefined}>
      <div ref={el} />
      {play ? <span>Tap to carry on</span> : null}
    </div>
  );
}
