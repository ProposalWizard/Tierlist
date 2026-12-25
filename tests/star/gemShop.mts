/**
 * THE GEMS SHOP: what gems buy (lib/star/gemShop.ts) and the Stripe messages
 * (lib/star/stripePay.ts). The database half was run on a throwaway Postgres
 * on 25 Dec 2026: buy, spend, refund, refund twice, refund after spending.
 * Run: npx tsx tests/star/gemShop.mts
 */
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { GEM_PACKS } from "../../lib/star/gemPacks";
import { checkoutForm, payAction, signedByStripe, stripeMode } from "../../lib/star/stripePay";
import { GEM_LOOKS, GOLDEN_PASS, PASS_LOOKS, RECOVERY_ITEMS, paidRecoveryPerDay, passCansDue, withPaidThings } from "../../lib/star/gemShop";
import { REWARD_RUNUPS } from "../../lib/star/runupStyles";
import { ANIMATIONS, ACCESSORIES, STAR_PASS_CELEBRATION_IDS } from "../../lib/star/store/catalogue";
import { previewCareer } from "../../lib/star/retirementPreview";
import { requiredSpend } from "../../lib/star/saveGuard";
import type { CareerState } from "../../lib/star/types";

let fails = 0;
const check = (ok: boolean, what: string) => { if (!ok) { fails++; console.log("FAIL", what); } };
const USER = "11111111-1111-1111-1111-111111111111";

// ── Is it Stripe? ───────────────────────────────────────────────────────────
{
  const secret = "whsec_test", body = '{"a":1}', t = 1_800_000_000;
  const v1 = createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  check(signedByStripe(body, `t=${t},v1=${v1}`, secret, t + 5), "a real message is let in");
  check(signedByStripe(body, `t=${t},v1=${"0".repeat(64)},v1=${v1},v0=abc`, secret, t), "one good signature among several is enough");
  check(!signedByStripe(body + " ", `t=${t},v1=${v1}`, secret, t), "a changed message is refused");
  check(!signedByStripe(body, `t=${t},v1=${v1}`, "whsec_other", t), "the wrong secret is refused");
  check(!signedByStripe(body, `t=${t},v1=${v1}`, secret, t + 301), "an old message sent again is refused");
  check(!signedByStripe(body, `t=${t + 1},v1=${v1}`, secret, t), "a changed time is refused");
  for (const h of [null, "", "v1=", `t=${t}`, `t=${t},v1=zz`, `t=x,v1=${v1}`]) check(!signedByStripe(body, h, secret, t), `refused: ${h}`);
  check(!signedByStripe(body, `t=${t},v1=${createHmac("sha256", "").update(`${t}.${body}`).digest("hex")}`, "", t), "no secret set: everything is refused");
}

// ── What a message means ────────────────────────────────────────────────────
{
  const session = (o: object = {}, type = "checkout.session.completed", livemode = true) =>
    ({ type, livemode, data: { object: { payment_status: "paid", payment_intent: "pi_abc123456", metadata: { user_id: USER, pack: "gems-1200" }, ...o } } });
  const g = payAction(session());
  check(g.do === "grant" && g.gems === 1200 && g.userId === USER && g.key === "stripe:pi_abc123456" && g.live, "paid: 1,200 gems to the buyer");
  const lie = payAction(session({ amount_total: 1, metadata: { user_id: USER, pack: "gems-200", gems: "999999" } }));
  check(lie.do === "grant" && lie.gems === 200, "gems come from our own pack list, not from the message");
  check(payAction(session({ payment_status: "unpaid" })).do === "nothing", "a bank payment not cleared yet gives nothing");
  check(payAction(session({}, "checkout.session.async_payment_succeeded")).do === "grant", "and gives the gems when it clears");
  const t = payAction(session({}, undefined, false));
  check(t.do === "grant" && !t.live, "a pretend payment is marked as one");
  for (const bad of [{ metadata: {} }, { metadata: { user_id: USER, pack: "gems-9" } }, { metadata: { user_id: "me", pack: "gems-200" } }, { payment_intent: null }]) check(payAction(session(bad)).do === "nothing", `gives nothing: ${JSON.stringify(bad)}`);
  const charge = (type: string, o: object) => payAction({ type, livemode: true, data: { object: { payment_intent: "pi_abc123456", ...o } } });
  const r = charge("charge.refunded", { refunded: true }), d = charge("charge.dispute.created", {});
  check(r.do === "revoke" && r.key === "stripe:pi_abc123456" && d.do === "revoke" && d.key === r.key, "a refund and a dispute take back that same payment");
  check(charge("charge.refunded", { refunded: false }).do === "nothing", "a part refund leaves the gems");
  for (const junk of [null, {}, [], "x", { type: "customer.created" }]) check(payAction(junk).do === "nothing", "junk does nothing");
}

