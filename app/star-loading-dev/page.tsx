"use client";

/**
 * LOADING SCREENS — the test page (Harry, 27 Nov 2026: "loading screens must
 * MATCH THE SECTION YOU'RE GOING INTO, with several options per section").
 *
 * Every loading screen the game can show, by section, each one tappable to
 * see it full screen as a real wait of 1.5 s, 4 s or 10 s (it lifts by itself
 * at the end, exactly as it does when a place is ready). The match ones are
 * built from a real fixture of a made-up Arsenal career. Nothing is saved.
 *   ?bare=1&section=<s>&v=<id>  that screen full screen and held (stills, filming)
 */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Btn } from "@/components/admin/broadcast/BroadcastPage";
import LoadingCurtain, { WHERE } from "@/components/star/loading/LoadingCurtain";
import { introStage, type IntroStage } from "@/lib/star/loading/intro";
import { startIntroCheer } from "@/lib/star/loading/introCheer";
import BootScreen from "@/components/star/loading/BootScreen";
import { LOAD_VARIANTS, firstLoadPool, type LoadSection } from "@/lib/star/loading/pick";
import { setLoadContext } from "@/lib/star/loading/context";
import { programmeFor } from "@/lib/star/loading/programme";
import { makeInitialCareer } from "@/lib/star/careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "@/lib/star/clubs";
import { nextFixtureFor } from "@/lib/star/competitions";
import { kitsOf } from "@/lib/star/kits";
import type { StarPlayer } from "@/lib/star/types";
import MainMenu from "@/components/star/menu/MainMenu";
import SignInScreen from "@/components/star/menu/SignInScreen";
import GuestPlayButton from "@/components/guest/GuestPlayButton";
import CareerWait from "@/components/star/loading/CareerWait";
import OpeningPicker from "@/components/star/OpeningPicker";
import OpeningUnlocked from "@/components/star/OpeningUnlocked";
import { setCareerWait } from "@/lib/star/loading/careerWait";
import { noteOpenings, openingNews, openingTold, pickOpening, useOpenings } from "@/lib/star/loading/openings";
import { openIntroGate } from "@/lib/star/loading/introGate";
import { SAMPLE_MENU_CAREERS, sampleMenuCareer, sampleMenuSaves, type SampleMenuCareer } from "@/lib/star/menu/sampleCareers";

const SECTIONS = Object.keys(LOAD_VARIANTS) as LoadSection[];
const DRILLS = ["Crossbar Challenge", "Two Touch", "Free Roam", "Headers & Volleys", "Wembley", "Pace Sprint"];

export default function LoadingDevPage() {
  return <Suspense><LoadingDev /></Suspense>;
}

