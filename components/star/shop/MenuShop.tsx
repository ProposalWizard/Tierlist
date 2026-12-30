"use client";

/**
 * THE SHOP IN THE LEAGUE PAGE'S LOOK (Mikey, 1 Dec 2026: "go with concept C").
 * Same frame as the League (ScreenShell on the stadium, the game's top bar
 * and Fame + Money bars, glass panels, a League-style tab bar for the
 * categories, the game's bottom bar). The showroom stays: one item big, swipe
 * for the next, thumbnails under it. What changed: the item's levels, what
 * each gives, the Buy button and "you'll have £x left" are on the page under
 * the item, not in a pop-up sheet, and the price button is green like every
 * main button. Buying, prices and rules are the same handlers as before.
 * The shop as it was (navy, chips, sheet) is frozen in
 * legacy-ui-2026-12/MenuShop.tsx; lib/star/screenLooks.ts ("shop") flips it back.
 *
 * THE MENU SHOP — layout B on G1 navy (RUL-UI-010, Harry 19 Nov 2026, from
 * phone-size drafts). It replaces the Showroom as the shop you reach from the
 * menus; the Showroom (shop2d/ShowroomShop.tsx) moves to the 3D phone later
 * (RUL-UI-008) and is not touched here.
 *
 *   - top: Back · SHOP · ? · settings, then the game's TopHud on screen="shop"
 *     (Fame + Money, RUL-UI-009) with the picked item's price and fame gain;
 *   - category chips (Cans, Boots, Drip, Gadgets, Cars, Homes, Holiday);
 *   - one big product card (picture, name, the price); swipe it left / right,
 *     or tap a thumbnail, to change item; dots under it;
 *   - ONE OF EACH (Harry, 28 Nov 2026: "instead of 5 tiers of every item, 1 for
 *     a lot of them, just DIFFERENT items that cost more or less"): every aisle
 *     but Boots and Cans sells one of each thing, cheapest first
 *     (lib/star/shopDefaults.ts ONE_OF_EACH), with "What you get" under it: its
 *     fame, how long it lasts, a home's rest and what it does
 *     (lib/star/shopUses.ts). Boots keep their five levels;
 *   - one Buy button and the money you will have left;
 *   - the game's bottom bar (`mainBar`), as on every other screen.
 * No entrance animations (14 Oct 2026: "it should just go straight in").
 *
 * Buying is the game's own: the same handlers ShowroomShop gets from
 * app/star-dev/page.tsx (handleBuyKib / handleBuyBoot / handleBuyItem /
 * handleBuyFromBlackMarket), called with the same items, the same prices
 * (bootPrice: the boot sponsor's 25%; kibCanPrice: a slice of your wage) and
 * the same checks first (enough money, nothing as good already yours
 * (ownsAsGood), banned boots at a dearer price and at the risk of being caught, a pair bought this visit
 * is sold out).
 *
 * Test page: /star-shop-dev. Not in the career yet (Harry approves it there first).
 */
