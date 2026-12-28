import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isGuestUser } from "@/lib/guest/config";
import { isAdmin } from "@/lib/admin";
import { gemPack } from "@/lib/star/gemPacks";
import { checkoutForm, stripeMode } from "@/lib/star/stripePay";

/**
 * GET  /api/star/gems/checkout           { on } — may this account buy gems now?
 * POST /api/star/gems/checkout { pack }  { url } — Stripe's own payment page.
 *
 * Off until STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET are in Vercel and
 * supabase/migrations/star_gems_shop.sql has run. With Stripe's TEST key only
 * admins can use it: a pretend card must never give a player real gems.
 * Card details never touch this site. The gems arrive by the webhook.
 */
export const dynamic = "force-dynamic";

async function buyer(): Promise<{ id: string } | null> {
  if (stripeMode(process.env) === "off") return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || isGuestUser(user)) return null;
  if (stripeMode(process.env) === "test" && !(await isAdmin(user.id))) return null;
  // The shop's items (and with them the refund function) must be there first.
  const { data } = await createServiceClient().from("star_paid_items").select("item_id").eq("item_id", "golden-pass").maybeSingle();
  return data ? { id: user.id } : null;
}

export async function GET() {
  return NextResponse.json({ on: !!(await buyer().catch(() => null)) });
}

export async function POST(req: Request) {
  const who = await buyer().catch(() => null);
  if (!who) return NextResponse.json({ error: "Gems aren't on sale yet." }, { status: 403 });
  const body = await req.json().catch(() => null) as { pack?: unknown } | null;
  const pack = gemPack(body?.pack);
  if (!pack) return NextResponse.json({ error: "No such pack." }, { status: 400 });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: checkoutForm(pack, who.id, new URL(req.url).origin).toString(),
    cache: "no-store",
  }).catch(() => null);
  const s = await res?.json().catch(() => null) as { url?: string; error?: { message?: string } } | null;
  if (!res?.ok || !s?.url) {
    console.error("[gems] checkout failed", res?.status, s?.error?.message);
    return NextResponse.json({ error: "Couldn't open the payment page. Nothing was charged." }, { status: 502 });
  }
  return NextResponse.json({ url: s.url });
}
