/**
 * lib/beta/discordLinks.ts — SERVER ONLY. Discord account ↔ Knowitball account
 * (Harry, 28 Nov 2026, step 4; table discord_links, supabase/migrations/discord_links.sql).
 * Never throws; a missing table answers "soon".
 */
import { createServiceClient } from "@/lib/supabase/service";
import { isMissingTable, ownRow } from "./server";
import { syncRoles } from "./notify";

/** Store the link (moving it if this Discord or this account was linked before), then give roles. */
export async function linkDiscord(userId: string, discordUserId: string): Promise<{ outcome: "ok" | "soon" | "error"; roles: string }> {
  try {
    const svc = createServiceClient();
    const del = await svc.from("discord_links").delete().or(`user_id.eq.${userId},discord_user_id.eq.${discordUserId}`);
    if (del.error && isMissingTable(del.error)) return { outcome: "soon", roles: "" };
    const { error } = await svc.from("discord_links").insert({ user_id: userId, discord_user_id: discordUserId });
    if (error) return { outcome: isMissingTable(error) ? "soon" : "error", roles: "" };
    const { row } = await ownRow(svc, userId);
    const roles = await syncRoles(discordUserId, { invited: row?.status === "invited", founding: !!row?.founding });
    return { outcome: "ok", roles };
  } catch {
    return { outcome: "error", roles: "" };
  }
}

/** The Knowitball account linked to this Discord user. */
export async function userForDiscord(discordUserId: string): Promise<{ ready: boolean; userId: string | null }> {
  try {
    const { data, error } = await createServiceClient().from("discord_links").select("user_id").eq("discord_user_id", discordUserId).maybeSingle();
    if (error) return { ready: !isMissingTable(error), userId: null };
    return { ready: true, userId: (data as { user_id?: string } | null)?.user_id ?? null };
  } catch { return { ready: false, userId: null }; }
}

/** An account's sign-in email (for joining the queue from Discord). */
export async function emailOf(userId: string): Promise<string | null> {
  try {
    const { data } = await createServiceClient().auth.admin.getUserById(userId);
    return data?.user?.email ?? null;
  } catch { return null; }
}
