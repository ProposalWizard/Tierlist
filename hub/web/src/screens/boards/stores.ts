/** The whiteboards open on this device, and their way to the hub. They outlive the page: what you can undo, and what is not saved yet, is still there when you come back. */
import { toast } from "../../kit";
import { change, HubError, read, type ActionName, type ArgsOf, type ResultOf } from "../../lib/hub";
import { keep } from "../../lib/look";
import { Store } from "./store";

const all = new Map<string, Store>(), KEPT = "board:";
const act = <N extends ActionName>(space: string, name: N, args: ArgsOf<N>) => new Promise<ResultOf<N>>((ok, no) => { void change(space, name, args, { done: ok, failed: (_, e) => no(e) }); });

/** One whiteboard, by its own id or by the video it belongs to. A video's whiteboard may not be there yet. */
export function storeFor(space: string, me: string, boardId: string | null, videoId: string | null): Store {
  const names = [boardId && `${space}:${boardId}`, videoId && `${space}:of:${videoId}`].filter((n): n is string => !!n), found = names.map((n) => all.get(n)).find((s) => s?.me === me); if (found) { found.id ??= boardId; for (const n of names) all.set(n, found); return found; }
  const key = `${KEPT}${names.at(-1)!}`, s: Store = new Store(boardId, me, {
    open: async () => { const b = await act(space, "board.open", { videoId: videoId! }); all.set(`${space}:${b.id}`, s); return b.id; },
    put: (id, items) => act(space, "board.put", { boardId: id, items }), take: async (id, ids) => (await act(space, "board.take", { boardId: id, ids })).at,
    keep: { get: () => keep.get(key), set: (v) => keep.set(key, v) }, says: (t) => toast.bad(t),
  });
  if (!boardId) s.loaded = true; for (const n of names) all.set(n, s); return s;
}
/** Changes made without a connection on an earlier visit are sent now, also for whiteboards that are not open. */
export function sendKept(space: string, me: string) {
  let keys: string[] = []; try { keys = Object.keys(localStorage).filter((k) => k.startsWith(`hub-${KEPT}${space}:`)); } catch { return; }
  for (const k of keys) {
    const ref = k.slice(`hub-${KEPT}${space}:`.length), of = ref.startsWith("of:") ? ref.slice(3) : null, s = storeFor(space, me, of ? null : ref, of); if (!s.dirty || (s.loaded && s.at)) continue;
    void (async () => { try { const id = await s.ensure(); s.hear(await read(space, "board.get", { id }), true); } catch (e) { if (e instanceof HubError && e.code === "gone") s.wire.keep.set(null); } })();
  }
}
const each = (f: (s: Store) => void) => new Set(all.values()).forEach(f);
addEventListener("beforeunload", (e) => each((s) => { if (s.landing) e.preventDefault(); }));
addEventListener("online", () => each((s) => s.nudge())); addEventListener("pagehide", () => each((s) => s.stash()));
document.addEventListener("visibilitychange", () => each((s) => { s.nudge(); if (document.visibilityState === "hidden") s.stash(); }));
