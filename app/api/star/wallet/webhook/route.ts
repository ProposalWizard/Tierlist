import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isAdmin } from "@/lib/admin";
import { payAction, signedByStripe } from "@/lib/star/stripePay";

/**
 * POST /api/star/wallet/webhook — WHERE STRIPE SAYS A PAYMENT HAPPENED.
 *
 * The only place real money becomes gems. Refuses everything until
 * STRIPE_WEBHOOK_SECRET is in Vercel. The order:
 *   1. Prove the raw message was signed by Stripe (lib/star/stripePay.ts).
 *   2. Who paid and which pack: from what our own checkout attached. How many
 *      gems: from our own pack list. Never from an amount in the message.
 *   3. Write it: grant_gems for a payment, revoke_gems for a refund or a card
 *      dispute, keyed on the payment id, so a repeat changes nothing.
 *   4. Answer 200 only once it is written; anything else and Stripe retries.
 * A TEST payment (no real money) gives gems to admins only.
 * Apple and Google need their own checks: see PAID_ITEMS.md.
 */
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ ok: false, error: "Payments aren't switched on yet." }, { status: 501 });

  const raw = await req.text();
  if (!signedByStripe(raw, req.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ ok: false, error: "Not signed by Stripe." }, { status: 400 });
  }
  let event: unknown;
  try { event = JSON.parse(raw); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }

  const a = payAction(event);
  if (a.do === "nothing") return NextResponse.json({ ok: true, ignored: a.why });

  const service = createServiceClient();
  if (a.do === "grant") {
    if (!a.live && !(await isAdmin(a.userId))) return NextResponse.json({ ok: true, ignored: "test payment" });
    const { data, error } = await service.rpc("grant_gems", { p_user: a.userId, p_amount: a.gems, p_reason: "purchase", p_idem_key: a.key });
    const r = data as { ok?: boolean; error?: string } | null;
    if (error || !r?.ok) {
      console.error("[gems] PAID BUT NOT GIVEN", a.key, error?.message ?? r?.error);
      return NextResponse.json({ ok: false }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  const { data, error } = await service.rpc("revoke_gems", { p_purchase_key: a.key });
  const r = data as { ok?: boolean; error?: string } | null;
  if (!error && r?.error === "no-such-purchase") return NextResponse.json({ ok: true, ignored: "no gems were given for it" });
  if (error || !r?.ok) {
    console.error("[gems] refund not taken back", a.key, error?.message ?? r?.error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
