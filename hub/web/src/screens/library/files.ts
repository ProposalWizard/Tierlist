/** Small jobs with files that the library and the review screen share: dropping, downloading, naming. */
import { useEffect, useRef, useState } from "react";
import { toast } from "../../kit";
import { copy } from "../../kit/show";

/** Files picked from the device. `many`: more than one at once. */
export function pickFiles(o: { accept?: string; many?: boolean } = {}): Promise<File[]> {
  return new Promise((ok) => { const i = document.createElement("input"); i.type = "file"; i.multiple = o.many !== false; i.accept = o.accept ?? "video/*,image/*,.mkv,.mov,.mp4"; i.onchange = () => ok([...(i.files ?? [])]); i.oncancel = () => ok([]); i.click(); });
}

/* Whoever opened last (a window over a page) gets what is dropped. */
const takers: ((f: File[]) => void)[] = [];
const files = (e: DragEvent) => !!e.dataTransfer?.types.includes("Files");
/** Files dropped anywhere on the page go to `take`. True while something is held over the page. */
export function useDrop(take: ((files: File[]) => void) | null): boolean {
  const [over, setOver] = useState(false), now = useRef(take); now.current = take; const on = take !== null;
  useEffect(() => {
    if (!on) return; const me = (f: File[]) => now.current?.(f), mine = () => takers[takers.length - 1] === me; takers.push(me); let gone = 0;
    const drag = (e: DragEvent) => { if (!files(e)) return; e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = "copy"; clearTimeout(gone); if (mine()) { setOver(true); gone = window.setTimeout(() => setOver(false), 350); } };
    const drop = (e: DragEvent) => { if (!files(e)) return; e.preventDefault(); clearTimeout(gone); setOver(false); if (!mine()) return; const all = [...(e.dataTransfer?.files ?? [])].filter((f) => f.size > 0 || f.type); if (all.length) me(all); else toast.bad("That is a folder. Open it and drop the files themselves."); };
    addEventListener("dragenter", drag); addEventListener("dragover", drag); addEventListener("drop", drop);
    return () => { takers.splice(takers.indexOf(me), 1); clearTimeout(gone); setOver(false); removeEventListener("dragenter", drag); removeEventListener("dragover", drag); removeEventListener("drop", drop); };
  }, [on]);
  return over;
}

/** Saves files to the device, one after another. Browsers drop some of them when they all start at once. */
export async function download(links: readonly { download: string }[]) {
  for (const [i, f] of links.entries()) { if (i) await new Promise((r) => setTimeout(r, 900)); const a = document.createElement("a"); a.href = f.download; a.download = ""; document.body.append(a); a.click(); a.remove(); }
  if (links.length > 1) toast(`${links.length} files are downloading. If your browser asks, say yes to more than one.`);
}
/** "047 - Title - v2": the name a file should have, so it finds its own way back here. The same words as a download gets (`fileName` in worker/core/views.ts). */
export const nameFor = (v: { code: string; title: string }, n: number) => `${v.code} - ${v.title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "").replace(/\s+/g, " ").trim().slice(0, 90)} - v${n}`;
export const copyName = (v: { code: string; title: string }, n: number) => copy(nameFor(v, n), "Name copied.");
