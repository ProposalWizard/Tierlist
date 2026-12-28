/**
 * An app stays open for days, and the site is updated meanwhile. The page asks now and then which version the hub has, and takes a newer one by itself:
 * at the next change of page, where nothing of what somebody was looking at is lost, and only when nothing is on its way.
 */
import { going } from "./api";

const GAP = 10 * 60_000, mine = () => document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/"]')?.src.split("/").at(-1);
let newer = false, asked = Date.now();
export async function askVersion() {
  if (newer || document.visibilityState !== "visible" || Date.now() - asked < GAP) return; asked = Date.now();
  const its = await fetch("/api/ping", { cache: "no-store" }).then((r) => r.json() as Promise<{ version?: string }>, () => null).catch(() => null), me = mine(); newer = !!its?.version && !!me && its.version !== me;
}
/** Everything that must not be cut off (an upload, a setting, a file on a whiteboard) already says so when a page is closed. It is asked here too. */
export const takeNewer = () => { if (newer && !going.n && dispatchEvent(new Event("beforeunload", { cancelable: true }))) location.reload(); };
/** Runs as long as a profile is open. */
export function watchVersion() { const go = () => void askVersion(), t = setInterval(go, GAP + 1000); document.addEventListener("visibilitychange", go); return () => { clearInterval(t); document.removeEventListener("visibilitychange", go); }; }
