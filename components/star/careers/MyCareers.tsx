"use client";

/**
 * YOUR CAREERS (card D1; Harry, 28 Dec 2026: "in general D is confusing and looks bad - think it needs a big revamp"; 29 Dec:
 * "your grounds but change the name and make it so it's your 3d character at that time in the save").
 *
 * One page for everything about saves, the way a player thinks of them: three careers. A tap plays one. Under each name
 * one small line: Saved, Saving, or Only on this phone with the one button that fixes it. The three dots hold the rest:
 * go back to an earlier save, send us a problem, delete (a clear question, then Undo). With every place taken, New
 * career opens this same page and each card asks "Replace?" instead (card E3).
 *
 * What happens to a save is ways.ts: the game's own functions, a copy always kept first.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import { thisDeviceKind, type SaveClash, type SaveSlotSummary } from "@/lib/star/storage";
import { CAREERS_TITLE, bringBack, careerPlace, earlierRows, firstNameOf, placeLine, places, pointWords, stateLine, version, type Place } from "@/lib/star/myCareers/cards";
import { NOT_CHANGED, askDelete, askGoBack, askReplace, twoVersions, wontOpen } from "@/lib/star/myCareers/messages";
import { keepOther, problemReport, realWays, type CareersWays } from "@/lib/star/myCareers/ways";
import type { OnlineCheck, OnlineSlot } from "@/lib/star/onlineSlots";
import type { AccountBackups } from "@/lib/star/accountBackups";
import { deviceName, type DeviceKind } from "@/lib/star/saveClash";
import { whenWords } from "@/lib/star/saveBackups";
import { TEAM_EMAIL } from "@/lib/star/tellUs";
import { pitchFont } from "@/components/star/ui/pitchFont";
import SaveMessage, { GoldButton } from "./SaveMessage";
import { DotsMenu, EarlierPage, ProblemCard, TwoSides, type CareersLookProps, type Overlay } from "./parts";
import { Careers } from "./looks";
import { GroundBack, YouArt, useWide } from "./pictures";
import "../menu/mainMenu.css";
import "./careers.css";

export interface MyCareersProps {
  scope: string;
  saves: SaveSlotSummary[];
  activeSlot: number;
  /** The career on screen (the active place's), newer than what is stored. */
  currentCareer: CareerState | null;
  /** "replace": New career was tapped with every place taken. */
  mode?: "play" | "replace";
  onPlay: (slot: number) => void;
  onNew: (slot: number) => void;
  /** Deletes it, a copy kept first (app/star-dev/page.tsx handleDeleteSave). */
  onDelete: (slot: number) => void;
  /** False: no copy could be kept, nothing changed. */
  onReplace: (slot: number, wanted: () => boolean) => Promise<boolean>;
  /** `career` is the save in `slot` now. */
  onRestored: (slot: number, career: CareerState) => void;
  onSavesChanged: () => void;
  /** Leaves for Google; comes back with a line only when it could not start. */
  onSignIn?: () => Promise<{ message: string } | void> | void;
  onClose: () => void;
  /** Playing on a guest account: kept where only this browser finds it, so to the player it is not saved yet. */
  guest?: boolean;
  /** Made-up careers for the test page. */
  ways?: CareersWays;
  /** Admins only: the test career, at the foot of the page. */
  foot?: React.ReactNode;
  /** Test page: open on one of the page's own cards. */
  startWith?: Overlay;
}

