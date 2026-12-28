"use client";

/**
 * 3D HOME — the test page (Harry, 9 Oct 2026: "imagine you actually had your
 * current house with all your stuff and that's where you change clothes").
 *
 * The same screen a career opens from the garden's house door or Home's
 * "Your house" (components/star/Home3D.tsx), on a made-up career: switch the
 * home (?tier=starter|flat|penthouse|house|villa|estate), an empty or a full
 * trophy cabinet, the look (?look=h|old), and the house look (?house=new|old:
 * rooms you walk through, or the one room). The wardrobe's choice stays on
 * this page; nothing is saved.
 * On the Broadcast frame (A-8, 20 Oct 2026): the house plays in the stage
 * box, its switches in the title bar; ?bare=1 or ?film=1 opens it full
 * screen as before. Approved 3D Scene Editor edits ticked for "the test
 * page" play here.
 */
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Btn, Pill } from "@/components/admin/broadcast/BroadcastPage";
import Home3D from "@/components/star/Home3D";
import "../star-3d-area-dev/stage3d.css";
import { setToonYou } from "@/lib/star/style3d/toon/bodies";

// the test player's name on the back of his Style A shirt (a career sets it from the save)
if (typeof window !== "undefined") {
  setToonYou({ name: "Player" });
  // ?extras=shades,cap-l4: the sunglasses and cap designs the shop does not sell yet, put on (lib/star/wearables.ts)
  setTryOn((new URLSearchParams(window.location.search).get("extras") ?? "").split(",").filter(Boolean));
}
import { setTryOn, DEFAULT_OUTFIT } from "@/lib/star/wearables";
import { makeInitialCareer } from "@/lib/star/careerFlow";
import { generateSquad } from "@/lib/star/squadData";
import { PREMIER_LEAGUE_CLUBS } from "@/lib/star/clubs";
import { LIFESTYLE_LEVELS, BOOT_LEVELS, baseIdOf } from "@/lib/star/shopDefaults";
import { SHOP_ITEMS } from "@/lib/star/shopData";
import { PASS_THINGS, handOver } from "@/lib/star/passThings";
import { HOME_TIERS, parseHomeTier, type HomeTier } from "@/lib/star/home3d/homes";
import type { OutfitChoice } from "@/lib/star/home3d/outfits";
import type { CareerState, StarPlayer } from "@/lib/star/types";
import { passTime, sleepClock } from "@/lib/star/life/clock";
import { applyThing } from "@/lib/star/life/houseActs";
import { withInvite } from "@/lib/star/life/dayPlan";
import { applyMirror, yourHairLook3d } from "@/lib/star/barber";
import { yourToonHead } from "@/lib/star/style3d/toon/bodies";

const TROPHIES = [
  { competition: "Premier League", n: 2 }, { competition: "Champions League", n: 1 }, { competition: "FA Cup", n: 3 },
  { competition: "League Cup", n: 1 }, { competition: "Europa League", n: 1 }, { competition: "Community Shield", n: 2 },
];
const AWARDS = [{ kind: "Golden Boot", n: 2 }, { kind: "Player of the Season", n: 1 }, { kind: "Player of the Month", n: 4 }];

export default function Home3DTestPage() {
  return <Suspense><Home3DTest /></Suspense>;
}

