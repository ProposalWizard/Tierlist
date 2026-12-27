"use client";

/**
 * THE STORY'S MATCHES, ANY OF THEM, WITHOUT THE STORY ROUND THEM. A list of the seventeen; tap one to play it from
 * its kick-off card, or tap one kick to play only that.
 *
 *   /star-story-match-dev                          the list
 *   /star-story-match-dev?m=derby1                 a whole match
 *   /star-story-match-dev?m=derby1&moment=boo      one kick of it
 *   /star-story-match-dev?m=sunday&moment=winner&party=1   only its celebration, stood still (window.__smParty.frameSeek)
 *   /star-story-match-dev?m=sunday&moment=winner&career=1&matchbody=new   the same chance as a career match draws it
 *
 * What the story would remember by then (which penalty taker, what went in before) is a few switches on the list.
 * Nothing is saved.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Btn, Note, Panel, PanelGrid, Pill } from "@/components/admin/broadcast/BroadcastPage";
import bookJson from "@/lib/star/storyMode/book.json";
import "@/components/star/storyMode/match/storyMatch.css";
import type { FlagValue, StoryBook, StoryMatch as Match } from "@/lib/star/storyMode/types";

const StoryMatch = dynamic(() => import("@/components/star/storyMode/match/StoryMatch"), { ssr: false });
const Party = dynamic(() => import("@/components/star/storyMode/match/Party"), { ssr: false });
const CareerKick = dynamic(() => import("./CareerKick"), { ssr: false });
const book = bookJson as unknown as StoryBook;
const ALL = Object.values(book.matches);
const WHO = { you: "Jamie", marv: "Marv", ellis: "Ellis" } as Record<string, string>;
const minute = (m: string) => (/^\d+$/.test(m) ? `${m}'` : m);

/** What a `when` in the script asks for, turned into the flag that makes it true ("picked.fifth=marv"). */
const flagsFor = (m: Match, moment?: string): Record<string, FlagValue> => {
  const q = m.moments.find((x) => x.id === moment) ?? m.moments[0], w = q?.when;
  const e = w ? /^([\w.]+)=(\w+)$/.exec(w) : null;
  return e ? { [e[1]]: e[2] } : {};
};
/** The moments this way through the story has (the story does the same: run.ts matchFor). */
const cut = (m: Match, f: Record<string, FlagValue>): Match => ({ ...m, moments: m.moments.filter((q) => { const e = q.when ? /^([\w.]+)=(\w+)$/.exec(q.when) : null; return !e || String(f[e[1]]) === e[2]; }) });

export default function StoryMatchDev() {
  const [open, setOpen] = useState<{ m: string; moment?: string; n: number } | null>(null);
  const [last, setLast] = useState<{ m: string; results: Record<string, boolean> } | null>(null);
  const [honest, setHonest] = useState(true);
  const [read, setRead] = useState(false);
  const [party, setParty] = useState(false);
  const [career, setCareer] = useState(false);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search), m = p.get("m");
    if (m && book.matches[m]) setOpen({ m, moment: p.get("moment") ?? undefined, n: 0 });
    setParty(p.has("party"));
    setCareer(p.has("career"));
    setRead(true);
  }, []);

  const play = (m: string, moment?: string) => {
    window.history.replaceState(null, "", `?m=${m}${moment ? `&moment=${moment}` : ""}`);
    setOpen((o) => ({ m, moment, n: (o?.n ?? 0) + 1 }));
  };
  const back = useCallback(() => { window.history.replaceState(null, "", window.location.pathname); setOpen(null); }, []);
  const flags = useMemo(() => (open ? { ...flagsFor(book.matches[open.m], open.moment), "picked.ref": honest ? "honest" : "cheat" } : {}), [open, honest]);
  const match = useMemo(() => (open ? cut(book.matches[open.m], flags) : null), [open, flags]);
  const done = useCallback((results: Record<string, boolean>) => { setOpen((o) => { if (o) setLast({ m: o.m, results }); return null; }); }, []);

  if (open?.moment && career) return <CareerKick m={open.m} moment={open.moment} />;
  if (open && match && party) {
    const q = match.moments.find((x) => x.id === open.moment);
    return q ? <div className="sm"><Party matchId={match.id} momentId={q.id} as={q.as === "marv" || q.as === "ellis" ? q.as : "you"} yours={match.number} play still onReady={() => {}} onDone={() => {}} /></div> : null;
  }
  if (open && match) {
    return (
      <>
        <StoryMatch key={`${open.m}-${open.moment ?? ""}-${open.n}`} match={match} flags={flags} onDone={done} only={open.moment} />
        <button type="button" onClick={back} aria-label="Back to the list" data-sm-leave
          style={{ position: "fixed", left: 10, top: "calc(8px + env(safe-area-inset-top))", zIndex: 95, width: 36, height: 36, borderRadius: 8, background: "rgba(5,7,10,.72)", color: "#f4ecdc", fontSize: 18, lineHeight: "36px" }}>✕</button>
      </>
    );
  }
  return (
    <BroadcastPage title="Story matches" sub="Every kick of the story, on the real match in 3D. Tap a match, or one kick of it.">
      {last ? (
        <Panel title={`${book.matches[last.m].title}`} note="how it went">
          <Note>{book.matches[last.m].moments.filter((q) => q.id in last.results).map((q) => `${minute(q.minute)} ${q.id}: ${last.results[q.id] ? "yes" : "no"}`).join(" · ")}</Note>
          <Btn main onClick={() => play(last.m)}>Play it again</Btn>
        </Panel>
      ) : null}
      <Panel title="What the story remembers" note="only the last match uses it">
        <Pill on={honest} onClick={() => setHonest(true)}>You told the referee</Pill> <Pill on={!honest} onClick={() => setHonest(false)}>You kept quiet</Pill>
      </Panel>
      <div data-ready={read} />
      <PanelGrid min={340}>
        {ALL.map((m) => (
          <Panel key={m.id} title={`${m.chapter}. ${m.title}`} note={m.id}>
            <Btn main onClick={() => play(m.id)}>Play the match</Btn>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
              {m.moments.map((q) => (
                <Btn key={q.id} onClick={() => play(m.id, q.id)} title={q.what}>{minute(q.minute)} {q.id}: {WHO[q.as]}, {q.kind}</Btn>
              ))}
            </div>
          </Panel>
        ))}
      </PanelGrid>
      <PageGuide page="/star-story-match-dev" />
    </BroadcastPage>
  );
}