export default function MyCareers(q: MyCareersProps) {
  const { saves, activeSlot, currentCareer, scope } = q;
  const ways = useMemo(() => q.ways ?? realWays(scope), [q.ways, scope]);
  const replace = q.mode === "replace";
  const [check, setCheck] = useState<OnlineCheck>("checking");
  const [online, setOnline] = useState<OnlineSlot[] | null>(null);
  const [away, setAway] = useState<Record<number, CareerState | null>>({});
  const [account, setAccount] = useState<AccountBackups | null>(null);
  const [version_, setVersion] = useState(0);
  const [trying, setTrying] = useState<ReadonlySet<number>>(new Set());
  const [over, setOver] = useState<Overlay | null>(q.startWith ?? null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [said, setSaid] = useState<{ words: string; undo?: () => void } | null>(null);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const again = () => setVersion((v) => v + 1);

  // ── what the account says ──
  const ask = useCallback(() => {
    void ways.online().then((a) => {
      if (!live.current) return;
      setOnline(a.check === "ok" ? a.slots : null); setCheck(a.check);
      if (a.check === "ok") void ways.account().then((b) => { if (live.current) setAccount(b); });
    });
  }, [ways]);
  useEffect(() => { ask(); }, [ask]);
  // a career this phone does not have yet: its whole self, so its card looks like the others
  useEffect(() => {
    for (const o of online ?? []) {
      if (!o.live || !saves.find((s) => s.slot === o.slot)?.empty || away[o.slot] !== undefined) continue;
      setAway((x) => ({ ...x, [o.slot]: null }));
      void ways.onlineCareer(o.slot).then((c) => { if (live.current && c) setAway((x) => ({ ...x, [o.slot]: c })); });
    }
  }, [online, saves, away, ways]);
  // the small line under each name moves by itself
  useEffect(() => { const t = setInterval(again, 4000); return () => clearInterval(t); }, []);

  // whole saves are big: read again only when the list says something changed
  const listKey = JSON.stringify(saves);
  const stored = useMemo(() => Object.fromEntries(saves.map((s) => [s.slot, s.empty || s.wontOpen ? null : ways.peek(s.slot)])) as Record<number, CareerState | null>, [listKey, ways]); // eslint-disable-line react-hooks/exhaustive-deps
  const careers = useMemo(() => {
    const all: Record<number, CareerState | null> = {};
    for (const s of saves) all[s.slot] = s.wontOpen ? null : s.empty ? away[s.slot] ?? null : (s.slot === activeSlot && currentCareer) || stored[s.slot];
    return all;
  }, [listKey, stored, away, activeSlot, currentCareer]); // eslint-disable-line react-hooks/exhaustive-deps
  const cards = useMemo(() => places({ saves, activeSlot, careers, online, check }), [listKey, activeSlot, careers, online, check]); // eslint-disable-line react-hooks/exhaustive-deps
  const device: DeviceKind = ways.device(), signedIn = ways.signedIn() && !q.guest;
  const lines = useMemo(() => new Map(cards.filter((p) => p.kind === "career").map((p) => [p.slot, stateLine(p, {
    signedIn, canSignIn: !!q.onSignIn, device, mustChoose: ways.mustChoose(p.slot), trying: trying.has(p.slot), times: p.career && !p.away ? ways.times(p.slot, p.career) : null,
  })])), [cards, trying, version_, signedIn, device, ways, q.onSignIn]);
  const rowsOf = useCallback((slot: number) => ways.rows(slot, account, careers[slot] ?? null), [ways, account, careers, listKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const backs = useMemo(() => new Map(cards.filter((p) => p.kind === "new").map((p) => [p.slot, bringBack(rowsOf(p.slot), ways.now())])), [cards, rowsOf, ways]);

  // ── what a tap does ──
  const place = over ? cards.find((p) => p.slot === over.slot) ?? null : null;
  /** Replace is still wanted: closing the question while the copy is being kept calls it off. */
  const wanted = useRef(false);
  const shut = () => { wanted.current = false; setOver(null); setNote(null); setBusy(null); };
  const say = (words: string, undo?: () => void) => setSaid({ words, undo });
  useEffect(() => { if (!said) return; const t = setTimeout(() => setSaid(null), said.undo ? 9000 : 4000); return () => clearTimeout(t); }, [said]);

  const put = async (slot: number, id: string, current: CareerState | null): Promise<string | null | false> => {
    const r = await ways.restore(id, account, current);
    if (!live.current) return false;
    if (!r.ok) return false;
    q.onRestored(r.slot, r.career); q.onSavesChanged(); setOnline((o) => o?.filter((x) => x.slot !== slot) ?? null); again();
    setTimeout(() => { if (live.current) ask(); }, 2500);
    return r.kept?.id ?? null;
  };
  const undoTo = (slot: number, id: string, current: () => CareerState | null, name: string) => () => { setSaid(null); void put(slot, id, current()).then((ok) => say(ok === false ? NOT_CHANGED : `${name} is back`)); };

  const play = (p: Place) => {
    if (p.kind === "wont-open") { setOver({ kind: "wont-open", slot: p.slot }); return; }
    if (p.kind === "no-signal") { setCheck("checking"); ask(); return; }
    if (p.kind === "asking") return;
    if (p.kind === "new") { q.onNew(p.slot); return; }
    if (replace) { setOver({ kind: "replace", slot: p.slot }); return; }
    q.onPlay(p.slot);
  };
  const fix = (p: Place) => {
    const f = lines.get(p.slot)?.fix;
    if (f === "sign-in") void Promise.resolve(q.onSignIn?.()).then((r) => { if (r && live.current) say(r.message); });
    else if (f === "choose") void choose(p.slot);
    else if (f === "again" && p.career) {
      setTrying((t) => new Set(t).add(p.slot));
      void ways.again(p.slot, p.playing ? currentCareer : null).catch(() => {}).then(() => { if (!live.current) return; setTrying((t) => { const n = new Set(t); n.delete(p.slot); return n; }); again(); ask(); });
    }
  };
  /** The career as it is this second: the one on screen, or what is stored (another tab may have played on). */
  const fresh = (p: Place) => (p.playing && currentCareer) || (p.away ? p.career : ways.peek(p.slot) ?? p.career);
  const remove = (p: Place) => {
    const c = fresh(p), id = c ? ways.keepFirst(p.slot, c) : null;
    // one that only the account has: the game cannot copy it, so with no copy here it is not deleted
    if (!c || (p.away && !id)) { setNote(NOT_CHANGED); return; }
    shut();
    q.onDelete(p.slot);
    if (p.away) setAway((x) => ({ ...x, [p.slot]: null }));
    setOnline((o) => o?.filter((x) => x.slot !== p.slot) ?? null);
    setTimeout(() => { if (live.current) ask(); }, 1500);
    if (id) say(`${p.name} deleted`, undoTo(p.slot, id, () => null, p.name));
  };

  // two careers, or two versions of one, want the same place
  const [clash, setClash] = useState<SaveClash | null>(null);
  const choose = async (slot: number) => {
    const r = await ways.clash(slot).catch(() => null);
    if (!live.current || !r) return;
    if ("one" in r) { if (r.one) q.onRestored(slot, r.one); q.onSavesChanged(); ask(); return; }
    setClash(r); setOver({ kind: "two", slot });
  };
  const keep = (side: "local" | "cloud", other: "spare" | "backup") => {
    if (!clash) return;
    const c = ways.keep(clash, side, other);
    if (!c) { setNote(NOT_CHANGED); return; }
    q.onRestored(clash.slot, c); q.onSavesChanged();
    setOnline((o) => o?.filter((x) => x.slot !== clash.slot) ?? null);
    setTimeout(() => { if (live.current) ask(); }, 2500);
    setClash(null); shut(); again();
    say(other === "spare" ? "Both are kept" : `${careerPlace(0, c).name} kept. The other is in earlier saves`);
  };

  // Escape: closes what is on top, then the page
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key !== "Escape") return; e.stopPropagation(); if (over) shut(); else q.onClose(); };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  });

  const look: CareersLookProps = { cards, lines, backs, replace, onTap: play, onFix: fix, onDots: (p) => setOver({ kind: "menu", slot: p.slot }), onBringBack: (p) => {
    const b = backs.get(p.slot); if (b) void put(p.slot, b.id, null).then((ok) => say(ok === false ? NOT_CHANGED : `${b.playerName} is back`));
  } };
  const now = ways.now(), wide = useWide();
  /** The career a message is about, across its top. */
  const art = place?.career ? <YouArt career={place.career} /> : undefined;

  return (
    <div className={`mm-root yc-root ${pitchFont.variable}`} data-yc-load="" data-wide={wide ? "" : undefined} data-yc-replace={replace ? "" : undefined}>
      <GroundBack p={cards.find((p) => p.playing && p.kind === "career") ?? cards.find((p) => p.kind === "career") ?? null} wide={wide} him={false} />
      <header className="kst-bar">
        <button type="button" className="yc-back" onClick={q.onClose} aria-label="Back"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 4.500L7.500 12l7.500 7.500" /></svg></button>
        <h1 className="mm-display">{replace ? <>All three are taken<small>Pick one to replace</small></> : CAREERS_TITLE}</h1>
      </header>
      <Careers {...look} />
      {q.foot && <div className="yc-foot">{q.foot}</div>}

      {said && <div className="yc-said" role="status"><span>{said.words}</span>{said.undo && <button type="button" data-yc-undo onClick={said.undo}>Undo</button>}</div>}

      {over && place && over.kind === "menu" && (
        <DotsMenu name={place.name || "This career"} line={placeLine(place)} earlier={rowsOf(place.slot).length > 0}
          last={(() => { const t = place.career && !place.away ? ways.times(place.slot, place.career) : null; const at = Math.max(t?.online?.at ?? 0, t?.device ?? 0); return at > 0 ? `Last saved ${lower(whenWords(at, now))}` : null; })()}
          onEarlier={() => setOver({ kind: "earlier", slot: place.slot })} onProblem={() => setOver({ kind: "problem", slot: place.slot })} onDelete={() => setOver({ kind: "delete", slot: place.slot })} onClose={shut} />
      )}
      {over && place && over.kind === "delete" && <SaveMessage art={art} m={askDelete(place.name)} note={note} onMain={() => remove(place)} onQuiet={shut} />}
      {over && place && over.kind === "replace" && (
        <SaveMessage art={art} m={askReplace(place.name)} busy={busy} note={note} onQuiet={shut} onMain={() => {
          setBusy("One moment"); setNote(null);
          wanted.current = true;
          void q.onReplace(place.slot, () => wanted.current && live.current).catch(() => false).then((ok) => { if (!live.current) return; setBusy(null); if (!ok) setNote(NOT_CHANGED); });
        }} />
      )}
      {over && place && over.kind === "problem" && (
        <ProblemCard name={place.name} onClose={shut} email={TEAM_EMAIL} onSend={(words) => ways.report(problemReport(words, place.name, placeLine(place), place.slot))} />
      )}
      {over && over.kind === "earlier" && place && (
        <EarlierPage name={place.name} place={place} rows={earlierRows(rowsOf(over.slot), ways.decode, now)} onClose={shut} onPick={(r) => setOver({ kind: "go-back", slot: over.slot, id: r.id, title: r.title })} />
      )}
      {over && place && over.kind === "go-back" && (
        <SaveMessage art={art} m={askGoBack(over.title)} busy={busy} note={note} onQuiet={() => { setNote(null); setOver({ kind: "earlier", slot: over.slot }); }} onMain={() => {
          const was = fresh(place), slot = over.slot, id = over.id;
          setBusy("One moment"); setNote(null);
          void put(slot, id, was).then((kept) => {
            if (!live.current) return;
            setBusy(null);
            if (kept === false) { setNote(NOT_CHANGED); return; }
            shut();
            const now_ = ways.decode(id);
            say(`Back at ${over.title}`, kept ? undoTo(slot, kept, () => ways.peek(slot) ?? now_, was ? pointWords(was) : "It") : undefined);
          });
        }} />
      )}
      {over && place && over.kind === "wont-open" && (
        <SaveMessage m={{ ...wontOpen(firstNameOf(place.name) === "Your player" ? "" : place.name), ...(place.awayBroken ? { quiet: "Not now" } : {}) }} busy={busy} note={note} onClose={shut}
          onQuiet={() => {
            if (place.awayBroken) { shut(); return; }
            if (!ways.moveAside(place.slot)) { setNote(NOT_CHANGED); return; }
            shut(); q.onSavesChanged(); q.onNew(place.slot);
          }}
          onMain={() => {
            if (note?.startsWith("Thanks")) { ways.fileOf(place.slot); return; }
            setBusy("Sending"); void ways.tellWontOpen(place.slot, place.awayBroken).then((ok) => { if (!live.current) return; setBusy(null); setNote(ok ? "Thanks. We are looking into it." : `Couldn't send. Email ${TEAM_EMAIL} instead.`); });
          }}>
          {note?.startsWith("Thanks") ? (place.awayBroken ? <GoldButton onClick={shut}>OK</GoldButton> : <GoldButton onClick={() => { ways.fileOf(place.slot); }}>Keep the file too</GoldButton>) : undefined}
        </SaveMessage>
      )}
      {over && over.kind === "two" && clash && (
        <Clash clash={clash} device={device} now={now} note={note} onKeep={keep} onLater={() => { setClash(null); shut(); }} />
      )}
    </div>
  );
}

