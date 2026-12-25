/**
 * STRIPE, WITHOUT ITS LIBRARY: the three things the server needs. Pure (no
 * network, no database), so tests/star/gemShop.mts can check all of it.
 *
 *   checkoutForm    the form that opens a Stripe checkout page for one pack
 *   signedByStripe  proves a webhook message came from Stripe
 *   payAction       what one Stripe message means for the gem wallet
 *
 * Server only. The two keys live in Vercel (STRIPE_SECRET_KEY,
 * STRIPE_WEBHOOK_SECRET), never in git, never in the browser.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { gemPack, type GemPack } from "./gemPacks";

/** Stripe's own advice: refuse a message signed more than 5 minutes ago. */
export const SIGNATURE_TOLERANCE_S = 300;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type StripeMode = "off" | "test" | "live";

/** Off until both keys are there. A test key takes only pretend cards. */
export function stripeMode(env: Record<string, string | undefined>): StripeMode {
  const key = env.STRIPE_SECRET_KEY ?? "";
  if (!key || !env.STRIPE_WEBHOOK_SECRET) return "off";
  return /^(sk|rk)_live_/.test(key) ? "live" : "test";
}

export function checkoutForm(pack: GemPack, userId: string, origin: string): URLSearchParams {
  const f = new URLSearchParams();
  f.set("mode", "payment");
  f.set("line_items[0][quantity]", "1");
  f.set("line_items[0][price_data][currency]", "gbp");
  f.set("line_items[0][price_data][unit_amount]", String(pack.pence));
  f.set("line_items[0][price_data][product_data][name]", `${pack.gems.toLocaleString("en-GB")} gems`);
  f.set("client_reference_id", userId);
  f.set("metadata[user_id]", userId);
  f.set("metadata[pack]", pack.id);
  f.set("success_url", `${origin}/star-dev?gems=paid`);
  f.set("cancel_url", `${origin}/star-dev`);
  return f;
}

/** Is this raw body signed by Stripe with our secret, just now? */
export function signedByStripe(rawBody: string, header: string | null, secret: string, nowS = Math.floor(Date.now() / 1000)): boolean {
  if (!header || !secret) return false;
  let t = "";
  const sigs: string[] = [];
  for (const part of header.split(",")) {
    const at = part.indexOf("=");
    const k = part.slice(0, at).trim(), v = part.slice(at + 1).trim();
    if (k === "t") t = v;
    if (k === "v1") sigs.push(v);
  }
  if (!/^\d+$/.test(t) || Math.abs(nowS - Number(t)) > SIGNATURE_TOLERANCE_S) return false;
  const want = createHmac("sha256", secret).update(`${t}.${rawBody}`, "utf8").digest();
  return sigs.some((s) => {
    if (!/^[0-9a-f]{64}$/i.test(s)) return false;
    return timingSafeEqual(Buffer.from(s, "hex"), want);
  });
}

export type PayAction =
  | { do: "grant"; userId: string; gems: number; key: string; live: boolean }
  | { do: "revoke"; key: string }
  | { do: "nothing"; why: string };

/** The ledger key of one payment: the same for the purchase and its refund. */
const payKey = (paymentIntent: unknown): string | null => {
  const id = typeof paymentIntent === "string" ? paymentIntent : (paymentIntent as { id?: unknown } | null)?.id;
  return typeof id === "string" && /^pi_[A-Za-z0-9_]{6,120}$/.test(id) ? `stripe:${id}` : null;
};

/** Read one Stripe message. Call only after signedByStripe said yes. */
export function payAction(event: unknown): PayAction {
  const e = (event ?? {}) as { type?: string; livemode?: boolean; data?: { object?: Record<string, unknown> } };
  const o = e.data?.object ?? {};
  switch (e.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      // "completed" also arrives for a bank payment that has not cleared yet.
      if (o.payment_status !== "paid") return { do: "nothing", why: "not paid yet" };
      const meta = (o.metadata ?? {}) as Record<string, unknown>;
      const pack = gemPack(meta.pack);
      const userId = String(meta.user_id ?? "");
      const key = payKey(o.payment_intent);
      if (!pack || !UUID.test(userId) || !key) return { do: "nothing", why: "not one of our gem packs" };
      return { do: "grant", userId, gems: pack.gems, key, live: e.livemode === true };
    }
    case "charge.refunded": {
      // Only a full refund takes the gems back; a part refund is a goodwill one.
      if (o.refunded !== true) return { do: "nothing", why: "part refund" };
      const key = payKey(o.payment_intent);
      return key ? { do: "revoke", key } : { do: "nothing", why: "no payment id" };
    }
    case "charge.dispute.created": {
      const key = payKey(o.payment_intent);
      return key ? { do: "revoke", key } : { do: "nothing", why: "no payment id" };
    }
    default:
      return { do: "nothing", why: "not a message we use" };
  }
}