import { bootPace } from "@/lib/star/bootPace";
import "./menuShopLeague.css";
import { useMemo, useRef, useState } from "react";
import type React from "react";
import type { CareerState, Boot, OwnedItem } from "@/lib/star/types";
import { KIB_CANS, kibCanPrice, BOOTS_ALL_LEVELS, SHOP_ITEMS, ownsAsGood, mineOf, baseIdOf, type KibCan } from "@/lib/star/shopData";
import { bootPrice } from "@/lib/star/sponsorDeals";
import { ruleBookFor } from "@/lib/star/ruleBook";
import { blackMarketPrice, LAWYER_FEE } from "@/lib/star/corruption";
import { fameGainFromBuying, isWornOut, itemLifeSeasons } from "@/lib/star/fame";
import { styleGroupOf, levelName, fameText, fameFromOwned, type StyleGroup } from "@/lib/star/lifestyleLevels";
import { whatItDoes, giveCells, type GiveCell } from "@/lib/star/shopUses";
import { bootPic } from "@/lib/star/shopPicsLook";
import { styleUnlockStar } from "@/lib/star/unlocks";
import { starsNow } from "@/lib/star/starPoints";
import { nextUpIndex } from "@/lib/star/shopNextItem";
import { formatMoneyPrecise, MONEY_SIGN } from "@/lib/star/money";
import TopHud from "../ui/TopHud";
import GameBar from "../ui/GameBar";
import ScreenShell from "../ui/ScreenShell";
import ClubCard from "../ui/ClubCard";
import { useClubTheme } from "../ui/theme";
import BackButton from "../ui/BackButton";
import PressButton from "../ui/PressButton";
import LiquidBar from "../ui/LiquidBar";
import { CardTitle, youRowStyle } from "../screenKit";
import { wearsOld } from "@/lib/star/screenLooks";
import MenuShopOld from "../legacy-ui-2026-12/MenuShop";
import BootPicture from "../BootPicture";
import ThingPicture from "../ThingPicture";

/** `caught`: it went through, and you were found out (the line says what it cost you). */
interface ActionResult { ok: boolean; reason?: string; caught?: string }

export type MenuCat = "cans" | "boots" | StyleGroup;
export const MENU_CATS: { id: MenuCat; label: string }[] = [
  { id: "cans", label: "Cans" },
  { id: "boots", label: "Boots" },
  { id: "drip", label: "Drip" },
  { id: "gadgets", label: "Gadgets" },
  { id: "cars", label: "Cars" },
  { id: "homes", label: "Homes" },
  { id: "holiday", label: "Holiday" },
];

/** Boots in the shop's order (the same order as the Showroom). */
const BOOT_ORDER = ["starter", "speed", "power", "control", "elite", "curl", "maestro"];

/** What each can does besides its energy. */
const CAN_DOES: Record<KibCan["id"], string> = {
  basic: "Drink one when you are too tired to train or play.",
  premium: "Next match: swipe while your shot is in the air to bend it.",
  elite: "Next match: run on after you hit it and touch it again.",
};

/** Everything else on sale: one of each thing, cheapest first. */
const THINGS: Map<string, OwnedItem> = new Map([...SHOP_ITEMS].sort((a, b) => a.price - b.price).map((i) => [baseIdOf(i), i]));

/** The keys (can id / boot base / the thing's base) in each category. */
const KEYS: Record<MenuCat, string[]> = (() => {
  const out = {
    cans: KIB_CANS.map((c) => c.id),
    boots: BOOT_ORDER.filter((b) => BOOTS_ALL_LEVELS.some((x) => baseIdOf(x) === b)),
  } as Record<MenuCat, string[]>;
  for (const g of ["drip", "gadgets", "cars", "homes", "holiday"] as StyleGroup[]) {
    out[g] = Array.from(THINGS.keys()).filter((b) => styleGroupOf(THINGS.get(b)!) === g);
  }
  return out;
})();

/** A price on a small tag: "£2.7k" (rounding it down said £2k for a £2,700 motorbike). */
const money = (n: number) => `${MONEY_SIGN}${formatMoneyPrecise(n)}`;
const moneyFull = (n: number) => `${MONEY_SIGN}${Math.max(0, Math.round(n)).toLocaleString("en-GB")}`;

/** A pair of boots: one picture for every level (as in the 3D shop), a drawing if it is missing. */
function BootPic({ base, level }: { base: string; level: number }) {
  const [bad, setBad] = useState(false);
  if (bad) return <BootPicture base={base} level={Math.max(1, Math.min(5, level))} className="h-full w-full" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={bootPic(base)} alt="" draggable={false} decoding="async" onError={() => setBad(true)} />;
}

function CanPic({ can }: { can: KibCan }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={can.image} alt="" draggable={false} className="ms-can" />;
}

/** One level of a pair of boots, as the table lists it: its numbers under the table's columns. */
interface Rung { level: number; price: number; cells: string[] }

