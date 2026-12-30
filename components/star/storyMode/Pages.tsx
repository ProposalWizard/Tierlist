"use client";
/** The story's pages: the cover, the chapters, the endings, the end of a chapter, an ending and its credits. */
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import type { StoryBook, StoryState } from "@/lib/star/storyMode/types";
import { chapterIs, forkFor, forks, type Fork, type StorySave } from "@/lib/star/storyMode/save";
import { CHAPTER_MOOD, ENDINGS, Picture } from "./pictures";

const BackArrow = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 5l-7 7 7 7" /></svg>;
export const Back = ({ onClick, label = "Back" }: { onClick: () => void; label?: string }) => <button type="button" className="sty-back" onClick={onClick} aria-label={label} data-sty="back"><BackArrow /></button>;
export const StoryTitle = () => <h1 className="sty-display sty-title" aria-label="Half Each"><span className="a">Half</span><span className="b">Each</span></h1>;

/** Escape goes back, Enter presses the one big button (unless a button has the focus: then it presses that). */
function useKey(on: (k: string) => void) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !(e.key !== "Escape" && (e.target as Element | null)?.closest?.("button"))) on(e.key); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  });
}

export function Cover({ book, save, onPlay, onMap, onChapters, onEndings, onExit }: { book: StoryBook; save: StorySave; onPlay: () => void; onMap?: () => void; onChapters: () => void; onEndings: () => void; onExit?: () => void }) {
  const at = save.now ? book.chapters.find((c) => c.n === save.now!.chapter) : null;
  // the very start of the story, untouched, is not "carry on"
  const on = at && !(at.n === 1 && save.now!.at < 0 && save.now!.scene === at.scenes[0]);
  useKey((k) => { if (k === "Escape") onExit?.(); else if (k === "Enter") onPlay(); });
  return (
    <div className="sty-fill sty-cover" data-sty-page="cover">
      <Picture name="cover" mood="rain" />
      {onExit && <Back onClick={onExit} />}
      <div className="sty-cover-in">
        <StoryTitle />
        <p className="sty-tag">{book.line}</p>
        <button type="button" className="sty-go" onClick={onPlay} data-sty="play">
          <span><b className="sty-display">{on ? "Carry on" : "Play"}</b>{on && <small>Chapter {at!.n}, {at!.title}</small>}</span>
        </button>
        <div className="sty-links" style={{ marginTop: 6 }}>
          {onMap && <><button type="button" onClick={onMap} data-sty="map">Map</button><i aria-hidden /></>}
          <button type="button" onClick={onChapters} data-sty="chapters">Chapters</button><i aria-hidden />
          <button type="button" onClick={onEndings} data-sty="endings">Endings</button>
        </div>
      </div>
    </div>
  );
}

export function Chapters({ book, save, onPick, onBack }: { book: StoryBook; save: StorySave; onPick: (n: number) => void; onBack: () => void }) {
  const [ask, setAsk] = useState<number | null>(null);
  useKey((k) => { if (k === "Escape") { if (ask) setAsk(null); else onBack(); } });
  const fresh = !Object.keys(save.starts).length;
  const tap = (n: number, is: string) => { if (is === "done" && save.now && save.now.chapter !== n) setAsk(n); else onPick(n); };
  const title = (n: number) => book.chapters.find((c) => c.n === n)?.title;
  return (
    <div className="sty-page" data-sty-page="chapters">
      <Back onClick={onBack} />
      <div className="sty-head"><h2 className="sty-display">Chapters</h2></div>
      <div className="sty-cards">
        {book.chapters.map((c, i) => {
          const is = chapterIs(book, save, c.n), open = is === "done" || is === "now" || (fresh && c.n === 1);
          const teaser = i > 0 ? book.chapters[i - 1].next : book.line;
          return (
            <button key={c.n} type="button" className="sty-card" data-is={is} disabled={!open} onClick={() => tap(c.n, is)} data-chapter={c.n}>
              <Picture name={`ch${c.n}`} mood={CHAPTER_MOOD[c.n]?.mood} />
              <span className="n">{c.n}</span>
              <span className="state">{is === "done" ? "✓" : is === "now" ? "You are here" : open ? "Start" : <Lock />}</span>
              <span className="in">
                {is !== "locked" && <b className="sty-display">{c.title}</b>}
                <small>{is === "next" && !open ? teaser : c.when}</small>
              </span>
            </button>
          );
        })}
      </div>
      {ask !== null && (
        <div className="sty-sheet" style={{ position: "fixed" }}>
          <div>
            <h3 className="sty-display">{title(ask)} again?</h3>
            <p>You are in chapter {save.now?.chapter}. That one goes back to its start.</p>
            <button type="button" className="sty-go" onClick={() => onPick(ask)} data-sty="again"><b className="sty-display">Play chapter {ask}</b></button>
            <button type="button" className="sty-second" onClick={() => setAsk(null)}>Not now</button>
          </div>
        </div>
      )}
    </div>
  );
}
const Lock = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-label="Locked"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></svg>;

