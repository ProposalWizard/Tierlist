/** Write-ups: what a Claude read in the numbers, newest first. And the question to copy into any chat, with the figures in view. */
import { lazy, Suspense, useState, type ComponentType } from "react";
import { fromTo } from "../../../../shared/reading";
import type { Read } from "../../../../shared/types";
import { Button, CopyButton, Dialog, ForClaude, sure } from "../../kit";
import { useAct } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import css from "./results.module.css";

// What draws formatted words is as big as the rest of this page together, so it comes after the page is up. Until then, or without a connection: the plain words.
const Plain = ({ children }: { children: string }) => <p className={css.plain}>{children.replace(/[*#`]+ ?/g, "")}</p>, Rich = lazy<ComponentType<{ children: string }>>(() => import("../../kit/md").then((m) => ({ default: m.Md as ComponentType<{ children: string }> })).catch(() => ({ default: Plain })));
const Words = ({ children }: { children: string }) => <Suspense fallback={<Plain>{children}</Plain>}><Rich>{children}</Rich></Suspense>;
const JOB = "Read our results with results.read and write up what they say: what worked, what to stop, and three videos to make next, with the number behind each. Save it with read.save, about 150 words.";
export function Written({ reads, question }: { reads: Read[]; question: () => string }) {
  const { may } = useSpace(), people = usePeople(), when = useWhen(), [at, setAt] = useState<string | null>(null), [n, setN] = useState(2), one = reads.find((x) => x.id === at), remove = useAct("read.remove", { says: "Removed.", done: () => setAt(null), first: (see, { id }) => see("results.data", (d) => ({ ...d, reads: d.reads.filter((x) => x.id !== id) })) });
  const by = (x: Read) => `${x.label ?? people.name(x.by)}, ${when.ago(x.at)}${x.fromDay && x.toDay ? `, about ${fromTo(x.fromDay, x.toDay, when.today)}` : ""}`;
  return (
    <section>
      <div className={css.h}><h2>Written up</h2></div>
      {reads.length ? reads.slice(0, n).map((x) => { const long = x.body.length > 260 || x.body.split("\n").length > 5; return <article key={x.id} className={css.read}><h3><button type="button" onClick={() => setAt(x.id)}>{x.title}</button></h3><small className="dim">{by(x)}</small><div className={long ? css.clip : undefined}><Words>{x.body}</Words></div>{long && <button type="button" className={css.link} onClick={() => setAt(x.id)} aria-label={`Read all of ${x.title}`}>Read it all</button>}</article>; }) : <p className="dim">Nothing yet. A Claude can read these numbers and write up what to make next.</p>}
      <div className="row"><CopyButton text={question} says="Copied, with the figures in view. Paste it into any chat.">Copy a question for Claude</CopyButton>{may.edit && <ForClaude kind="other" job={JOB}>Ask for a write-up</ForClaude>}{reads.length > n && <button type="button" className={css.link} onClick={() => setN(n + 5)}>Older ones</button>}</div>
      {one && <Dialog title={one.title} wide onClose={() => setAt(null)} foot={<>{may.edit && <Button danger busy={remove.busy} onClick={() => void sure({ title: "Remove this write-up?", text: "The numbers stay.", yes: "Remove it", danger: true }).then((ok) => { if (ok) void remove.run({ id: one.id }); })}>Remove</Button>}<CopyButton text={`${one.title}\n\n${one.body}`}>Copy it</CopyButton></>}><small className="dim">{by(one)}</small><Words>{one.body}</Words></Dialog>}
    </section>
  );
}
