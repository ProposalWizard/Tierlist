/** A post that has had its yes: each account with where it is, and what can still be done about it. */
import { ArrowUpRight, CalendarClock, Ellipsis, Hand, ImageIcon, ListPlus, Pencil, RotateCw, SkipForward, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "wouter";
import { TOO_LATE } from "../../../../shared/post";
import { soonWhen } from "../../../../shared/time";
import type { PostView, Published, TargetView } from "../../../../shared/types";
import { Button, ButtonLink, cx, IconButton, Menu, PlatformMark, sure, toast } from "../../kit";
import { useAct } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { many, short } from "../../lib/words";
import { PostNumbers } from "../results/PostNumbers";
import type { VideoData } from "../video/part";
import { Shown } from "./Account";
import { usePostAct } from "./acts";
import { ByHand } from "./ByHand";
import { Cover } from "./Cover";
import css from "./post.module.css";
import { canMove, canSayYes, maybeOut, sayPost, sayTarget } from "./say";
import { useNow } from "./typing";
import { AccountsWindow, MoveWindow, PostedWindow, WordsWindow } from "./Windows";

/** Said better here, with the time. */
const TRIES = /\s*The hub will try again\.$/;
type Win = { is: "move" | "accounts" | "cover" } | { is: "words" | "mine" | "later"; target: string } | { is: "numbers"; id: string } | null;
export function PostCard({ post: p, data }: { post: PostView; data: VideoData }) {
  const space = useSpace(), when = useWhen(), people = usePeople(), now = useNow(), [win, setWin] = useState<Win>(null), said = sayPost(p), ts = p.targets.filter((t) => t.state !== "cancelled"), over = p.state === "done", { may } = space;
  // Posting by hand is in the address, so it is still open after the phone went to another app and loaded this page again.
  const [search, setSearch] = useSearchParams(), hand = ts.find((t) => t.id === search.get("hand"))?.id, byHand = (id: string | null) => setSearch({ tab: "post", ...(id ? { hand: id } : {}) }, { replace: true });
  const cancel = useAct("post.cancel", { says: "Cancelled. The words are kept with the video." }), [clash, setClash] = useState<string | null>(null), retry = usePostAct(space.id, "post.retry", { says: "Trying again", failed: (why, e) => { if (e.code === "clash") setClash(why); else toast.bad(why); } }), skip = usePostAct(space.id, "post.handSkip"), version = usePostAct(space.id, "post.version", { says: (r) => (r.state === "draft" ? "It needs a new yes now." : `It uses version ${r.version.n} now.`) });
  const lost = !!win && "target" in win && !ts.some((t) => t.id === win.target); useEffect(() => { if (lost) { setWin(null); toast("Somebody took that account out of this post."); } }, [lost]);
  const failed = ts.filter((t) => t.state === "failed"), out = ts.some((t) => t.state === "done"), sending = ts.some((t) => t.state === "sending" || t.state === "checking"), late = p.at != null && now > p.at + TOO_LATE, due = p.at != null && p.at <= now, needs = may.approve ? null : `needs a new yes from ${canSayYes(people.list)}`, live = p.state === "approved" || p.state === "sending" || p.state === "failed" || p.state === "part";
  const yes = p.approvedBy ? `${people.name(p.approvedBy)} said yes ${when.ago(p.approvedAt!)}${p.approvedHow && !p.approvedHow.startsWith("on the site") ? `, ${p.approvedHow}` : ""}` : "", numbers = new Map(data.published.filter((x) => x.targetId).map((x) => [x.targetId!, x]));
  /* What it says now is what the press says yes to. */ const again = (t: TargetView, all?: boolean) => { setClash(null); void retry.run({ targetId: t.id, seen: p.print, ...(all ? { all: true } : {}) }); }, stop = async () => { if (await sure({ title: out ? "Stop the rest?" : "Cancel this post?", text: out ? "What is out stays out. The other accounts are left out." : "Nothing goes out. The words are kept with the video.", yes: out ? "Stop the rest" : "Cancel the post", danger: true })) void cancel.run({ id: p.id }); };
  /* It never swaps by itself: what was approved is what goes out. So a newer version is named here, looked at or not. */ const newer = (p.state === "approved" && !due) || p.state === "failed" ? p.newer : null;
  const use = async (n: number, id: string) => { if (p.state !== "approved" || may.approve || (await sure({ title: `Use version ${n}?`, text: `This ${needs}.`, yes: `Use version ${n}` }))) void version.run({ id: p.id, versionId: id }); }, others = data.versions.filter((x) => x.id !== p.versionId), /* Somebody who can't say yes changed it after the yes. */ old = clash ?? (p.yesGone ? "This was changed after the yes. Read it again before it goes out." : null), mayRetry = may.approve || (!late && !p.yesGone);
  return (
    <section className={css.post} data-post={p.id} aria-label={`Post, ${p.at ? when.at(p.at) : ""}`}>
      <div className={css.phead}>
        <div><h2 tabIndex={-1}>{p.at ? when.at(p.at) : "No time yet"}</h2><p><b className={css[said.tone]}>{said.word}</b><span className="dim"> · Version {p.version.n}{yes && ` · ${yes}`}</span></p></div>
        {may.edit && live && (
          <div className="row">
            {failed.length > 1 && mayRetry && <Button go={!failed.some(maybeOut)} icon={RotateCw} busy={retry.busy} onClick={() => again(failed[0]!, true)}>Try all {failed.length} again</Button>}
            {canMove(p, now) && <Button icon={CalendarClock} onClick={() => setWin({ is: "move" })}>Move it</Button>}
            {!sending && <Menu end items={[
              p.state === "approved" && !due && { label: "Add or take out accounts", icon: ListPlus, onPick: () => setWin({ is: "accounts" }) },
              p.state === "approved" && !due && p.kind !== "static" && { label: "Change the cover", icon: ImageIcon, onPick: () => setWin({ is: "cover" }) },
              ...(p.state === "approved" && !due && others.length ? [{ heading: "Use another version" }, ...others.map((x) => ({ label: `Version ${x.n}`, note: x.approved ? "Approved" : "Not approved yet", onPick: () => void use(x.n, x.id) }))] : []),
              "line", { label: out ? "Stop the rest" : "Cancel the post", icon: X, danger: true, onPick: () => void stop() },
            ]} button={(b) => <IconButton icon={Ellipsis} label="More for this post" bare={false} {...b} />} />}
          </div>
        )}
      </div>
      {newer && <div className={css.newer}><p>{`Version ${newer.n} is ${newer.approved ? "approved too" : "newer"}. `}{p.state === "failed" ? `This tried version ${p.version.n}.` : `This goes out with version ${p.version.n}.`}</p><span className="row">{!newer.approved && <ButtonLink small href={`/video/${p.videoId}?tab=review`}>Watch it</ButtonLink>}{may.edit && <Button small busy={version.busy} onClick={() => void use(newer.n, newer.id)}>Use version {newer.n}</Button>}</span></div>}
      <ul>{ts.map((t) => {
        const s = sayTarget(t, p, (ms) => (p.at != null && when.dayOf(ms) === when.dayOf(p.at) ? when.clock(ms) : when.at(ms))), n = numbers.get(t.id), done = t.state === "done", busy = t.state === "sending" || t.state === "checking", fix = !done && !busy && may.edit;
        /* It may be out: the sentence says to look there first, so what comes after looking is right under it. */ const look = may.edit && maybeOut(t), retryOne = t.state === "failed" && may.edit && mayRetry && failed.length === 1;
        return (
          <li key={t.id} className={css.acc}>
            <div className={css.head} data-out={done || undefined}>
              <span className={css.name}><PlatformMark platform={t.account.platform} /><b>{t.account.name}</b></span>
              <span className={css.facts}>
                <span className={cx("s", css[s.tone] ?? "dim")}>{s.word}</span>
                {done && <Views of={n} onOpen={(id) => setWin({ is: "numbers", id })} />}
                {done && t.link ? <ButtonLink small bare href={t.link} icon={ArrowUpRight} aria-label={`Open it on ${t.account.name}`}>Open</ButtonLink> : done && may.edit && t.account.how === "hand" ? <Button small bare onClick={() => setWin({ is: "mine", target: t.id })}>Add its link</Button> : null}
                {fix && live && <Menu end items={[
                  { label: "Change the words", icon: Pencil, off: p.state === "sending" && !may.approve, onPick: () => setWin({ is: "words", target: t.id }) },
                  t.state === "waiting" && t.account.how === "hand" && { label: "Post it by hand now", icon: Hand, onPick: () => byHand(t.id) },
                  t.state === "failed" && { label: "Try at another time", icon: CalendarClock, off: !may.approve, onPick: () => setWin({ is: "later", target: t.id }) },
                  (t.state === "failed" || t.state === "hand") && { label: "I posted it myself", icon: Hand, onPick: () => setWin({ is: "mine", target: t.id }) },
                  { label: "Leave it out", icon: SkipForward, danger: true, onPick: () => void skip.run({ targetId: t.id }) },
                ]} button={(b) => <IconButton icon={Ellipsis} label={`More for ${t.account.name}`} small {...b} />} />}
              </span>
            </div>
            {t.state === "failed" && old && <p className={css.changed}>{old}</p>}
            {!done && <Shown platform={t.account.platform} kind={p.kind} words={t.words} whole={t.state === "failed" && !!old} />}
            {t.error && !done && <p className={t.state === "failed" ? css.stopline : css.warnline}>{t.again == null ? t.error : `${t.error.replace(TRIES, "")} The hub ${t.state === "sending" || t.state === "checking" ? "looks" : "tries"} again by itself ${soonWhen(t.again, when.tz, now)}.`}</p>}
            {(look || retryOne) && <div className={cx("row", css.start)}>
              {look && <Button small icon={Hand} onClick={() => setWin({ is: "mine", target: t.id })}>I posted it myself</Button>}
              {retryOne && <Button go={!look} small icon={RotateCw} busy={retry.busy} onClick={() => again(t)}>{late ? "Post it now" : "Try again"}</Button>}
            </div>}
            {t.state === "failed" && may.edit && !mayRetry && <p className="dim s">Ask {canSayYes(people.list)} to {late ? "pick a new time" : "try it again"}.</p>}
            {t.state === "hand" && may.edit && <Button go icon={Hand} className={css.start} onClick={() => byHand(t.id)}>Post it by hand</Button>}
          </li>
        );
      })}</ul>
      {over && !ts.length && <p className="dim">Nothing went out.</p>}
      {win?.is === "move" && <MoveWindow post={p} needs={needs} onClose={() => setWin(null)} />}
      {!lost && win?.is === "later" && <MoveWindow post={p} retry={win.target} needs={needs} onClose={() => setWin(null)} />}
      {win?.is === "accounts" && <AccountsWindow post={p} data={data} needs={needs} onClose={() => setWin(null)} />}
      {!lost && win?.is === "words" && <WordsWindow post={p} targetId={win.target} data={data} needs={p.state === "approved" ? needs : null} again={may.approve && !late && ts.some((t) => t.id === win.target && t.state === "failed")} onClose={() => setWin(null)} />}
      {!lost && win?.is === "mine" && <PostedWindow post={p} targetId={win.target} onClose={() => setWin(null)} />}
      {hand && <ByHand key={hand} post={p} targetId={hand} onClose={() => byHand(null)} />}
      {win?.is === "cover" && <Cover video={data.video} src={data.versions.find((x) => x.id === p.versionId)?.urls[0]?.url ?? null} platforms={ts.map((t) => t.account.platform)} warn={needs && `Changing the cover ${needs}.`} onClose={() => setWin(null)} />}
      {win?.is === "numbers" && <PostNumbers id={win.id} onClose={() => setWin(null)} />}
    </section>
  );
}
/** Views, and the way into all the numbers. */
export const Views = ({ of: n, onOpen }: { of: Pick<Published, "id" | "views"> | undefined; onOpen: (id: string) => void }) => (n ? <Button small bare onClick={() => onOpen(n.id)}>{n.views == null ? "Numbers" : <span className="nums">{n.views < 1000 ? many(n.views, "view") : `${short(n.views)} views`}</span>}</Button> : null);
