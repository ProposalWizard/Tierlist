/**
 * lib/beta/who.ts — SERVER ONLY. Who is asking, for the /api/beta/* routes.
 * A guest account (lib/guest) counts as signed out here: the queue is by real
 * Google account. Never throws.
 */
import { createClient } from "@/lib/supabase/server";
import { roleOf } from "@/lib/admin";
import type { Role } from "@/lib/roles";

export interface Who { userId: string; email: string | null; role: Role }

export async function whoIsAsking(withRole = false): Promise<Who | null> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || (user as { is_anonymous?: boolean }).is_anonymous) return null;
    return { userId: user.id, email: user.email ?? null, role: withRole ? await roleOf(user.id) : "player" };
  } catch {
    return null;
  }
}
