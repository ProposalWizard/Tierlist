/** What needs you, at the top of the plan. What went wrong has a line of its own; what waits for a yes or a look has one line together, and its own page behind it. Nothing shows when nothing needs you. */
import { CalendarX, CircleAlert, CircleCheck, Copy, Gauge, Hand, PlugZap, ScanEye, Sparkles, Trash2, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { PLATFORM } from "../../../../shared/lists";
import type { Ask, PostView } from "../../../../shared/types";
import { Answer, Button, ButtonLink, copy, Dialog, IconButton, jobText, Notice, PlatformMark, toast, Who } from "../../kit";
import { useAct, useQ, type ResultOf } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { many } from "../../lib/words";
import css from "./plan.module.css";

interface Line { key: string; icon: LucideIcon; tone?: "bad" | "warn" | "good"; what: ReactNode; /** Goes on after `what`. On a phone it is a line of its own. */ more?: string; act: ReactNode }
/** A video. On a phone its title is cut to one line, so the reason under it always fits. */
const Name = ({ v }: { v: { code: string; title: string } }) => <b className={css.name}>{v.code} {v.title}</b>;
const DAY = 86_400_000;
const capital = (s: string) => (/^v\d/.test(s) ? s : s.charAt(0).toUpperCase() + s.slice(1));
/** "tomorrow, 18:00", for in the middle of a sentence. */
const inside = (at: string) => at.replace(/^(To|Yes)/, (x) => x.toLowerCase());

/** `room`: how many lines show before "Show all". */
export function Needs({ room, small }: { room: number; /** On a phone. */ small: boolean }) {
  const { may } = useSpace(), when = useWhen(), q = useQ("today", {}), [all, setAll] = useState(false), [yes, setYes] = useState<string | null>(null), [jobs, setJobs] = useState(false);
  const lines = useMemo(() => (q.data ? linesOf(q.data, may, when, small, { yes: setYes, jobs: () => setJobs(true) }) : []), [q.data, may, when, small]), shown = all || lines.length === room + 1 ? lines : lines.slice(0, room), asked = q.data?.needYes.find((p) => p.id === yes), mine = useRef<string | null>(null);
  // Somebody else said yes, or cancelled it, while the window was open.
  useEffect(() => { if (!yes || !q.data || asked) return; setYes(null); if (mine.current !== yes) toast("That post is not waiting for a yes any more."); }, [yes, asked, q.data]);
  return (
    <>
      {lines.length > 0 && (
        <section className={css.needs} aria-label="Needs you">
          <ul>{shown.map((l) => <li key={l.key}><l.icon aria-hidden className={l.tone && css[l.tone]} /><p>{l.what}{l.more && <span> {small ? capital(l.more) : l.more}</span>}</p>{l.act}</li>)}</ul>
          {lines.length > room + 1 && <Button text small onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${lines.length}`}</Button>}
        </section>
      )}
      {asked && <Approve p={asked} onYes={() => { mine.current = asked.id; }} onClose={() => setYes(null)} />}
      {jobs && <Jobs onClose={() => setJobs(false)} />}
    </>
  );
}

/** The first thing that stops this from going out, in one short sentence. */
export const stopOf = (p: PostView) => [...p.problems, ...p.targets.flatMap((t) => t.problems)].find((x) => x.level === "stop")?.text.split(/(?<=[.!?])\s/)[0];
function linesOf(d: ResultOf<"today">, may: { edit: boolean; approve: boolean; own: boolean }, when: ReturnType<typeof useWhen>, small: boolean, open: { yes: (id: string) => void; jobs: () => void }): Line[] {
  const postTab = (id: string) => `/video/${id}?tab=post`, soon = Date.now() + DAY;
  // A booked post goes on sending the version it got its yes for, also when a newer one came in.
  const old = (id: string) => d.next.find((p) => p.video.id === id && p.newer && p.at);
  const review = d.toReview.map((v): Line & { soon: boolean } => { const was = old(v.id); return { key: `r${v.id}`, icon: ScanEye, what: <Name v={v} />, more: `v${v.latest?.n ?? ""} is ready to review.${was ? ` v${was.version.n} goes out ${inside(when.at(was.at!))}.` : ""}`, soon: !!was && was.at! < soon, act: <ButtonLink small href={`/video/${v.id}?tab=review`}>Review</ButtonLink> }; }); if (!may.edit) return review;
  const yes = d.needYes.map((p): Line & { soon: boolean } => {
    const stop = p.missed ? "Its time has gone by without a yes." : p.at == null ? "It needs a time first." : stopOf(p), more = stop ? (small ? stop : `can't go out yet. ${stop}`) : `${may.approve ? "needs your yes" : "is waiting for a yes"}. ${when.at(p.at!)}.${p.newer ? ` It has v${p.version.n}, and v${p.newer.n} is newer.` : ""}`;
    return { key: `y${p.id}`, icon: stop ? CircleAlert : CircleCheck, tone: p.missed ? "bad" : "warn", what: <Name v={p.video} />, more, soon: p.at != null && p.at < soon, act: may.approve && !stop ? <Button small onClick={() => open.yes(p.id)}>Approve</Button> : <ButtonLink small href={postTab(p.video.id)}>{stop ? "Fix it" : "Open"}</ButtonLink> };
  });
  const low = (n: number | null | undefined) => (n == null ? undefined : `The first one is for ${inside(when.at(n))}.`), first = d.needYes.reduce<number | null>((x, p) => (p.at != null && !p.missed && (x == null || p.at < x) ? p.at : x), null);
  const yeses = yes.length < 2 ? yes : [{ key: "yes", icon: CircleCheck, tone: "warn" as const, what: <b>{yes.length} posts {may.approve ? "need your yes" : "wait for a yes"}.</b>, more: low(first), soon: yes.some((l) => l.soon), act: <ButtonLink small href="/ready">See them</ButtonLink> }];
  const looks = review.length < 2 ? review : [{ key: "look", icon: ScanEye, what: <b>{review.length} cuts to look at.</b>, soon: review.some((l) => l.soon), act: <ButtonLink small href="/edits">See them</ButtonLink> }];
  return [
    // It was stopped, and the platform still puts it out by itself, or did.
    ...(d.takeOff ?? []).map((x): Line => { const there = PLATFORM[x.account.platform].name, ahead = x.at != null && x.at > Date.now(), at = x.at == null ? "" : inside(when.at(x.at)); return { key: `o${x.id}`, icon: CircleAlert, tone: "bad", what: <Name v={x.video} />, more: small ? (ahead ? `${there} would still put it out ${at}.` : `may be out on ${there}, and should not be.`) : ahead ? `should not go out on ${x.account.name} any more, but ${there} still has it set for ${at}.` : `should not be out on ${x.account.name}, but it may be. The hub can't take it off.`, act: <ButtonLink small href={x.link ?? postTab(x.video.id)}>{x.link ? `Open ${there}` : "Open"}</ButtonLink> }; }),
    ...d.byHand.flatMap((p) => p.targets.filter((t) => t.state === "hand").map((t): Line => ({ key: `h${t.id}`, icon: Hand, tone: "bad", what: <Name v={p.video} />, more: `${small ? "by hand" : "goes up by hand"} on ${t.account.name}${p.at ? `, due ${inside(when.at(p.at))}` : ""}.`, act: <ButtonLink small href={`/calendar?hand=${t.id}`}>Post it</ButtonLink> }))),
    ...d.failed.map((p): Line => { const bad = p.targets.filter((t) => t.state === "failed"); return { key: `f${p.id}`, icon: CircleAlert, tone: "bad", what: <Name v={p.video} />, more: `did not post on ${bad.map((t) => t.account.name).join(" and ")}. ${bad[0]?.error ?? ""}`, act: <ButtonLink small href={postTab(p.video.id)}>Fix it</ButtonLink> }; }),
    ...yeses.filter((l) => l.soon), ...looks.filter((l) => l.soon),
    ...(d.nothingToday ? [{ key: "none", icon: CalendarX, tone: "warn" as const, what: <b>{d.planned.length ? "Nothing is scheduled for today yet." : "Nothing is going out today."}</b>, more: d.planned.length === 1 ? `${d.planned[0]!.code} ${d.planned[0]!.title} is planned.` : d.planned.length ? `${d.planned.length} videos are planned.` : undefined, act: d.planned.length === 1 ? <ButtonLink small href={`/video/${d.planned[0]!.id}`}>Open</ButtonLink> : <ButtonLink small href="/calendar">Calendar</ButtonLink> }] : []),
    ...d.lost.map((a): Line => ({ key: `a${a.id}`, icon: PlugZap, tone: "bad", what: <b>{a.name}</b>, more: "has to be connected again.", act: <ButtonLink small href="/accounts">Connect</ButtonLink> })),
    ...yeses.filter((l) => !l.soon), ...looks.filter((l) => !l.soon),
    ...(d.waitingForClaude ? [{ key: "jobs", icon: Sparkles, what: <b>{many(d.waitingForClaude, "job")} for Claude</b>, more: "on the list.", act: <Button small onClick={open.jobs}>See {d.waitingForClaude === 1 ? "it" : "them"}</Button> }] : []),
    ...(d.allowance != null && may.own ? [{ key: "allowance", icon: Gauge, tone: "warn" as const, what: <b>{Math.round(d.allowance * 100)}% of today's free allowance is used.</b>, more: "If it runs out, posts stop until midnight.", act: <ButtonLink small href="/settings?tab=space">Settings</ButtonLink> }] : []),
  ];
}

/* ------------------------------------------------ saying yes, with everything the yes covers in view */
export function Approve({ p, onYes, onClose, onDone = onClose }: { p: PostView; onYes: () => void; onClose: () => void; /** The yes is given. */ onDone?: () => void }) {
  const when = useWhen(), [why, setWhy] = useState<string | null>(null), act = useAct("post.approve", { says: (r) => `Approved. It goes out ${r.at ? inside(when.at(r.at)) : "now"}.`, failed: setWhy, done: onDone });
  const live = p.targets.filter((t) => t.state !== "cancelled"), same = new Map<string, typeof live>(); for (const t of live) { const k = JSON.stringify(t.text); same.set(k, [...(same.get(k) ?? []), t]); }
  const warns = [...new Set([...p.problems, ...live.flatMap((t) => t.problems)].filter((x) => x.level === "warn").map((x) => x.text))];
  return (
    <Dialog wide title={`${p.video.code} ${p.video.title}`} onClose={onClose} foot={<><ButtonLink href={`/video/${p.video.id}?tab=post`}>Change something</ButtonLink><Button go busy={act.busy} onClick={() => { setWhy(null); onYes(); void act.run({ id: p.id, seen: p.print }); }}>Yes, post it</Button></>}>
      {why && <Notice tone="bad">{why}</Notice>}
      <div className={css.yes}>
        <div className={css.reel}>{p.files.map((f) => (f.type.startsWith("video/") ? <video key={f.url} src={f.url} poster={p.video.poster ?? undefined} controls playsInline preload="metadata" /> : <img key={f.url} src={f.url} alt={`Picture of ${p.video.title}`} />))}</div>
        <div className="stack">
          <h3>{p.at ? when.at(p.at) : "Now"}</h3><p className="dim">Version {p.version.n}</p>
          {p.newer && <Notice tone="warn" action={<ButtonLink small href={`/video/${p.video.id}?tab=review`}>Watch it</ButtonLink>}>Version {p.newer.n} is newer, and it isn't in this post.</Notice>}
          {warns.map((w) => <Notice key={w} tone="warn">{w}</Notice>)}
          {[...same.values()].map((ts) => <div key={ts[0]!.id} className={css.words}><p>{ts.map((t) => <span key={t.id}><PlatformMark platform={t.account.platform} />{t.account.name}</span>)}</p>{ts[0]!.text.title && <b>{ts[0]!.text.title}</b>}{ts[0]!.text.text ? <div>{ts[0]!.text.text}</div> : !ts[0]!.text.title && <div className="dim">No words</div>}</div>)}
        </div>
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------ what waits for a Claude */
const JOBS: Record<Ask["kind"], string> = { script: "Write the script", words: "Write the words for each account", cover: "Make the cover", swipe: "Write up this example", notes: "Work through the notes", read: "Read the results", other: "Something else" };
function Jobs({ onClose }: { onClose: () => void }) {
  const space = useSpace(), when = useWhen(), { name } = usePeople(), q = useQ("asks.list", { open: true }), drop = useAct("ask.drop"), back = useAct("ask.open"), [, go] = useLocation();
  const off = async (id: string) => { if (await drop.run({ id })) toast("Taken off the list.", { label: "Undo", go: () => void back.run({ id }) }); };
  const text = (a: ResultOf<"asks.list">[number]) => jobText(space, { kind: a.kind, job: a.text || `${JOBS[a.kind]}.`, video: a.video, swipe: a.swipe });
  return (
    <Dialog title="Jobs for Claude" onClose={onClose} foot={<><Button onClick={onClose}>Close</Button>{!!q.data?.length && <Button go icon={Copy} onClick={() => void copy(`In our content hub (${location.origin}), profile ${space.name}, these jobs wait for Claude. Take them one by one, do the work with the hub's own tools, save it there and mark each one done.\n\n${q.data.map((a, i) => `${i + 1}. ${a.text || JOBS[a.kind]}${a.video ? ` Video ${a.video.code} "${a.video.title}" (${a.video.id}).` : a.swipe ? ` Saved example "${a.swipe.title}" (${a.swipe.id}).` : ""} [job ${a.id}]`).join("\n")}`, "Copied. Paste it into your Claude.")}>Copy all for your Claude</Button>}</>}>
      <Answer of={q} lines={3}>{(l) => (l.length ? <ul className={css.jobs}>{l.map((a) => (
        <li key={a.id}>
          <div><b>{a.text || JOBS[a.kind]}</b><p className="dim">{a.video && <button type="button" onClick={() => { onClose(); go(`/video/${a.video!.id}`); }}>{a.video.code} {a.video.title}</button>}{a.swipe && <span>{a.swipe.title}</span>}{(a.forId || a.forLabel) && <span>For {a.forLabel ?? `${name(a.forId)}'s Claude`}</span>}<Who id={a.by} label={a.label} /><span>{when.ago(a.at)}</span>{a.state === "taken" && <span className={css.good}>{a.takenBy} is on it</span>}</p></div>
          <IconButton icon={Copy} label="Copy it for your Claude" onClick={() => void copy(text(a), "Copied. Paste it into your Claude.")} />{space.may.edit && <IconButton icon={Trash2} label="Take it off the list" onClick={() => void off(a.id)} />}
        </li>))}</ul> : <p>The list is empty.</p>)}</Answer>
    </Dialog>
  );
}
