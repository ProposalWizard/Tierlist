"use client";

/**
 * SECRET FREE ROAM — the test page for the video "Football, But I Secretly
 * Control The Game With My Voice" (docs/marketing/videos/v82-skydive-in-claude;
 * Harry said yes 25 Dec 2026).
 *
 * This is the MATE'S screen. It opens on a set-up panel; Start turns it into
 * the 3D Free Roam game with nothing else on it, and nothing that says it can
 * change. Harry's screen is ./remote. The changes: lib/star/play3d/tricks.ts.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Btn, Note, Panel, PanelGrid } from "@/components/admin/broadcast/BroadcastPage";
import Play3D from "@/components/star/Play3D";
import { wireFor } from "@/lib/gaffers/net/wire";
import type { Wire } from "@/lib/gaffers/net/room";
import { cleanCode, newCode, readSet, type OnMsg } from "@/lib/secretGame";
import { makeInitialCareer } from "@/lib/star/careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "@/lib/star/clubs";
import { CX } from "@/lib/star/play3d/constants";
import { drillById, type DrillDef } from "@/lib/star/play3d/drills";
import { makeFreeRoam, type FreeRoamState } from "@/lib/star/play3d/freeRoam";
import type { Play3DRig } from "@/lib/star/play3d/scene";
import { NORMAL } from "@/lib/star/play3d/tricks";
import type { World } from "@/lib/star/play3d/world";
import { generateSquad } from "@/lib/star/squadData";
import type { CareerState, StarPlayer } from "@/lib/star/types";
import "./free-roam.css";

const CODE_KEY = "kib-secret-code";

export default function FreeRoamDevPage() {
  const [code, setCode] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    let c = cleanCode(new URLSearchParams(location.search).get("room"));
    if (c) setPlaying(true);
    try { c ??= cleanCode(localStorage.getItem(CODE_KEY)); } catch { /* private window */ }
    c ??= newCode();
    try { localStorage.setItem(CODE_KEY, c); } catch { /* private window */ }
    setCode(c);
  }, []);

  if (playing && code) return <Game code={code} />;
  return (
    <>
      <BroadcastPage title="Secret Free Roam" sub="Your mate plays. You change the game with your voice." width={900}>
        <PanelGrid>
          <Panel title="1. Your phone" note="Keep it out of sight">
            <Note>On your phone, open this page and type the code:</Note>
            <div className="fr-url">knowitball.co.uk/star-free-roam-dev/remote</div>
            <div className="fr-code" data-code>{code ?? "······"}</div>
          </Panel>
          <Panel title="2. This screen" note="For your mate">
            <Note>Start opens a normal game of Free Roam, full screen. Nothing on it says it can change.</Note>
            <div><Btn main disabled={!code} onClick={() => {
              const q = new URLSearchParams(location.search); q.set("room", code!);
              history.replaceState(null, "", `?${q}`);
              setPlaying(true);
              void document.documentElement.requestFullscreen?.().catch(() => {});
            }}>Start the game</Btn></div>
          </Panel>
        </PanelGrid>
      </BroadcastPage>
      <PageGuide page="/star-free-roam-dev" />
    </>
  );
}

/** One camera for the whole video: behind him, over his head, always on the goal and close enough to see it change size. */
const behindHim: Play3DRig = (w) => {
  const you = w.you()!, x = you.x - CX, z = Math.max(3, you.y), d = Math.hypot(x, z), ux = x / d, uz = z / d, tall = innerWidth < innerHeight;
  const back = tall ? 7.5 : 8.5;
  return { pos: [x + ux * back, tall ? 3.9 : 3.7, z + uz * back], look: tall ? [x * 0.45, 0.7, z * 0.45] : [x * 0.6, 0.5, z * 0.6], heading: Math.atan2(-uz, -ux), fov: tall ? 50 : 34 };
};

function Game({ code }: { code: string }) {
  const career = useMemo<CareerState>(() => {
    const player = { firstName: "You", lastName: "You", age: 24, skinTone: "medium", club: "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as unknown as StarPlayer;
    const c = makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier");
    c.squad = generateSquad(7);
    c.skills = { ...c.skills, pace: 75, power: 75, technique: 75 };
    return c;
  }, []);
  const [seed] = useState(() => Date.now() % 1e9);
  const [bare, setBare] = useState(false);
  const game = useRef<{ world: World; state: FreeRoamState } | null>(null);
  const drill = useMemo<DrillDef>(() => {
    const real = drillById("free-roam")!;
    return {
      ...real,
      start(ctx) {
        // one game, however often React asks: a second one would take the changes and never be seen
        const g = (game.current ??= makeFreeRoam({ seed: ctx.seed, you: ctx.you, mates: ctx.mates.slice(0, 2), endless: true, from: 19 }));
        // from the first frame, so the goal is built to change size
        if (!g.world.tricks) g.world.setTricks(NORMAL);
        const s = real.start!(ctx);
        return {
          ...s, world: g.world, rig: behindHim, views: { allowed: ["shoulder"], default: "shoulder" }, done: () => false,
          hints: { touch: "Left thumb: move. Tap: pass. Swipe: shoot.", pc: "WASD: move. Shift: sprint. Click: pass. Hold and let go: shoot." },
          hud: () => ({ big: `${g.state.goals}`, small: g.state.goals === 1 ? "goal" : "goals", flash: g.state.last }),
        };
      },
    };
  }, []);

  useEffect(() => {
    const wire: Wire = wireFor(code, "secret");
    let now = 0;
    const say = () => { const s = game.current?.state; wire.send({ t: "on", id: now, goals: s?.goals ?? 0, shots: s?.shots ?? 0 } satisfies OnMsg); };
    wire.onMessage = (x) => {
      const m = readSet(x);
      if (!m || !game.current) return;
      game.current.world.setTricks(m.tricks);
      setBare(m.bare);
      now = m.id;
      // two frames on: it has been drawn
      requestAnimationFrame(() => requestAnimationFrame(say));
    };
    wire.onState = (s) => { if (s === "on") say(); };
    const beat = setInterval(say, 2000);
    let lock: WakeLockSentinel | null = null;
    const awake = () => { if (document.visibilityState === "visible") { wire.wake(); void navigator.wakeLock?.request("screen").then((l) => { lock = l; }).catch(() => {}); } };
    awake(); document.addEventListener("visibilitychange", awake);
    return () => { clearInterval(beat); document.removeEventListener("visibilitychange", awake); void lock?.release().catch(() => {}); wire.close(); };
  }, [code]);

  const nothing = useCallback(() => {}, []);
  return (
    <div className="fr-game" data-secret-game data-bare={bare || undefined}>
      <Play3D career={career} drill={drill} seed={seed} onExit={nothing} onFinish={nothing} />
    </div>
  );
}
