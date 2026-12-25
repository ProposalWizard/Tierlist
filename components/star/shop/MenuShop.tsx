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
 *   - one big product card (picture, name, LEVEL x OF y, the gold price);
 *     swipe it left / right, or tap a thumbnail, to change item; dots under it;
 *   - one line of what it gives;
 *   - tap the card or the price → the item sheet: every level, what each
 *     gives, one Buy button, the money you will have left. Swipe down or
 *     Close to shut it;
 *   - the game's bottom bar (`mainBar`), as on every other screen.
 * No entrance animations (14 Oct 2026: "it should just go straight in").
 *
 * Buying is the game's own: the same handlers ShowroomShop gets from
 * app/star-dev/page.tsx (handleBuyKib / handleBuyBoot / handleBuyItem /
 * handleBuyFromBlackMarket), called with the same items, the same prices
 * (bootPrice: the boot sponsor's 25%; kibCanPrice: a slice of your wage) and
 * the same checks first (enough money, a level you don't own yet, banned boots
 * only on the black market, a pair bought this visit is sold out).
 *
 * Test page: /star-shop-dev. Not in the career yet (Harry approves it there first).
 */
import "./menuShopLeague.css";
import { useMemo, useRef, useState } from "react";
import type React from "react";
import type { CareerState, Boot, OwnedItem } from "@/lib/star/types";
import { KIB_CANS, kibCanPrice, kibCanEffectLabel, BOOTS_ALL_LEVELS, LIFESTYLE_ALL_LEVELS, baseIdOf, type KibCan } from "@/lib/star/shopData";
import { bootPrice } from "@/lib/star/sponsorDeals";
import { ruleBookFor } from "@/lib/star/ruleBook";
import { blackMarketPrice, LAWYER_FEE } from "@/lib/star/corruption";
import { fameGainFromBuying, isWornOut, itemLifeSeasons } from "@/lib/star/fame";
import { styleGroupOf, levelName, familyName, fameText, type StyleGroup } from "@/lib/star/lifestyleLevels";
import { styleUnlockStar } from "@/lib/star/unlocks";
import { starsNow } from "@/lib/star/starPoints";
import { nextUpIndex } from "@/lib/star/shopNextItem";
import { formatMoney, MONEY_SIGN } from "@/lib/star/money";
import TopHud from "../ui/TopHud";
import GameBar from "../ui/GameBar";
import ScreenShell from "../ui/ScreenShell";
import ClubCard from "../ui/ClubCard";
import { useClubTheme } from "../ui/theme";
import BackButton from "../ui/BackButton";
import PressButton from "../ui/PressButton";
import { CardTitle, youRowStyle } from "../screenKit";
import { wearsOld } from "@/lib/star/screenLooks";
import MenuShopOld from "../legacy-ui-2026-12/MenuShop";
import BootPicture from "../BootPicture";
import StylePicture, { DRAWN_ONLY } from "../StylePicture";

interface ActionResult { ok: boolean; reason?: string }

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

/** Each style family with its levels, in shop order. */
const STYLE_BASES: Map<string, OwnedItem[]> = (() => {
  const seen = new Map<string, OwnedItem[]>();
  for (const i of LIFESTYLE_ALL_LEVELS) {
    const b = baseIdOf(i);
    if (!seen.has(b)) seen.set(b, []);
    seen.get(b)!.push(i);
  }
  seen.forEach((v) => { v.sort((a, b) => (a.level ?? 0) - (b.level ?? 0)); });
  return seen;
})();

/** The keys (can id / boot base / style base) in each category. */
const KEYS: Record<MenuCat, string[]> = (() => {
  const out = {
    cans: KIB_CANS.map((c) => c.id),
    boots: BOOT_ORDER.filter((b) => BOOTS_ALL_LEVELS.some((x) => baseIdOf(x) === b)),
  } as Record<MenuCat, string[]>;
  for (const g of ["drip", "gadgets", "cars", "homes", "holiday"] as StyleGroup[]) {
    out[g] = Array.from(STYLE_BASES.keys()).filter((b) => styleGroupOf(STYLE_BASES.get(b)![0]) === g);
  }
  return out;
})();

const money = (n: number) => `${MONEY_SIGN}${formatMoney(n)}`;
const moneyFull = (n: number) => `${MONEY_SIGN}${Math.max(0, Math.round(n)).toLocaleString("en-GB")}`;

/** The item's picture: the shop render (public/shop/*.webp), a drawing if it is missing. */
function ItemPic({ kind, base, level }: { kind: "boot" | "style"; base: string; level: number }) {
  const lv = base === "phone" ? 1 : Math.max(1, Math.min(5, level));
  const src = kind === "boot" ? `/shop/boot-${base}-L${lv}.webp` : `/shop/${base}-L${lv}.webp`;
  const [bad, setBad] = useState<string | null>(null);
  if (bad === src || (kind === "style" && DRAWN_ONLY.has(base))) return kind === "boot" ? <BootPicture base={base} level={lv} className="h-full w-full" /> : <StylePicture base={base} level={lv} className="h-full w-full" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" draggable={false} decoding="async" onError={() => setBad(src)} />;
}

function CanPic({ can }: { can: KibCan }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={can.image} alt="" draggable={false} className="ms-can" />;
}

/** One level of one item, as the sheet lists it. */
interface Rung { level: number; price: number; gives: string; pic: React.ReactNode }

/** One item, as the screen shows it. */
interface ItemView {
  key: string;
  name: string;
  /** "LEVEL 3 OF 5", or "KIB CAN · ×2 OWNED". */
  levelText: string;
  line: string;
  /** The family's one line under the name in the sheet. */
  sheetLine: string;
  pic: (level: number) => React.ReactNode;
  rungs: Rung[];
  /** Levels you own (all ≤ this). 0 = none. */
  ownedLv: number;
  /** The level the shop offers by default. */
  nextLv: number;
  /** Yours, for the thumbnail's OWNED. */
  owned: boolean;
  /** Not open yet: the star level it opens at. */
  lockAt: number | null;
  /** Banned by the FA: only on the black market. */
  banned: boolean;
  /** A pair bought this visit (boots only). */
  sold: (level: number) => boolean;
  /** Can this level be bought at all (not owned, not blocked)? */
  buyable: (level: number) => boolean;
  priceOf: (level: number) => number;
  fameGain: (level: number) => number;
  /** Buy that level: the game's own handler. Returns an error line or null. */
  buy: (level: number, lawyers: boolean) => string | null;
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
        key, name: c.name.replace(" KIB Can", " Can"), levelText: `KIB can · ×${have} owned`,
        line: kibCanEffectLabel(c), sheetLine: kibCanEffectLabel(c),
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
      const gives = (b: Boot) => [`+${b.power} power`, `+${b.technique} technique`, `${b.matches} matches`, ...(b.curve ? ["curve"] : []), ...(b.extraTouch ? ["extra touch"] : [])].join(" · ");
      return {
        key, name: levels[0].name, levelText: "", line: gives(at(pick[key] ?? nextLv)),
        sheetLine: wearing ? (live ? `You wear level ${mineLv} · ${cur.matches} matches left` : `Your level ${mineLv} pair is worn out`) : "Boots last a set number of matches",
        pic: (lv) => <ItemPic kind="boot" base={key} level={lv} />,
        rungs: levels.map((b) => ({ level: b.level ?? 1, price: priceOf(b.level ?? 1), gives: gives(b), pic: <ItemPic kind="boot" base={key} level={b.level ?? 1} /> })),
        ownedLv: live ? mineLv : 0, nextLv, owned: live, lockAt: null, banned: isBanned,
        sold: (lv) => soldOut.has(at(lv).id),
        buyable: () => true, priceOf, fameGain: () => 0, thumbPrice: priceOf(nextLv),
        buy: (lv, law) => {
          const b = at(lv);
          if (soldOut.has(b.id)) return "Sold out — back next visit";
          if (isBanned) {
            const r = onBuyFromBlackMarket(b, law);
            if (!r.ok) return r.reason ?? "Failed";
          } else {
            if (career.money < b.price) return "Not enough money";
            onBuyBoot(b);
          }
          setSoldOut((s) => new Set(s).add(b.id));
          return null;
        },
      };
    }
    const levels = STYLE_BASES.get(key)!;
    const mine = owned.find((o) => baseIdOf(o) === key);
    const worn = !!mine && isWornOut(mine);
    const ownLv = mine ? mine.level ?? LIFESTYLE_ALL_LEVELS.find((l) => l.id === mine.id)?.level ?? 1 : 0;
    const yours = !!mine && !worn;
    const single = levels.length === 1;
    const nextLv = yours ? Math.min(levels.length, ownLv + (ownLv < levels.length ? 1 : 0)) : 1;
    const at = (lv: number) => levels.find((l) => (l.level ?? 1) === lv) ?? levels[0];
    const life = (it: OwnedItem) => { const s = itemLifeSeasons(it); return s === null ? "lasts forever" : `lasts ${s} season${s === 1 ? "" : "s"}`; };
    const gives = (it: OwnedItem) => `${fameText(fameGainFromBuying(owned, it))} fame · ${life(it)}`;
    return {
      key, name: levelName(at(pick[key] ?? nextLv)), levelText: "", line: gives(at(pick[key] ?? nextLv)),
      sheetLine: worn ? `Your ${levelName(mine!)} is worn out` : yours ? `You own ${single ? "it" : `level ${ownLv}`}` : familyName(levels[0]),
      pic: (lv) => <ItemPic kind="style" base={key} level={lv} />,
      rungs: levels.map((it) => ({ level: it.level ?? 1, price: it.price, gives: `${levelName(it)} · ${gives(it)}`, pic: <ItemPic kind="style" base={key} level={it.level ?? 1} /> })),
      ownedLv: yours ? ownLv : 0, nextLv, owned: yours, lockAt: lockAtOf(key), banned: false,
      sold: () => false,
      buyable: (lv) => !(yours && lv <= ownLv),
      priceOf: (lv) => at(lv).price,
      fameGain: (lv) => fameGainFromBuying(owned, at(lv)),
      thumbPrice: at(nextLv).price,
      buy: (lv) => {
        const it = at(lv);
        if (yours && lv <= ownLv) return ownLv === lv ? "You own this one" : `You own level ${ownLv}`;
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
  const maxed = v.rungs.length > 0 && !v.buyable(lv);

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
    if (err) { setNote({ text: err, done: false }); return; }
    setNote({ text: cat === "cans" ? "+1 can — it's in your bag" : cat === "boots" ? "Bought — you're wearing them" : "Bought — it's yours", done: true });
    setPick((p) => { const n = { ...p }; delete n[key]; return n; });
  };

  // The TopHud's two bars: Fame shows what this item adds, Money what it costs (RUL-UI-009).
  const hudPick = v.lockAt !== null || maxed ? { price: 0, fameGain: 0 } : { price: v.priceOf(lv), fameGain: v.fameGain(lv) };

  // What the price corner of the big card says.
  const heroPrice = (() => {
    if (v.lockAt !== null) return <span className="lgs-price lgs-price-off">🔒 ★{v.lockAt}</span>;
    if (maxed) return <span className="lgs-price lgs-price-own">Owned</span>;
    if (sold) return <span className="lgs-price lgs-price-off">Sold out</span>;
    return <span data-price-button className={`lgs-price ${v.banned ? "lgs-price-black" : ""} ${canAfford ? "" : "lgs-price-off"}`}>{money(v.priceOf(lv))}</span>;
  })();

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
        {tip && <div className="mb-2 rounded-lg bg-black/30 px-3 py-2 text-[11px] font-bold text-white">Swipe the picture for the next item. Pick a level, then tap Buy.</div>}

        {/* ── Categories: the League's tab bar ── */}
        <div className="flex gap-0.5 rounded-xl bg-black/30 p-1" role="tablist" style={{ boxShadow: "inset 0 1px 3px rgba(0,0,0,.5)" }}>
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
        <ClubCard glow={glow} className="lgs-hero mt-2" data-hero={key} data-own-swipe role="group" tabIndex={0} aria-label={v.name}
          onPointerDown={onHeroDown} onPointerUp={onHeroUp} onPointerCancel={() => { swipe.current = null; }}
          onKeyDown={(e) => { if (e.key === "ArrowRight") goItem(i + 1); if (e.key === "ArrowLeft") goItem(i - 1); }}>
          <div className={`lgs-hero-pic ${v.lockAt !== null ? "lgs-locked" : ""}`}>{v.pic(lv)}</div>
          {v.lockAt !== null && <span className="lgs-lock">🔒</span>}
          <div className="lgs-cap">
            <div className="lgs-name">{v.name}</div>
            <div className="lgs-lv">{v.lockAt !== null ? `Opens at star level ${v.lockAt}` : v.rungs.length > 0 ? `Level ${lv} of ${v.rungs.length}` : v.levelText}</div>
          </div>
          {heroPrice}
        </ClubCard>

        <div className="lgs-dots" aria-hidden>
          {KEYS[cat].map((k, n) => <i key={k} data-on={n === i ? "" : undefined} />)}
        </div>

        {/* ── Thumbnails ── */}
        <div className="lgs-rail" ref={railRef}>
          {KEYS[cat].map((k, n) => {
            const t = viewOf(cat, k);
            return (
              <button key={k} type="button" className="lgs-th kib-press" aria-current={n === i} aria-label={t.name} data-thumb={k} onClick={() => goItem(n)}>
                {t.pic(t.nextLv)}
                <b>{t.lockAt !== null ? `🔒 ★${t.lockAt}` : t.owned ? "OWNED" : money(t.thumbPrice)}</b>
              </button>
            );
          })}
        </div>

        {v.lockAt !== null ? (
          <ClubCard glow={glow} className="mt-2 p-2.5 text-[13px] font-bold text-white" data-gives>Opens at star level {v.lockAt} · {v.line}</ClubCard>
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

/** Under the item: every level (a glass panel of rows), one Buy button, the money left after. Was a pop-up sheet. */
function ItemPanel({ v, cat, lv, price, canAfford, sold, career, glow, lawyers, onLawyers, note, onPick, onBuy, onUseCan }: {
  v: ItemView; cat: MenuCat; lv: number; price: number; canAfford: boolean; sold: boolean; career: CareerState; glow: string;
  lawyers: boolean; onLawyers: (b: boolean) => void; note: { text: string; done: boolean } | null;
  onPick: (lv: number) => void; onBuy: () => void; onUseCan?: (id: KibCan["id"]) => void;
}) {
  const can = cat === "cans" ? KIB_CANS.find((c) => c.id === v.key) : undefined;
  const maxed = v.rungs.length > 0 && !v.buyable(lv);
  const label = (() => {
    if (maxed) return v.ownedLv === lv ? "You own this one" : `You own level ${v.ownedLv}`;
    if (sold) return "Sold out — back next visit";
    if (cat === "cans") return `Buy 1 · ${moneyFull(price)}`;
    const word = v.banned ? "Black market" : v.ownedLv > 0 && lv > v.ownedLv ? "Upgrade" : "Buy";
    return v.rungs.length > 1 ? `${word} level ${lv} · ${moneyFull(price)}` : `${word} · ${moneyFull(price)}`;
  })();
  const waiting = !!can?.effect && !!career.kibAbility?.[can.effect];
  const have = can ? career.kibCans[can.id] ?? 0 : 0;
  const useBlocked = !can || have === 0 || waiting || (!can.effect && (career.energy ?? 0) >= 100);
  return (
    <div data-item-sheet>
      {v.rungs.length > 1 ? (
        <ClubCard glow={glow} className="mt-2 overflow-hidden" data-ladder>
          <div className="flex items-baseline justify-between gap-2 border-b border-white/10 bg-black/20 px-2.5 py-1.5">
            <CardTitle tone="text-amber-300">{v.name} · levels</CardTitle>
            <span className="truncate text-[10px] font-bold text-white/65">{v.sheetLine}</span>
          </div>
          {v.rungs.map((r) => {
            const isOwned = r.level <= v.ownedLv && r.level !== lv;
            const state = r.level === lv ? "pick" : isOwned ? "owned" : "locked";
            return (
              <button key={r.level} type="button" className="lgs-lr" data-state={state} data-level={r.level}
                style={state === "pick" ? youRowStyle(glow) : undefined}
                onClick={() => { if (!isOwned) onPick(r.level); }}>
                {r.pic}
                <span className="lgs-lr-t"><b>Level {r.level}</b><span>{r.gives}</span></span>
                <em>{isOwned ? "Owned" : r.level === lv ? (maxed ? "Owned" : r.level === v.nextLv ? "Next" : money(r.price)) : money(r.price)}</em>
              </button>
            );
          })}
        </ClubCard>
      ) : (
        <ClubCard glow={glow} className="mt-2 p-2.5 text-[13px] font-bold text-white" data-gives>{cat === "cans" ? `${v.line} · you have ×${have}` : v.line}</ClubCard>
      )}
      {v.banned && (
        <ClubCard glow="#ef4444" className="mt-2 p-2.5">
          <div className="text-[12.5px] font-bold text-red-100">Banned by the FA. Only on the black market, at its price, and you can get caught.</div>
          <label className="mt-2 flex items-center gap-2 text-[12.5px] font-bold text-white"><input type="checkbox" className="lgs-check" checked={lawyers} onChange={(e) => onLawyers(e.target.checked)} />Use lawyers (+{money(LAWYER_FEE)}) — less chance of getting caught</label>
        </ClubCard>
      )}
      <div className="mt-2 text-center">
        <PressButton variant={v.banned ? "danger" : "primary"} size="none" data-buy-button
          className={`lgs-bigbuy ${!canAfford || maxed || sold ? "lgs-price-off" : ""}`}
          disabled={maxed || sold || !canAfford} onClick={onBuy}>
          {!maxed && !sold && !canAfford ? `Not enough money · ${moneyFull(price)}` : label}
        </PressButton>
        {can && onUseCan && (
          <button type="button" className="lgs-use kib-press" disabled={useBlocked} onClick={() => onUseCan(can.id)}>{waiting ? "Ready for your next match" : `Use one (×${have})`}</button>
        )}
        <div className="lgs-after" data-done={note?.done ? "" : undefined} data-after>
          {note ? note.text : maxed || sold ? `You have ${moneyFull(career.money)}` : canAfford ? `You'll have ${moneyFull(career.money - price)} left` : `You have ${moneyFull(career.money)}`}
        </div>
      </div>
    </div>
  );
}