function EndingCards({ save }: { save: StorySave }) {
  return (
    <div className="sty-ends">
      {ENDINGS.map((e) => {
        const found = save.endings.includes(e.id);
        return (
          <div key={e.id} className="sty-endcard" data-found={found ? 1 : 0} data-ending={e.id}>
            {found && <Picture name={`end-${e.id}`} mood={e.mood} />}
            <div className="in">{found ? <b className="sty-display">{e.name}</b> : <p>{e.hint}</p>}</div>
          </div>
        );
      })}
    </div>
  );
}

export const FORK_WORDS: Record<Fork["id"], string> = { half: "Go back to half-time", wall: "Go back to the wall" };
/** The buttons that take you to where the story can still go another way. */
function ForkButtons({ book, save, onFork, onDone }: { book: StoryBook; save: StorySave; onFork: (f: Fork) => void; onDone?: () => void }) {
  const list = useMemo(() => forks(book, save), [book, save]);
  const all = save.endings.length >= ENDINGS.length;
  const best = all ? null : forkFor(list, save);
  const other = all ? null : list.find((f) => f !== best && f.endings.some((e) => !save.endings.includes(e) && !best?.endings.includes(e))) ?? null;
  if (!best && !onDone) return null;
  return (
    <div className="go">
      {best && <button type="button" className="sty-go" onClick={() => onFork(best)} data-sty={`fork-${best.id}`}><span><b className="sty-display">{FORK_WORDS[best.id]}</b><small>Chapter {best.st.chapter}, {book.chapters.find((c) => c.n === best.st.chapter)?.title}</small></span></button>}
      {other && <button type="button" className="sty-second" onClick={() => onFork(other)} data-sty={`fork-${other.id}`}>{FORK_WORDS[other.id]} (chapter {other.st.chapter})</button>}
      {onDone && <button type="button" className={best ? "sty-second" : "sty-go"} onClick={onDone} data-sty="done">{best ? "Done for now" : <b className="sty-display">Done</b>}</button>}
    </div>
  );
}

export function Endings({ book, save, onBack, onFork }: { book: StoryBook; save: StorySave; onBack: () => void; onFork: (f: Fork) => void }) {
  useKey((k) => { if (k === "Escape") onBack(); });
  return (
    <div className="sty-page" data-sty-page="endings">
      <Back onClick={onBack} />
      <div className="sty-head"><h2 className="sty-display">Endings</h2><small>{save.endings.length} of {ENDINGS.length}</small></div>
      <EndingCards save={save} />
      {save.endings.length > 0 && <div className="sty-found"><ForkButtons book={book} save={save} onFork={onFork} /></div>}
    </div>
  );
}

/** What you did in this chapter: the answers that matter, in the order you gave them. */
export function didIn(book: StoryBook, st: StoryState, chapter: number): { id: string; title: string; did: string }[] {
  return Object.entries(book.recaps).filter(([id, r]) => r.chapter === chapter && st.picked[id] && r.did[st.picked[id]]).map(([id, r]) => ({ id, title: r.title, did: r.did[st.picked[id]] }));
}

