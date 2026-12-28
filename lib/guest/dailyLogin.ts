/**
 * lib/guest/dailyLogin.ts: OPENING THE GAME SIGNED IN COUNTS AS THE DAY'S LOGIN (card C1).
 *
 * The site has always promised it (profile, "Ways to earn XP": Daily Login 150) and had everything for it: the streak
 * in user_profiles, the awards in /api/xp, once a day by the server's own clock. Only nobody asked. Now the game does,
 * once a day: the streak, the 150, and the 7 and 30 day ones when they are really reached. No new table.
 */
import { createClient } from "@/lib/supabase/client";
import { askForXp } from "./xpBank";

const KEY = "kib-daily-login-v1";
const today = () => new Date().toISOString().slice(0, 10);

function lastDay(userId: string): string | null {
  try { return (JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string>)[userId] ?? null; } catch { return null; }
}
function markDay(userId: string): void {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string>;
    localStorage.setItem(KEY, JSON.stringify({ ...all, [userId]: today() }));
  } catch { /* asked again next time: the server pays once a day */ }
}

let asking = false;
/** Null: paid already today, or no answer (it asks again next time). */
export async function dailyLogin(userId: string): Promise<{ xp: number; streak: number } | null> {
  if (asking || lastDay(userId) === today()) return null;
  asking = true;
  try {
    const db = createClient();
    await db.rpc("update_login_streak", { p_user_id: userId });
    const day = await askForXp("daily_login");
    if (day.said === "later") return null;
    markDay(userId);
    if (day.said !== "paid") return null;
    const { data } = await db.from("user_profiles").select("current_streak").eq("user_id", userId).maybeSingle();
    const streak = Number((data as { current_streak?: number } | null)?.current_streak) || 1;
    let xp = day.xp;
    // Paid once ever each; the server checks the streak and answers "already" after that.
    if (streak === 7) xp += (await askForXp("streak_7")).xp;
    if (streak === 30) xp += (await askForXp("streak_30")).xp;
    return { xp, streak };
  } catch { return null; }
  finally { asking = false; }
}
