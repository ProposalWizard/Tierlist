"use client";
/**
 * KEY ITEMS ON THE TEST PAGE (job S, 28 Nov 2026): /star-life-dev's "Key items" panel. Plays the three key items
 * end to end on the test career, nothing saved (stories are off in the real career, lib/star/life/flag.ts):
 *
 *  - the brass key (On commentary's last day) → a season on, at that club, the story "The old club room":
 *    "Show him the key" turns it, the moment plays, the room is yours to walk into;
 *  - Den's ball bag (A hundred balls in the dark) → his garden corner: tap the bag, his hundred as a drill on
 *    the real match engine (HundredDrill);
 *  - the stopped watch (The stopped watch) → a season on, the pocket's "Wear it to the match": the steward knows
 *    it, the legends' lounge opens.
 *
 * URL (stills): ?keys=fresh|ready|used gives all three (fresh: just now; ready: a season ago; used: opened),
 * &pocket=<key id> opens the pocket on it (&still=1 holds the 3D), &keyplace=<room> opens a key's room (&spot=1,
 * &talk=1), &keystory=1 opens the old club room story's first beat, ?keymoment=key|watch plays that key's moment.
 */
import { useEffect, useRef, useState } from "react";
import { Panel, Btn, Label, Note } from "@/components/admin/broadcast/BroadcastPage";
import type { CareerState } from "@/lib/star/types";
import { KEY_ITEMS, pocketOf, stampKeys, turnKey, type PocketItem } from "@/lib/star/life/keyItems";
import { UNLOCK_BY_ID, clubSlug, grantUnlocks, unlocksOf } from "@/lib/star/life/unlocks";
import { lifeWeek, meet, ROLE_ID } from "@/lib/star/life/people";
import { cloneLife } from "@/lib/star/life/director";
import { placeOptions } from "@/lib/star/world3d/storyPlaces/cast";
import { momentById, type StoryMoment } from "@/lib/star/world3d/storyStage";
import type { StoryPlaceOptions } from "@/lib/star/world3d/storyPlaces/scene";
import StoryPlace3D from "./StoryPlace3D";
import KeyItemsPocket from "./KeyItemsPocket";
import HundredDrill from "./HundredDrill";

const GIVER: Record<string, string> = { "item-brass-key": ROLE_ID.legend, "item-dens-ball-bag": ROLE_ID.kitman, "item-stopped-watch": ROLE_ID.legend };
const CALLS = ["\"Ten.\"", "\"Twenty.\"", "\"That's thirty.\"", "\"Forty.\"", "\"Fifty.\"", "\"Sixty.\"", "\"Seventy.\"", "\"Eighty.\"", "\"Ninety.\"", "\"And a hundred.\""];

/** Give a key on the test career as its story would: in the pocket, stamped `seasonsAgo` back, the giver met. */
export function giveKeyTest(c: CareerState, id: string, seasonsAgo = 0): CareerState {
  if (!c.life) return c;
  const life = cloneLife(c.life);
  const now = lifeWeek(c);
  const giver = GIVER[id] ?? ROLE_ID.legend;
  meet(life, giver, Math.max(0, now - seasonsAgo * 50));
  const added = grantUnlocks(life, [id, ...(id === "item-dens-ball-bag" ? ["hundred-balls-corner"] : [])]);
  stampKeys(life, added, { week: Math.max(0, now - seasonsAgo * 50), club: clubSlug(c.player.club), giver });
  return { ...c, life };
}
/** Use a key on the test career (the condition skipped with `force`). */
export function turnKeyTest(c: CareerState, id: string, force = false): { career: CareerState; opened: string | null } {
  if (!c.life) return { career: c, opened: null };
  const life = cloneLife(c.life);
  const u = turnKey(life, id, { now: lifeWeek(c), club: clubSlug(c.player.club), force });
  return { career: { ...c, life }, opened: u?.name ?? null };
}

/** A moment names its people by role words ("legend", "steward"; the place finds "club:legend" by it): put the
 *  career's people on the spots the moment starts them on (their own ids, names and looks stay). */
