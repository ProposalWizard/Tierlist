/** A video's own whiteboard. It takes the height that is left on the page, or the whole screen. It is only made when there is something to put on it. */
import { useEffect, useState } from "react";
import { copy, ForClaude, jobText } from "../../kit";
import { useSpace } from "../../lib/me";
import type { VideoPart } from "../video/part";
import { Board, Head, useTop } from "./Board";
import { jobFor } from "./BoardScreen";
import css from "./board.module.css";
import { ClipboardCopy } from "lucide-react";

export default function VideoBoard({ data }: VideoPart) {
  const { video: v, boards } = data, space = useSpace(), [hole, top] = useTop(), [full, setFull] = useState(false), id = boards[0]?.id ?? null, job = { ...jobFor(v.title, id, space.may.edit), video: v };
  useEffect(() => { if (!full) return; const was = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden"; return () => { document.documentElement.style.overflow = was; }; }, [full]);
  return (
    <>
      <div ref={hole} />
      <Board key={v.id} boardId={id} videoId={v.id} top={top} full={full} onFull={setFull} claude={(short) => <span className={short ? css.brief : undefined} title={short ? "For Claude" : undefined}><ForClaude small {...job}>{short ? <span className="sr">For Claude</span> : undefined}</ForClaude></span>} claudeItems={[{ label: "Copy it for your Claude", note: "Paste it into your own chat", icon: ClipboardCopy, onPick: () => void copy(jobText(space, job), "Copied. Paste it into your Claude.") }]}
        head={full ? () => <Head back={{ go: () => setFull(false), label: "Back" }} title={v.title} /> : undefined} />
    </>
  );
}
