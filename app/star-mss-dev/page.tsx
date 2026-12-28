"use client";

/**
 * MSS TEST AREA (Mikey, 3 Dec 2026).
 *
 * Mini Soccer Star's look, tried one piece at a time on the real match: a
 * swerve trail behind a shot, a goal moment (glowing posts, a word on the net,
 * confetti) and the rest below. The real match (EnginePlay, the one engine)
 * plays in the 3D view; every effect is a switch here. The ones that helped are
 * simply how the 3D match looks since 25 Dec 2026 (MSS_GAME in
 * lib/star/style3d/mss/flags.ts); the others live on this page only. The 3D
 * view only draws what the 2D match hands over. Nothing is saved.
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
import { setActiveFoot } from "@/lib/star/kickFoot";
import { servedChances, type ServedChance } from "@/lib/star/fhr/servedChances";
import { fhrBuildUpFor } from "@/lib/star/fhr/buildUp";
import { setVisitSalt } from "@/lib/star/chanceMaker";
import { kick2d, mssKickBall, setMssFlags } from "@/lib/star/style3d/mss/flags";
import { setTestBall } from "@/lib/star/style3d/ballTypes";
import { setTestAirControl } from "@/lib/star/airControl";
import { MATCH_VIEW_3D_KEY, matchView3d, matchView3dStored, setMatchView3d } from "@/lib/star/matchView3d";

const copy = (sc: Scenario): Scenario => JSON.parse(JSON.stringify(sc));
const KIND = (k: string) => k.replace(/_/g, " ");
/** ?tod=day|golden|night: the light the match is played in (a career rolls one per fixture, matchTod.ts). */
/** ?ground=small|mid|big: the size of the ground (the game takes the home club's own, lib/star/matchGround.ts). */
const sizeAsked = () => { const q = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("ground") : null; return q === "small" || q === "mid" ? q : "big"; };
const todAsked = () => {
  const t = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("tod");
  return t === "day" || t === "night" || t === "golden" ? t : undefined;
};
/** ?wide=1: opens with the picture filling the window, as a real match does on a computer or a phone on its side. */
const wideAsked = () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("wide") === "1";
/** ?lead=1: every chance opens with its build-up, as in a career (a header's cross is the last pass of it). */
const leadAsked = () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("lead") === "1";
/** Every kind the match serves but throw-ins (corners and penalties are in since 25 Dec 2026: the game camera is checked here). */
const KINDS_HERE = (k: string) => !/throw/.test(k);