function castForMoment(people: StoryPlaceOptions["people"], m: StoryMoment): StoryPlaceOptions["people"] {
  return m.cast.map((x) => {
    const p = people.find((q) => q.id === x.id || q.id.endsWith(`:${x.id}`)) ?? people.find((q) => q.spot === x.spot);
    return p ? { ...p, spot: x.spot } : { id: x.id, name: x.name.replace(/[{}]/g, ""), title: x.title, spot: x.spot, role: x.role, wear: x.id === "steward" ? "hivis" as const : undefined };
  });
}

type Open =
  | { k: "pocket"; open?: string; still?: boolean }
  | { k: "place"; opts: StoryPlaceOptions; moment?: StoryMoment | null; turn?: string; bare?: boolean; talk?: { with: string; lines: { who: "him" | "you" | "none"; text: string }[] } | null }
  | { k: "drill" };

export default function KeyItemsPanel({ career, setCareer, toast, openStory }: {
  career: CareerState;
  setCareer: (c: CareerState) => void;
  toast: (t: string) => void;
  /** Open a story's beat now (useStory().act.openAt). */
  openStory: (arc: string, beat: string, base?: CareerState) => void;
}) {
  const [open, setOpen] = useState<Open | null>(null);
  const careerRef = useRef(career);
  careerRef.current = career;
  const now = lifeWeek(career), club = clubSlug(career.player.club);
  const pocket = pocketOf(career.life, now, club);
  const has = unlocksOf(career.life);

  /** The moment a key opens its place, played in the place as it was BEFORE (the door shut, no plate). */
  const playMoment = (c: CareerState, keyId: string) => {
    const k = KEY_ITEMS.find((x) => x.id === keyId)!;
    const place = keyId === "item-brass-key" ? "old-club-room" : "legends-lounge";
    const m = momentById(keyId === "item-brass-key" ? "the-key-turns" : "the-watch-at-the-door");
    const before = new Set(unlocksOf(c.life)); before.delete(k.opens);
    const opts = placeOptions(c, place, {});
    const film = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("film") === "1";
    setOpen({ k: "place", opts: { ...opts, film, has: before, people: m ? castForMoment(opts.people, m) : opts.people }, moment: m, turn: keyId });
  };
  const onPocketUse = (it: PocketItem) => {
    if (it.key.by.kind === "pocket") playMoment(career, it.key.id);
  };
  const onPocketGo = (it: PocketItem) => {
    if (it.key.by.kind === "place") setOpen({ k: "place", opts: placeOptions(career, it.key.by.place as "den-corner", {}) });
  };
  const onPlaceUse = (id: string) => {
    const o = open?.k === "place" ? open : null;
    // the moment's turn: the key opens its place for good, at the instant the door goes or the plate goes on
    if ((id === "moment:unlock" || id === "moment:your-chair") && o?.turn) {
      const r = turnKeyTest(careerRef.current, o.turn, true);
      setCareer(r.career);
      if (r.opened) toast(`Unlocked · ${r.opened}`);
      return;
    }
    if (id === "ball-bag") {
      const c = careerRef.current;
      const it = pocketOf(c.life, lifeWeek(c), clubSlug(c.player.club)).find((x) => x.key.id === "item-dens-ball-bag");
      if (!it) { toast("A ball bag would go here. You haven't got one."); return; }
      if (it.state === "ready") { const r = turnKeyTest(c, it.key.id); setCareer(r.career); if (r.opened) toast(`Unlocked · ${r.opened}`); }
      setOpen({ k: "drill" });
    }
  };

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const ks = q.get("keys");
    let c = career;
    if (ks) {
      for (const k of KEY_ITEMS) c = giveKeyTest(c, k.id, ks === "fresh" ? 0 : 1);
      if (ks === "used") for (const k of KEY_ITEMS) c = turnKeyTest(c, k.id, true).career;
      setCareer(c);
    }
    const p = q.get("pocket");
    if (p) setOpen({ k: "pocket", open: p, still: q.get("still") === "1" });
    // a key's room, with the keys given first (&spot=1 starts on your spot, &talk=1 his lines as a talk)
    const kp = q.get("keyplace") as "old-club-room" | "legends-lounge" | "den-corner" | null;
    if (kp) {
      const opts = placeOptions(c, kp, { atSpot: q.get("spot") === "1" });
      const p0 = opts.people[0];
      setTimeout(() => setOpen({ k: "place", opts: { ...opts, film: q.get("film") === "1" }, talk: q.get("talk") === "1" && p0 ? { with: p0.id, lines: [...(p0.lines ?? []).map((t) => ({ who: "him" as const, text: t })), { who: "you" as const, text: "It's some room." }] } : null }), 0);
    }
    // the key's story, its first beat, with the keys given first
    if (q.get("keystory") === "1") setTimeout(() => openStory("arc-the-old-club-room", "ocr-1-door", c), 0);
    const km = q.get("keymoment");
    if (km === "room") { const opts = placeOptions(c, "old-club-room", {}), m = momentById("the-old-room")!; setTimeout(() => setOpen({ k: "place", opts: { ...opts, film: q.get("film") === "1", people: castForMoment(opts.people, m) }, moment: m }), 0); }
    else if (km) setTimeout(() => playMoment(c, km === "watch" ? "item-stopped-watch" : "item-brass-key"), 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Panel title="Key items" note="Job S: things a story gives you that open something later">
        <Btn main onClick={() => setOpen({ k: "pocket" })}>🗝 Open the pocket ({pocket.length})</Btn>
        <Label>Give a key (as its story would)</Label>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {KEY_ITEMS.map((k) => <Btn key={k.id} onClick={() => { setCareer(giveKeyTest(career, k.id)); toast(`In your pocket: ${UNLOCK_BY_ID.get(k.id)?.name}`); }}>{UNLOCK_BY_ID.get(k.id)?.name}</Btn>)}
          <Btn onClick={() => { setCareer({ ...career, season: career.season + 1 }); toast(`A season later: season ${career.season + 1}.`); }}>+1 season</Btn>
        </div>
        <Label>Use them</Label>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <Btn main onClick={() => openStory("arc-the-old-club-room", "ocr-1-door")}>Story: the old club room</Btn>
          <Btn onClick={() => playMoment(career, "item-brass-key")}>Moment: the key turns</Btn>
          {has.has("old-club-room") && <Btn onClick={() => setOpen({ k: "place", opts: placeOptions(career, "old-club-room", {}) })}>Walk in: the old club room</Btn>}
          {has.has("old-club-room") && <Btn onClick={() => { const o = placeOptions(career, "old-club-room", {}), m = momentById("the-old-room")!; setOpen({ k: "place", opts: { ...o, people: castForMoment(o.people, m) }, moment: m }); }}>Moment: the room, opened</Btn>}
          <Btn onClick={() => setOpen({ k: "place", opts: placeOptions(career, "den-corner", {}) })}>The garden corner (tap the bag)</Btn>
          <Btn onClick={() => playMoment(career, "item-stopped-watch")}>Moment: the watch at the door</Btn>
          {has.has("legends-lounge") && <Btn onClick={() => setOpen({ k: "place", opts: placeOptions(career, "legends-lounge", {}) })}>Walk in: the legends&apos; lounge</Btn>}
        </div>
        <Note>{pocket.length ? pocket.map((x) => `${x.unlock.name}: ${x.state}`).join(" · ") : "Nothing in the pocket yet."} A key waits for its condition (a season on, the club it came at, the one who gave it still in your life). Nobody has seen this on a phone yet.</Note>
      </Panel>

      {open?.k === "pocket" && (
        <div style={{ position: "fixed", inset: 0, zIndex: 85, display: "grid", placeItems: "center", background: "rgba(0,0,0,.6)" }}>
          <div style={{ position: "relative", width: "100%", maxWidth: 390, height: "min(844px, 100dvh)", overflow: "hidden" }}>
            <KeyItemsPocket career={career} open={open.open} still={open.still} onClose={() => setOpen(null)} onUse={onPocketUse} onGo={onPocketGo} />
          </div>
        </div>
      )}
      {open?.k === "place" && (
        <StoryPlace3D opts={open.opts} moment={open.moment ?? null} talk={open.talk ?? null} bare={open.bare} onUse={onPlaceUse} onClose={() => setOpen(null)} />
      )}
      {open?.k === "drill" && (
        <div style={{ position: "fixed", inset: 0, zIndex: 90, background: "#05070d", overflowY: "auto" }}>
          <HundredDrill career={career} title="His hundred, in your garden" seed0={career.season * 977 + career.week * 31} extraDist={0}
            calls={CALLS} callerName="He" best={0} canAbandon
            onDone={(r) => { toast(`His hundred: ${r.tens ?? 0}.`); setOpen(null); }} fill={(s) => s} />
        </div>
      )}
    </>
  );
}
