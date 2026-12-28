/** Getting a post ready: which accounts, which words, when, and the one button. A draft somebody else made opens here too. */
import { Pencil, Trash2, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { A_KIND, checkTarget, stops, type Problem } from "../../../../shared/checks";
import { PLATFORM, type Kind } from "../../../../shared/lists";
import { alike, fullOptions, takes, tidied, usualOf } from "../../../../shared/post";
import type { PostOptions, PostView } from "../../../../shared/types";
import { clean, fitWords, type Words } from "../../../../shared/words";
import { Button, ButtonLink, Check, cx, ForClaude, Input, PlatformMark, sure, TextBox, Thumb, toast, useAccounts, Wait } from "../../kit";
import { cache, read, saying, useAct, useQ, type HubError, type ResultOf } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { uploadFiles, useMissing } from "../../lib/upload";
import { many } from "../../lib/words";
import { Upload } from "../library/Upload";
import type { VideoData } from "../video/part";
import { Box, Editor, Fold, Shown } from "./Account";
import { putPost, saveWords, usePostAct } from "./acts";
import { asJpeg, Cover } from "./Cover";
import css from "./post.module.css";
import { Preview } from "./Preview";
import { andList, canSayYes, howSaid, low, ready, toAccounts } from "./say";
import { useSlots } from "./times";
import { rawOf, useChosen, useNow, useTyping, wordsOf, type Raw } from "./typing";
import { useVersion, VersionPick } from "./Version";
import { When, type Time } from "./When";

type Acc = ResultOf<"accounts.list">["accounts"][number];
interface Row { a: Acc; on: boolean; words: Words; raw: Raw; options: PostOptions | null; problems: Problem[]; changed: boolean; targetId: string | null; /** It already has this video, or gets it soon. */ was: { at: number; soon: boolean } | null }
interface Fix { key: string; text: ReactNode; ways: { label: string; go?: () => void; href?: string; busy?: boolean }[] }

export function Composer({ data, draft, onSent, onClose }: { data: VideoData; /** A post that waits for a yes. Without it this makes a new one. */ draft: PostView | null; onSent: () => void; onClose?: () => void }) {
  const all = useAccounts(), saved = useQ("words.get", { videoId: data.video.id });
  if (!all.q.data || !saved.data) return <Wait lines={6} />;
  return <Ready key={draft?.id ?? "new"} {...{ data, draft, onSent, onClose, saved: saved.data }} accounts={all.accounts} groups={all.groups} />;
}

function Ready({ data, draft, onSent, onClose, saved, accounts, groups }: { data: VideoData; draft: PostView | null; onSent: () => void; onClose?: () => void; saved: ResultOf<"words.get">; accounts: Acc[]; groups: { id: string; name: string; accounts: Acc[] }[] }) {
  const { video: v } = data, space = useSpace(), when = useWhen(), people = usePeople(), clock = useNow(), wrongAt = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState<string | null>(null), [win, setWin] = useState<"" | "cover" | "upload" | { moment: string }>(""), [twice, setTwice] = useState<string[]>([]), [now, setNow] = useState(false), [touched, setTouched] = useState(false);
  const ver = useVersion(data, draft), { version } = ver, waits = canSayYes(people.list);
  // A version a Claude sent has no picture yet: this page makes it, so the post can be checked by eye.
  useMissing(space.id, version ? [version] : [], { on: space.may.edit });

  /* ---- which accounts */
  const was = useMemo(() => {
    const m = new Map<string, { at: number; soon: boolean }>(); for (const p of data.published) if (!m.has(p.accountId)) m.set(p.accountId, { at: p.at, soon: false });
    for (const p of data.posts) if ((p.state === "approved" || p.state === "sending") && p.id !== draft?.id) for (const t of p.targets) if (!["done", "failed", "cancelled"].includes(t.state) && !m.has(t.accountId)) m.set(t.accountId, { at: p.at ?? 0, soon: true });
    return m;
  }, [data.published, data.posts, draft?.id]);
  const planned = v.planAccounts ? accounts.filter((a) => v.planAccounts!.includes(a.id)) : usualOf({ kind: v.kind, planAccounts: null }, accounts, groups[0]?.id);
  const start = draft ? draft.targets.filter((t) => t.state !== "cancelled").map((t) => t.accountId) : planned.filter((a) => !was.has(a.id) || twice.includes(a.id)).map((a) => a.id);
  const plan = useAct("video.update", { first: (see, a) => see("video.get", (old) => (old.video.id !== a.id ? old : { ...old, video: { ...old.video, ...("planAccounts" in a ? { planAccounts: a.planAccounts ?? null } : {}), ...("planDate" in a ? { planDate: a.planDate ?? null, planTime: a.planTime ?? null } : {}) } })) }), swap = usePostAct(space.id, "post.accounts");
  const [on, setOn, onSettled] = useChosen(start, (ids) => (draft ? swap.run({ id: draft.id, accountIds: ids }) : plan.run({ id: v.id, planAccounts: ids })));
  const again = (a: Acc) => { const w = was.get(a.id)!; return sure({ title: `Post it to ${a.name} again?`, text: w.soon ? `This video is already set to go there, ${low(when.at(w.at))}.` : `This video went there on ${when.date(when.dayOf(w.at))}.`, yes: "Post it again" }); };
  const tick = async (a: Acc, to: boolean) => { if (to && was.has(a.id) && !twice.includes(a.id)) { if (!(await again(a))) return; setTwice((t) => [...t, a.id]); } setOn(to ? [...on, a.id] : on.filter((x) => x !== a.id)); if (!to && open === a.id) setOpen(null); };
  const takeOut = (ids: string[]) => setOn(on.filter((x) => !ids.includes(x)));

  /* ---- the words */
  const key = [space.id, "words.get", { videoId: v.id }], put = (r: ResultOf<"words.get">) => cache.setQueryData(key, r), targetOf = (id: string) => draft?.targets.find((t) => t.accountId === id && t.state !== "cancelled") ?? null;
  /** The draft as the hub has it now. */
  const fresh = async () => { const p = await read(space.id, "post.get", { id: draft!.id }); putPost(space.id, p); return p; };
  const typing = useTyping(async (who, w) => {
    const t = who ? targetOf(who) : null; if (t) return saveWords(space.id, "post.words", { targetId: t.id, words: w }, (p) => putPost(space.id, p));
    const ok = await saveWords(space.id, "words.save", { videoId: v.id, ...(who ? { accounts: [{ accountId: who, words: w }] } : { words: w }) }, put);
    // The accounts of a draft follow the video's words, so it is looked at again before the boxes let go of what was typed.
    if (ok === "ok" && draft) await fresh().catch(() => null); return ok;
  });
  const own = useAct("words.save", { done: put, first: (see, a) => see("words.get", (old, at) => (at.videoId !== v.id ? old : { ...old, accounts: { ...old.accounts, ...Object.fromEntries((a.accounts ?? []).map((x) => { const o = old.accounts[x.accountId] ?? { words: null, options: null, by: "", via: "site" as const, label: null, at: 0 }; return [x.accountId, { ...o, words: x.words === null ? null : o.words, options: x.options ? { ...o.options, ...x.options } as PostOptions : o.options }]; })) } })) });
  const theirs = usePostAct(space.id, "post.words", { first: (see, a) => see("video.get", (old) => ({ ...old, posts: old.posts.map((p) => ({ ...p, targets: p.targets.map((t) => (t.id === a.targetId && a.options ? { ...t, options: { ...t.options, ...a.options } } : t)) })) })) });
  const base: Words = clean({ ...saved.words, ...wordsOf(typing.typed[""] ?? {}) }), baseRaw: Raw = { ...rawOf({ ...saved.words, title: saved.words.title ?? v.title }), ...typing.typed[""] }, files = version ? version.urls.map((f) => ({ bytes: f.bytes, seconds: version.seconds, width: version.width, height: version.height, type: f.type })) : [];
  const rowOf = (a: Acc): Row => {
    // A draft shows what the hub has written down for it, for that is what goes out. Only what is being typed right now is ahead of it.
    const t = targetOf(a.id), typed = typing.typed[a.id], mine = saved.accounts[a.id], kept = t && (t.edited || !typing.typed[""]) ? t.words : clean({ ...fitWords({ ...base, title: base.title || v.title }, a.platform, v.kind, a.words ?? {}), ...mine?.words }), words = clean({ ...kept, ...wordsOf(typed ?? {}) });
    return { a, on: on.includes(a.id), words, raw: { ...rawOf(kept), ...typed }, options: fullOptions(a.platform, v.kind, a.how, t ? t.options : mine?.options), changed: !!t?.edited || !!mine?.words || !!typed, targetId: t?.id ?? null, was: was.get(a.id) ?? null, problems: checkTarget({ platform: a.platform, name: a.name, kind: v.kind, how: a.how, connected: ready(a), words, files }) };
  };
  const rows = accounts.map(rowOf), picked = rows.filter((r) => r.on), fits = (a: Acc) => takes(a, v.kind) || on.includes(a.id);
  const setOption = (r: Row, k: string, value: unknown) => void (r.targetId ? theirs.run({ targetId: r.targetId, options: { [k]: value } }) : own.run({ videoId: v.id, accounts: [{ accountId: r.a.id, options: { [k]: value } }] }));
  const usualBack = (r: Row) => { typing.forget(r.a.id); void (r.targetId ? theirs.run({ targetId: r.targetId, reset: true }) : own.run({ videoId: v.id, accounts: [{ accountId: r.a.id, words: null }] })); };

  /* ---- when. While another post of this video has a time, the plan's day belongs to that one: this one keeps its own here. */
  const pickedAccs = useMemo(() => accounts.filter((a) => on.includes(a.id)), [accounts, on.join()]), slots = useSlots(pickedAccs, v.kind, { n: 3, skip: draft?.id }), day = !draft && v.planDate && v.planDate >= when.today && !v.planTime ? v.planDate : undefined, thatDay = useSlots(pickedAccs, v.kind, { n: 1, from: day, skip: draft?.id })[0];
  const kept: Time | null = draft ? (draft.at != null ? { day: when.dayOf(draft.at), clock: when.clock(draft.at) } : null) : v.planDate && v.planTime ? { day: v.planDate, clock: v.planTime } : null, usable = kept && (touched || (draft && !space.may.approve) || when.moment(kept.day!, kept.clock!) > clock) ? kept : null, missed = draft?.at != null && draft.at <= clock && !touched;
  const booked = !draft && data.posts.some((p) => p.at != null && (p.state === "draft" || p.state === "approved" || p.state === "sending")), [mine, setMine] = useState<Time | null>(null);
  const move = usePostAct(space.id, "post.move"), [chosen, choose, timeSettled] = useChosen<Time | null>(booked ? mine : usable, (t) => { if (booked) setMine(t); return !t?.day || !t.clock || booked ? Promise.resolve() : draft ? move.run({ id: draft.id, day: t.day, time: t.clock }) : plan.run({ id: v.id, planDate: t.day, planTime: t.clock }); });
  const hint: Time = day ? { day, clock: thatDay?.day === day ? thatDay.clock : "18:00" } : slots[0] ? { day: slots[0].day, clock: slots[0].clock } : { day: null, clock: null }, time: Time = { ...(chosen ?? hint), now };
  const setTime = (t: Time) => { setNow(!!t.now); if (t.now) return; setTouched(true); if (t.day !== chosen?.day || t.clock !== chosen?.clock) choose({ day: t.day, clock: t.clock }); };
  const at = !now && time.day && time.clock ? when.moment(time.day, time.clock) : null, gone = at != null && at < clock - 60_000;

  /* ---- what is in the way */
  const [making, setMaking] = useState(false);
  /** The same picture as a JPG goes up as a new version, and this post uses that one. */
  const toJpg = async () => {
    const there = data.versions.find((x) => x.n > version!.n && x.note?.startsWith("The same picture") && x.urls.length === version!.urls.length && x.urls.every((f) => /jpe?g/.test(f.type))); if (there) return ver.pick(there.id);
    setMaking(true);
    try { const files = await Promise.all(version!.urls.map(async (f, i) => { const r = await fetch(f.url); if (!r.ok) throw new Error("not there"); return new File([await asJpeg(await r.blob(), 2160, 0.92)], `picture-${i + 1}.jpg`, { type: "image/jpeg" }); })), up = await uploadFiles(space.id, files, { to: "version", videoId: v.id }, { note: files.length > 1 ? "The same pictures as JPGs" : "The same picture as a JPG", name: v.title }), made = up.at(-1)?.version; if (made) ver.pick(made.id); }
    catch (e) { toast.bad(e instanceof TypeError ? "The connection dropped. Try again in a moment." : "This browser can't turn it into a JPG. Save it as a JPG yourself and upload that."); } finally { setMaking(false); }
  };
  const fixes: Fix[] = [], out = (ids: string[]) => ({ label: ids.length > 1 ? "Take them out" : "Take it out", go: () => takeOut(ids) });
  const show = (id: string, field: string) => { setOpen(id); setTimeout(() => { const el = document.querySelector<HTMLElement>(`[data-acc="${id}"] [data-field="${field}"]`); el?.scrollIntoView({ block: "center" }); el?.focus({ preventScroll: true }); }, 30); };
  if (!version) fixes.push({ key: "video", text: `There is no finished ${v.kind === "static" ? "picture" : "video"} yet.`, ways: [{ label: "Upload it", go: () => setWin("upload") }] });
  else if (!version.urls.length) fixes.push({ key: "file", text: `The file of version ${version.n} is missing.`, ways: [{ label: "Upload it again", go: () => setWin("upload") }] });
  if (!accounts.length) fixes.push({ key: "none", text: "There is no account to post to yet.", ways: [{ label: "Add one", href: "/accounts" }] });
  const off = picked.filter((r) => !ready(r.a)); if (off.length) fixes.push({ key: "off", text: <><b>{andList(off.map((r) => r.a.name))}</b> {off.length > 1 ? "aren't" : "isn't"} connected.</>, ways: [{ label: "Connect", href: "/accounts" }, out(off.map((r) => r.a.id))] });
  const dup = picked.filter((r) => r.was && !twice.includes(r.a.id) && !draft?.repeatOk); if (dup.length) fixes.push({ key: "dup", text: <><b>{andList(dup.map((r) => r.a.name))}</b> {dup.length > 1 ? "already have" : "already has"} this video{dup.some((r) => r.was!.soon) ? " or a time for it" : ""}.</>, ways: [out(dup.map((r) => r.a.id)), { label: "Post it again", go: () => setTwice((t) => [...t, ...dup.map((r) => r.a.id)]) }] });
  for (const r of picked) for (const p of stops(r.problems)) {
    if (p.where === "account" ? !ready(r.a) : fixes.some((f) => f.key === p.text)) continue; if (p.where !== "account" && p.where !== "video") { fixes.push({ key: r.a.id + p.text, text: p.text, ways: [{ label: "Fix it", go: () => show(r.a.id, p.where) }] }); continue; }
    // The file is the same everywhere, so two accounts with the same trouble are one thing to fix.
    fixes.push({ key: p.text, text: p.text, ways: [...(p.jpg ? [{ label: version?.urls.every((f) => /jpe?g/.test(f.type)) ? "Make it smaller" : version && version.urls.length > 1 ? "Make them JPGs" : "Make it a JPG", go: () => void toJpg(), busy: making }] : []), out(picked.filter((x) => stops(x.problems).some((y) => y.text === p.text)).map((x) => x.a.id))] });
  }
  // With no account there is no good time to offer yet either: one thing at a time.
  const none = !fixes.length && !picked.length;
  if (!picked.length) { /* the button says it */ } else if (gone) fixes.push({ key: "time", text: "That time has gone by.", ways: slots[0] ? [{ label: `Use ${when.day(slots[0].day)} ${slots[0].clock}`, go: () => setTime({ day: slots[0]!.day, clock: slots[0]!.clock }) }] : [] }); else if (!now && at == null) fixes.push({ key: "when", text: "Pick a day and a time.", ways: [] });

  /* ---- the button */
  const [news, setNews] = useState<{ ids: string[]; says: string } | null>(null), failed = (why: string, e: HubError) => { if (e.code === "clash") setNews({ ids: [], says: why }); else toast.bad(why); };
  useEffect(() => { if (news) document.querySelector("[data-news]")?.scrollIntoView({ block: "center" }); }, [news]);
  const make = usePostAct(space.id, "post.send", { failed }), prep = usePostAct(space.id, "post.prepare", { failed }), yes = usePostAct(space.id, "post.approve", { failed }), busy = make.busy || prep.busy || yes.busy, [wait, setWait] = useState(false);
  const says = now ? "now" : at != null ? `${when.day(when.dayOf(at))}, ${when.clock(at)}` : "", names = picked.map((r) => r.a), hands = names.filter((a) => a.how === "hand");
  /** The accounts that are not what was on the screen when the button was pressed. Null: a yes covers exactly what was read. */
  const moved = (p: PostView) => {
    const has = p.targets.filter((t) => t.state !== "cancelled"), ids = [...new Set([...has.map((t) => t.accountId), ...on])].filter((id) => { const t = has.find((x) => x.accountId === id), r = picked.find((x) => x.a.id === id); return !t || !r || !alike(t.words, r.words) || !alike(t.options, targetOf(id)?.options ?? r.options); });
    return ids.length || p.versionId !== version!.id || p.video.coverId !== v.coverId ? ids : null;
  };
  const go = async () => {
    if (none) { document.querySelector<HTMLElement>("[data-acc] input")?.focus(); return; }
    if (fixes.length) { wrongAt.current?.scrollIntoView({ block: "center" }); wrongAt.current?.querySelector<HTMLElement>("button, a")?.focus({ preventScroll: true }); return; }
    setNews(null); setWait(true); const ok = await typing.flush(); await onSettled(); await timeSettled();
    // Somebody else, or a chat, may have changed it since: a phone that slept shows an old page. Then it is shown again first.
    const p = ok && draft ? await fresh().catch((e: unknown) => { toast.bad(saying(e)); return null; }) : null, ids = p && moved(p); setWait(false);
    if (ids) setNews({ ids, says: "This changed while you were looking at it. Read it again, then say yes." }); if (!ok) toast.bad("No connection, so nothing is scheduled yet. Your words are kept here."); if (!ok || ids || (draft && !p)) return;
    const t = now ? { now: true as const } : { day: time.day!, time: time.clock! }, rep = twice.some((id) => on.includes(id)) || undefined, /* Exactly what is on the screen. */ whole = { videoId: v.id, versionId: version!.id, ...(ver.usual ? { approved: v.approvedVersionId } : {}), cover: v.coverId, ...t, accounts: picked.map((r) => ({ accountId: r.a.id, words: r.words, ...(r.options ? { options: tidied(r.options) as PostOptions } : {}) })), repeatOk: rep };
    const r = !space.may.approve ? await prep.run(whole) : draft ? await yes.run({ id: draft.id, seen: p!.print, repeatOk: rep, ...t }) : await make.run(whole);
    if (r) { toast(!space.may.approve ? `Sent. ${waits} can say yes.` : now ? "Going out now" : `Scheduled for ${low(says)}`); setTwice([]); setNow(false); onSent(); scrollTo({ top: 0 }); setTimeout(() => toPost(r.id), 60); }
  };
  const drop = useAct("post.cancel", { says: "Thrown away. The words are kept.", done: onSent });

  const wordsJob = `Write the words for this video: a title, a caption and hashtags to use everywhere, then a version for each of these accounts that fits its own platform: ${names.map((a) => `${a.name} (${PLATFORM[a.platform].name})`).join(", ") || "the usual ones"}. Read the script and our rulebook for each platform first.`;
  // It had its yes, and then somebody changed it: say who and what, not who made it first.
  const back = draft && data.events.find((e) => e.kind === "post_back" && e.postId === draft.id);
  const helper = !space.may.approve, cant = accounts.filter((a) => !fits(a)), momentRow = typeof win === "object" ? rows.find((r) => r.a.id === win.moment) : undefined;
  return (
    <div className={css.tab}>
      <div className={css.left}>
        {draft && <p className={css.from}><span>{back ? <><b>{back.label ?? people.name(back.by)}</b>, {when.ago(back.at)}: {back.text?.split(": ").at(-1)}.</> : <><b>{draft.label ?? people.name(draft.by)}</b> got this ready {when.ago(draft.madeAt)}.{draft.note && <> “{draft.note}”</>}</>}</span><Button bare small danger icon={Trash2} busy={drop.busy} onClick={() => void sure({ title: "Throw this post away?", text: "Nothing goes out. The words are kept with the video.", yes: "Throw it away", danger: true }).then((y) => { if (y) void drop.run({ id: draft.id }); })}>Throw it away</Button></p>}
        <section className={css.words1}>
          <div className={css.sec}><h2>Words</h2><span className="dim s" role="status">{{ "": "", saving: "Saving", saved: "Saved", waiting: "No connection" }[typing.state]}</span><ForClaude small kind="words" video={v} job={wordsJob}>Write the words</ForClaude></div>
          <Box label="Title" problems={[]}>{(id) => <Input id={id} value={baseRaw.title} maxLength={600} placeholder={v.title} onValue={(x) => typing.type("", "title", x)} onBlur={() => typing.leave("")} />}</Box>
          <Box label={v.kind === "static" ? "Caption" : "Caption, and the description on YouTube"} problems={[]}>{(id) => <TextBox id={id} value={baseRaw.caption} placeholder="What is it about? End with a question." onValue={(x) => typing.type("", "caption", x)} onBlur={() => typing.leave("")} />}</Box>
          <Box label="Hashtags" problems={[]}>{(id) => <Input id={id} value={baseRaw.hashtags} placeholder="#football #ucl" onValue={(x) => typing.type("", "hashtags", x)} onBlur={() => typing.leave("")} />}</Box>
          <Fold title="Link and first comment" open={!!(saved.words.link || saved.words.firstComment)}>
            <Box label="Link" problems={[]}>{(id) => <Input id={id} type="url" inputMode="url" value={baseRaw.link} placeholder="https://" onValue={(x) => typing.type("", "link", x)} onBlur={() => typing.leave("")} />}</Box>
            <Box label="First comment, to copy once it is out" problems={[]}>{(id) => <TextBox id={id} rows={2} value={baseRaw.firstComment} onValue={(x) => typing.type("", "firstComment", x)} onBlur={() => typing.leave("")} />}</Box>
          </Fold>
        </section>
        <section>
          <div className={css.sec}><h2>Accounts</h2>{accounts.length > 0 && <span className="dim s">{many(on.length, "account")} picked</span>}</div>
          {!accounts.length && <p className="dim">No accounts in this profile yet. <Link href="/accounts">Add the first one</Link></p>}
          {groups.map((g) => {
            const list = rows.filter((r) => g.accounts.some((a) => a.id === r.a.id) && fits(r.a)); if (!list.length) return null; const free = list.filter((r) => !r.was || twice.includes(r.a.id) || r.on), n = list.filter((r) => r.on).length;
            return (
              <div key={g.id} className={css.group}>
                {(groups.length > 1 || list.length > 2) && <div className={css.ghead}><Check checked={free.length > 0 && free.every((r) => r.on)} some={n > 0} disabled={!free.length} onChecked={(to) => { const ids = list.map((r) => r.a.id); setOn(to ? [...new Set([...on, ...free.map((r) => r.a.id)])] : on.filter((x) => !ids.includes(x))); }}>{g.name}</Check></div>}
                <ul>{list.map((r) => <AccountRow key={r.a.id} row={r} kind={v.kind} news={news?.ids.includes(r.a.id) ? (r.on ? news.says : "Somebody took it out while you were looking.") : null} open={open === r.a.id} onOpen={(to) => setOpen(to ? r.a.id : null)} onTick={(to) => void tick(r.a, to)}
                  editor={<Editor account={r.a} kind={v.kind} raw={r.raw} words={r.words} options={r.options} problems={r.problems} changed={r.changed} onType={(k, x) => typing.type(r.a.id, k, x)} onLeave={() => typing.leave(r.a.id)} onOption={(k, x) => setOption(r, k, x)} onReset={() => usualBack(r)} onMoment={v.coverId ? null : () => setWin({ moment: r.a.id })}
                    preview={<Preview account={r.a} kind={v.kind} words={r.words} poster={v.poster ?? version?.poster ?? null} />} />} />)}</ul>
              </div>
            );
          })}
          {cant.length > 0 && <p className="dim s">Can't take {A_KIND[v.kind]} from the hub: {andList(cant.map((a) => a.name))}.</p>}
        </section>
      </div>
      <aside className={css.side} aria-label="When and send">
        {news && !news.ids.length && <p className={css.changed} data-news>{news.says}</p>}
        <div className={css.file}>
          {v.kind === "static" ? <span className={css.pic} data-kind={v.kind}><Thumb src={v.poster} title={v.title} kind={v.kind} words={false} /></span> : <button type="button" className={css.pic} data-kind={v.kind} tabIndex={-1} aria-hidden onClick={() => setWin("cover")}><Thumb src={v.poster} title={v.title} kind={v.kind} words={false} /></button>}
          <div>
            <VersionPick data={data} of={ver} />
            {v.kind !== "static" && <Button text small className={css.link} onClick={() => setWin("cover")}>{v.coverId ? "Change the cover" : "Add a cover"}</Button>}
          </div>
        </div>
        {missed && !gone && !now && <p className={css.warn}>It missed its time, {low(when.at(draft.at!))}. This is the next good one.</p>}
        <When value={time} onValue={setTime} slots={slots} bad={gone} />
        {fixes.length > 0 && <ul className={css.fixes} ref={wrongAt}>{fixes.map((f) => <li key={f.key}><TriangleAlert aria-hidden /><div><p>{f.text}</p>{f.ways.length > 0 && <div className="row">{f.ways.map((w) => (w.href ? <ButtonLink key={w.label} small href={w.href}>{w.label}</ButtonLink> : <Button key={w.label} small busy={w.busy} onClick={w.go}>{w.label}</Button>))}</div>}</div></li>)}</ul>}
        <div className={css.do}>
          {draft && helper ? <p className="dim">Waiting for a yes from {waits}.</p>
            : <Button go={!fixes.length && !none} busy={busy || wait} onClick={() => void go()} className={css.send}>{none ? "Pick an account first" : fixes.length ? `${many(fixes.length, "thing")} to fix first` : <span className={css.two}><b>{helper ? "Send for a yes" : now ? `Post to ${toAccounts(names)} now` : `Schedule to ${toAccounts(names)}`}</b>{!now && says && <small>{says}</small>}</span>}</Button>}
          {onClose && <Button bare small onClick={onClose}>Not now</Button>}
        </div>
        {!fixes.length && !none && (helper && !draft ? <p className="dim s">{waits} says yes, then it goes out.</p> : hands.length > 0 && <p className="dim s">{andList(hands.map((a) => a.name))} {hands.length > 1 ? "are" : "is"} by hand. The hub tells you {now ? "right away" : `at ${when.clock(at!)}`}.</p>)}
      </aside>
      {win === "cover" && <Cover video={v} src={v.kind !== "static" ? version?.urls[0]?.url ?? null : null} platforms={names.map((a) => a.platform)} onClose={() => setWin("")} />}
      {momentRow && <Cover video={v} src={version?.urls[0]?.url ?? null} platforms={[momentRow.a.platform]} at={momentRow.options?.coverAt} onMoment={(s) => setOption(momentRow, "coverAt", s)} onClose={() => setWin("")} />}
      {win === "upload" && <Upload video={{ id: v.id, code: v.code, title: v.title }} onClose={() => setWin("")} />}
    </div>
  );
}

/** The post that was just made, in view and next for the keyboard, also when it is one of several. */
function toPost(id: string) { const el = document.querySelector<HTMLElement>(`[data-post="${id}"]`); el?.querySelector("h2")?.focus({ preventScroll: true }); if (el && el.getBoundingClientRect().top > innerHeight * 0.6) el.scrollIntoView({ block: "start" }); }

function AccountRow({ row: r, kind, news, open, onOpen, onTick, editor }: { row: Row; kind: Kind; /** It was changed by somebody else a moment ago. */ news: string | null; open: boolean; onOpen: (to: boolean) => void; onTick: (to: boolean) => void; editor: ReactNode }) {
  const when = useWhen(), how = howSaid(r.a), loud = r.problems.filter((p) => p.loud || (p.level === "stop" ? p.where !== "account" : p.where === "video"));
  return (
    <li className={css.acc} data-acc={r.a.id}>
      <div className={css.head}>
        <Check checked={r.on} onChecked={onTick} className={css.tick}><span className={css.name}><PlatformMark platform={r.a.platform} /><b>{r.a.name}</b></span></Check>
        {r.was ? <span className="dim s">{r.was.soon ? `Set for ${low(when.at(r.was.at))}` : `Has it since ${when.date(when.dayOf(r.was.at))}`}</span> : !ready(r.a) ? <Link href="/accounts" className={cx("s", css[how.tone])}>{how.word}</Link> : <span className={cx("s", css[how.tone] ?? "dim")}>{how.word}</span>}
      </div>
      {news && <p className={css.changed} data-news>{news}</p>}
      {r.on && (open ? <>{editor}<Button small className={css.done} onClick={() => onOpen(false)}>Done</Button></> : <button type="button" className={css.peek} onClick={() => onOpen(true)} aria-label={`Change the words for ${r.a.name}`}><Shown platform={r.a.platform} kind={kind} words={r.words} whole={!!news} /><Pencil aria-hidden /></button>)}
      {r.on && !open && loud.map((p) => <p key={p.text} className={p.level === "stop" ? css.stopline : css.warnline}>{p.text}</p>)}
    </li>
  );
}
