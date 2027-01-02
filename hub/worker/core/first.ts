/** What a page wants to know first. The server says it along with the page itself (worker/page.ts), so a page opens in one go. Anything missing here still works: the page then asks for it. */
import { addDays, weekStart } from "../../shared/time";

export interface Ask { do: string; with: Record<string, unknown> }
/** `path` is the address inside a profile: /plan, /video/v123… */
export function firstAsks(path: string, query: URLSearchParams, today: string): Ask[] {
  const [, page = "plan", id = ""] = path.split("/"), ask = (name: string, args: Record<string, unknown> = {}): Ask => ({ do: name, with: args }), from = weekStart(today), tab = query.get("tab") ?? "script";
  const own: Record<string, () => Ask[]> = {
    plan: () => [ask("videos.list")], series: () => [ask("videos.list")], office: () => [ask("videos.list"), ask("results.data"), ask("swipes.list")], edits: () => [ask("videos.list"), ask("library.list", { edits: true })], ready: () => [ask("videos.list"), ask("library.list", { stage: "ready", newest: true })], swipe: () => [ask("swipes.list")], library: () => [ask("library.list")], results: () => [ask("results.data")], accounts: () => [ask("accounts.list")],
    calendar: () => [ask("calendar.range", { from, to: addDays(from, 6) })], page: () => (id ? [ask("doc.get", { id })] : []), board: () => (id ? [ask("board.get", { id })] : []),
    video: () => (id ? [ask("video.get", { id }), ...(tab === "script" ? [ask("doc.get", { videoId: id })] : tab === "post" ? [ask("words.get", { videoId: id })] : [])] : []),
  };
  return [ask("basics"), ask("today"), ...(Object.hasOwn(own, page || "plan") ? own[page || "plan"]!() : [])];
}
/** JSON that can stand inside a page: nothing in it can end the box it is in. */
export const inPage = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");
