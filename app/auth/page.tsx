/**
 * app/auth/page.tsx
 * Server Component wrapper for the auth page.
 * If a user is already logged in, redirect them immediately.
 */

import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import AuthForm from "@/components/AuthForm";
import { isGuestUser } from "@/lib/guest/config";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to Knowitball to save your games, records and progress.",
  robots: { index: false, follow: false },
};

export default async function AuthPage({
  searchParams,
}: {
  searchParams?: { next?: string | string[] };
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Already logged in – go where they were heading (same open-redirect check
  // as /auth/callback: only a relative path, never "//" or a backslash trick),
  // else the home page. The game's Home Screen app reloads /auth?next=/star-dev.
  // A guest (lib/guest/config.ts) is here to get a real account: he sees the form.
  const guest = isGuestUser(user);
  if (user && !guest) {
    const raw = typeof searchParams?.next === "string" ? searchParams.next : "/";
    const next = raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("\\") ? raw : "/";
    redirect(next);
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* App branding */}
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-white">
            ⚽ Knowitball
          </h1>
          <p className="mt-2 text-white">
            {guest ? "Sign in and the career you are playing as a guest comes with you" : "Sign in to keep your careers, drafts and scores on every device"}
          </p>
        </div>

        {/* Client Component that handles sign-up / login form logic */}
        <AuthForm guestId={guest ? user!.id : undefined} />
      </div>
    </main>
  );
}
