/** Which version goes out: the newest approved one by itself, or the one somebody picks here. When another takes its place, one line says so. */
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { PostView } from "../../../../shared/types";
import { cx, Menu, toast } from "../../kit";
import { useMe, usePeople, useSpace } from "../../lib/me";
import type { VideoData } from "../video/part";
import { usePostAct } from "./acts";
import css from "./post.module.css";

export function useVersion({ video: v, versions }: VideoData, draft: PostView | null) {
  const space = useSpace(), people = usePeople(), me = useMe().person.id, change = usePostAct(space.id, "post.version"), [own, setOwn] = useState<string | null>(null), [news, setNews] = useState("");
  const byId = (id: string | null) => versions.find((x) => x.id === id) ?? null, usual = v.approvedVersionId ?? v.latestVersionId, version = draft ? byId(draft.versionId) : byId(own) ?? byId(usual);
  const was = useRef({ id: version?.id, usual }), mine = useRef<string | null>(null);
  useEffect(() => {
    const before = was.current; was.current = { id: version?.id, usual }; if (!version || !before.id || version.id === before.id) return;
    const says = mine.current === version.id ? "" : usual === before.usual ? `This uses version ${version.n} now.` : version.approved ? `${version.approvedBy === me ? "You" : people.name(version.approvedBy)} approved version ${version.n}, so this uses it now.` : `Version ${version.n} came in, so this uses it now.`;
    mine.current = null; setNews(says); const at = document.querySelector("[data-version]")?.getBoundingClientRect(); if (says && at && (at.bottom < 60 || at.top > innerHeight - 140)) toast(says);
  }, [version?.id, usual]);
  return { version, news, /** Nobody chose it here, so it goes along with the newest approved one. */ usual: !draft && version?.id === usual, pick: (id: string) => { mine.current = id; if (draft) void change.run({ id: draft.id, versionId: id }); else setOwn(id === usual ? null : id); } };
}

export function VersionPick({ data: { versions, video: { kind } }, of: { version, news, pick } }: { data: VideoData; of: ReturnType<typeof useVersion> }) {
  const { may } = useSpace(), newest = versions.reduce<VideoData["versions"][number] | null>((a, b) => (a && a.n > b.n ? a : b), null);
  if (!version) return <><b data-version>{kind === "static" ? "No picture yet" : "No video yet"}</b><span className="dim s">Upload it to post it</span></>;
  const newer = newest && newest.n > version.n ? `. Version ${newest.n} is newer.` : "";
  return (
    <>
      {versions.length > 1 ? <Menu items={versions.map((x) => ({ label: `Version ${x.n}`, note: [x.approved ? "Approved" : "Not approved yet", x.note].filter(Boolean).join(". "), on: x.id === version.id, onPick: () => pick(x.id) }))} button={(p) => <button type="button" className={css.ver} data-version {...p}>Version {version.n}<ChevronDown aria-hidden /></button>} /> : <b data-version>Version {version.n}</b>}
      <span className={cx("s", news ? css.changed : "dim")} role="status">{news || (version.approved ? `Approved${newer}` : `Not approved yet${newer || (may.approve ? ". Scheduling it approves it too." : "")}`)}</span>
    </>
  );
}
