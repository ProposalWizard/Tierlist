/** A whiteboard of its own: it fills the screen. */
import { Archive, ClipboardCopy, Copy, Ellipsis } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useParams } from "wouter";
import { Button, copy, ForClaude, IconButton, jobText, Menu, toast, type MenuItem } from "../../kit";
import { backTo } from "../../lib/back";
import { useAct, useQ } from "../../lib/hub";
import { useSpace } from "../../lib/me";
import { useTitle } from "../../lib/title";
import { Board, Head, useLow, useTop, useWide } from "./Board";
import css from "./board.module.css";
import type { Store } from "./store";

/** Back to the notebook, with its search and filter as you left them. */
const notebook = () => { const to = backTo("/plan"); return /[?&]view=notebook\b/.test(to) ? to : "/plan?view=notebook"; };
/** What the button hands to your Claude. Somebody who may only look gets one that only reads. */
export const jobFor = (title: string, id: string | null, edit: boolean) => ({ kind: "other" as const, job: `Read the whiteboard "${title}"${id ? ` (${id})` : ""}, pictures too. Then ${edit ? "add what is missing as short notes on it, each under the box or note it belongs to. Don't change what is there" : "tell me in a few lines what it says and what is missing"}.` });
export default function BoardScreen() { const { id = "" } = useParams<{ id: string }>(), [hole, top] = useTop(true), low = useLow(top, 50); return <><div ref={hole} /><Board key={id} boardId={id} top={top} full={low} head={(store) => <Mine id={id} store={store} />} /></>; }
function Mine({ id, store }: { id: string; store: Store }) {
  const space = useSpace(), phone = useWide(), b = useSyncExternalStore(store.on("board"), () => store.board), title = b?.title ?? "", rename = useAct("board.rename", { failed: (why) => { store.named(title); toast.bad(why); } }), shelve = useAct("board.archive"), v = useQ("videos.list", {}, { on: !!b?.videoId }).data?.find((x) => x.id === b?.videoId); useTitle(title);
  // The strip under the name says it and brings it back, so there is no message as well.
  const away = async (on: boolean) => { store.shelved(on); if (!(await shelve.run({ id, on }))) store.shelved(!on); }, job = jobFor(title, id, space.may.edit);
  const items: MenuItem[] = [{ label: "Copy its link", icon: Copy, onPick: () => void copy(`${location.origin}/${space.handle}/board/${id}`, "Link copied.") }, phone && { label: "Copy it for your Claude", note: "Paste it into your own chat", icon: ClipboardCopy, onPick: () => void copy(jobText(space, job), "Copied. Paste it into your Claude.") }, space.may.edit && !b?.archivedAt && { label: "Put away", icon: Archive, onPick: () => void away(true) }];
  return (
    <>
      <Head back={v ? { href: `/video/${v.id}?tab=board`, label: v.code } : { href: notebook(), label: "Notebook" }} title={title} onRename={space.may.edit && b && !b.archivedAt ? (t) => { store.named(t); void rename.run({ id, title: t }); } : undefined}>
        {b && !phone && <ForClaude small {...job} />}{b && <Menu end items={items} button={(p) => <IconButton icon={Ellipsis} label="This whiteboard" {...p} />} />}
      </Head>
      {b?.archivedAt && <div className={css.aside}><p role="status">This whiteboard was put away. You can look, not change.</p>{space.may.edit && <Button small onClick={() => void away(false)}>Bring it back</Button>}</div>}
    </>
  );
}
