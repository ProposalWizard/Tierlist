/** The game's line to the site's rating. Every call answers null when the site cannot be reached: the game then plays on, unrated. */
import { createClient } from "@/lib/supabase/client";
import type { Answer, Desk } from "@/lib/footballchess/rated";
const ask = async (q: object): Promise<Answer | null> => { try { const r = await fetch("/api/football-chess/rated", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(q), keepalive: true }); return r.ok ? ((await r.json()) as Answer) : null; } catch { return null; } };
export const siteDesk: Desk = {
  mine: () => ask({ do: "mine" }), sit: (id, seed, side) => ask({ do: "sit", id, seed, side }), report: (id, winner, moves) => ask({ do: "report", id, winner, moves }), look: (id) => ask({ do: "look", id }),
  signIn: () => void createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent("/football-chess")}` } }),
};
