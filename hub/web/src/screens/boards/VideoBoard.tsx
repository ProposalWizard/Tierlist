/** A video's own whiteboard. It takes the height that is left on the page, or the whole screen: when you ask for it, and by itself when a phone is turned on its side. It is only made when there is something to put on it. */
import { useEffect, useState } from "react";
import { Button, copy, ForClaude, jobText } from "../../kit";
import { useSpace } from "../../lib/me";
import type { VideoPart } from "../video/part";
import { Board, Head, useLow, useTop } from "./Board";
import { jobFor } from "./BoardScreen";
import css from "./board.module.css";
import { ClipboardCopy, Maximize2 } from "lucide-react";

export default function VideoBoard({ data }: VideoPart) {
  const { video: v, boards } = data, space = useSpace(), [hole, top] = useTop(), low = useLow(top), [want, setWant] = useState<boolean | null>(null), full = want ?? low, id = boards[0]?.id ?? null, job = { ...jobFor(v.title, id, space.may.edit), video: v };
  useEffect(() => { if (!full) return; const was = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden"; return () => { document.documentElement.style.overflow = was; }; }, [full]);
  useEffect(() => { if (!low) setWant((w) => w || null); }, [low]);
  return (
    <>
      <div ref={hole} />
      {low && !full ? <div className={css.folded}><Button icon={Maximize2} onClick={() => setWant(null)}>Open the whiteboard</Button></div> : <Board key={v.id} boardId={id} videoId={v.id} top={top} full={full} onFull={setWant} claude={(short) => <span className={short ? css.brief : undefined} title={short ? "For Claude" : undefined}><ForClaude small {...job}>{short ? <span className="sr">For Claude</span> : undefined}</ForClaude></span>} claudeItems={[{ label: "Copy it for your Claude", note: "Paste it into your own chat", icon: ClipboardCopy, onPick: () => void copy(jobText(space, job), "Copied. Paste it into your Claude.") }]}
        head={full ? () => <Head back={{ go: () => setWant(false), label: "Back" }} title={v.title} /> : undefined} />}
    </>
  );
}