/** One item, as the screen shows it. */
interface ItemView {
  key: string;
  name: string;
  /** Under the name: "KIB CAN · ×2 OWNED" (boots say their level instead; a single thing says nothing). */
  levelText: string;
  /** The small line on the right of the panel's heading. */
  sheetLine: string;
  pic: (level: number) => React.ReactNode;
  /** The levels (boots only), their columns, and what this pair can do that others can't. */
  rungs: Rung[];
  cols?: string[];
  extra?: string;
  /** One of each: what this thing gives (its heading, the big facts, one line of what it does). */
  one?: { title: string; cells: GiveCell[]; does: string };
  /** Boot levels you own (all ≤ this). 0 = none. */
  ownedLv: number;
  /** The level the shop offers by default. */
  nextLv: number;
  /** Yours, for the thumbnail's OWNED. */
  owned: boolean;
  /** Not open yet: the star level it opens at. */
  lockAt: number | null;
  /** Banned by the FA: dearer, and you can get caught. */
  banned: boolean;
  /** A pair bought this visit (boots only). */
  sold: (level: number) => boolean;
  /** Can it be bought at all (nothing as good already yours)? */
  buyable: (level: number) => boolean;
  priceOf: (level: number) => number;
  fameGain: (level: number) => number;
  /** Buy that level: the game's own handler. Returns an error line, null when it went through, or how you were caught. */
  buy: (level: number, lawyers: boolean) => string | null | { caught: string };
  thumbPrice: number;
}

export interface MenuShopProps {
  career: CareerState;
  onBack: () => void;
  /** The game's own buy handlers (app/star-dev/page.tsx), the same ones the Showroom gets. */
  onBuyKib: (can: KibCan) => void;
  onBuyBoot: (boot: Boot) => void;
  onBuyItem: (item: OwnedItem) => void;
  onBuyFromBlackMarket: (boot: Boot, useLawyers: boolean) => ActionResult;
  /** Drink a can (the cans' sheet shows "Use one" when given). */
  onUseCan?: (id: KibCan["id"]) => void;
  /** The ? button. Without it, ? shows a one-line tip. */
  onHelp?: () => void;
  /** The settings button. Hidden without it. */
  /** The gear, with the shelf and item on show, so Settings' Back opens the Shop there again. */
  onSettings?: (at?: { cat: string; id: string; level: number }) => void;
  /** The game's bottom bar (MainBar.tsx), as every other screen gets it. */
  mainBar?: React.ReactNode;
  /** Start on this category (test pages, a shop link). */
  startCat?: MenuCat;
  /** Start on this item of that category, at this level (the 3D shop's "See it in the shop ›"). */
  startItem?: { id: string; level: number } | null;
}

/** The shop: the League look, or its frozen original when lib/star/screenLooks.ts says "old". */
export default function MenuShop(props: MenuShopProps) {
  return wearsOld("shop") ? <MenuShopOld {...props} /> : <MenuShopNew {...props} />;
}

