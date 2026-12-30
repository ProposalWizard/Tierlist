"use client";

/** The pieces of the careers page: the small line, the three dots, their card, and the pages behind them. */
import { useState } from "react";
import OurTrophy, { trophyDrawScale } from "../menu/OurTrophy";
import type { BackupRow } from "@/lib/star/saveBackups";
import { FIX_WORDS, type Earlier, type Place, type StateLine, type Version } from "@/lib/star/myCareers/cards";
import type { Message } from "@/lib/star/myCareers/messages";
import SaveMessage, { GoldButton } from "./SaveMessage";
import { GroundBack, GroundPicture, useWide } from "./pictures";

export type Overlay =
  | { kind: "menu" | "delete" | "replace" | "problem" | "earlier" | "wont-open" | "two"; slot: number }
  | { kind: "go-back"; slot: number; id: string; title: string };

export interface CareersLookProps {
  cards: Place[];
  lines: Map<number, StateLine>;
  /** An empty place's last career, while it can be brought back. */
  backs: Map<number, BackupRow | null>;
  replace: boolean;
  onTap: (p: Place) => void;
  onFix: (p: Place) => void;
  onDots: (p: Place) => void;
  onBringBack: (p: Place) => void;
}

const S = { fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
export function State({ s, onFix }: { s: StateLine; onFix: () => void }) {
  return (
    <span className="yc-state" data-state={s.state}>
      <span className="yc-state-w">
        {s.state === "saved" ? <svg width="14" height="14" viewBox="0 0 24 24" {...S}><path d="M4.500 12.500l5 5 10-11" /></svg>
          : s.state === "saving" ? <i className="yc-spin" aria-hidden /> : <svg width="14" height="14" viewBox="0 0 24 24" {...S} strokeWidth={2.4}><rect x="6.500" y="2.500" width="11" height="19" rx="2.600" /></svg>}
        {s.words}
      </span>
      {s.fix && <button type="button" className="yc-fix" data-yc-fix={s.fix} onClick={onFix}>{FIX_WORDS[s.fix]}</button>}
    </span>
  );
}

export function Dots({ p, onDots }: { p: Place; onDots: (p: Place) => void }) {
  return (
    <button type="button" className="yc-dots" aria-label={`More for ${p.name || "this career"}`} data-yc-dots={p.slot} onClick={() => onDots(p)}><i /><i /><i /></button>
  );
}

/** What you have won, biggest first. */
export function Cups({ p, height, most }: { p: Place; height: number; most: number }) {
  if (!p.trophies.length) return null;
  const show = p.trophies.slice(0, p.trophies.length > most ? most - 1 : most), more = p.trophies.length - show.length;
  return (
    <span className="yc-cups" aria-label={`Won: ${p.trophies.map((t) => (t.count > 1 ? `${t.count} × ${t.name}` : t.name)).join(", ")}`}>
      {show.map((t) => <span key={t.name}><OurTrophy name={t.name} height={Math.round(height * trophyDrawScale(t.name))} />{t.count > 1 && <i>{t.count}</i>}</span>)}
      {more > 0 && <b>+{more}</b>}
    </span>
  );
}

// ── behind the dots ────────────────────────────────────────────────────────

export function DotsMenu({ name, line, last, earlier, onEarlier, onProblem, onDelete, onClose }: { name: string; line: string; last: string | null; earlier: boolean; onEarlier: () => void; onProblem: () => void; onDelete: () => void; onClose: () => void }) {
  return (
    <div className="yc-over" role="dialog" aria-modal="true" aria-label={name} onClick={onClose}>
      <div className="yc-msg yc-menu" data-yc-message="menu" onClick={(e) => e.stopPropagation()}>
        <h2 className="mm-display">{name}</h2>
        <p>{line}{last && <small>{last}</small>}</p>
        {earlier && <button type="button" className="yc-row" data-yc-do="earlier" onClick={onEarlier}>Go back to an earlier save</button>}
        <button type="button" className="yc-row" data-yc-do="problem" onClick={onProblem}>Report a problem</button>
        <button type="button" className="yc-row yc-row-bad" data-yc-do="delete" onClick={onDelete}>Delete career</button>
        <button type="button" className="kst-quiet" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

export function EarlierPage({ name, place, rows, onPick, onClose }: { name: string; place: Place; rows: Earlier[]; onPick: (r: Earlier) => void; onClose: () => void }) {
  const wide = useWide();
  return (
    <div className="yc-page" role="dialog" aria-modal="true" aria-label="Earlier saves" data-yc-earlier data-wide={wide ? "" : undefined}>
      <GroundBack p={place} wide={wide} />
      <header className="kst-bar">
        <button type="button" className="yc-back" onClick={onClose} aria-label="Back"><svg width="22" height="22" viewBox="0 0 24 24" {...S} strokeWidth={2.6}><path d="M15 4.500L7.500 12l7.500 7.500" /></svg></button>
        <h1 className="mm-display">Earlier saves<small>{name}. Tap one to go back to it</small></h1>
      </header>
      <div className="yc-list"><div className="yc-rows">
        {rows.map((r) => (
          <button key={r.id} type="button" className="yc-earlier" disabled={!r.readable} onClick={() => onPick(r)}>
            <span><b>{r.title}</b><small>{r.who}</small><small>{r.when}</small></span>
            <svg width="20" height="20" viewBox="0 0 24 24" {...S} strokeWidth={2.6}><path d="M9 4.500l7.500 7.500L9 19.500" /></svg>
          </button>
        ))}
      </div></div>
    </div>
  );
}

export function ProblemCard({ name, onSend, onClose, email, max = 340, line }: { max?: number; line?: string; name: string; onSend: (words: string) => Promise<boolean>; onClose: () => void; email: string }) {
  const [words, setWords] = useState(""), [at, setAt] = useState<"write" | "sending" | "sent" | "failed">("write");
  const send = () => { if (!words.trim() || at === "sending") return; setAt("sending"); void onSend(words).catch(() => false).then((ok) => setAt(ok ? "sent" : "failed")); };
  return (
    <div className="yc-over" role="dialog" aria-modal="true" aria-label="Report a problem">
      <div className="yc-msg" data-yc-message="problem">
        <h2 className="mm-display">{at === "sent" ? "Thank you" : "What went wrong?"}</h2>
        <p>{at === "sent" ? "We read every one." : line ?? `With ${name}. A few words are enough.`}</p>
        {at !== "sent" && <textarea value={words} onChange={(e) => setWords(e.target.value)} maxLength={max} rows={4} aria-label="What went wrong" placeholder="My last match is missing" />}
        {at === "failed" && <p className="yc-msg-note" role="alert">Couldn&apos;t send. Email {email} instead.</p>}
        <GoldButton id="send" onClick={at === "sent" ? onClose : send} disabled={at === "sending" || (at !== "sent" && !words.trim())}>{at === "sent" ? "OK" : at === "sending" ? "Sending" : "Send"}</GoldButton>
        {at !== "sent" && <button type="button" className="kst-quiet" onClick={onClose}>Not now</button>}
      </div>
    </div>
  );
}

// ── two versions of a career ───────────────────────────────────────────────

export function TwoSides({ m, a, b, onKeep, onBoth, onLater, note, bare }: {
  m: Message; a: Version; b: Version; onKeep: (side: "local" | "cloud") => void; onBoth?: () => void; onLater: () => void; note?: string | null; bare?: boolean;
}) {
  const side = (v: Version, which: "local" | "cloud") => (
    <div className="yc-side" data-yc-side={which}>
      <div className="yc-side-pic"><GroundPicture p={v.place} wide={false} /><b className="yc-side-where">{v.where}</b></div>
      <b className="yc-side-name">{v.place.name}</b>
      <small>{v.line}</small>
      <small>{v.stats}</small>
      {v.when && <small className="yc-side-when">{v.when}</small>}
      <GoldButton small id={`keep-${which}`} onClick={() => onKeep(which)}>{m.main}</GoldButton>
    </div>
  );
  return (
    <SaveMessage m={{ ...m, quiet: "Not now" }} onMain={() => {}} onQuiet={onLater} note={note} wide bare={bare}>
      <div className="yc-two">{side(a, "local")}{side(b, "cloud")}</div>
      <p className="yc-two-foot">The other goes to earlier saves.</p>
      {onBoth && <button type="button" className="kst-quiet" data-yc-do="both" onClick={onBoth}>Keep both</button>}
    </SaveMessage>
  );
}