// ── The checkout, and the switch ────────────────────────────────────────────
{
  const f = checkoutForm(GEM_PACKS[2], USER, "https://knowitball.co.uk");
  check(f.get("line_items[0][price_data][unit_amount]") === "999" && f.get("line_items[0][price_data][currency]") === "gbp" && f.get("metadata[pack]") === "gems-1200", "£9.99 for 1,200 gems");
  check(![...f.keys()].some((k) => /email|name\]$/.test(k) && !k.includes("product_data")), "no name or email is sent to Stripe by us");
  check(stripeMode({}) === "off" && stripeMode({ STRIPE_SECRET_KEY: "sk_live_x" }) === "off", "off until both keys are set");
  check(stripeMode({ STRIPE_SECRET_KEY: "sk_test_x", STRIPE_WEBHOOK_SECRET: "w" }) === "test" && stripeMode({ STRIPE_SECRET_KEY: "sk_live_x", STRIPE_WEBHOOK_SECRET: "w" }) === "live", "test and live keys are told apart");
  const each = GEM_PACKS.map((p) => p.pence / p.gems);
  check(each.every((v, i) => i === 0 || v < each[i - 1]), "a bigger pack is always better value");
}

// ── What it buys ────────────────────────────────────────────────────────────
{
  const sql = readFileSync(new URL("../../supabase/migrations/star_gems_shop.sql", import.meta.url), "utf8");
  for (const id of [...RECOVERY_ITEMS.map((r) => r.id), GOLDEN_PASS, ...Object.keys(GEM_LOOKS)]) check(sql.includes(`'${id}'`), `${id} is in the database list`);
  for (const id of [...Object.values(GEM_LOOKS), ...Object.values(PASS_LOOKS)]) {
    check(ANIMATIONS.some((a) => a.id === id) || ACCESSORIES.some((a) => a.id === id && a.slot === "celebration"), `${id} is a look you see in matches`);
    check(!REWARD_RUNUPS.has(id as never) && !STAR_PASS_CELEBRATION_IDS.has(id), `${id} is not a Star Pass prize`);
  }
  check(paidRecoveryPerDay(() => false) === 0 && paidRecoveryPerDay(() => true) === 3, "recovery: 0 to 3 energy a day, never unlimited");
  check(paidRecoveryPerDay() === 0, "before the server answers, nothing is owned");
  check(passCansDue(0, 4) === 0 && passCansDue(0, 5) === 1 && passCansDue(5, 9) === 0 && passCansDue(7, 23) === 3 && passCansDue(0, 100) === 20 && passCansDue(100, 100) === 0, "one can every 5 levels, 20 in all");

  const c = { ...previewCareer("quiet", 1), ownedAnimations: [], ownedAccessories: [], kibCans: { basic: 1, premium: 0, elite: 0 } } as CareerState;
  check(withPaidThings(c, 50, () => false).career === c, "owns nothing: the very same career");
  const p = withPaidThings(c, 42, (id) => id === GOLDEN_PASS);
  check(p.cans === 8 && p.career.kibCans?.basic === 9 && p.career.goldenPassPaid === 42 && p.career.ownedAnimations?.length === 2, "level 42: 8 cans and two looks");
  check(withPaidThings(p.career, 42, (id) => id === GOLDEN_PASS).career === p.career, "never paid twice");
  check(requiredSpend(c as never, p.career as never).spend === 0, "the cheat check knows the pass's cans are paid for");
  check(requiredSpend(c as never, { ...p.career, kibCans: { basic: 60, premium: 0, elite: 0 } } as never).spend > 0, "and still sees 60 cans from nowhere");
  const l = withPaidThings(c, 1, (id) => id === "look-arc" || id === "look-celeb-roar").career;
  check(l.ownedAnimations?.join() === "arc" && l.ownedAccessories?.join() === "celeb-roar", "a look goes where the game looks for it");
}

console.log(fails ? `${fails} FAILED` : "gemShop: all held");
process.exit(fails ? 1 : 0);