function MenuShopNew({ career, onBack, onBuyKib, onBuyBoot, onBuyItem, onBuyFromBlackMarket, onUseCan, onHelp, onSettings, mainBar, startCat = "boots", startItem }: MenuShopProps) {
  const [soldOut, setSoldOut] = useState<Set<string>>(() => new Set());
  const startAt = startItem ? KEYS[startCat].indexOf(startItem.id) : -1;
  const [pick, setPick] = useState<Record<string, number>>(() => (startAt >= 0 && startItem && startCat !== "cans" ? { [startItem.id]: startItem.level } : {}));
  const [lawyers, setLawyers] = useState(false);
  const [note, setNote] = useState<{ text: string; done: boolean } | null>(null);
  const [tip, setTip] = useState(false);
  const { glow } = useClubTheme(career);

  // ── The items, read from the career (prices and rules as the Showroom) ──
  const banned = useMemo(() => new Set(ruleBookFor(career, "FA").bannedItems), [career]);
  const stars = starsNow(career);
  const lockAtOf = (base: string): number | null => {
    if (!career.unlocks) return null;
    const need = styleUnlockStar(base);
    return stars >= need ? null : need;
  };
  const owned = career.ownedItems;
  const cur = career.currentBoot;

  const viewOf = (cat: MenuCat, key: string): ItemView => {
    if (cat === "cans") {
      const c = KIB_CANS.find((x) => x.id === key)!;
      const price = kibCanPrice(c, career.contract.wage);
      const have = career.kibCans[c.id] ?? 0;
      return {
        key, name: c.name.replace(" KIB Can", " Can"), levelText: "",
        sheetLine: "",
        one: { title: "What you get", cells: [{ big: `+${c.restore}`, small: "energy" }, { big: String(have), small: "in your bag" }], does: CAN_DOES[c.id] },
        pic: () => <CanPic can={c} />, rungs: [], ownedLv: 0, nextLv: 1, owned: false, lockAt: null, banned: false,
        sold: () => false, buyable: () => true, priceOf: () => price, fameGain: () => 0, thumbPrice: price,
        buy: () => {
          if (career.money < price) return "Not enough money";
          onBuyKib(c);
          return null;
        },
      };
    }
    if (cat === "boots") {
      const levels = BOOTS_ALL_LEVELS.filter((b) => baseIdOf(b) === key).sort((a, b) => (a.level ?? 0) - (b.level ?? 0))
        .map((b) => ({ ...b, price: bootPrice(career, b.price) }));
      const wearing = baseIdOf(cur) === key;
      const mineLv = wearing ? cur.level ?? 1 : 0;
      const live = wearing && cur.matches > 0;
      const nextLv = wearing ? (live ? Math.min(levels.length, mineLv + 1) : mineLv) : 1;
      const isBanned = banned.has(key);
      const at = (lv: number) => levels.find((x) => x.level === lv) ?? levels[0];
      const legal = (lv: number) => at(lv).price;
      const priceOf = (lv: number) => (isBanned ? blackMarketPrice(legal(lv)) : legal(lv));
      const shown = at(pick[key] ?? nextLv);
      return {
        key, name: levels[0].name,
        levelText: wearing ? (live ? `Level ${mineLv} on · ${cur.matches} ${cur.matches === 1 ? "match" : "matches"} left` : `Your level ${mineLv} pair is worn out`) : `Level ${shown.level ?? 1} of ${levels.length}`,
        sheetLine: "",
        cols: ["Power", "Technique", "Speed", "Matches"],
        extra: levels[0].curve ? "Swipe while your shot is in the air to bend, lift or dip it." : levels[0].extraTouch ? "After you hit it, run on and touch the ball again." : undefined,
        pic: (lv) => <BootPic key={key} base={key} level={lv} />,
        rungs: levels.map((b) => ({ level: b.level ?? 1, price: priceOf(b.level ?? 1), cells: [`+${b.power}`, `+${b.technique}`, `+${bootPace(b)}`, String(b.matches)] })),
        ownedLv: live ? mineLv : 0, nextLv, owned: live, lockAt: null, banned: isBanned,
        sold: (lv) => soldOut.has(at(lv).id),
        // (the pair you just bought is on your feet: yours, not "sold out")
        buyable: (lv) => !(live && lv === mineLv && soldOut.has(at(lv).id)), priceOf, fameGain: () => 0, thumbPrice: priceOf(nextLv),
        buy: (lv, law) => {
          const b = at(lv);
          let caught: string | undefined;
          if (soldOut.has(b.id)) return "Sold out — back next visit";
          if (isBanned) {
            const r = onBuyFromBlackMarket(b, law);
            if (!r.ok) return r.reason ?? "Failed";
            caught = r.caught;
          } else {
            if (career.money < b.price) return "Not enough money";
            onBuyBoot(b);
          }
          setSoldOut((s) => new Set(s).add(b.id));
          return caught ? { caught } : null;
        },
      };
    }
    // One of each: this thing, and whatever of its family you have (an old career's may be a level of the old list).
    const it = THINGS.get(key)!;
    const mine = mineOf(owned, key);
    const worn = !!mine && isWornOut(mine);
    const asGood = ownsAsGood(mine, it);
    const gain = fameText(asGood ? fameFromOwned(owned, mine!) : fameGainFromBuying(owned, it));
    const cells = giveCells(asGood ? mine! : it, gain, { mine: asGood ? mine : undefined, owned });
    return {
      key, name: it.name, levelText: "",
      sheetLine: worn ? `Your ${levelName(mine!)} is worn out` : asGood ? (mine!.id === it.id ? "You own it" : `You have your ${levelName(mine!)}`) : mine ? `Replaces your ${levelName(mine)}` : "",
      pic: () => <ThingPicture key={key} item={it} />,
      rungs: [], one: { title: asGood ? "What it gives you" : "What you get", cells, does: whatItDoes(it, owned) },
      ownedLv: 0, nextLv: 1, owned: asGood, lockAt: lockAtOf(key), banned: false,
      sold: () => false,
      buyable: () => !asGood,
      priceOf: () => it.price,
      fameGain: () => fameGainFromBuying(owned, it),
      thumbPrice: it.price,
      buy: () => {
        if (asGood) return "You own this one";
        if (career.money < it.price) return "Not enough money";
        onBuyItem(it);
        return null;
      },
    };
  };

  // ── Where we are ──
  const landing = (cat: MenuCat): number => {
    const keys = KEYS[cat];
    if (cat === "cans") return 0;
    return nextUpIndex(keys.map((k) => { const v = viewOf(cat, k); return { owned: v.owned, locked: v.lockAt !== null, price: v.priceOf(1) }; }), 0);
  };
  const [cat, setCat] = useState<MenuCat>(startCat);
  const [idx, setIdx] = useState<Record<string, number>>(() => ({ [startCat]: startAt >= 0 ? startAt : landing(startCat) }));
  const i = Math.max(0, Math.min(KEYS[cat].length - 1, idx[cat] ?? 0));
  const key = KEYS[cat][i];
  const v = viewOf(cat, key);
  const lv = pick[key] ?? v.nextLv;
  const maxed = !v.buyable(lv);

  const goCat = (c: MenuCat) => {
    setCat(c);
    setIdx((m) => (c in m ? m : { ...m, [c]: landing(c) }));
    setNote(null);
  };
  const goItem = (n: number) => {
    const len = KEYS[cat].length;
    setIdx((m) => ({ ...m, [cat]: (n + len) % len }));
    setNote(null);
  };
  const railRef = useRef<HTMLDivElement>(null);
  const scrollThumb = (n: number) => {
    const el = railRef.current?.children[n] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  // ── Swipe the big card: left / right = next / previous item ──
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);
  const onHeroDown = (e: React.PointerEvent<HTMLElement>) => {
    swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    // Keep the finger's lift on the card even if it slid off it.
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not supported: still works on the card */ }
  };
  const onHeroUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      const n = (i + (dx < 0 ? 1 : -1) + KEYS[cat].length) % KEYS[cat].length;
      goItem(n);
      scrollThumb(n);
      return;
    }
  };

  // ── Buying (the sheet's one button) ──
  const price = v.priceOf(lv) + (v.banned && lawyers ? LAWYER_FEE : 0);
  const canAfford = career.money >= price;
  const sold = v.sold(lv);
  const doBuy = () => {
    const err = v.buy(lv, lawyers);
    if (typeof err === "string") { setNote({ text: err, done: false }); return; }
    if (err) setNote({ text: `Caught! ${err.caught.replace(/^.*?\. /, "")}`, done: false });
    else setNote({ text: cat === "cans" ? "+1 can — it's in your bag" : cat === "boots" ? "Bought — you're wearing them" : "Bought — it's yours", done: true });
    setPick((p) => { const n = { ...p }; delete n[key]; return n; });
  };

  // The TopHud's two bars: Fame shows what this item adds, Money what it costs (RUL-UI-009).
  const hudPick = v.lockAt !== null || maxed ? { price: 0, fameGain: 0 } : { price: v.priceOf(lv), fameGain: v.fameGain(lv) };

  // The price on the picture. Plain words: the one thing to press is the Buy button (a green tag here looked like a second one).
  const heroPrice = maxed ? <span className="lgs-cost" data-state="own">Yours</span>
    : sold ? <span className="lgs-cost" data-state="off">Sold out</span>
      : <span className="lgs-cost" data-price data-state={v.banned ? "black" : v.lockAt !== null || !canAfford ? "off" : undefined}>{moneyFull(v.priceOf(lv))}</span>;

  const hud = (
    <>
      <GameBar career={career} onHome={onBack} onHelp={onHelp ?? (() => setTip((t) => !t))} onSettings={() => onSettings?.({ cat, id: key, level: lv })} />
      <TopHud career={career} screen="shop" pick={hudPick} />
    </>
  );

  return (
    <div data-menu-shop data-cat={cat}>
      <ScreenShell
        bare
        tone="pitch"
        glow={glow}
        title="Shop"
        hud={hud}
        bottomBar={mainBar ? <div className="fixed inset-x-0 bottom-0 z-40" data-main-bar-fixed><div className="mx-auto w-full max-w-md">{mainBar}</div></div> : undefined}
      >
        {/* ── Title: Back, SHOP ── */}
        <div className="relative mb-2 flex items-center justify-center">
          <div className="absolute left-0 top-1/2 -translate-y-1/2"><BackButton onClick={onBack} /></div>
          <div className="text-[15px] font-black uppercase tracking-wide text-white">Shop</div>
        </div>
        {tip && <div className="mb-2 rounded-lg bg-black/30 px-3 py-2 text-[11px] font-bold text-white">Swipe the picture for the next item, then tap Buy.</div>}

        {/* ── Categories: the League's tab bar ── */}
        <div className="flex gap-0.5 rounded-xl bg-black/30 p-1" role="tablist" data-seg-tabs style={{ boxShadow: "inset 0 1px 3px rgba(0,0,0,.5)" }}>
          {MENU_CATS.map((c) => {
            const on = c.id === cat;
            return (
              <button key={c.id} type="button" role="tab" aria-selected={on} aria-pressed={on} data-chip={c.id}
                // The story and help tours point here (lib/star/tours.ts STORY_SHOP_TOUR: "cat-cans", "shop-tab-boots").
                data-tour={c.id === "cans" ? "cat-cans" : c.id === "boots" ? "shop-tab-boots" : undefined}
                onClick={() => goCat(c.id)}
                className={`kib-press relative flex-auto rounded-lg px-1 py-1.5 text-[10px] font-black uppercase tracking-tight transition-colors ${on ? "bg-white/15 text-white" : "text-white/55"}`}
                style={on ? { boxShadow: "inset 0 1px 0 rgba(255,255,255,.16), 0 2px 6px rgba(0,0,0,.35)" } : undefined}>
                {c.label}
                {on && <span className="absolute inset-x-2 -bottom-[3px] h-[3px] rounded-full bg-emerald-400" style={{ boxShadow: "0 0 8px rgba(52,211,153,.8)" }} />}
              </button>
            );
          })}
        </div>

        {/* ── The big product card (swipe it for the next item) ── */}
        <ClubCard glow={glow} className={`lgs-hero mt-2 ${cat === "cans" ? "" : v.one ? "lgs-hero-one" : v.banned ? "lgs-hero-boots lgs-hero-banned" : v.extra ? "lgs-hero-boots lgs-hero-extra" : "lgs-hero-boots"}`} data-hero={key} data-own-swipe role="group" tabIndex={0} aria-label={v.name}
          onPointerDown={onHeroDown} onPointerUp={onHeroUp} onPointerCancel={() => { swipe.current = null; }}
          onKeyDown={(e) => { if (e.key === "ArrowRight") goItem(i + 1); if (e.key === "ArrowLeft") goItem(i - 1); }}>
          <div className={`lgs-hero-pic ${v.lockAt !== null ? "lgs-locked" : ""}`}>{v.pic(lv)}</div>
          {v.lockAt !== null && <span className="lgs-lock">🔒</span>}
          {v.banned && <span className="lgs-banned">Banned</span>}
          <div className="lgs-cap">
            <div className="lgs-name">{v.name}</div>
            {v.levelText && <div className="lgs-lv">{v.levelText}</div>}
          </div>
          {heroPrice}
        </ClubCard>

        {/* ── Thumbnails ── */}
        <div className="lgs-rail" ref={railRef}>
          {KEYS[cat].map((k, n) => {
            const t = viewOf(cat, k);
            return (
              <button key={k} type="button" className="lgs-th kib-press" aria-current={n === i} aria-label={t.name} data-thumb={k} onClick={() => goItem(n)}>
                {t.pic(t.nextLv)}
                <b>{t.lockAt !== null ? "🔒" : t.owned ? "YOURS" : money(t.thumbPrice)}</b>
              </button>
            );
          })}
        </div>

        {v.lockAt !== null ? (
          <>
            {v.one && <OnePanel one={v.one} right={v.sheetLine} glow={glow} />}
            <ClubCard glow={glow} className="mt-2 px-3 py-2.5" data-lock-bar>
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <CardTitle tone="text-amber-300">Opens at star level {v.lockAt}</CardTitle>
                <span className="text-[12px] font-bold text-white/80">You are level {stars}</span>
              </div>
              <LiquidBar value={(stars / v.lockAt) * 100} colors={["#f59e0b", "#fde047"]} className="h-[14px]" />
            </ClubCard>
          </>
        ) : (
          <ItemPanel v={v} cat={cat} lv={lv} price={price} canAfford={canAfford} sold={sold} career={career} glow={glow}
            lawyers={lawyers} onLawyers={setLawyers} note={note}
            onPick={(n) => { setPick((p) => ({ ...p, [key]: n })); setNote(null); }}
            onBuy={doBuy} onUseCan={onUseCan} />
        )}
        <div className="h-3" />
      </ScreenShell>
    </div>
  );
}

