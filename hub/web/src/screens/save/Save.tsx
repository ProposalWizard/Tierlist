/** The small window that saves a link to the swipe file: from a phone's share menu, an iPhone shortcut or the browser button. Two taps: Share, Save. */
import { CircleCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { cleanLink, linkIn, linkKey, nameFor, openWeb, siteOf } from "../../../../shared/link";
import type { SwipeView } from "../../../../shared/types";
import { Button, ButtonLink, Empty, Err, Field, Input, Notice, Pick, Seg, TextBox } from "../../kit";
import { change, refresh, useQ, type ResultOf } from "../../lib/hub";
import { startLive } from "../../lib/live";
import { keep } from "../../lib/look";
import { SpaceOnly, useMe, useSpace, type MySpace } from "../../lib/me";
import { useTitle } from "../../lib/title";
import { Named, Picture, Tags } from "../swipe/bits";
import { choicesIn } from "../swipe/find";
import { handedOver } from "./from";
import css from "./save.module.css";

type Saved = ResultOf<"swipe.save">;
export default function Save() {
  useTitle("Save to swipe file");
  const { spaces } = useMe(), mine = spaces.filter((s) => s.role !== "viewer"), [at, setAt] = useState(() => keep.get("save") ?? keep.get("space")), space = mine.find((s) => s.handle === at) ?? mine[0];
  if (!space) return <main className={css.page}><Empty title="You can look here, but not save" action={spaces[0] && <ButtonLink href={`/${spaces[0].handle}/swipe`}>Open the swipe file</ButtonLink>}>Ask an owner to let you add things.</Empty></main>;
  return <SpaceOnly space={space}><One spaces={mine} onSpace={setAt} /></SpaceOnly>;
}

function One({ spaces, onSpace }: { spaces: MySpace[]; onSpace: (handle: string) => void }) {
  const space = useSpace(), [given] = useState(() => handedOver(location.search)), [typed, setTyped] = useState(""), [note, setNote] = useState(""), [tags, setTags] = useState<string[]>([]), [why, setWhy] = useState<string | null>(null), [busy, setBusy] = useState(false), [saved, setSaved] = useState<Saved | null>(null);
  const all = useQ("swipes.list", {}).data ?? [], web = (l: string | null) => (l && openWeb(l) ? cleanLink(l) : null), handed = web(given.link), link = handed ?? web(linkIn(typed)), had = link ? all.find((s) => s.url && linkKey(s.url) === linkKey(link)) : undefined;
  // The live line is open from the start, so it is there to hear when the title and picture have come.
  useEffect(() => startLive(space.id, () => {}), [space.id]);
  if (saved) return <Done saved={saved} />;
  const save = async () => {
    if (busy) return; if (!link) { setWhy(typed.trim() ? "That isn't a link to a web page." : "Paste a link first."); return; } setBusy(true); setWhy(null);
    const r = await change(space.id, "swipe.save", { url: link, ...(given.title ? { title: given.title, guess: true } : {}), note: note.trim() || null, tags }, { failed: setWhy }); setBusy(false); if (r) { keep.set("save", space.handle); setSaved(r); }
  };
  return (
    <main className={css.page}>
      <form className={css.box} noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <h1>Save to swipe file</h1>
        {handed && link ? <What s={had ?? { thumb: null, thumbUrl: null, platform: siteOf(link), seconds: null, title: given.title ?? nameFor(link) }} under={had ? "You already have this one." : given.title ? nameFor(link) : link.replace(/^https:\/\/(www\.)?/, "")} />
          : <Field label="Link" error={why}><Input autoFocus inputMode="url" value={typed} onValue={(v) => { setTyped(v); setWhy(null); }} placeholder="Paste a link" maxLength={4000} bad={!!why} /></Field>}
        {spaces.length > 3 ? <Field label="Profile"><Pick value={space.handle} onValue={(v) => v && onSpace(v)} options={spaces.map((s) => ({ value: s.handle, label: s.name }))} /></Field> : spaces.length > 1 && <Named label="Profile"><Seg label="Profile" value={space.handle} onValue={onSpace} options={spaces.map((s) => ({ value: s.handle, label: s.name }))} /></Named>}
        <Field label="What do you like about it?"><TextBox value={note} onValue={setNote} maxLength={2000} rows={2} /></Field>
        <Tags value={tags} onValue={setTags} known={choicesIn(all, (s) => s.tags ?? [])} />
        {why && handed && <Err>{why}</Err>}
        <Button go submit busy={busy}>{had ? "Add to it" : "Save"}</Button>
      </form>
    </main>
  );
}
const What = ({ s, under }: { s: Pick<SwipeView, "thumb" | "thumbUrl" | "platform" | "seconds" | "title">; under: string }) => <div className={css.what}><Picture of={s} className={css.pic} /><div><b>{s.title}</b><p className="cut">{under}</p></div></div>;

function Done({ saved }: { saved: Saved }) {
  const space = useSpace(), s = useQ("swipe.get", { id: saved.id }).data ?? saved, [stay, setStay] = useState(false), looking = s.looking;
  // Saved before the live line was open? Then this one look is enough.
  useEffect(() => { if (!looking) return; const t = setTimeout(() => refresh(space.id, ["swipes"]), 5000); return () => clearTimeout(t); }, [space.id, looking]);
  return (
    <main className={css.page}>
      <div className={css.box}>
        <div role="status"><h1 className={css.done}><CircleCheck aria-hidden />{saved.wasAway ? "It's back in the swipe file" : saved.already ? "You already had this one" : "Saved"}</h1></div>
        <What s={s} under={looking ? "Getting its title and picture…" : s.author ?? nameFor(s.url ?? "")} />
        {!looking && s.stateNote && <Notice>{s.stateNote}</Notice>}
        {/* A page may only close itself when an app or a button opened it. */}
        <div className={css.ends}><ButtonLink href={`/${space.handle}/swipe?open=${s.id}`}>Open it</ButtonLink>{stay ? <p className="dim s" role="status">You can go back to your app now.</p> : <Button go onClick={() => { window.close(); setTimeout(() => setStay(true), 200); }}>Close</Button>}</div>
      </div>
    </main>
  );
}