export default function MssDev() {
  /** The match exactly as the game plays it: its own set of effects, and none of this page's extras. */
  const [asGame, setAsGame] = useState(false);
  /** The picture fills the window (a computer, a tablet, a phone on its side), as in a real match. */
  const [full, setFull] = useState(false);
  useEffect(() => { if (wideAsked()) { setFull(true); setAsGame(true); } }, []);
  // ?foot=left: kick with the left (a career uses the foot on the profile)
  useEffect(() => { setActiveFoot(new URLSearchParams(window.location.search).get("foot") === "left" ? "left" : undefined); return () => setActiveFoot(undefined); }, []);
  // ?kick2d=1: the 2D match with the real kick screen (a trial, mss/flags.ts kick2d)
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("kick2d") !== "1") return;
    kick2d.on = true; (window as unknown as { __kick2d?: unknown }).__kick2d = kick2d.log; setMatchView3d("off");
    return () => { kick2d.on = false; };
  }, []);
  // ?ball=cross (ballTypes.ts), &side=left, &level=0 (bottom of the ladder) to 1 (top): a ball that comes to you, hit from your own eyes. Play it on Volley or Header.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search), id = q.get("ball");
    if (!id) return;
    setTestBall(id, q.get("side") === "left" ? -1 : 1, Number(q.get("level") ?? 0)); setTestAirControl("eyes");
    return () => { setTestBall(null); setTestAirControl(null); };
  }, []);
  // ?vision=99: how far you can turn your head on the kick screen
  useEffect(() => { const v = Number(new URLSearchParams(window.location.search).get("vision")); mssKickBall.vision = v > 0 ? v : null; return () => { mssKickBall.vision = null; }; }, []);
  const [trail, setTrail] = useState(true);
  const [goal, setGoal] = useState(true);
  const [celebCam, setCelebCam] = useState(true);
  const [kickScreen, setKickScreen] = useState(true);
  const [flightSlow, setFlightSlow] = useState(true);
  const [flightShape, setFlightShape] = useState(true);
  const [keeperFx, setKeeperFx] = useState(true);
  const [pressSlow, setPressSlow] = useState(true);
  const [aimHud, setAimHud] = useState(true);
  const [impactFx, setImpactFx] = useState(true);
  const [celebFinish, setCelebFinish] = useState(true);
  const [weather, setWeather] = useState<"clear" | "rain" | "snow">("clear");
  const [hints, setHints] = useState(true);
  const [marks, setMarks] = useState<ChanceMark[]>([]);
  const [rewindsLeft, setRewindsLeft] = useState(2);
  const [lastMiss, setLastMiss] = useState(false);
  const [played, setPlayed] = useState(0);
  const [pool, setPool] = useState<ServedChance[]>([]);
  const [kind, setKind] = useState<string>("all");
  const [at, setAt] = useState(0);
  const [run, setRun] = useState(0);
  const [log, setLog] = useState<string[]>([]);

  // The switches are this page's only; leaving puts the game's own set back.
  useEffect(() => { setMssFlags(asGame ? null : { trail, goal, goalWord: goal, celebCam, kickScreen, flightSlow, flightShape, keeperFx, pressSlow, aimHud, impactFx, thump: impactFx, celebFinish, weather }); }, [asGame, trail, goal, celebCam, kickScreen, flightSlow, flightShape, keeperFx, pressSlow, aimHud, impactFx, celebFinish, weather]);
  useEffect(() => () => resetMssHud(), []);
  useEffect(() => () => setMssFlags(null), []);

  // 3D on while here, the phone's own choice back after.
  useEffect(() => {
    const had = matchView3dStored(), prev = matchView3d();
    setMatchView3d(kick2d.on ? "off" : "on");
    return () => {
      setMatchView3d(prev);
      if (!had) { try { localStorage.removeItem(MATCH_VIEW_3D_KEY); } catch { /* private window */ } }
    };
  }, []);

  useEffect(() => {
    setVisitSalt(0);
    setPool(servedChances({ count: 160, seed: 29 }).filter((c) => KINDS_HERE(c.sc.kind)));
  }, []);

  const kinds = useMemo(() => Array.from(new Set(pool.map((c) => c.sc.kind))), [pool]);
  const list = useMemo(() => (kind === "all" ? pool : pool.filter((c) => c.sc.kind === kind)), [pool, kind]);
  const chance = list.length ? list[at % list.length] : null;
  const openOn = useMemo(() => () => copy((chance ?? pool[0]).sc), [chance, pool]);
  const leadIn = useCallback((sc: Scenario) => (chance ? fhrBuildUpFor(sc, chance.moment) : null), [chance]);
  const key = `${kind}-${at}-${run}-${asGame}-${weather}`;
  // a defender closes you down while you aim (this page only), so he can arrive on the kick screen
  const mssSettings = useMemo(() => sanitizePlaySettings(asGame ? loadPlaySettings() : { ...loadPlaySettings(), pressure: "full" }), [asGame]);

  // Rewind: after a miss, take the same chance again (the miss is not counted); two a match
  const rewind = useCallback(() => {
    setMarks((m) => m.slice(0, -1)); setLastMiss(false); setRewindsLeft((n) => Math.max(0, n - 1)); setRun((r) => r + 1);
  }, []);
  const newMatch = useCallback(() => { setMarks([]); setRewindsLeft(2); setLastMiss(false); setAt((a) => a + 1); }, []);
  return (
    <BroadcastPage title="Mini Soccer Star look" sub="Test area: the real match in 3D with the effects from the Mini Soccer Star clips, one switch each. The game has the ones that helped; the list on this page says which." width={1100}>
      <PageGuide page="/star-mss-dev" />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }} data-mss-switches>
        <Pill on={asGame} onClick={() => setAsGame((v) => !v)}>As in the game: {asGame ? "On" : "Off"}</Pill>
        <Pill on={full} onClick={() => { setFull((v) => !v); setAsGame(true); }}>Full window: {full ? "On" : "Off"}</Pill>
        <Pill on={kickScreen} onClick={() => setKickScreen((v) => !v)}>Kick screen: {kickScreen ? "On" : "Off"}</Pill>
        <Pill on={flightSlow} onClick={() => setFlightSlow((v) => !v)}>Slow flight: {flightSlow ? "On" : "Off"}</Pill>
        <Pill on={flightShape} onClick={() => setFlightShape((v) => !v)}>Ball arc and bend: {flightShape ? "On" : "Off"}</Pill>
        <Pill on={keeperFx} onClick={() => setKeeperFx((v) => !v)}>Keeper dive: {keeperFx ? "On" : "Off"}</Pill>
        <Pill on={pressSlow} onClick={() => setPressSlow((v) => !v)}>Defender closes in (slow): {pressSlow ? "On" : "Off"}</Pill>
        <Pill on={impactFx} onClick={() => setImpactFx((v) => !v)}>Kick feel: {impactFx ? "On" : "Off"}</Pill>
        <Pill on={celebFinish} onClick={() => setCelebFinish((v) => !v)}>Celebration finish: {celebFinish ? "On" : "Off"}</Pill>
        <Pill on={aimHud} onClick={() => setAimHud((v) => !v)}>Power % and dotted fan: {aimHud ? "On" : "Off"}</Pill>
        <Pill on={hints} onClick={() => setHints((v) => !v)}>Coach hints: {hints ? "On" : "Off"}</Pill>
        <Pill on={trail} onClick={() => setTrail((v) => !v)}>Swerve trail: {trail ? "On" : "Off"}</Pill>
        <Pill on={goal} onClick={() => setGoal((v) => !v)}>Goal moment: {goal ? "On" : "Off"}</Pill>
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
            <Match3DLayer key={`3d-${key}`} tod={todAsked()} place={{ size: sizeAsked(), rain: weather === "rain" ? 1 : 0 }} wide={full}>
              <EnginePlay key={key} seed={11} openOn={openOn} leadIn={leadAsked() ? leadIn : undefined} settings={mssSettings}
                onChanceResolved={(r) => {
                  setLog((l) => [`${KIND(r.kind)}: ${r.outcome}`, ...l].slice(0, 10));
                  const goalHit = r.outcome === "goal";
                  setMarks((m) => (m.length >= MATCH_CHANCES ? m : [...m, goalHit ? "goal" : "miss"]));
                  setLastMiss(!goalHit && r.youShot);
                  setPlayed((n) => n + 1);
                }} />
            </Match3DLayer>
            {full && (
              <div data-full-window-bar style={{ position: "fixed", left: 12, top: 66, zIndex: 60, display: "flex", gap: 6 }}>
                <Btn main onClick={() => setAt((v) => v + 1)}>Next chance</Btn>
                <Btn onClick={() => setFull(false)}>Close full window</Btn>
              </div>
            )}
            {!asGame && <MssOverlay marks={marks} motm={celebFinish} hints={hints && played < 3} rewindsLeft={rewindsLeft} canRewind={lastMiss && rewindsLeft > 0 && marks.length > 0} onRewind={rewind} onNewMatch={newMatch} />}
            </div>
          )}
        </div>
        <div style={{ flex: "1 1 300px", minWidth: 0, maxWidth: 520 }}>
          <Panel title="How a shot goes now" note="Play a chance as normal: drag from the ball to aim, let go, then tap the ball. As in the game: the match exactly as a career plays it; the other switches wait.">
            <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 2 }}>In the game (3D match)</div>
            <ol style={{ fontSize: 12, margin: "0 0 8px 18px", padding: 0, lineHeight: 1.5 }}>
              <li><b>Camera:</b> always on: behind and above the ball, looking the way you attack. It follows the shot in and stops on the net after a goal.</li>
              <li><b>Full window:</b> on a computer, a tablet or a phone on its side the pitch fills the screen. On an upright phone nothing changes.</li>
              <li><b>Kick screen:</b> the camera drops to the ball and looks down the way you aimed: the goal, the keeper and the stands past the ball.</li>
              <li><b>Trail:</b> a soft white ribbon behind a fast ball, so a curl can be seen.</li>
              <li><b>Slow flight:</b> a shot travels at 85% speed.</li>
              <li><b>Kick feel:</b> a small camera shake and a visibly spinning ball as you strike (here also a thump and a very short freeze: the game has its own).</li>
              <li><b>Keeper dive:</b> a snappier dive that leaves the ground.</li>
              <li><b>Goal moment:</b> glowing posts and confetti (here also a word above the net, and Share and Save picture buttons).</li>
              <li><b>Celebration close-up:</b> after you score, the camera comes in on you.</li>
              <li><b>Coach hints:</b> for your first three chances (here with a pointing hand on the ball).</li>
            </ol>
            <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 2 }}>This page only</div>
            <ol style={{ fontSize: 12, margin: "0 0 0 18px", padding: 0, lineHeight: 1.5 }}>
              <li><b>Target bar:</b> three chances make a match. Two goals win it, one draws it.</li>
              <li><b>Rewind:</b> after a miss, take the same chance again (two a match; the miss does not count).</li>
              <li><b>Defender closes in:</b> he keeps coming, in slow motion, while you choose where to hit the ball. This one changes the match.</li>
              <li><b>Ball arc and bend, power as a number, dotted fan:</b> drawn only.</li>
              <li><b>Weather:</b> Clear, Rain or Snow in the 3D pitch.</li>
              <li><b>Celebration finish:</b> a cut to the crowd, and MAN OF THE MATCH when you win the three-chance match.</li>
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