/** One of each: the big facts (fame, how long it lasts, a home's rest) and one line of what it does. */
function OnePanel({ one, right, glow }: { one: NonNullable<ItemView["one"]>; right: string; glow: string }) {
  return (
    <ClubCard glow={glow} className="mt-2 overflow-hidden" data-gives>
      <div className="flex items-baseline justify-between gap-2 border-b border-white/10 bg-black/20 px-2.5 py-1.5">
        <CardTitle tone="text-amber-300">{one.title}</CardTitle>
        {right && <span className="truncate text-[11px] font-bold text-white/75" data-mine>{right}</span>}
      </div>
      <div className="lgs-gets">
        {one.cells.map((c) => <div key={c.small}><b>{c.big}</b><span>{c.small}</span></div>)}
      </div>
      {one.does && <p className="lgs-does">{one.does}</p>}
    </ClubCard>
  );
}

/** Under the item: what it gives (boots: every level, a glass panel of rows), one Buy button, the money left after. Was a pop-up sheet. */
function ItemPanel({ v, cat, lv, price, canAfford, sold, career, glow, lawyers, onLawyers, note, onPick, onBuy, onUseCan }: {
  v: ItemView; cat: MenuCat; lv: number; price: number; canAfford: boolean; sold: boolean; career: CareerState; glow: string;
  lawyers: boolean; onLawyers: (b: boolean) => void; note: { text: string; done: boolean } | null;
  onPick: (lv: number) => void; onBuy: () => void; onUseCan?: (id: KibCan["id"]) => void;
}) {
  const can = cat === "cans" ? KIB_CANS.find((c) => c.id === v.key) : undefined;
  const maxed = !v.buyable(lv);
  const label = (() => {
    if (maxed) return cat === "boots" ? "You own this pair" : "You own this one";
    if (sold) return "Sold out — back next visit";
    if (cat === "cans") return `Buy 1 · ${moneyFull(price)}`;
    const word = v.ownedLv > 0 && lv > v.ownedLv ? "Upgrade" : "Buy";
    return v.rungs.length > 1 ? `${v.banned ? "Buy" : word} level ${lv}${v.banned ? " anyway" : ""} · ${moneyFull(price)}` : `${word} · ${moneyFull(price)}`;
  })();
  const waiting = !!can?.effect && !!career.kibAbility?.[can.effect];
  const have = can ? career.kibCans[can.id] ?? 0 : 0;
  const after = note ? note.text : maxed || sold ? "" : canAfford ? `You'll have ${moneyFull(career.money - price)} left` : `You have ${moneyFull(career.money)}`;
  const useBlocked = !can || have === 0 || waiting || (!can.effect && (career.energy ?? 0) >= 100);
  return (
    <div data-item-sheet>
      {v.one ? <OnePanel one={v.one} right={v.sheetLine} glow={glow} /> : (
        <ClubCard glow={glow} className="mt-2 overflow-hidden" data-ladder>
          <div style={{ "--lgs-cols": v.cols?.length ?? 3 } as React.CSSProperties}>
          <div className="lgs-lr lgs-lr-head"><b>Level</b>{v.cols?.map((c) => <i key={c}>{c}</i>)}<em>Price</em></div>
          {v.rungs.map((r) => {
            const isOwned = r.level <= v.ownedLv && r.level !== lv;
            const state = r.level === lv ? "pick" : isOwned ? "owned" : "locked";
            return (
              <button key={r.level} type="button" className="lgs-lr" data-state={state} data-level={r.level} aria-label={`Level ${r.level}`}
                style={state === "pick" ? youRowStyle(glow) : undefined}
                onClick={() => { if (!isOwned) onPick(r.level); }}>
                <b>{r.level}</b>{r.cells.map((c, n) => <i key={n}>{c}</i>)}
                <em>{isOwned || (r.level === lv && maxed) ? "Yours" : money(r.price)}</em>
              </button>
            );
          })}
          </div>
          {/* A banned pair says so here, above Buy (it used to sit under the button, where nobody could read it). */}
          {v.banned ? (
            <div className="lgs-ban" data-ban>
              <p>Get caught and you pay a fine and miss matches.</p>
              <label><input type="checkbox" className="lgs-check" checked={lawyers} onChange={(e) => onLawyers(e.target.checked)} />Pay a lawyer {money(LAWYER_FEE)}: less chance of that</label>
            </div>
          ) : v.extra && <p className="lgs-does">{v.extra}</p>}
        </ClubCard>
      )}
      <div className="lgs-buybar">
        <PressButton variant={v.banned ? "danger" : "primary"} size="none" data-buy-button
          className={`lgs-bigbuy ${!canAfford || maxed || sold ? "lgs-buy-off" : ""}`}
          disabled={maxed || sold || !canAfford} onClick={onBuy}>
          <span>{!maxed && !sold && !canAfford ? `Not enough money · ${moneyFull(price)}` : label}</span>
          {after && <small data-done={note?.done ? "" : undefined} data-after>{after}</small>}
        </PressButton>
      </div>
      {can && onUseCan && (
        <button type="button" className="lgs-use kib-press" disabled={useBlocked} onClick={() => onUseCan(can.id)}>{waiting ? "Ready for your next match" : `Drink one (${have} in your bag)`}</button>
      )}
    </div>
  );
}
