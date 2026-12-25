/** An account was put away in the hub and its login deleted. Where the platform keeps the sign-in for us (the posting service), it is told to forget it too. */
import { PLATFORM } from "../../shared/lists";
import type { Handler } from "./engine";
import { adapterFor } from "./platforms";

const MIN = 60_000, AGAIN = [20_000, 2 * MIN, 10 * MIN, 30 * MIN, 120 * MIN];
/** The job carries the sealed login, and goes with it: when it worked, when somebody joined the account again, and after the last try. */
export const accountBye: Handler = async (e, j) => {
  const a = e.t.accounts.get(j.key), sealed = j.data?.sealed, n = Number(j.data?.n ?? 0); if (!a || typeof sealed !== "string" || e.login(a)) return;
  const ad = adapterFor({ platform: a.platform, how: PLATFORM[a.platform].how }), login = ad?.bye ? e.open(a, sealed) : null; if (!ad?.bye || !login) return;
  try { await ad.bye(e, a, login); } catch (x) { console.warn("putting away", a.platform, x instanceof Error ? x.name : "failed"); if (n < AGAIN.length) return { again: e.now + AGAIN[n]!, data: { sealed, n: n + 1 } }; }
};
