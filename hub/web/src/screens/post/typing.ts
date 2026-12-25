/** Words that save themselves while you type, and choices that show at once. Nothing typed is ever lost to a slow or dropped connection. */
import { useCallback, useEffect, useRef, useState } from "react";
import { readTags, type Words } from "../../../../shared/words";

/** What is in the boxes: exactly the letters somebody typed. */
export interface Raw { title: string; caption: string; hashtags: string; tags: string; firstComment: string; link: string }
export const rawOf = (w: Words): Raw => ({ title: w.title ?? "", caption: w.caption ?? "", hashtags: (w.hashtags ?? []).map((t) => `#${t}`).join(" "), tags: (w.tags ?? []).join(", "), firstComment: w.firstComment ?? "", link: w.link ?? "" });
/** The boxes as words. Only the ones given; an empty box stays an empty text, which clears it. */
export function wordsOf(r: Partial<Raw>): Words {
  const { hashtags, tags, ...rest } = r;
  return { ...rest, ...(hashtags !== undefined ? { hashtags: readTags(hashtags) } : {}), ...(tags !== undefined ? { tags: tags.split(",").map((t) => t.trim()).filter(Boolean) } : {}) };
}

/** "ok": it is in the hub. "later": no connection, try again. "no": the hub said no, and the person has been told why. */
export type Saved = "ok" | "later" | "no";
export type SaveState = "" | "saving" | "saved" | "waiting";
/**
 * Boxes that save shortly after you stop typing. `who` is whose words they are: "" for the video's own, else an account.
 * What you typed stays as you typed it until you leave the box, so an answer from the hub never moves your cursor.
 */
export function useTyping(save: (who: string, w: Words) => Promise<Saved>) {
  const [typed, setTyped] = useState<Record<string, Partial<Raw>>>({}), [state, setState] = useState<SaveState>("");
  const box = useRef({ queue: {} as Record<string, Partial<Raw>>, left: new Set<string>(), timer: 0, going: null as Promise<void> | null, save }); box.current.save = save;
  const drop = (who: string) => setTyped((t) => { if (!t[who]) return t; const { [who]: _, ...rest } = t; return rest; });
  /** Sends what is waiting. True when everything typed is in the hub. */
  const flush = useCallback(async (): Promise<boolean> => {
    const q = box.current; clearTimeout(q.timer);
    for (;;) {
      // Something is on its way already: wait for it, then look what is left. A press right after typing must not be lost.
      if (q.going) { await q.going; continue; }
      const all = Object.entries(q.queue).sort(([a], [b]) => Number(!!a) - Number(!!b)); if (!all.length) return true;
      // The video's own words go first: the accounts follow them.
      let later = false; q.queue = {}; setState("saving");
      q.going = (async () => {
        for (const [who, raw] of all) { const r = await q.save(who, wordsOf(raw)); if (r === "later") { q.queue[who] = { ...raw, ...q.queue[who] }; later = true; } else if (r === "no" && !q.queue[who]) drop(who); }
        q.going = null; setState(later ? "waiting" : "saved"); if (later) q.timer = window.setTimeout(() => void flush(), 4000);
      })();
      await q.going; if (later) return false;
    }
  }, []);
  useEffect(() => {
    const away = () => { if (document.visibilityState === "hidden") void flush(); }, back = () => void flush(); document.addEventListener("visibilitychange", away); addEventListener("online", back);
    return () => { document.removeEventListener("visibilitychange", away); removeEventListener("online", back); void flush().then(() => clearTimeout(box.current.timer)); };
  }, [flush]);
  return {
    typed, state, flush,
    type(who: string, key: keyof Raw, value: string) { const q = box.current; q.left.delete(who); q.queue[who] = { ...q.queue[who], [key]: value }; setTyped((t) => ({ ...t, [who]: { ...t[who], [key]: value } })); clearTimeout(q.timer); q.timer = window.setTimeout(() => void flush(), 600); },
    /** Call it when a box loses the cursor: saves now, then shows what the hub kept. */
    leave(who: string) { const q = box.current; q.left.add(who); void flush().then(() => { if (q.left.has(who) && !q.queue[who]) drop(who); }); },
    /** Throws away what was typed for one, because it is about to be put back to the usual. */
    forget(who: string) { delete box.current.queue[who]; drop(who); },
  };
}

/** A choice that shows at once and is sent one at a time, always the newest. If it fails, the saved one comes back. The third part waits until everything is sent. */
export function useChosen<V>(saved: V, send: (v: V) => Promise<unknown>): [V, (v: V) => void, () => Promise<void>] {
  const [mine, setMine] = useState<{ v: V } | null>(null), box = useRef({ next: null as { v: V } | null, going: null as Promise<void> | null, send }); box.current.send = send;
  const go = () => { const q = box.current; q.going ??= (async () => { while (q.next) { const { v } = q.next; q.next = null; await q.send(v); } q.going = null; setMine(null); })(); };
  return [mine ? mine.v : saved, (v) => { setMine({ v }); box.current.next = { v }; go(); }, async () => { await box.current.going; }];
}
/** The time now, looked at again every so often, so "that time has gone by" turns up by itself. */
export function useNow(every = 20_000): number { const [now, set] = useState(Date.now); useEffect(() => { const t = setInterval(() => set(Date.now()), every); return () => clearInterval(t); }, [every]); return now; }