function Home3DTest() {
  const router = useRouter();
  const params = useSearchParams();
  const [tier, setTier] = useState<HomeTier>(parseHomeTier(params.get("tier")) ?? "house");
  const [full, setFull] = useState(params.get("trophies") !== "0");
  const [outfit, setOutfit] = useState<OutfitChoice | undefined>(undefined);
  const look = params.get("look");
  const [house, setHouse] = useState<"new" | "old">(params.get("house") === "old" ? "old" : "new");
  const lookH = look === "h" ? true : look === "old" ? false : undefined;

  const career = useMemo(() => {
    const player = { firstName: "Test", lastName: "Player", age: 24, skinTone: "medium", club: "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as unknown as StarPlayer;
    const c: CareerState = makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier");
    c.squad = generateSquad(7);
    const own = (base: string, level: number) => {
      const it = LIFESTYLE_LEVELS.find((l) => baseIdOf(l) === base && (l.level ?? 1) === level);
      return it ? [{ ...it }] : [];
    };
    c.ownedItems = full ? [...own("car-3", 5), ...own("suv", 3), ...own("classic", 3), ...own("car-1", 2),
      ...own("rolex", 1), ...own("gold", 1), ...own("diamond", 1), ...own("tv", 1), ...own("console", 1), ...own("gaming-pc", 1), ...own("music", 1), ...own("tablet", 1), ...own("art", 1), ...own("suit", 1), ...own("bike", 1),
      // the wardrobe's Extras rail: watches, chains and headphones at several levels (lib/star/wearables.ts)
      ...own("gold", 4), ...own("smartwatch", 2), ...own("silver", 3), ...own("silver", 5), ...own("headphones", 3), ...own("suit", 5), ...own("cap", 3), ...own("shades", 2)] : [];
    // ?own=tv,console,music: exactly these things from the shop (one of each), to see each one stand in the house
    const mine = params.get("own");
    if (mine !== null) c.ownedItems = SHOP_ITEMS.filter((i) => mine === "all" || mine.split(",").includes(baseIdOf(i))).map((i) => ({ ...i }));
    // ?won=all or trophy-wall,jet: the things you win on the Star Pass (lib/star/passThings.ts), as if claimed
    const won = params.get("won");
    if (won !== null) {
      c.ownedRewards = Object.keys(PASS_THINGS).filter((id) => won === "all" || won.split(",").includes(PASS_THINGS[id].base));
      c.ownedItems = handOver(c).ownedItems;
    }
    c.kibCans = full ? { basic: 6, premium: 3, elite: 1 } : { basic: 0, premium: 0, elite: 0 };
    const boot = BOOT_LEVELS.find((b) => baseIdOf(b) === "elite" && (b.level ?? 1) === 3);
    if (boot) c.currentBoot = { ...boot };
    c.trophies = full ? TROPHIES.flatMap((t) => Array.from({ length: t.n }, (_, i) => ({ season: i + 1, competition: t.competition, club: "Arsenal" }))) : [];
    c.awards = full ? AWARDS.flatMap((a) => Array.from({ length: a.n }, (_, i) => ({ season: i + 1, kind: a.kind, week: a.kind === "Player of the Month" ? 4 + i : undefined, detail: "" }))) : [];
    c.ballonDorWins = full ? 1 : 0;
    // ?wear=night, designer, hoodie …: the clothes he has on
    if (params.get("wear")) c.outfit = { ...DEFAULT_OUTFIT, casual: params.get("wear")! };
    if (outfit) c.outfit = outfit;
    c.energy = 60;
    // ?cut=crew.s.3.1.1: your hair and beard (lib/star/barber.ts's save), for the bathroom mirror's Shave / Trim / Tidy
    if (params.get("cut")) c.hair = params.get("cut")!;
    if (params.get("head")) c.player.head3d = params.get("head") as never;
    // ?at=1080: the clock starts at that minute of day 0 (18:00); else 09:00
    const at = Number(params.get("at"));
    return at > 9 * 60 ? passTime(c, at - 9 * 60) : c;
    // the wardrobe's choice is read once per home (the screen keeps it after that)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full, tier]);

  // the made-up career lives here while you play: the clock, things used, sleep and invites change it (as in a career)
  const [play, setPlay] = useState<CareerState>(career);
  useEffect(() => setPlay(career), [career]);
  // your look on your 3D player, as the career page sets it (the mirror's changes show at once)
  useEffect(() => { setToonYou({ head: yourToonHead(play.player), hairLook: yourHairLook3d(play, yourToonHead(play.player)) }); }, [play]);
  const btn: React.CSSProperties = { height: 28, padding: "0 9px", borderRadius: 999, border: "1px solid rgba(255,255,255,0.2)", background: "rgba(0,0,0,0.6)", color: "#fff", fontWeight: 800, fontSize: 11.5, cursor: "pointer" };
  const bare = params.get("bare") === "1" || params.get("film") === "1";
  const home = (
    <Home3D
      key={`${tier}-${full}-${house}`}
      career={play}
      tier={tier}
      onTime={(mins) => setPlay((c) => passTime(c, mins))}
      onUse={(thing, e) => setPlay((c) => applyThing(c, thing, e).career)}
      onSleep={() => setPlay((c) => sleepClock(c))}
      onInvite={(mateId, day, minute) => setPlay((c) => withInvite(c, day, mateId, minute).career)}
      onHair={(act) => setPlay((c) => applyMirror(c, act, yourToonHead(c.player)).career)}
      lookH={lookH}
      house={house}
      where="test"
      embedded={!bare}
      backLabel="3D places"
      onBack={() => router.push("/admin/star/g/places3d")}
      onDoor={() => router.push("/star-garden3d-dev?arrive=house")}
      onOutfit={setOutfit}
    />
  );
  if (!bare) {
    return (
      <>
        <BroadcastPage title="3D house" sub="Your house: the wardrobe and mirror, the trophy cabinet, your cars on the drive." width={1440}>
          <div className="s3-bar" data-home3d-dev>
            {HOME_TIERS.map((t) => <Pill key={t} on={tier === t} onClick={() => setTier(t)}>{t}</Pill>)}
            <Btn onClick={() => setFull((f) => !f)}>{full ? "Full cabinet" : "Empty cabinet"}</Btn>
            <Btn onClick={() => setHouse((h) => (h === "new" ? "old" : "new"))} title="Rooms you walk through (New), or the one room (Old)">House: {house === "new" ? "New" : "Old"}</Btn>
            <Btn href="/star-scene-editor-dev?place=house" title="Camera and light for the house">Scene editor ›</Btn>
          </div>
          <div className="s3-stage" data-house-look={house}>{home}</div>
        </BroadcastPage>
        <PageGuide page="/star-home3d-dev" corner="bottom-left" />
      </>
    );
  }
  return (
    <>
      {home}
      <div style={{ position: "fixed", top: 128, left: 12, right: 12, zIndex: 90, display: "flex", gap: 5, flexWrap: "wrap", ...(params.get("nobar") === "1" ? { display: "none" } : null) }} data-home3d-dev>
        {HOME_TIERS.map((t) => (
          <button key={t} onClick={() => setTier(t)} style={{ ...btn, background: tier === t ? "#facc15" : btn.background, color: tier === t ? "#111" : "#fff" }}>{t}</button>
        ))}
        <button onClick={() => setFull((f) => !f)} style={btn}>{full ? "Full cabinet" : "Empty cabinet"}</button>
        <button onClick={() => setHouse((h) => (h === "new" ? "old" : "new"))} style={btn} data-house-look={house}>House: {house === "new" ? "New" : "Old"}</button>
        <span style={{ ...btn, display: "inline-flex", alignItems: "center", cursor: "default" }} data-energy={play.energy}>Energy {play.energy}</span>
      </div>
      <PageGuide page="/star-home3d-dev" corner="bottom-left" />
    </>
  );
}
