/**
 * Hands a job to Claude. The hub has no Claude of its own: Harry and Mikey each work in theirs. So the button either copies
 * the job, ready to paste into your own Claude, or leaves it on the list for whichever Claude looks next.
 *   <ForClaude kind="script" video={v} job="Write the script. Look at the examples first." />
 */
import { ClipboardCopy, ListPlus, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import type { Ask } from "../../../shared/types";
import { useAct } from "../lib/hub";
import { useSpace } from "../lib/me";
import { Button } from "./controls";
import { Menu } from "./overlay";
import { copy } from "./show";

export interface Job { kind: Ask["kind"]; /** What to do, in one or two plain sentences. */ job: string; video?: { id: string; code: string; title: string } | null; swipe?: { id: string; title: string } | null; /** Anything Claude should read with it: notes with their times, numbers. */ more?: string | (() => string) }
export function jobText(space: { name: string; handle: string }, { job, video, swipe, more }: Job): string {
  const about = video ? `Video ${video.code} "${video.title}" (${video.id})` : swipe ? `Saved example "${swipe.title}" (${swipe.id})` : null, extra = typeof more === "function" ? more() : more;
  return [`In our content hub (${location.origin}), profile ${space.name}:`, about && `${about}.`, job, extra && `\n${extra}`, "\nUse the hub's own tools to read it and to save the result back there."].filter(Boolean).join("\n");
}
export function ForClaude({ children = "For Claude", small, go, list = true, ...j }: Job & { children?: ReactNode; small?: boolean; go?: boolean; /** false: only copy, no waiting list. */ list?: boolean }) {
  const space = useSpace(), ask = useAct("ask.create", { says: "Left on the list. The next Claude that looks will see it." });
  return (
    <Menu end items={[
      { label: "Copy it for your Claude", note: "Paste it into your own chat", icon: ClipboardCopy, onPick: () => void copy(jobText(space, j), "Copied. Paste it into your Claude.") },
      list && space.may.edit && { label: "Leave it on the list", note: "The next Claude that looks does it", icon: ListPlus, onPick: () => void ask.run({ kind: j.kind, videoId: j.video?.id, swipeId: j.swipe?.id, text: j.job }) },
    ]} button={(p) => <Button icon={Sparkles} small={small} go={go} busy={ask.busy} {...p}>{children}</Button>} />
  );
}
