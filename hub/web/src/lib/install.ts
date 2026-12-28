/**
 * The hub as an app of its own. Chrome and Edge say early on that they can install this site, once, so the offer is kept until somebody
 * asks for it. From version 158 on a computer they also have a call for it. Safari has neither: there it goes by hand (screens/app).
 */
import { useSyncExternalStore } from "react";
import { keep } from "./look";
interface Offer extends Event { prompt: () => Promise<{ outcome?: string } | undefined>; userChoice?: Promise<{ outcome: string }> }
let offer: Offer | null = null; const ears = new Set<() => void>(), hear = (f: () => void) => (ears.add(f), () => ears.delete(f)), has = (yes: boolean) => { keep.set("app", yes ? "1" : null); ears.forEach((f) => f()); };
const own = matchMedia("(display-mode: standalone)");
/** This is the app: the hub in a window of its own. */
export const inApp = () => own.matches || !!(navigator as { standalone?: boolean }).standalone;
/** The same, and it notices when the browser moves this very page into the app's window: Chrome and Edge do that right after installing. */
export const useInApp = () => useSyncExternalStore((f) => (own.addEventListener("change", f), () => own.removeEventListener("change", f)), inApp);
if (inApp()) has(true); own.addEventListener("change", () => { if (inApp()) has(true); });
// A browser only offers what isn't there. So somebody who took the app off gets the button back.
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); offer = e as Offer; has(false); });
addEventListener("appinstalled", () => { offer = null; has(true); });
/** Is the app on this phone or computer, as far as this browser knows? */
export const useHasApp = () => useSyncExternalStore(hear, () => inApp() || keep.get("app") === "1");
/** Opens the browser's own window for it. "hand": this browser doesn't have one, so the steps are shown. */
export async function install(): Promise<"done" | "no" | "hand"> {
  const o = offer, call = (navigator as { install?: () => Promise<unknown> }).install;
  // An offer works once. A second try goes through the call, or by hand.
  if (o) { offer = null; const r = (await o.prompt()) ?? (await o.userChoice); return r?.outcome === "accepted" ? "done" : "no"; }
  if (!call) return "hand";
  try { await call.call(navigator); has(true); return "done"; } catch (e) { return (e as { name?: string } | null)?.name === "AbortError" ? "no" : "hand"; }
}