/** The two that want one place, as cards side by side. */
export function Clash({ clash, device, now, note, onKeep, onLater }: { clash: SaveClash; device: DeviceKind; now: number; note?: string | null; onKeep: (side: "local" | "cloud", other: "spare" | "backup") => void; onLater: () => void }) {
  const here = deviceName(device), there = clash.cloud.device ? deviceName(clash.cloud.device) : null, spare = clash.spareSlot !== null;
  return (
    <TwoSides m={twoVersions(careerPlace(0, clash.local.career).name, sameCareer(clash), spare)}
      a={version(clash.slot, clash.local.career, `This ${here}`, clash.local.savedAt, now)}
      b={version(clash.slot, clash.cloud.career, there && there !== here ? `Your ${there}` : "The other one", clash.cloud.savedAt, now)}
      note={note} onKeep={(side) => onKeep(side, "backup")} onBoth={spare ? () => onKeep("local", "spare") : undefined} onLater={onLater} />
  );
}

/** The same choice in place of the game, when a career that opens turns out to be two (app/star-dev/page.tsx). */
export function ClashAtLoad({ scope, clash, onKeep, onLater }: { scope: string; clash: SaveClash; onKeep: (side: "local" | "cloud", other: "spare" | "backup") => void; onLater: () => void }) {
  const [note, setNote] = useState<string | null>(null), wide = useWide();
  return (
    <div className={`mm-root yc-root ${pitchFont.variable}`} data-yc-load="" data-wide={wide ? "" : undefined}>
      <GroundBack p={careerPlace(clash.slot, clash.local.career)} wide={wide} him={false} />
      <Clash clash={clash} device={thisDeviceKind()} now={Date.now()} note={note} onLater={onLater}
        onKeep={(side, other) => { if (other === "backup" && !keepOther(scope, clash, side)) { setNote(NOT_CHANGED); return; } onKeep(side, other); }} />
    </div>
  );
}

const lower = (s: string) => (/^(Today|Yesterday)/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
export function sameCareer(c: SaveClash): boolean {
  const a = c.local.career.player, b = c.cloud.career.player;
  return a.firstName === b.firstName && a.lastName === b.lastName && a.startYear === b.startYear;
}
