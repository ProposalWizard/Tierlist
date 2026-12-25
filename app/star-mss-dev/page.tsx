"use client";

/**
 * MSS TEST AREA (Mikey, 3 Dec 2026).
 *
 * Mini Soccer Star's look, tried one piece at a time on the real match: a
 * swerve trail behind a shot, and a goal moment (glowing posts, a word on the
 * net, confetti). The real match (EnginePlay, the one engine) plays in the 3D
 * view; every effect is a switch below, off in the game. The 3D view only
 * draws what the 2D match hands over (lib/star/style3d/mss/). Nothing is saved.
 *
 * This page puts "Match view 3D" on while it is open and puts the phone's own
 * choice back when you leave.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import EnginePlay from "@/components/star/EnginePlay";
import Match3DLayer from "@/components/star/Match3DLayer";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Panel, Btn, Pill, Note } from "@/components/admin/broadcast/BroadcastPage";
import type { Scenario } from "@/lib/star/canvasEngine";
import { loadPlaySettings, sanitizePlaySettings } from "@/lib/star/playArea";
import MssOverlay, { MATCH_CHANCES, type ChanceMark } from "./MssOverlay";
import { resetMssHud } from "@/lib/star/style3d/mss/hud";
import { servedChances, type ServedChance } from "@/lib/star/fhr/servedChances";
import { setVisitSalt } from "@/lib/star/chanceMaker";
import { setMssFlags } from "@/lib/star/style3d/mss/flags";
import { MATCH_VIEW_3D_KEY, matchView3d, matchView3dStored, setMatchView3d } from "@/lib/star/matchView3d";

const copy = (sc: Scenario): Scenario => JSON.parse(JSON.stringify(sc));
const KIND = (k: string) => k.replace(/_/g, " ");
/** ?tod=day|golden|night: the light the match is played in (a career rolls one per fixture, matchTod.ts). */
const todAsked = () => {
  const t = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("tod");
  return t === "day" || t === "night" || t === "golden" ? t : undefined;
};
/** Chances with a shot to take (no penalties, corners or throw-ins; free kicks are in, for the free-kick camera). */
const SHOT_KINDS = (k: string) => !/penalty|corner|throw/.test(k);