export function ChapterEnd({ book, st, chapter, next, onNext, onLeave }: { book: StoryBook; st: StoryState; chapter: number; next: number | null; onNext: () => void; onLeave: () => void }) {
  const c = book.chapters.find((x) => x.n === chapter)!, n = book.chapters.find((x) => x.n === next);
  const did = useMemo(() => didIn(book, st, chapter), [book, st, chapter]);
  useKey((k) => { if (k === "Escape") onLeave(); else if (k === "Enter" && n) onNext(); });
  return (
    <div className="sty-page" data-sty-page="chapter-end">
      <Back onClick={onLeave} label="Leave the story" />
      <div className="sty-did">
        <div className="top"><Picture name={`ch${c.n}`} mood={CHAPTER_MOOD[c.n]?.mood} /><div className="in"><small>Chapter {c.n}: {c.title}</small><h2 className="sty-display">What you did</h2></div></div>
        <ul>{did.map((d) => <li key={d.id}><small>{d.title}</small>{d.did}</li>)}</ul>
        {n && (
          <>
            <div className="sty-next"><Picture name={`ch${n.n}`} mood={CHAPTER_MOOD[n.n]?.mood} /><div className="in"><small>Next, chapter {n.n}</small><b className="sty-display">{n.title}</b><p>{c.next}</p></div></div>
            <button type="button" className="sty-go" onClick={onNext} data-sty="next"><b className="sty-display">Go on</b></button>
          </>
        )}
      </div>
    </div>
  );
}

/** The people, as the credits name them. The dog belongs to nobody (the Rec has one). */
const CREDITS = ["Jamie Rook", "Marv Devlin", "Gary Rook", "Dee Rook", "Cass Devlin", "Len", "Vic Amadi", "Ellis Crane", "Stu Garrity", "Nicky", "Clive", "Ray Tull", "Keith", "Baz", "The referee", "The steward", "Two reporters", "Somebody's dog"];

export function EndingName({ id, onDone }: { id: string; onDone: () => void }) {
  const e = ENDINGS.find((x) => x.id === id);
  useEffect(() => { const t = window.setTimeout(onDone, 5600); return () => clearTimeout(t); }, [onDone]);
  return <Skippable after={1.4} onSkip={onDone} page="ending-name"><div className="name sty-display">{e?.name ?? id}</div></Skippable>;
}
export function Credits({ onDone, seconds = 21 }: { onDone: () => void; seconds?: number }) {
  useEffect(() => { const t = window.setTimeout(onDone, seconds * 1000 + 300); return () => clearTimeout(t); }, [onDone, seconds]);
  return (
    <Skippable after={1.2} onSkip={onDone} page="credits">
      <div className="sty-roll" style={{ "--roll": `${seconds}s` } as CSSProperties}>
        <StoryTitle />
        {CREDITS.map((n) => <p key={n}>{n}</p>)}
        <p className="by">Written and made by<br />Knowitball</p>
      </div>
    </Skippable>
  );
}
/** A black page a tap goes past, once it has been up long enough to have been seen. */
function Skippable({ after, onSkip, page, children }: { after: number; onSkip: () => void; page: string; children: ReactNode }) {
  const [t0] = useState(() => performance.now());
  const go = () => { if (performance.now() - t0 > after * 1000) onSkip(); };
  useKey((k) => { if (k === " " || k === "Enter" || k === "Escape") go(); });
  return <div className="sty-end" data-sty-page={page} onClick={go}>{children}</div>;
}

export function Found({ book, save, onFork, onDone }: { book: StoryBook; save: StorySave; onFork: (f: Fork) => void; onDone: () => void }) {
  useKey((k) => { if (k === "Escape") onDone(); });
  return (
    <div className="sty-page" data-sty-page="found">
      <Back onClick={onDone} label="Back to the cover" />
      <div className="sty-found">
        <h2 className="sty-display">You found {save.endings.length} of {ENDINGS.length} endings</h2>
        <EndingCards save={save} />
        <ForkButtons book={book} save={save} onFork={onFork} onDone={onDone} />
      </div>
    </div>
  );
}
