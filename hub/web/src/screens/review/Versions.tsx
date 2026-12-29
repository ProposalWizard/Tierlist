/** Which version you are looking at, who made it, and whether it has a yes. */
import { Check, ChevronDown, CircleCheck, Columns2, Download, Ellipsis, Link2, Share2, PenLine, TextCursorInput, Trash2, Undo2, Upload } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import type { VersionView } from "../../../../shared/types";
import { Button, copy, cx, Dialog, Field, Menu, Notice, sure, TextBox, Thumb, toast, Who, type MenuItem } from "../../kit";
import { cameFrom } from "../../lib/back";
import { useAct } from "../../lib/hub";
import { useMe, usePeople, useSpace, useWhen } from "../../lib/me";
import { useWalk } from "../edits/walk";
import { copyName, download } from "../library/files";
import type { VideoData } from "../video/part";
import css from "./review.module.css";
import { useRoom } from "./room";

/** The list of versions, newest first, to pick one from. */
export function PickVersion({ versions, value, onPick, more, children }: { versions: readonly VersionView[]; value: string; onPick: (id: string) => void; more?: readonly MenuItem[]; children?: React.ReactNode }) {
  const people = usePeople(), when = useWhen(), v = versions.find((x) => x.id === value), rest = (more ?? []).filter(Boolean);
  if (versions.length < 2 && !rest.length) return <b className={css.vname}>Version {v?.n}</b>;
  return <Menu items={[...versions.map((x): MenuItem => ({ label: `Version ${x.n}${x.approved ? ", approved" : ""}`, note: [`${x.label ?? people.name(x.by)}, ${when.at(x.at)}`, x.note].filter(Boolean).join(". "), on: x.id === value, mark: <Thumb src={x.poster} title={`Version ${x.n}`} words={false} className={css.vthumb} />, onPick: () => onPick(x.id) })), rest.length > 0 && "line", ...rest]} button={(p) => <button type="button" className={css.vpick} {...p}>{children ?? <b>Version {v?.n}</b>}<ChevronDown aria-hidden /></button>} />;
}

/** The yes to the version on the screen. On a phone it stands beside the box for a note, under the picture: whatever you think of a cut, the answer is in reach. */
export function Yes() {
  const { version: v, versions, video, phone } = useRoom(), { may } = useSpace(), me = useMe(), [, to] = useLocation(), walk = useWalk(video.id, cameFrom().path === "/edits"), old = v.id !== versions[0]!.id;
  const approve = useAct("version.approve", {
    first: (see) => see("video.get", (d) => (d.video.id !== video.id ? d : { ...d, versions: d.versions.map((x) => (x.id === v.id ? { ...x, approved: true, approvedBy: me.person.id, approvedAt: Date.now() } : x)) })),
    // A yes to the newest cut finishes it, so it leaves Edits. Whoever came from there goes on with the next one.
    done: () => { const n = walk?.next, moves = video.stage === "review" && !old && !v.openNotes; toast(`Version ${v.n} is approved.${moves ? " It's on Ready to upload now." : ""}`, n ? { label: "Next cut", go: () => to(`/video/${n}?tab=review`, { replace: true }) } : undefined); },
  });
  return !v.approved && may.approve && <Button go={!old} small={!phone} icon={Check} busy={approve.busy} onClick={() => void approve.run({ id: v.id })}>Approve{old && ` ${phone ? "v" : "version "}${v.n}`}</Button>;
}

