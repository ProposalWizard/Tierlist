"use client";
/**
 * THE STORY WORLD ON THE TEST PAGE (job N, 28 Nov 2026): /star-life-dev's "Story places and builds" panel.
 *
 *  - Open any of the story places in 3D (the kit room, the physio room, the café, the team hotel, the team
 *    coach, the park pitch, the away tunnel; and the built ones: the kit man's corner, the cage pitch, your
 *    mural), with the story's people at their spots; play a story moment there.
 *  - The talk the story is on now, held in its 3D place, when its place word has one (lib/star/world3d/
 *    storyPlaces/plan.ts PLACE_WORDS).
 *  - The build offers (lib/star/life/builds.ts): when a story earns one, its card comes up (pay with the
 *    career's money, or not now); "Build it" here builds it on the test career without the story.
 *  - Your kart track: race the squad there any time.
 *
 * URL: ?place=<id> (&time=morning|day|evening|night, &moment=<id>, &spot=1 starts on your spot, &bare=1 no
 * chrome) · ?kart=story|track (&bot=0..1 drives itself) · ?offer=<build id> shows its offer card.
 * Nothing is saved; stories are off in the real career (lib/star/life/flag.ts).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Panel, Btn, Label, Note } from "@/components/admin/broadcast/BroadcastPage";
import type { CareerState } from "@/lib/star/types";
import { personInfo, ROLE_ID } from "@/lib/star/life/people";
import { BUILDS, BUILD_BY_ID, buildIt, builtThings, openOffers, type StoryBuild } from "@/lib/star/life/builds";
import { unlocksOf } from "@/lib/star/life/unlocks";
import { STORY_PLACES, STORY_PLACE_IDS, storyPlaceFor, spotFor, type StoryPlaceId, type PlaceTime } from "@/lib/star/world3d/storyPlaces/plan";
import { MOMENTS, momentById, type StoryMoment } from "@/lib/star/world3d/storyStage";
import type { PlacePerson, StoryPlaceOptions } from "@/lib/star/world3d/storyPlaces/scene";
import { kitsOf } from "@/lib/star/kits";
import { formatMoney, MONEY_SIGN } from "@/lib/star/money";
import { kartDrivers } from "@/lib/star/karting/drivers";
import StoryPlace3D from "./StoryPlace3D";
import KartRace from "./KartRace";

type Open =
  | { k: "place"; opts: StoryPlaceOptions; talk?: { with: string; lines: { who: "him" | "you" | "none"; text: string }[] } | null; moment?: StoryMoment | null; bare?: boolean }
  | { k: "kart"; bot: number | null };

/** The people a place has on the test page: the story's roles at their spots (their names from this career). */
export function placePeople(c: CareerState, place: StoryPlaceId, cast?: Record<string, string>): PlacePerson[] {
  const nm = (id: string, fall: string) => personInfo(c, id)?.short ?? fall;
  const role = (r: keyof typeof ROLE_ID) => cast?.[r] ?? ROLE_ID[r];
  const mate = (i: number) => c.squad[i] ?? null;
  const pp = (id: string, name: string, title: string, spot: string, o: Partial<PlacePerson> = {}): PlacePerson => ({ id, name, title, spot, ...o });
  switch (place) {
    case "kit-room": return [pp(role("kitman"), nm(role("kitman"), "Den"), "Kit man", "hook", { role: "staff", preset: "trk-kit-man", lines: ["Boots on the rack, not the floor.", "Kettle's on if you want one."] })];
    case "physio-room": return [pp(role("physio"), nm(role("physio"), "Physio"), "Physio", "bed", { role: "staff", preset: "trk-physio", lines: ["Up on the bed. Let's have a look.", "Ice after. Ten minutes, not five."] })];
    case "cafe": return [pp(role("pal"), nm(role("pal"), "Your pal"), "Your pal", "table", { role: "fan", lines: ["Got you a tea. It's gone cold."] })];
    case "hotel-room": { const m = mate(0); return m ? [pp(m.id, m.name.split(" ").slice(-1)[0], "Room-mate", "bed", { number: 6, lines: ["Can't sleep. You?"] })] : []; }
    case "team-coach": return [mate(1), mate(2)].filter(Boolean).map((m, i) => pp(m!.id, m!.name.split(" ").slice(-1)[0], "Team-mate", i ? "back" : "seat", { number: [9, 4][i], lines: ["Two hours of this. Cards?"] }));
    case "park-pitch": return [pp(role("pal"), nm(role("pal"), "Your pal"), "Your pal", "bench", { role: "fan", lines: ["Same as when we were twelve. Jumpers for posts."] })];
    case "away-tunnel": return [pp("steward", "Steward", "Steward", "steward", { role: "staff", wear: "hivis", lines: ["Two minutes, lads."] })];
    case "den-corner": return unlocksOf(c.life).has("den-visits") || !c.life ? [pp(role("kitman"), nm(role("kitman"), "Den"), "Kit man (visiting)", "bag", { role: "staff", preset: "trk-kit-man", lines: ["Thursday. Ten balls. Go on."] })] : [];
    case "cage-pitch": return [pp(role("legend"), nm(role("legend"), "The legend"), "Club legend", "gate", { role: "staff", lines: ["Never had one of these when I was a kid. We had a wall."] })];
    case "town-mural": return [pp(role("fan"), nm(role("fan"), "A fan"), "Painted it", "wall", { role: "fan", lines: ["Three weeks on a ladder, that."] })];
  }
}