function useSampleContext(drill: string) {
  return useMemo(() => {
    const player = { firstName: "Test", lastName: "Player", age: 19, skinTone: "medium", club: "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as unknown as StarPlayer;
    const c = makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier");
    const f = nextFixtureFor(c);
    const shirt = kitsOf("Arsenal").home.shirt;
    return {
      match: f ? { programme: programmeFor(c, f) } : {},
      training: { drill: { name: drill }, shirt },
      "ballon-dor": { gala: { title: "The Golden Ball", name: "Test Player", season: 3 } },
      awards: { gala: { title: "Season Awards", name: "Test Player", season: 3 } },
    } as Record<string, object>;
  }, [drill]);
}

function LoadingDev() {
  const q = useSearchParams();
  const bare = q.get("bare") === "1";
  const [drill, setDrill] = useState(DRILLS[0]);
  const ctx = useSampleContext(drill);
  useEffect(() => { for (const [s, c] of Object.entries(ctx)) setLoadContext(s as LoadSection, c); }, [ctx]);
  const [play, setPlay] = useState<{ section: LoadSection; v: string; key: number } | null>(null);
  const [secs, setSecs] = useState(4);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!play) return;
    setLive(true);
    const t = window.setTimeout(() => setLive(false), secs * 1000);
    const t2 = window.setTimeout(() => setPlay(null), secs * 1000 + 400);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, [play, secs]);

  if (bare) {
    const section = (q.get("section") ?? "garden") as LoadSection;
    const v = q.get("v") ?? LOAD_VARIANTS[section]?.[0]?.id;
    if (q.get("signin")) return <SignInOnly place={q.get("place")} guest={q.get("guest") === "1"} apple={q.get("apple") === "1"} />;
    if (q.get("openings")) return <OpeningsOnly />;
    if (q.get("menu")) return <MenuOnly wait={Number(q.get("wait")) || 0} id={q.get("menu") as SampleMenuCareer} sheet={q.get("sheet")} silhouette={q.get("nosave") === "silhouette"} />;
    if (section === "first-load") return <BootOnly id={v === "auto" ? undefined : v} film={q.get("film") === "1"} />;
    return <>
      <div style={{ position: "fixed", inset: 0, background: "#0b1220" }} />
      <LoadingCurtain section={section} variant={v} loading ctx={ctx[section]} />
    </>;
  }

  return (
    <>
      <BroadcastPage title="Loading screens" sub="Every loading screen the game shows, by the section you're going into. Tap one to see it as a real wait." width={1100}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
          <span style={{ fontWeight: 800, fontSize: 14 }}>Wait:</span>
          {[1.5, 4, 10].map((s) => <Btn key={s} onClick={() => setSecs(s)} title={`The screen lifts after ${s} s`}>{secs === s ? `● ${s} s` : `${s} s`}</Btn>)}
          <span style={{ fontWeight: 800, fontSize: 14, marginLeft: 12 }}>Drill:</span>
          <select value={drill} onChange={(e) => setDrill(e.target.value)} style={{ height: 32, borderRadius: 6, padding: "0 8px" }}>
            {DRILLS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 6 }}>Main menu (after the opening&apos;s Tap to start)</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {SAMPLE_MENU_CAREERS.map((m) => (
              <Btn key={m.id} onClick={() => window.open(`/star-loading-dev?bare=1&menu=${m.id}`, "_self")} title="The main menu for this made-up career, full screen">{m.label}</Btn>
            ))}
            <Btn onClick={() => window.open("/star-loading-dev?bare=1&signin=1", "_self")} title="What a signed-out player sees. The button really opens Google">Signed out</Btn>
            <Btn onClick={() => window.open("/star-loading-dev?bare=1&signin=1&guest=1", "_self")} title="The same screen with guest play switched on">Signed out, play first</Btn>
            <Btn onClick={() => window.open("/star-loading-dev?bare=1&signin=1&place=iphone-app&apple=1", "_self")} title="The iPhone app's first screen, once its sign-in is on. The buttons do nothing here">iPhone app</Btn>
            <Btn onClick={() => window.open("/star-loading-dev?bare=1&signin=1&place=android-app", "_self")} title="The Android app's first screen, once its sign-in is on. The buttons do nothing here">Android app</Btn>
            <Btn onClick={() => window.open("/star-loading-dev?bare=1&menu=premier&wait=3", "_self")} title="Load, then pick a save: it takes 3 seconds to come">Switching saves (3 s)</Btn>
            <Btn onClick={() => window.open("/star-loading-dev?bare=1&openings=1", "_self")} title="The picker in Settings, and the message when you unlock one">Openings to unlock</Btn>
          </div>
        </div>
        {SECTIONS.map((section) => (
          <div key={section} style={{ marginBottom: 18 }}>
            <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 6 }}>{section === "first-load" ? "First load (the whole game)" : WHERE[section]}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {LOAD_VARIANTS[section].map((v) => (
                <Btn key={v.id} onClick={() => section === "first-load" ? window.open(`/star-loading-dev?bare=1&section=first-load&v=${v.id}`, "_self") : setPlay({ section, v: v.id, key: Date.now() })} title="See it full screen">
                  {v.id.replace(/^(keepie|programme|board|gala|boot)-/, "")}{section === "first-load" && firstLoadPool().some((p) => p.id === v.id) ? " (game)" : ""}
                </Btn>
              ))}
            </div>
          </div>
        ))}
      </BroadcastPage>
      {play && <LoadingCurtain key={play.key} section={play.section} variant={play.v} loading={live} ctx={ctx[play.section]} />}
      <PageGuide page="/star-loading-dev" corner="bottom-left" />
    </>
  );
}

/**
 * The first load's opening, held on one look (?v). &film=1: THE MARKETING CUT (9:16, filmable): it plays through as
 * in the game with the game ready at once (the intro, its last beat at 2.2 s, the fade), then holds black; a tap
 * plays it again WITH the cheer (a tap is what lets a browser make a sound).
 */
function BootOnly({ id, film }: { id?: string; film?: boolean }) {
  const [run, setRun] = useState(0);
  const [stage, setStage] = useState<IntroStage>("intro");
  useEffect(() => {
    if (!film) return;
    const t0 = performance.now();
    const stop = run > 0 ? startIntroCheer(true) : () => {};
    const id2 = window.setInterval(() => {
      const s = introStage({ readyAt: 0, skippedAt: null }, performance.now() - t0);
      setStage(s);
      if (s === "fading") stop();
    }, 30);
    return () => { clearInterval(id2); stop(); };
  }, [film, run]);
  if (!film) return <BootScreen show={id} />;
  return (
    <div style={{ position: "fixed", inset: 0, background: "#000" }} onClick={() => { setStage("intro"); setRun((n) => n + 1); }} data-intro-film={run}>
      {stage !== "gone" && <BootScreen key={run} show={id} stage={stage} />}
      {stage === "gone" && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "rgba(255,255,255,.6)", font: "800 13px system-ui" }}>Tap to play it again, with the cheer</div>}
    </div>
  );
}

