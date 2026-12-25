"use client";

/**
 * GOAL CELEBRATIONS, CLOSE UP: the test page (docs/celebrations/PLAN.md; Harry, 25 Dec 2026: "completely revamped
 * and upgraded as much as possible … using real celebrations of real players"). Not in the game yet (RUL-UI-002).
 *
 * It works as a match will: the scene is built while you choose, hidden and standing still, so Play cuts to it at
 * once. How long building took on this device is under the button.
 *
 * URL for stills and films: ?move=long-slide|big-landing&match=1..4|mine&light=day|golden|night&fans=home|away
 * &play=1 (plays at once), &t=2.2 (holds that second), &clean=1 (without "Tap to skip"); window.__frameStep steps
 * it frame by frame (scripts/film/frames3d.mjs).
 */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Btn, Label, Note, Panel, Pill } from "@/components/admin/broadcast/BroadcastPage";
import CelebrationScene, { type CelebrationBoard, type CelebrationYou } from "@/components/star/CelebrationScene";
import { CELEBRATIONS, CELEBRATION_LIGHT, type CelebrationGround, type CelebrationId } from "@/lib/star/cutscene/celebrations";
import { packHair, yourHairLook3d } from "@/lib/star/barber";
import { kitsFor } from "@/lib/star/kits";
import { shortClub } from "@/lib/star/media/grammar";
import { hairColourHex, skinToneHex } from "@/lib/star/playerIdentity";
import { groundFor } from "@/lib/star/stadiums";
import { peekDeviceSaves } from "@/lib/star/storage";
import type { TimeOfDay } from "@/lib/star/style3d/real/assets";
import { setToonYou, yourToonBody, yourToonHead } from "@/lib/star/style3d/toon/bodies";
import { bootLookOf } from "@/lib/star/wearables";
import type { CareerState, StarPlayer } from "@/lib/star/types";

type Who = Pick<CareerState, "player" | "hair" | "season" | "week" | "clubKits" | "squadNumber"> & Partial<Pick<CareerState, "currentBoot">>;
type Fans = "home" | "away";
interface Match { key: string; who: Who; other: string; light: TimeOfDay; fans: Fans }

const LIGHTS: [TimeOfDay, string][] = [["day", "Day"], ["golden", "Golden hour"], ["night", "Night"]];

/** A made-up player: his looks differ from the next one's in everything the scene is dressed from. */
const made = (firstName: string, lastName: string, club: string, no: number, look: object, hair: object): Who => ({
  player: { firstName, lastName, age: 23, club, clubBadge: null, position: "ST", nationality: "England", startYear: 2027, ...look } as unknown as StarPlayer,
  hair: packHair({ beard0: 0, cutWeek: 0, shaveWeek: null, ...hair } as never), season: 1, week: 1, squadNumber: no,
});

/** Four matches: a big ground at night, an away end by day, a middling ground at golden hour, a non-league ground. */
const MATCHES: Match[] = [
  { key: "1", other: "Chelsea", light: "night", fans: "home", who: made("Jamie", "Hart", "Arsenal", 9, { skinTone: "light", hairColour: "brown", head3d: "h1", body3d: "c1" }, { style: "own", texture: "curly" }) },
  { key: "2", other: "Everton", light: "day", fans: "away", who: made("Kwame", "Mensah", "Newcastle United", 11, { skinTone: "dark", hairColour: "black", head3d: "h5", body3d: "c2" }, { style: "highTop", texture: "coily" }) },
  { key: "3", other: "Stockport County", light: "golden", fans: "home", who: made("Luca", "Berg", "Oxford United", 10, { skinTone: "porcelain", hairColour: "blond", head3d: "h2", body3d: "c3" }, { style: "own", texture: "wavy" }) },
  { key: "4", other: "Chorley", light: "day", fans: "home", who: made("Sami", "Aziz", "Scarborough Athletic", 7, { skinTone: "olive", hairColour: "black", head3d: "h6", body3d: "c1" }, { style: "crew", texture: "straight", beard0: 2 }) },
];

export default function CelebrationsPage() {
  return <Suspense><Celebrations /></Suspense>;
}

