/**
 * /hq — Knowitball HQ: the team's screens, jobs and office. Its own place with
 * its own look, on purpose (Harry, 31 Dec 2026: nothing to do with the current
 * admin or Marketing pages). Team admins only.
 */
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { offlineDevPlayEnabled } from "@/lib/star/devMode";

export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  if (!offlineDevPlayEnabled()) {
    const { data: { user } } = await (await createClient()).auth.getUser();
    if (!user) redirect("/auth?next=/hq");
    if (!(await isAdmin(user.id))) redirect("/");
  }
  // data-rbd-admin is the site's marker for "hide the top menu and footer" (globals.css).
  return (<><span data-rbd-admin data-hq hidden />{children}</>);
}
