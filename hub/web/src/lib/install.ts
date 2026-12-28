/**
 * "Put it on this phone." Chrome says early on that it can do that for this site, once, so the offer is kept until somebody
 * asks for it. Safari never offers it: there it goes by hand.
 */
import { useSyncExternalStore } from "react";
interface Offer extends Event { prompt: () => Promise<unknown> }
let offer: Offer | null = null; const ears = new Set<() => void>(), keep = (o: Offer | null) => { offer = o; ears.forEach((f) => f()); };
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); keep(e as Offer); });
addEventListener("appinstalled", () => keep(null));
/** An offer works once. */
const take = async () => { const o = offer; keep(null); await o?.prompt(); };
/** What the button does, or null when this browser has no offer (or has the app already). */
export const useInstall = (): (() => Promise<void>) | null => (useSyncExternalStore((f) => (ears.add(f), () => ears.delete(f)), () => offer) ? take : null);