export default function MssDev() {
  const [trail, setTrail] = useState(true);
  const [goal, setGoal] = useState(true);
  const [shotCam, setShotCam] = useState(true);
  const [celebCam, setCelebCam] = useState(true);
  const [kickScreen, setKickScreen] = useState(true);
  const [flightSlow, setFlightSlow] = useState(true);
  const [flightShape, setFlightShape] = useState(true);
  const [keeperFx, setKeeperFx] = useState(true);
  const [pressSlow, setPressSlow] = useState(true);
  const [aimHud, setAimHud] = useState(true);
  const [impactFx, setImpactFx] = useState(true);
  const [camLean, setCamLean] = useState(true);
  const [celebFinish, setCelebFinish] = useState(true);
  const [weather, setWeather] = useState<"clear" | "rain" | "snow">("clear");
  const [hints, setHints] = useState(true);
  const [marks, setMarks] = useState<ChanceMark[]>([]);
  const [rewindsLeft, setRewindsLeft] = useState(2);
  const [lastMiss, setLastMiss] = useState(false);
  const [played, setPlayed] = useState(0);
  const [yawOnly, setYawOnly] = useState(true);
  const [pool, setPool] = useState<ServedChance[]>([]);
  const [kind, setKind] = useState<string>("all");
  const [at, setAt] = useState(0);
  const [run, setRun] = useState(0);
  const [log, setLog] = useState<string[]>([]);

  // The switches are this page's only; leaving clears them.
  useEffect(() => { setMssFlags({ trail, goal, shotCam, celebCam, kickScreen, flightSlow, flightShape, keeperFx, pressSlow, yawOnly, aimHud, impactFx, camLean, celebFinish, weather }); }, [trail, goal, shotCam, celebCam, kickScreen, flightSlow, flightShape, keeperFx, pressSlow, yawOnly, aimHud, impactFx, camLean, celebFinish, weather]);
  useEffect(() => () => resetMssHud(), []);
  useEffect(() => () => setMssFlags(null), []);

  // 3D on while here, the phone's own choice back after.
  useEffect(() => {
    const had = matchView3dStored(), prev = matchView3d();
    setMatchView3d("on");
    return () => {
      setMatchView3d(prev);
      if (!had) { try { localStorage.removeItem(MATCH_VIEW_3D_KEY); } catch { /* private window */ } }
    };
  }, []);

  useEffect(() => {
    setVisitSalt(0);
    setPool(servedChances({ count: 160, seed: 29 }).filter((c) => SHOT_KINDS(c.sc.kind)));
  }, []);

  const kinds = useMemo(() => Array.from(new Set(pool.map((c) => c.sc.kind))), [pool]);
  const list = useMemo(() => (kind === "all" ? pool : pool.filter((c) => c.sc.kind === kind)), [pool, kind]);
  const chance = list.length ? list[at % list.length] : null;
  const openOn = useMemo(() => () => copy((chance ?? pool[0]).sc), [chance, pool]);
  const key = `${kind}-${at}-${run}`;
  // a defender closes you down while you aim (this page only), so he can arrive on the kick screen
  const mssSettings = useMemo(() => sanitizePlaySettings({ ...loadPlaySettings(), pressure: "full" }), []);

  // Rewind: after a miss, take the same chance again (the miss is not counted); two a match
  const rewind = useCallback(() => {
    setMarks((m) => m.slice(0, -1)); setLastMiss(false); setRewindsLeft((n) => Math.max(0, n - 1)); setRun((r) => r + 1);
  }, []);
  const newMatch = useCallback(() => { setMarks([]); setRewindsLeft(2); setLastMiss(false); setAt((a) => a + 1); }, []);
  return (
    <BroadcastPage title="Mini Soccer Star look" sub="Test area: the real match in 3D with the effects from the Mini Soccer Star clips. Off in the game." width={1100}>
      <PageGuide page="/star-mss-dev" />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }} data-mss-switches>
        <Pill on={kickScreen} onClick={() => setKickScreen((v) => !v)}>Kick screen: {kickScreen ? "On" : "Off"}</Pill>
        <Pill on={flightSlow} onClick={() => setFlightSlow((v) => !v)}>Slow flight: {flightSlow ? "On" : "Off"}</Pill>
        <Pill on={flightShape} onClick={() => setFlightShape((v) => !v)}>Ball arc and bend: {flightShape ? "On" : "Off"}</Pill>
        <Pill on={keeperFx} onClick={() => setKeeperFx((v) => !v)}>Keeper dive: {keeperFx ? "On" : "Off"}</Pill>
        <Pill on={pressSlow} onClick={() => setPressSlow((v) => !v)}>Defender closes in (slow): {pressSlow ? "On" : "Off"}</Pill>
        <Pill on={yawOnly} onClick={() => setYawOnly((v) => !v)}>Aim camera: left and right only: {yawOnly ? "On" : "Off"}</Pill>
        <Pill on={impactFx} onClick={() => setImpactFx((v) => !v)}>Kick feel: {impactFx ? "On" : "Off"}</Pill>
        <Pill on={camLean} onClick={() => setCamLean((v) => !v)}>Camera lean and breath: {camLean ? "On" : "Off"}</Pill>
        <Pill on={celebFinish} onClick={() => setCelebFinish((v) => !v)}>Celebration finish: {celebFinish ? "On" : "Off"}</Pill>
        <Pill on={aimHud} onClick={() => setAimHud((v) => !v)}>Power % and dotted fan: {aimHud ? "On" : "Off"}</Pill>
        <Pill on={hints} onClick={() => setHints((v) => !v)}>Coach hints: {hints ? "On" : "Off"}</Pill>
        <Pill on={trail} onClick={() => setTrail((v) => !v)}>Swerve trail: {trail ? "On" : "Off"}</Pill>
        <Pill on={goal} onClick={() => setGoal((v) => !v)}>Goal moment: {goal ? "On" : "Off"}</Pill>
        <Pill on={shotCam} onClick={() => setShotCam((v) => !v)}>Flight camera: {shotCam ? "On" : "Off"}</Pill>
        <Pill on={celebCam} onClick={() => setCelebCam((v) => !v)}>Celebration close-up: {celebCam ? "On" : "Off"}</Pill>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
        <Pill on={weather === "clear"} onClick={() => setWeather("clear")}>Clear</Pill>
        <Pill on={weather === "rain"} onClick={() => setWeather("rain")}>Rain</Pill>
        <Pill on={weather === "snow"} onClick={() => setWeather("snow")}>Snow</Pill>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
        <Pill on={kind === "all"} onClick={() => { setKind("all"); setAt(0); }}>Every kind</Pill>
        {kinds.map((k) => <Pill key={k} on={kind === k} onClick={() => { setKind(k); setAt(0); }}>{KIND(k)}</Pill>)}
      </div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-start" }}>
        <div style={{ width: "min(100%, 390px)" }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
            <Btn main onClick={() => { setLastMiss(false); setAt((a) => a + 1); }}>Next chance</Btn>
            <Btn onClick={() => setRun((r) => r + 1)}>↺ Again</Btn>
          </div>
          <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 4 }}>
            {chance ? `#${(at % list.length) + 1} of ${list.length} · ${KIND(chance.sc.kind)}` : "Loading chances…"}
          </div>
          {chance && (
            <div style={{ position: "relative" }}>
            <Match3DLayer key={`3d-${key}`} tod={todAsked()}>
              <EnginePlay key={key} seed={11} openOn={openOn} settings={mssSettings}
                onChanceResolved={(r) => {
                  setLog((l) => [`${KIND(r.kind)}: ${r.outcome}`, ...l].slice(0, 10));
                  const goalHit = r.outcome === "goal";
                  setMarks((m) => (m.length >= MATCH_CHANCES ? m : [...m, goalHit ? "goal" : "miss"]));
                  setLastMiss(!goalHit && r.youShot);
                  setPlayed((n) => n + 1);
                }} />
            </Match3DLayer>
            <MssOverlay marks={marks} motm={celebFinish} hints={hints && played < 3} rewindsLeft={rewindsLeft} canRewind={lastMiss && rewindsLeft > 0 && marks.length > 0} onRewind={rewind} onNewMatch={newMatch} />
            </div>
          )}
        </div>
        <div style={{ flex: "1 1 300px", minWidth: 0, maxWidth: 520 }}>
          <Panel title="How a shot goes now" note="Play a chance as normal: drag from the ball to aim, let go, then tap the ball.">
            <ol style={{ fontSize: 12, margin: "0 0 0 18px", padding: 0, lineHeight: 1.5 }}>
              <li><b>Coach hints:</b> a bubble says what to do (aim, then where to tap on the ball) for your first three chances, with a pointing hand on the ball.</li>
              <li><b>Aim:</b> from above, with the power as a number and a dotted fan round the shot.</li>
              <li><b>Target bar:</b> three chances make a match. Two goals win it, one draws it.</li>
              <li><b>Rewind:</b> after a miss, take the same chance again (two a match; the miss does not count).</li>
              <li><b>Weather:</b> Clear, Rain or Snow in the 3D pitch.</li>
              <li><b>After a goal:</b> Share and Save picture buttons for the goal moment.</li>
              <li><b>Kick screen:</b> the camera drops to the ball and looks down the way you aimed. You see the goal, the keeper and the stands past the ball, and the ball moves across as you choose where to hit it.</li>
              <li><b>Flight camera:</b> after the strike it stays on your side, behind and above the shot, and follows the ball forward. It does not cut round to the goal.</li>
              <li><b>Slow flight:</b> the ball travels slower, so a curl can be seen.</li>
              <li><b>Kick feel:</b> a low thump, a very short freeze, a small camera shake and a visibly spinning ball as you strike.</li>
              <li><b>Camera lean and breath:</b> the flight camera leans into a curl, and the aim camera breathes slowly.</li>
              <li><b>Celebration finish:</b> a cut to the crowd as the celebration ends, and MAN OF THE MATCH when you win the three-chance match.</li>
              <li><b>Trail:</b> a white line stays in the air behind the ball.</li>
              <li><b>Goal moment:</b> glowing posts, a word above the net, confetti.</li>
              <li><b>Celebration close-up:</b> after you score, the camera comes in on you.</li>
              <li>Each one is a switch. All off is the game as it is.</li>
            </ol>
          </Panel>
          <Panel title="Your last chances">
            {log.length === 0 ? <Note>None yet.</Note> : (
              <ol style={{ fontSize: 12, margin: "0 0 0 18px", padding: 0 }}>{log.map((l, i) => <li key={i}>{l}</li>)}</ol>
            )}
          </Panel>
        </div>
      </div>
    </BroadcastPage>
  );
}