export function Versions({ data, news, onUpload, onCompare }: { data: VideoData; /** A newer one has just come in, and the page says so. */ news: boolean; onUpload: () => void; /** Not there on a phone, or with one version. */ onCompare?: () => void }) {
  const room = useRoom(), { version: v, versions, video, open, phone } = room, { may, id: spaceId } = useSpace(), people = usePeople(), when = useWhen(), [noting, setNoting] = useState(false), [sharing, setSharing] = useState(false), share = useAct("version.share");
  const back = useAct("version.unapprove", { says: "The yes is taken back." }), remove = useAct("version.remove", { says: `Version ${v.n} is removed.` }), swap = useAct("post.version", { says: (r) => `The post now has version ${v.n}${r.state === "approved" ? "" : " and waits for a yes"}.` });
  const shareLink = (code: string) => `${location.origin}/v/${spaceId}.${v.id}.${code}`;
  const newest = versions[0]!, best = versions.find((x) => x.approved), used = data.posts.filter((p) => p.version.id === v.id && p.state !== "cancelled"), stuck = v.approved && best?.id === v.id ? data.posts.filter((p) => p.state === "approved" && p.version.n < v.n && !p.targets.some((t) => t.state === "done")) : [];
  // What comes after watching: a yes, or a better version. A phone has the first one under the picture; the other is in the menu there.
  const old = v.id !== newest.id, next = !phone && may.edit && !old && (!v.approved || v.openNotes > 0), yes = !phone && !v.approved && may.approve;
  return (
    <section className={css.versions} aria-label="Version">
      <div className={css.vrow}>
        <PickVersion versions={versions} value={v.id} onPick={open} more={[may.edit && { label: "Upload a new version", icon: Upload, onPick: onUpload }, !!onCompare && { label: "Compare two versions", icon: Columns2, onPick: onCompare }]} />
        <span className={css.vend}>
          {!v.approved && !may.approve && <span className="dim s">Waiting for a yes</span>}
          <Menu end items={[
            { label: v.urls.length > 1 ? `Download ${v.urls.length} pictures` : "Download", icon: Download, onPick: () => void download(v.urls) },
            may.edit && { label: "Share links", note: "Watch only, or with comments", icon: Share2, onPick: () => setSharing(true) },
            { label: "Copy a link to this version", icon: Link2, onPick: () => void copy(room.link({}), "Link copied.") },
            { label: "Copy its name", icon: TextCursorInput, onPick: () => void copyName(video, v.n) }, "line",
            may.edit && !next && { label: "Upload a new version", icon: Upload, onPick: onUpload }, !!onCompare && { label: "Compare two versions", icon: Columns2, onPick: onCompare },
            may.edit && { label: v.note ? "Change the note on it" : "Say what changed in it", icon: PenLine, onPick: () => setNoting(true) },
            may.approve && v.approved && { label: "Take back the yes", icon: Undo2, onPick: () => void back.run({ id: v.id }) },
            may.edit && !used.length && { label: "Remove this version", icon: Trash2, danger: true, onPick: () => void sure({ title: `Remove version ${v.n}?`, text: `The file${v.openNotes ? " and its notes are" : " is"} deleted for everyone.`, yes: "Remove it", danger: true }).then((y) => { if (y) void remove.run({ id: v.id }); }) },
          ]} button={(p) => <Button small={!phone} icon={Ellipsis} className={css.dots} aria-label="More for this version" title="More" {...p} />} />
        </span>
      </div>
      <p className={css.vsub}><Who id={v.by} label={v.label} /><span className="dim">{when.at(v.at)}</span></p>
      {v.note && <p className={css.vnote}>{v.note}</p>}
      {v.approved && <p className={css.yes}><CircleCheck aria-hidden />Approved by {people.name(v.approvedBy)}, {when.at(v.approvedAt!)}</p>}
      {(yes || next) && <div className={css.next}>{yes && <Yes />}{next && <Button small icon={Upload} onClick={onUpload}>Upload version {newest.n + 1}</Button>}</div>}
      {old && !news && <p className={cx(css.vsub, "dim")}>This is an older version. <Button text small onClick={() => open(newest.id)}>Watch version {newest.n}</Button></p>}
      {/* A post without a yes moves to the newest approved version by itself. One with a yes keeps what the yes was for. */ may.edit && stuck.map((p) => <Notice key={p.id} tone="warn" action={<Button small busy={swap.busy} onClick={() => void swap.run({ id: p.id, versionId: v.id })}>Use version {v.n}</Button>}>The post{p.at ? ` for ${when.at(p.at)}` : ""} still has version {p.version.n}.</Notice>)}
      {noting && <WhatChanged v={v} onClose={() => setNoting(false)} />}
      {sharing && <Dialog title="Share links" onClose={() => setSharing(false)} foot={<Button onClick={() => setSharing(false)}>Done</Button>}>
        {([["Watch only", "Watch and download version " + v.n + ".", false, v.share], ["Watch and comment", "The same, and they can leave comments. Comments show up here with your notes.", true, v.talk]] as const).map(([name, says, talk, code]) => <div key={name} style={{ marginBottom: 16 }}>
          <p><b>{name}</b></p><p className="dim s">{says}</p>
          {code && <p className="dim s" style={{ overflowWrap: "anywhere" }}>{shareLink(code)}</p>}
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>{code
            ? <><Button go small onClick={() => void copy(shareLink(code), "Share link copied.")}>Copy link</Button><Button small onClick={() => void share.run({ id: v.id, on: false, talk })}>Turn it off</Button></>
            : <Button small onClick={() => void share.run({ id: v.id, on: true, talk })}>Make this link</Button>}</div>
        </div>)}
        <p className="dim s">Anyone with a link sees only this video, nothing else in the hub.</p>
      </Dialog>}
    </section>
  );
}
function WhatChanged({ v, onClose }: { v: VersionView; onClose: () => void }) {
  const [note, setNote] = useState(v.note ?? ""), save = useAct("version.note", { first: (see, a) => see("video.get", (d) => ({ ...d, versions: d.versions.map((x) => (x.id === a.id ? { ...x, note: a.note ?? null } : x)) })) });
  const go = () => { void save.run({ id: v.id, note: note.trim() || null }); onClose(); };
  return <Dialog title={`Version ${v.n}`} onClose={onClose} onSubmit={go} foot={<><Button onClick={onClose}>Cancel</Button><Button go submit>Save</Button></>}><Field label="What changed in it"><TextBox data-first value={note} onValue={setNote} maxLength={1000} /></Field></Dialog>;
}