export function placeOptions(c: CareerState, place: StoryPlaceId, o: { time?: PlaceTime; cast?: Record<string, string>; atSpot?: boolean } = {}): StoryPlaceOptions {
  const k = kitsOf(c.player.club, c.clubKits?.[c.player.club]).home;
  return {
    place, kit: { shirt: k.shirt, trim: k.trim }, club: c.player.club,
    away: { club: "Rovers", shirt: "#1d4ea0", trim: "#f4f4f0" },
    you: { name: `${c.player.firstName} ${c.player.lastName}`.trim(), number: c.squadNumber ?? 9 },
    people: placePeople(c, place, o.cast), has: unlocksOf(c.life), time: o.time, atSpot: o.atSpot, town: c.player.club,
  };
}

/** A talk's lines for the 3D place: his quoted words are his, the rest narration. */
function talkLines(lines: string[]): { who: "him" | "you" | "none"; text: string }[] {
  return lines.filter(Boolean).map((t) => ({ who: /^["“]/.test(t.trim()) ? "him" as const : "none" as const, text: t.replace(/^["“]|["”]$/g, "") }));
}

export default function StoryWorldPanel({ career, setCareer, storyView, toast }: {
  career: CareerState;
  setCareer: (c: CareerState) => void;
  /** The story screen now (useStory().view): a talk with a 3D place gets the "hold it in 3D" button. */
  storyView: unknown;
  toast: (t: string) => void;
}) {
  const [open, setOpen] = useState<Open | null>(null);
  const [offer, setOffer] = useState<StoryBuild | null>(null);
  const seen = useRef(new Set<string>());
  // a story earns an offer: its card comes up once (this visit)
  const offers = useMemo(() => openOffers(career), [career]);
  useEffect(() => {
    const fresh = offers.find((o) => !seen.current.has(o.id));
    if (fresh) { seen.current.add(fresh.id); setOffer(fresh); }
  }, [offers]);
  // the URL (stills)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const pl = q.get("place") as StoryPlaceId | null;
    if (pl && STORY_PLACES[pl]) {
      const m = q.get("moment") ? momentById(q.get("moment")!) : null;
      const base = placeOptions(career, pl, { time: (q.get("time") as PlaceTime) || undefined, atSpot: q.get("spot") === "1" });
      const opts = m ? { ...base, people: m.cast.map((x) => base.people.find((p) => p.spot === x.spot) ?? { id: x.id, name: x.name.replace(/[{}]/g, ""), title: x.title, spot: x.spot, role: x.role, wear: x.id === "steward" ? "hivis" as const : undefined }) } : base;
      const talk = q.get("talk") === "1" && opts.people[0] ? { with: opts.people[0].id, lines: [...(opts.people[0].lines ?? []).map((t) => ({ who: "him" as "him" | "you", text: t })), { who: "you" as "him" | "you", text: "Go on then." }] } : null;
      setOpen({ k: "place", opts: { ...opts, film: q.get("film") === "1" }, moment: m, talk, bare: q.get("bare") === "1" });
    }
    const kt = q.get("kart");
    if (kt) {
      const b = q.get("bot");
      if (kt === "track") { const r = buildIt(career, "kart-track", { force: true }); if (r.ok) setCareer(r.career); }
      setOpen({ k: "kart", bot: b === null ? null : Number(b) });
    }
    const of = q.get("offer");
    if (of && BUILD_BY_ID.get(of)) setOffer(BUILD_BY_ID.get(of)!);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const v = storyView as { k?: string; b?: { event?: { place?: string; speaker?: string }; cast?: Record<string, string> }; live?: { lines?: string[] } } | null;
  const talkPlace = v && (v.k === "talk" || v.k === "card") ? storyPlaceFor(v.b?.event?.place) : null;
  const built = builtThings(career);
  const pay = (b: StoryBuild, force: boolean) => {
    const r = buildIt(career, b.id, { force });
    if (r.ok) { setCareer(r.career); toast(b.price ? `Built: ${b.name}. ${MONEY_SIGN}${formatMoney(r.paid)} paid.` : `${b.name}: it's yours.`); setOffer(null); }
    else toast(r.why === "money" ? `Not enough money: ${MONEY_SIGN}${formatMoney(r.short ?? 0)} short.` : r.why === "built" ? "Already built." : "No story has offered it yet.");
  };
  const placeOf = (b: StoryBuild) => (b.place === "kart-track" ? null : b.place);

  return (
    <>
      <Panel title="Story places and builds" note="Job N: the rooms stories talk in, and the things a story builds">
        {talkPlace && (
          <div style={{ marginBottom: 8 }}>
            <Btn main onClick={() => {
              const opts = placeOptions(career, talkPlace, { cast: v?.b?.cast, atSpot: true });
              const speaker = v?.b?.event?.speaker ? v.b?.cast?.[v.b.event.speaker] : undefined;
              const lead = opts.people[0];
              const people = speaker && lead ? [{ ...lead, id: speaker, name: personInfo(career, speaker)?.short ?? lead.name }] : opts.people;
              setOpen({ k: "place", opts: { ...opts, people }, talk: { with: people[0]?.id ?? "", lines: talkLines(v?.live?.lines ?? []) } });
            }}>▶ Hold this talk in 3D: {STORY_PLACES[talkPlace].name}</Btn>
          </div>
        )}
        <Label>Rooms (every career)</Label>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {STORY_PLACE_IDS.filter((id) => !STORY_PLACES[id].unlock).map((id) => <Btn key={id} onClick={() => setOpen({ k: "place", opts: placeOptions(career, id) })}>{STORY_PLACES[id].name}</Btn>)}
        </div>
        <Label>Story moments (small cut scenes in them)</Label>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {MOMENTS.map((m) => <Btn key={m.id} onClick={() => { const base = placeOptions(career, m.place); setOpen({ k: "place", opts: { ...base, people: m.cast.map((x) => base.people.find((p) => p.spot === x.spot) ?? { id: x.id, name: x.name.replace(/[{}]/g, ""), title: x.title, spot: x.spot, role: x.role, wear: x.id === "steward" ? "hivis" as const : undefined }) }, moment: m }); }}>{m.line.split(":")[0]}</Btn>)}
        </div>
        <Label>Built by stories</Label>
        <div style={{ display: "grid", gap: 6 }}>
          {BUILDS.map((b) => {
            const has = built.some((x) => x.id === b.id), offered = offers.some((x) => x.id === b.id);
            return (
              <div key={b.id} style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ fontWeight: 800, minWidth: 150 }}>{b.name}</span>
                <span style={{ opacity: 0.7, fontSize: 12 }}>{b.price ? `${MONEY_SIGN}${formatMoney(b.price)}` : "given by the story"}</span>
                {has ? (b.place === "kart-track" ? <Btn main onClick={() => setOpen({ k: "kart", bot: null })}>🏎 Race the squad</Btn> : <Btn main onClick={() => setOpen({ k: "place", opts: placeOptions(career, placeOf(b)!) })}>Go there</Btn>)
                  : <>
                    {offered && <Btn main onClick={() => setOffer(b)}>Offered: see it</Btn>}
                    <Btn onClick={() => pay(b, true)}>Build it (test)</Btn>
                    {placeOf(b) && <Btn onClick={() => setOpen({ k: "place", opts: placeOptions(career, placeOf(b)!) })}>Preview</Btn>}
                  </>}
              </div>
            );
          })}
        </div>
        <Note>Money {MONEY_SIGN}{formatMoney(career.money)}. A story offers a build when it gets there (the karting team day, the-wall&apos;s mural, legends-boots&apos;s cage); the hundred-balls corner is given by its ending. &quot;Build it (test)&quot; builds it here without the story. Nobody has seen these on a phone yet.</Note>
      </Panel>

      {offer && !open && (
        <div data-build-offer style={{ position: "fixed", inset: 0, zIndex: 85, background: "rgba(0,0,0,.55)", display: "grid", placeItems: "end center", padding: 12 }} onClick={() => setOffer(null)}>
          <div className="dd" onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 390, padding: "18px 16px", borderRadius: 18, background: "linear-gradient(180deg,#13241b,#06110c)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.14)", color: "#fff" }}>
            <div className="dd-kick" style={{ color: "#f5b942", letterSpacing: ".14em", fontSize: 10 }}>THE STORY LEADS SOMEWHERE</div>
            <div className="dd-anton" style={{ fontSize: 28, lineHeight: 1.05, marginTop: 6, textTransform: "uppercase" }}>{offer.name}</div>
            <div style={{ marginTop: 10, fontSize: 14, fontWeight: 600, lineHeight: 1.4, color: "rgba(255,255,255,.9)" }}>{offer.offer}</div>
            <div style={{ marginTop: 8, fontSize: 13, color: "rgba(255,255,255,.7)" }}>{offer.use}</div>
            <div style={{ marginTop: 8, fontSize: 12, color: "rgba(255,255,255,.6)" }}>Where: {offer.where} · You have {MONEY_SIGN}{formatMoney(career.money)}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <button type="button" className="dd-ghost" data-offer-no style={{ flex: 1, height: 46, borderRadius: 12, fontWeight: 800 }} onClick={() => setOffer(null)}>Not now</button>
              <button type="button" className="dd-main" data-offer-yes disabled={(career.money ?? 0) < offer.price} style={{ flex: 1.4, height: 46, borderRadius: 12, fontWeight: 900, fontSize: 15, opacity: (career.money ?? 0) < offer.price ? 0.5 : 1 }} onClick={() => pay(offer, false)}>Build it · {MONEY_SIGN}{formatMoney(offer.price)}</button>
            </div>
            {(career.money ?? 0) < offer.price && <div style={{ marginTop: 8, fontSize: 12, color: "#fca5a5" }}>{MONEY_SIGN}{formatMoney(offer.price - (career.money ?? 0))} short. It stays on offer.</div>}
          </div>
        </div>
      )}

      {open?.k === "place" && (
        <StoryPlace3D opts={open.opts} talk={open.talk ?? null} moment={open.moment ?? null} bare={open.bare}
          onUse={(id) => { if (id === "ball-bag") toast("His hundred: the drill opens from the kit man's story (Talk to the kit man)."); }}
          onTalkEnd={() => toast("The talk carries on in the story.")}
          onClose={() => setOpen(null)} />
      )}
      {open?.k === "kart" && (
        <KartRace drivers={kartDrivers(career, career.squad[0]?.id)} title={unlocksOf(career.life).has("kart-track") ? "Your track" : "Team day"} sub="Three laps"
          banner={unlocksOf(career.life).has("kart-track") ? `${career.player.lastName.toUpperCase()} RACEWAY` : "KART TRACK"} bot={open.bot}
          onDone={() => setOpen(null)} onClose={() => setOpen(null)} />
      )}
    </>
  );
}

export { MOMENTS };