function Celebrations() {
  const q = useSearchParams();
  const [id, setId] = useState<CelebrationId>(q.get("move") === "big-landing" ? "big-landing" : "long-slide");
  const [mine, setMine] = useState<Match[]>([]);
  const [pick, setPick] = useState(q.get("match") ?? "1");
  const [light, setLight] = useState<TimeOfDay | null>((q.get("light") as TimeOfDay | null) ?? null);
  const [fans, setFans] = useState<Fans | null>((q.get("fans") as Fans | null) ?? null);
  const [phone, setPhone] = useState(false);
  const [show, setShow] = useState(q.get("play") === "1" || q.get("t") !== null);
  const [ms, setMs] = useState<number | null>(null);
  const [last, setLast] = useState("");

  // the careers saved in this browser, only read
  useEffect(() => {
    setMine(peekDeviceSaves().slice(0, 3).map(({ key, career }, i) => ({
      key: i ? key : "mine", who: career, light: "night", fans: "home", other: career.player.club === "Chelsea" ? "Arsenal" : "Chelsea",
    })));
  }, []);
  const match = [...MATCHES, ...mine].find((m) => m.key === pick) ?? MATCHES[0];
  const at = light ?? match.light, end = fans ?? match.fans;

  const scene = useMemo(() => {
    const { who, other } = match, p = who.player, atHome = end === "home";
    const [home, away] = atHome ? [p.club, other] : [other, p.club];
    const kits = kitsFor(home, away, who.clubKits?.[home], who.clubKits?.[away]);
    const [ours, theirs] = atHome ? [kits.home, kits.away] : [kits.away, kits.home];
    const place = groundFor(home);
    const team = (club: string, k: { shirt: string; trim: string }) => ({ name: shortClub(club), shirt: k.shirt, trim: k.trim });
    return {
      place,
      ground: { capacity: place.capacity, mood: CELEBRATION_LIGHT[at], end, away: theirs.shirt, away2: theirs.trim } as CelebrationGround,
      you: { name: `${p.firstName} ${p.lastName}`, number: who.squadNumber ?? 9, club: p.club, shirt: ours.shirt, trim: ours.trim } as CelebrationYou,
      board: { home: team(home, kits.home), away: team(away, kits.away), score: atHome ? [2, 1] : [0, 1], minute: 78 } as CelebrationBoard,
    };
  }, [match, at, end]);

  // your look on the 3D player, as the career page sets it (app/star-dev/page.tsx)
  useEffect(() => {
    const p = match.who.player, head = yourToonHead(p);
    setToonYou({ body: yourToonBody(p), head, skin: skinToneHex(p.skinTone), hair: hairColourHex(p.hairColour), name: p.nickname ?? p.lastName, boots: bootLookOf(match.who.currentBoot ?? null) });
    setToonYou({ hairLook: yourHairLook3d(match.who, head) });
  }, [match]);

  const held = !show;
  const holdAt = q.get("t") !== null ? Number(q.get("t")) : undefined;
  const stop = (word: string) => { setLast(word); setShow(false); };

  return (
    <>
      <BroadcastPage title="Goal celebrations" sub="After your goal the picture cuts to the corner: your own player, the fans, your team-mates. Two to judge; not in the game yet." width={720}>
        <Panel title="The celebration">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {CELEBRATIONS.map((c) => (
              <button key={c.id} data-move={c.id} aria-pressed={id === c.id} onClick={() => { setId(c.id); }}
                style={{ position: "relative", overflow: "hidden", padding: 0, borderRadius: 6, cursor: "pointer", background: "transparent", border: `2px solid ${id === c.id ? "var(--bc-amber)" : "var(--bc-line)"}`, textAlign: "left" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/admin/celebrations/${c.id}.webp`} alt="" width={360} height={360} style={{ display: "block", width: "100%", height: "auto" }} />
                <span style={{ display: "block", padding: "8px 10px 9px", fontWeight: 900, fontSize: 14, lineHeight: 1.3, color: "var(--bc-ink)" }}>{c.title}<span style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "var(--bc-ink2)" }}>{c.dur.toFixed(1)} seconds</span></span>
              </button>
            ))}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, marginTop: 12 }}>
            <Btn main disabled={ms === null} onClick={() => setShow(true)}>{ms === null ? "Getting ready" : "Play"}</Btn>
            <span className="hidden sm:flex" style={{ gap: 8 }}>
              <Pill on={!phone} onClick={() => { setPhone(false); }}>Whole screen</Pill>
              <Pill on={phone} onClick={() => { setPhone(true); }}>Phone shape</Pill>
            </span>
          </div>
          <Note>{ms !== null && `Made ready in ${(ms / 1000).toFixed(1)} s on this device; in a match that happens while you play.`} {last}</Note>
        </Panel>
        <Panel title="The match">
          <Row name="Player">
            {[...MATCHES, ...mine].map((m) => (
              <Pill key={m.key} on={match.key === m.key} onClick={() => { setPick(m.key); setLight(null); setFans(null); }}>
                {MATCHES.includes(m) ? `${m.who.player.lastName}, ${shortClub(m.who.player.club)}` : `My career: ${m.who.player.lastName}`}
              </Pill>
            ))}
          </Row>
          <Row name="Light">{LIGHTS.map(([l, word]) => <Pill key={l} on={at === l} onClick={() => { setLight(l); }}>{word}</Pill>)}</Row>
          <Row name="Fans in the corner">
            <Pill on={end === "home"} onClick={() => { setFans("home"); }}>Home end</Pill>
            <Pill on={end === "away"} onClick={() => { setFans("away"); }}>Away end</Pill>
          </Row>
          <Note>{scene.place.name}, {scene.place.capacity.toLocaleString("en-GB")} seats.</Note>
        </Panel>
      </BroadcastPage>
      <PageGuide page="/star-celebrations-dev" corner="bottom-left" />
      {/* outside the admin frame: it covers the screen, as in the game; hidden while it is made ready */}
      <div style={{ position: "fixed", inset: 0, zIndex: 9500, display: "grid", placeItems: "center", background: held ? "transparent" : "#000", pointerEvents: held ? "none" : "auto" }}>
        <div style={{ position: "relative", width: phone ? "min(100%, calc(100dvh * 390 / 844))" : "100%", height: phone ? "min(100%, calc(100vw * 844 / 390))" : "100%" }}>
          <CelebrationScene key={`${match.key}-${phone}`} id={id} ground={scene.ground} you={scene.you} board={scene.board} held={held} holdAt={holdAt} skippable={q.get("clean") !== "1"}
            onReady={setMs} onDone={(how) => stop(how === "end" ? "Played to the end." : how === "skip" ? "Skipped." : "This device could not make it: a match would play today's view instead.")} />
        </div>
      </div>
    </>
  );
}

function Row({ name, children }: { name: string; children: React.ReactNode }) {
  return <div><Label>{name}</Label><div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }}>{children}</div></div>;
}