/** The sign-in screen (card C1), in each place it can be shown: ?place=iphone-app or android-app, &guest=1, &apple=1. */
function SignInOnly({ place, guest, apple }: { place: string | null; guest: boolean; apple: boolean }) {
  useEffect(() => { openIntroGate(); }, []);
  const at = place === "iphone-app" || place === "android-app" ? place : "web";
  return <SignInScreen next="/star-dev" place={at} guest={guest ? <GuestPlayButton onStarted={() => {}} /> : undefined} preview={{ apple }} onPlay={() => {}} />;
}

/** Settings → Opening and its message (card B2), on this phone's real note: press a win to unlock one. */
function OpeningsOnly() {
  const news = openingNews(useOpenings());
  return (
    <div className="mx-auto min-h-screen max-w-[430px] bg-[#0b1220] p-4 text-white">
      <OpeningPicker />
      <div className="mt-3 flex gap-2">
        <Btn onClick={() => noteOpenings({ trophies: 1, goldenBalls: 0 })}>Win a trophy</Btn>
        <Btn onClick={() => noteOpenings({ trophies: 1, goldenBalls: 1 })}>Win the Golden Ball</Btn>
      </div>
      {news && <OpeningUnlocked key={news} id={news} onUse={() => { pickOpening(news); openingTold(news); }} onClose={() => openingTold(news)} />}
    </div>
  );
}

/**
 * The main menu (components/star/menu/MainMenu.tsx) for a made-up career (lib/star/menu/sampleCareers.ts),
 * full screen. Every button works but goes nowhere (nothing is saved); Load opens the real saves list with a
 * pretend online answer (a save on another device). &sheet=load opens Load at once (stills). Your player beside
 * the plinth (MenuPlayer.tsx): &menu3d=0 shows the drawn fallback; with no save, &nosave=silhouette the silhouette.
 */
function MenuOnly({ id, sheet, silhouette, wait }: { id: SampleMenuCareer; sheet: string | null; silhouette?: boolean; wait: number }) {
  const career = useMemo(() => sampleMenuCareer(id), [id]);
  const saves = useMemo(() => sampleMenuSaves(id), [id]);
  const [note, setNote] = useState<string | null>(null);
  const say = (w: string) => () => { setNote(w); window.setTimeout(() => setNote(null), 1600); };
  useEffect(() => {
    if (sheet !== "load") return;
    const t = window.setTimeout(() => (document.querySelector('[data-mm-item="load"]') as HTMLButtonElement | null)?.click(), 300);
    return () => clearTimeout(t);
  }, [sheet]);
  return (
    <>
      <MainMenu
        career={career}
        saves={saves}
        activeSlot={1}
        forceIn
        onContinue={say("Continue: into Home")}
        onNewGameInSlot={(s) => say(`New career in save ${s}`)()}
        onLoadSlot={(s) => {
          say(`Load save ${s}`)();
          if (!wait) return;
          openIntroGate(); // &wait=N: the save takes N seconds (card B5)
          setCareerWait({ loading: true, menu: true });
          window.setTimeout(() => setCareerWait(null), wait * 1000);
        }}
        onDeleteSlot={(s) => say(`Delete save ${s}`)()}
        onReplaceSlot={async (s) => { say(`Replace save ${s}`)(); return true; }}
        onSettings={say("Settings")}
        onStory={say("Story mode")}
        onHallOfFame={say("Hall of Fame")}
        hallCount={id === "legend" ? 1 : 0}
        noSave={silhouette ? "silhouette" : undefined}
        fetchOnline={async () => ({ check: "ok", slots: [{ slot: 3, live: true, updatedAt: Date.now() - 3 * 3600_000, playerName: "Sam Okafor", club: "Wrexham", signed: true, season: 2, device: "phone" }] })}
      />
      <CareerWait />
      {note && <div style={{ position: "fixed", left: "50%", top: 12, transform: "translateX(-50%)", zIndex: 200, padding: "8px 14px", borderRadius: 999, background: "rgba(0,0,0,.8)", color: "#fff", font: "800 13px system-ui" }}>{note}</div>}
    </>
  );
}
