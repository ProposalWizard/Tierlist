# Paid items and gems — the rule

Harry, 7 Oct 2026: *"we are DEFINITELY going to have paid items … ideally
everything is safe."*

The star career save is worked out on the player's device and sent to the
server as it is. Anyone with browser dev tools can change it: money, skills,
trophies. That is fine for the free game. It is never fine for anything bought
with real money.

## The rule

1. **Gems and paid items live only in the database**, in four tables made by
   `supabase/migrations/star_wallet.sql`:

   | Table | Holds |
   |-------|-------|
   | `star_paid_items` | What can be bought with gems, and the price. The price is always read from here. |
   | `star_wallet` | Each account's gem balance. Moves only when a ledger row is added. |
   | `star_wallet_ledger` | Every gem change ever. Never edited; a mistake gets a new `correction` row. |
   | `star_entitlements` | What each account owns (one row per account + item). |

2. **Nobody writes these from a browser.** Players can read their own rows.
   Every change goes through a database function:
   - `spend_gems(item, key, price seen)` — a signed-in player buys an item.
   - `grant_gems(user, amount, reason, key)` — server only (payments, admin).
   - `grant_item(user, item, source)` — server only (an item bought directly).
3. **Never put gems or paid items in the career save** (`CareerState`,
   `lib/star/types.ts`) or in localStorage. `tests/star/wallet.mts` fails if
   the save grows a `gems` or `entitlements` field, or if the wallet code
   touches browser storage.
4. **Match money (★, `career.money`) can never buy a paid item.** It lives in
   the save, so it can be faked. The buy route takes an item and a key, nothing
   else.
5. **The game asks the server.** To check whether a player owns something, use
   `ownsPaidItem(id)` or `useWallet()` (`lib/star/wallet.ts`,
   `lib/star/useWallet.ts`). Never a save field. Signed out = owns nothing.

## Adding a paid item

1. Add a row to `star_paid_items` (Supabase SQL Editor, or a new migration):
   ```sql
   INSERT INTO star_paid_items (item_id, name, kind, gem_price)
   VALUES ('gold-kit-2027', 'Gold kit 2027', 'cosmetic', 300);
   ```
   `item_id`: lower case, digits and dashes. To stop selling it, set
   `active = false` — never delete it (people who own it keep it).
2. In the game, show it when `ownsPaidItem('gold-kit-2027')` is true. Buy it
   with `buyPaidItem(item)` (the item comes from the wallet's `catalogue`).
3. Test it on `/star-wallet-dev` (Admin menu → Star Career → Gems (test)).

Changing a price: update `gem_price`. Anyone who saw the old price and taps Buy
is told the price changed and charged nothing.

## How a payment works (Stripe, 25 Dec 2026)

1. **Store → Gems** (`components/star/store/GemsTab.tsx`). The tab is not
   shown until the Stripe key is in Vercel and the shop's items are in the
   database. Four packs, priced on the server (`lib/star/gemPacks.ts`).
2. Tapping a pack asks `app/api/star/gems/checkout/route.ts` for a payment
   page. The page is Stripe's own: no card details ever touch our site. The
   account is attached there, by the server.
3. Stripe tells `app/api/star/wallet/webhook/route.ts` when it is paid. The
   route checks Stripe's signature (`lib/star/stripePay.ts`), then calls
   `grant_gems` with `stripe:<payment id>` as the key, so a repeated message
   adds nothing. It answers 200 only once the gems are written.
4. **Refunds** are made in the Stripe dashboard. Stripe tells the same route,
   which calls `revoke_gems(purchase key)`: the gems go, and if they were
   already spent, the newest things bought with them go too. The balance
   never goes below 0.
5. With a Stripe TEST key only admins can see the tab or get gems.

What gems buy is in `lib/star/gemShop.ts`: three recovery helpers (+1 energy
per rest day each), the Golden Pass (a can every 5 star levels, three looks),
and looks. Never sell unlimited energy, match results or a ready-made star.
`lib/star/usePaidThings.ts` puts what is owned into the career on Home.

**To switch it on, in this order:**

1. Run `supabase/migrations/star_wallet.sql` (if never run), then
   `supabase/migrations/star_gems_shop.sql`. The second also fixes a bug:
   before it, every spend was refused by the database.
2. In Vercel, add `STRIPE_SECRET_KEY` (a test key first) and
   `STRIPE_WEBHOOK_SECRET`. Never in git, never in chat.
3. In Stripe, add the webhook address
   `https://knowitball.co.uk/api/star/wallet/webhook` with the events
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `charge.refunded` and `charge.dispute.created`.
4. As an admin, buy a pack with Stripe's test card, spend some, refund it.
5. Add a gems and refunds section to the legal page, then swap in the live key.

Not tried against the real Stripe yet: the signature check has only been
tested with messages we signed ourselves (`tests/star/gemShop.mts`).

## Before real money: Coins

The test store's **Coins** (`career.coins`, `lib/star/store/`) are in the save,
so they can be faked today. Before Coins are ever sold for real money, either
replace them with gems or move them into these tables. Do not sell Coins as
they are. (Once the Gems tab is on, Coins are hidden from anyone who has none.)

## Casino money (8 Oct 2026)

Match money (★) is not paid for, but the casino used to be the biggest hole
in it: every game rolled on the phone, so the save guard had to let "casino
luck" through up to ×2,000 a week. Signed in, the casino now rolls and pays
on the server (`/api/star/casino/play`, rules in `lib/star/casinoRules.ts`,
server side in `lib/star/casinoEngine.ts`), one row per play in
`star_casino_plays` (`supabase/migrations/star_casino.sql`, service key only,
players read their own rows but never the hidden column). The save guard
then allows casino money only up to what those rows add up to. Signed out,
or before the migration runs, the casino plays on the phone as before. Same
rule as gems: never trust a casino result the phone sends.

## What Mikey runs

`supabase/migrations/star_wallet.sql` in the Supabase SQL Editor (safe to
re-run). Then the verify queries at the bottom of that file. Until it runs,
everything says "Gems aren't switched on yet" and nothing else breaks.

`supabase/migrations/star_casino.sql` (safe to re-run), then its verify
queries. Until it runs the casino stays on the phone and the save guard keeps
its luck allowance; nothing breaks.
