/** Everything you can do to a post, with its answer on screen at once. */
import type { PostView } from "../../../../shared/types";
import { cache, change, useAct, type ActionName, type ActOpts, type ArgsOf, type HubError, type QueryName, type ResultOf } from "../../lib/hub";
import { toast } from "../../kit";
import type { Saved } from "./typing";

/** Puts an answer into what is already on screen, so nothing flickers while the hub is asked again. */
export function putIn<N extends QueryName>(space: string, name: N, fn: (old: ResultOf<N>) => ResultOf<N>) {
  cache.setQueriesData<ResultOf<N>>({ predicate: (q) => q.queryKey[0] === space && q.queryKey[1] === name }, (old) => (old === undefined ? old : fn(old)));
}
/** A post as the hub now has it, everywhere it shows. */
export function putPost(space: string, p: PostView) {
  const swap = (list: PostView[]) => list.map((x) => (x.id === p.id ? p : x));
  putIn(space, "video.get", (v) => (v.video.id !== p.videoId ? v : { ...v, posts: v.posts.some((x) => x.id === p.id) ? swap(v.posts) : [p, ...v.posts] }));
  putIn(space, "calendar.range", (r) => ({ ...r, posts: swap(r.posts), loose: p.state === "draft" && p.at == null ? swap(r.loose) : r.loose.filter((x) => x.id !== p.id) }));
}
type PostAction = { [N in ActionName]: ResultOf<N> extends PostView ? N : never }[ActionName];
/** An action that answers with the post. */
export function usePostAct<N extends PostAction>(space: string, name: N, o: ActOpts<N> = {}) { return useAct(name, { ...o, done: (r, a) => { putPost(space, r as PostView); o.done?.(r, a); } }); }

const TELL = "No connection. Your words are kept here and saved as soon as it is back."; let told = false;
/** Saves typed words. No connection means "later": the words stay in the box and go when it is back. That is said once, not at every try. */
export async function saveWords<N extends ActionName>(space: string, name: N, args: ArgsOf<N>, done: (r: ResultOf<N>) => void): Promise<Saved> {
  let out: Saved = "ok"; const no = (why: string, e: HubError) => { out = e.code === "net" || e.code === "slow" ? "later" : "no"; if (out === "no") toast.bad(why); else if (!told) { told = true; toast.bad(TELL); } };
  const r = await change(space, name, args, { failed: no }); if (r !== null) { told = false; done(r); } return out;
}
