"use client";

/**
 * THE STORE, IN THE LEAGUE PAGE'S LOOK (Mikey, 1 Dec 2026: "for the store,
 * concept B"). Picture cards, two across, each a glass panel; the League's tab
 * bar instead of white pills; the title in the middle, Back on the left, your
 * coins on the right (your money is in the top bar and the Fame + Money bars,
 * which stay as they were: "that should still be the same"); amber small-caps
 * headings. No live blur. The store as it was is frozen in
 * legacy-ui-2026-12/StoreView.tsx; lib/star/screenLooks.ts ("store") flips it back.
 *
 * THE STORE — one screen, two homes.
 *
 * Harry, 27 Sep 2026: the store as a test area (/star-store-dev). 28 Sep:
 * "add store aswell" — the same store in the real career, reached from the
 * Shop page and the phone.
 *
 * This component only DRAWS the store. What it shows comes in as a
 * `StoreState` (lib/star/store/purchase.ts), and every button calls back out:
 *
 *   /star-store-dev  feeds it the test wallet kept in this browser
 *   the career       feeds it a view of the career (lib/star/store/career.ts)
 *                    and writes each result back into the save
 *
 * Every rule lives in lib/star/store/*.ts.
 */
import type React from "react";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import RunupPreview from "@/components/star/store/RunupPreview";
import AccessoryFigure from "@/components/star/store/AccessoryFigure";
import KibCanIcon from "@/components/star/KibCanIcon";
import BootPicture from "@/components/star/BootPicture";
import { useRenderFailed } from "@/components/star/StylePicture";
import { baseIdOf } from "@/lib/star/shopData";
import { KitStyles, WalletPill, PressButton, RiseIn, Shine, Glow, Burst, useTrigger, rgba } from "@/components/star/ui";
import { SegTabs } from "@/components/star/screenKit";
import { wearsOld } from "@/lib/star/screenLooks";
import StoreViewOld from "../legacy-ui-2026-12/StoreView";
import {
  ANIMATIONS, ACCESSORIES, BOOSTS, bootsAtLevel, findItem, itemName, isPayToWin, isConsumable,
  RARITY_LABEL, SLOT_LABEL, ANIMATION_SET_LABEL,
  type StoreItem, type Rarity, type AccessoryItem, type AccessorySlot, type PriceContext, type AnimationSet,
} from "@/lib/star/store/catalogue";
import { dailySpecials, msUntilReset, formatCountdown } from "@/lib/star/store/daily";
import { LEO_CELEBRATION_IDS, STAR_PASS_CELEBRATION_IDS } from "@/lib/star/store/catalogue";
import { REWARD_RUNUPS, type RunupId } from "@/lib/star/runupStyles";
import { useLeoUpdate } from "@/lib/star/leoUpdate";
import BackButton from "../ui/BackButton";
import { owns, priceNow, type StoreState, type Currency } from "@/lib/star/store/purchase";
import {
  COIN_PACKS, coinsToStars, coinValueLine, packBonusPercent, packCoinsNow, formatPounds, COINS_PER_WAGE_WEEK,
} from "@/lib/star/store/coins";
import { MONEY_SIGN, formatMoney } from "@/lib/star/money";

export type StoreTab = "daily" | "animations" | "accessories" | "boosts" | "coins" | "gems";
const TABS: { id: StoreTab; label: string }[] = [
  { id: "daily", label: "Daily" },
  { id: "animations", label: "Animations" },
  { id: "accessories", label: "Accessories" },
  // Test area only: in the career boots are bought and levelled in Shop → Boots, so this tab only sent you there.
  { id: "boosts", label: "Boots" },
  { id: "coins", label: "Coins" },
  { id: "gems", label: "Gems" },
];

export interface StoreActionResult { ok: boolean; reason?: string }

export interface StoreViewProps {
  state: StoreState;
  ctx: PriceContext;
  dateKey: string;
  /** Date.now(), ticking — drives the specials countdown. */
  now: number;
  /** Test area only: how many days ahead the specials are. */
  dayOffset?: number;
  /** "Test" badge, "Use one (test)" and the test-mode wording. */
  testArea?: boolean;
  /** The top HUD (the career's; absent in the test area). */
  hud?: ReactNode;
  /** Where ‹ goes. */
  back: { href: string } | { onClick: () => void };
  /** Rendered under the header — the test area's controls. */
  controls?: ReactNode;
  /** Items this store doesn't sell (the career hides ideas not in the game yet). */
  hide?: (item: StoreItem) => boolean;
  /** "test": a pack just adds Coins (no payment). "soon": packs read Coming soon. */
  packs: "test" | "soon";
  /** One small line under the accessories ("Shows in matches soon"). */
  accessoriesNote?: string;
  /** A line on a boot's card/sheet — the career's "Wearing · 3 matches left". */
  bootStatus?: (bootId: string) => string | null;
  onBuy: (id: string, currency: Currency) => StoreActionResult;
  onEquip: (id: string) => StoreActionResult;
  onUnequip: (slot: AccessorySlot) => void;
  /** Test area only: take one boost out of the locker. */
  onUse?: (id: string) => StoreActionResult;
  onPack: (id: string) => StoreActionResult;
  onSwap: (coins: number) => StoreActionResult;
  /** The Gems tab (GemsTab.tsx), once gems are on sale: it takes the place of the Coins tab. */
  gems?: ReactNode;
  /** Opens on this tab. */
  initialTab?: StoreTab;
  /** The colour the store is lit with — your club's in the career
   *  (useClubTheme), the store's own violet in the test area. */
  glow?: string;
  children?: ReactNode;
}
const RARITY_STYLE: Record<Rarity, { ring: string; chip: string; glow: string }> = {
  common: { ring: "border-slate-500/40", chip: "bg-slate-500/25 text-slate-200", glow: "from-slate-500/15" },
  rare: { ring: "border-sky-400/60", chip: "bg-sky-500/25 text-sky-200", glow: "from-sky-500/20" },
  epic: { ring: "border-violet-400/70", chip: "bg-violet-500/25 text-violet-200", glow: "from-violet-500/25" },
  legendary: { ring: "border-amber-300/80", chip: "bg-amber-400/25 text-amber-100", glow: "from-amber-400/30" },
};

const n = (x: number) => Math.round(x).toLocaleString("en-GB");

function CoinIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={`${className} shrink-0`} aria-hidden>
      <circle cx="10" cy="10" r="9" fill="#f59e0b" />
      <circle cx="10" cy="10" r="6.6" fill="#fcd34d" stroke="#b45309" strokeWidth="1" />
      <path d="M8 6.5 V13.5 M8 10 L12 6.5 M8 10 L12 13.5" stroke="#92400e" strokeWidth="1.7" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** The store's card look: glass lit from one corner, a highlight along the
 *  top, a soft drop — the home cards' look in the store's colours. */
export function cardLook(color: string, strength = 0.26): React.CSSProperties {
  return {
    background: `radial-gradient(110% 90% at 0% 0%, ${rgba(color, strength)} 0%, transparent 60%), var(--sk-card, linear-gradient(180deg, rgba(31,41,55,.9), rgba(12,17,28,.96)))`,
    boxShadow: `inset 0 1px 0 rgba(255,255,255,.1), inset 0 0 0 1px ${rgba(color, 0.28)}, 0 10px 22px -12px rgba(0,0,0,.85)`,
  };
}
const RARITY_COLOR: Record<Rarity, string> = { common: "#94a3b8", rare: "#38bdf8", epic: "#a78bfa", legendary: "#fbbf24" };

/** A number that floats off the wallet whenever it drops or rises. */
function useDelta(v: number): { n: number; text: string; up: boolean } {
  const prev = useRef(v);
  const [d, setD] = useState({ n: 0, text: "", up: false });
  useEffect(() => {
    const diff = v - prev.current;
    prev.current = v;
    if (diff !== 0) setD((x) => ({ n: x.n + 1, text: `${diff > 0 ? "+" : "−"}${n(Math.abs(diff))}`, up: diff > 0 }));
  }, [v]);
  return d;
}

function Stars({ v, className = "" }: { v: number; className?: string }) {
  return <span className={`tabular-nums ${className}`}><span className="text-yellow-300">{MONEY_SIGN}</span>{n(v)}</span>;
}
function Coins({ v, className = "" }: { v: number; className?: string }) {
  return <span className={`inline-flex items-center gap-1 tabular-nums ${className}`}><CoinIcon className="h-3.5 w-3.5" />{n(v)}</span>;
}

function RarityChip({ r }: { r: Rarity }) {
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${RARITY_STYLE[r].chip}`}>{RARITY_LABEL[r]}</span>;
}

/** Is this run-up or accessory the one currently in use? */
function inUse(item: StoreItem, state: StoreState): boolean {
  if (item.kind === "animation") return item.set === "penalty" ? state.penaltyRunup === item.id : state.freeKickRunup === item.id;
  if (item.kind === "accessory") return state.equipped[item.slot] === item.id;
  return false;
}

function rarityOf(item: StoreItem): Rarity | null {
  return item.kind === "animation" || item.kind === "accessory" ? item.rarity : null;
}

/**
 * v0.23.1 (Harry, "redo the whole store with all the new Blender stuff"): the Store's pictures are Blender renders from the
 * same studio as the Style shop (public/shop/store/*.webp, made by tools/blender-shop/scripts/store.py). Every one falls back
 * to the old drawing if its file can't load. Celebrations are poses, not objects, so they stay the drawn player.
 */
export function storeRenderFor(item: StoreItem): string | null {
  // Signature Boots have no studio render: their picture is drawn, with your name on it.
  if (item.kind === "accessory") return item.slot === "celebration" || item.signature ? null : `/shop/store/acc-${item.id}.webp`;
  if (item.kind === "boost") return item.id === "training-boost" ? "/shop/store/boost-training.webp" : item.id === "stat-can" ? "/shop/store/boost-stat.webp" : null;
  return null;
}

function StoreRender({ src, className = "", alt = "", fallback }: { src: string; className?: string; alt?: string; fallback: ReactNode }) {
  const failed = useRenderFailed(src);
  // eslint-disable-next-line @next/next/no-img-element
  return failed ? <>{fallback}</> : <img src={src} alt={alt} loading="lazy" draggable={false} className={className} />;
}

/** The picture for any item, at a given size. */
export function ItemArt({ item, size, equippedWear, tryOn = true }: { item: StoreItem; size: number; equippedWear?: AccessoryItem[]; tryOn?: boolean }) {
  if (item.kind === "animation") {
    return <RunupPreview style={item.id} className="block rounded-xl" />;
  }
  if (item.kind === "accessory") {
    const wear = [...(equippedWear ?? []).filter((w) => w.slot !== item.slot), item];
    const figure = (
      <div className="flex justify-center rounded-xl bg-gradient-to-b from-[#12263f] to-[#0c1a12]">
        <AccessoryFigure wear={wear} width={size} height={Math.round(size * 1.05)} />
      </div>
    );
    const src = storeRenderFor(item);
    if (!src) return figure;
    return (
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-b from-[#1b2a44] to-[#0c1522]" style={{ aspectRatio: "4 / 3" }}>
        <StoreRender src={src} alt={item.name} className="h-full w-full object-contain" fallback={figure} />
        {tryOn && (
          <div className="absolute bottom-1 right-1 rounded-lg bg-black/45 ring-1 ring-white/15">
            <AccessoryFigure wear={wear} width={Math.round(size * 0.3)} height={Math.round(size * 0.32)} />
          </div>
        )}
      </div>
    );
  }
  if (item.kind === "boost") {
    if (item.image) {
      return (
        <div className="flex items-center justify-center rounded-xl bg-white/[0.04]" style={{ height: size * 0.8 }}>
          <KibCanIcon can={{ color: item.color, image: item.image }} className="h-[80%] w-auto" />
        </div>
      );
    }
    const drawn = (
      <div className="flex items-center justify-center rounded-xl bg-white/[0.04]" style={{ height: size * 0.8 }}>
        <svg viewBox="0 0 40 40" style={{ height: size * 0.5 }} aria-hidden>
          {item.id === "training-boost" ? (
            <>
              <circle cx="20" cy="20" r="17" fill="#059669" />
              <path d="M22 7 L12 23 H19 L17 33 L28 16 H21 Z" fill="#ecfdf5" />
            </>
          ) : (
            <>
              <rect x="11" y="4" width="18" height="32" rx="5" fill="#e11d48" />
              <rect x="11" y="12" width="18" height="12" fill="#fecdd3" />
              <text x="20" y="21.5" textAnchor="middle" fontSize="8" fontWeight="900" fill="#9f1239">+3</text>
            </>
          )}
        </svg>
      </div>
    );
    const src = storeRenderFor(item);
    if (!src) return drawn;
    return (
      <div className="flex items-center justify-center rounded-xl bg-white/[0.04]" style={{ height: size * 0.8 }}>
        <StoreRender src={src} alt={item.name} className="h-full w-full object-contain" fallback={drawn} />
      </div>
    );
  }
  // A boot: the same Blender render the Boots shelf uses (it used to be one hue-shifted drawing for every boot).
  const base = baseIdOf(item.boot);
  return (
    <div className="flex items-center justify-center rounded-xl bg-white/[0.04]" style={{ height: size * 0.8 }}>
      <BootPicture base={base} level={item.boot.level ?? 1} className="w-[84%]" />
    </div>
  );
}

/** The store: the League look, or its frozen original when lib/star/screenLooks.ts says "old". */
export default function StoreView(p: StoreViewProps) {
  return wearsOld("store") ? <StoreViewOld {...p} initialTab={p.initialTab === "gems" ? "coins" : p.initialTab} /> : <StoreViewNew {...p} />;
}

/** False once gems are on sale and you hold no Coins: then nothing is priced in Coins. */
const CoinsShown = createContext(true);

function StoreViewNew(p: StoreViewProps) {
  return <CoinsShown.Provider value={!p.gems || p.state.coins > 0}><StoreScreen {...p} /></CoinsShown.Provider>;
}

function StoreScreen(p: StoreViewProps) {
  const { state, ctx, dateKey, now, dayOffset = 0, testArea = false, hide, glow = "#8b5cf6" } = p;
  const starsDelta = useDelta(state.stars);
  const coinsDelta = useDelta(state.coins);
  const [tab, setTab] = useState<StoreTab>(p.initialTab ?? "daily");
  const [openId, setOpenId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Leo's 24 Oct update, "celebrations": the three new celebrations (and their wording) only while it is on.
  const celebsOn = useLeoUpdate("celebrations");
  // The Star Pass celebrations and run-ups are never for sale: listed only once won, so you can use them.
  const passOnly = (id: string) => STAR_PASS_CELEBRATION_IDS.has(id) || REWARD_RUNUPS.has(id as RunupId);
  const shown = (it: StoreItem) => !hide?.(it) && (celebsOn || !LEO_CELEBRATION_IDS.has(it.id) || owns(state, it.id))
    && (!passOnly(it.id) || owns(state, it.id));
  const specials = useMemo(
    () => dailySpecials(dateKey).filter((s) => { const it = findItem(s.itemId); return !!it && !hide?.(it); }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateKey, celebsOn],
  );
  const equippedWear = useMemo(
    () => Object.values(state.equipped).map((id) => ACCESSORIES.find((a) => a.id === id)).filter((a): a is AccessoryItem => !!a),
    [state.equipped],
  );
  const boots = useMemo(() => bootsAtLevel(ctx.level).filter((b) => !hide?.(b)), [ctx.level, hide]);
  const value = coinValueLine(ctx.weeklyWage);

  const [bought, fireBought] = useTrigger();
  const doBuy = (id: string, cur: Currency) => {
    const r = p.onBuy(id, cur);
    const it = findItem(id);
    if (r.ok) fireBought();
    setToast(r.ok ? { text: `${it ? itemName(it) : id} bought`, ok: true } : { text: r.reason ?? "Couldn't buy", ok: false });
  };
  const doEquip = (id: string) => {
    const r = p.onEquip(id);
    if (!r.ok) setToast({ text: r.reason ?? "Couldn't equip", ok: false });
  };

  const open = openId ? findItem(openId) : undefined;

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden bg-[#05080f] text-slate-100">
      <KitStyles />
      <div aria-hidden className="pointer-events-none fixed inset-0" style={{ background: `radial-gradient(90% 40% at 50% -6%, ${rgba(glow, 0.45)} 0%, transparent 70%), radial-gradient(70% 35% at 50% 106%, ${rgba("#f59e0b", 0.18)} 0%, transparent 70%), var(--sk-page, linear-gradient(180deg, #0a1120 0%, #05080f 60%))` }} />
      <div className="relative mx-auto max-w-[900px] pb-24">
        {/* ── Header: Back, STORE, your coins; then the League's tab bar ── */}
        <div className="sticky top-0 z-20" style={{ background: "rgba(5,8,15,.94)" }}>
          {p.hud}
          <div className="relative flex items-center justify-center px-4 pb-2 pt-3">
            <div className="absolute left-4 top-1/2 mt-0.5 -translate-y-1/2">
              {"href" in p.back
                ? <Link href={p.back.href} aria-label="Back" className="kib-press flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-b from-white/[0.16] to-white/[0.05] text-lg font-black ring-1 ring-white/10">‹</Link>
                : <BackButton onClick={p.back.onClick} />}
            </div>
            <div className="flex items-center gap-2">
              <h1 className="text-[15px] font-black uppercase tracking-wide text-white">Store</h1>
              {testArea && <span className="rounded-md bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-200">Test</span>}
            </div>
            <div className="absolute right-4 top-1/2 mt-0.5 flex -translate-y-1/2 items-center gap-1.5">
              {/* In the career your money is in the top bar already; the test area has no top bar, so its wallet stays. */}
              {!p.hud && <WalletPill value={state.stars} format={formatMoney} spent={starsDelta.n} spentText={`${starsDelta.text.slice(0, 1)}${MONEY_SIGN}${starsDelta.text.slice(1)}`} spentColor={starsDelta.up ? "#6ee7b7" : "#fca5a5"} />}
              {(!p.gems || state.coins > 0) && <WalletPill
                value={state.coins}
                format={(v) => `${n(v)} +`}
                icon={<CoinIcon className="h-4 w-4" />}
                spent={coinsDelta.n}
                spentText={coinsDelta.text}
                spentColor={coinsDelta.up ? "#6ee7b7" : "#fcd34d"}
                onClick={() => setTab("coins")}
              />}
            </div>
          </div>

          {p.controls}

          {/* ── Tabs ── */}
          <div className="px-4 pb-2">
            <SegTabs small tight value={tab} onChange={setTab} tabs={TABS.filter((t) => (testArea || t.id !== "boosts") && (t.id === "gems" ? !!p.gems : t.id !== "coins" || !p.gems || state.coins > 0)).map((t) => [t.id, t.label] as const)} />
          </div>
        </div>

        <div className="px-4">
          {tab === "daily" && (
            <DailyTab specials={specials} state={state} ctx={ctx} dateKey={dateKey} now={now}
              dayOffset={dayOffset} equippedWear={equippedWear} onOpen={setOpenId} glow={glow}
              elsewhere={testArea ? undefined : "Boots and energy cans are in the Shop."} />
          )}

          {tab === "animations" && (
            <>
              {(["penalty", "free_kick"] as AnimationSet[]).map((set) => (
                <div key={set} className="mb-5">
                  <SectionNote left={ANIMATION_SET_LABEL[set]} right="Looks only" />
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {ANIMATIONS.filter((a) => a.set === set && shown(a)).map((a, i) => (
                      <RiseIn key={a.id} index={i} step={50}>
                        <ItemCard item={a} state={state} ctx={ctx} dateKey={dateKey} onOpen={setOpenId}
                          equipped={inUse(a, state)} equippedWear={equippedWear} />
                      </RiseIn>
                    ))}
                  </div>
                </div>
              ))}
              {/* Goal celebrations live with the other moves (Leo, 28 Oct 2026: "i cant find
                  celebration animations in shop/store"; they were filed under Accessories). */}
              {ACCESSORIES.some((a) => a.slot === "celebration" && shown(a)) && <div className="mb-5" data-store-celebrations>
                <SectionNote left="Goal celebrations" right={celebsOn ? "After every goal you score" : "Not in matches yet"} />
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {ACCESSORIES.filter((a) => a.slot === "celebration" && shown(a)).map((a, i) => (
                    <RiseIn key={a.id} index={i} step={50}>
                      <ItemCard item={a} state={state} ctx={ctx} dateKey={dateKey} onOpen={setOpenId}
                        equipped={inUse(a, state)} equippedWear={equippedWear} />
                    </RiseIn>
                  ))}
                </div>
              </div>}
            </>
          )}

          {tab === "accessories" && (
            <>
              <div className="mb-4 flex items-center gap-3 rounded-2xl p-3" style={cardLook(glow, 0.3)}>
                <AccessoryFigure wear={equippedWear} width={140} height={150} />
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-black">Your player</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {equippedWear.length === 0 && <span className="text-[12px] font-semibold text-slate-400">Nothing on yet — buy something below and tap Wear.</span>}
                    {equippedWear.map((w) => (
                      <button key={w.id} onClick={() => p.onUnequip(w.slot)}
                        className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-slate-200">{w.name} ✕</button>
                    ))}
                  </div>
                  {p.accessoriesNote && <div className="mt-1.5 text-[11px] font-bold text-sky-300">{p.accessoriesNote}</div>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {ACCESSORIES.filter((a) => a.slot !== "celebration" && shown(a)).map((a, i) => (
                  <RiseIn key={a.id} index={i} step={50}>
                    <ItemCard item={a} state={state} ctx={ctx} dateKey={dateKey} onOpen={setOpenId}
                      equipped={inUse(a, state)} equippedWear={equippedWear} />
                  </RiseIn>
                ))}
              </div>
            </>
          )}

          {tab === "boosts" && (
            <>
              {/* Cans live under KIB Cans in the Shop, so this tab is Boots only.
                  Marked as a future update: how the store's boots and the
                  Shop's Boots (five levels each) fit together isn't decided
                  yet (Mikey, 28 Sep 2026). */}
              <div className="mb-3 rounded-xl border border-amber-300/60 bg-amber-400/15 px-3 py-2 text-[12px] font-black text-white">
                🚧 Future update — boots here are a preview. Buy and level boots in Shop → Boots.
              </div>
              <div className="mb-2 flex items-baseline justify-between">
                <div className="text-[12px] font-black uppercase tracking-wider text-white">Boots · level {ctx.level}</div>
                <div className="text-[11px] font-semibold text-white">the real shop&apos;s boots and prices</div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {boots.map((b, i) => <RiseIn key={b.id} index={i} step={50}><ItemCard item={b} state={state} ctx={ctx} dateKey={dateKey} onOpen={setOpenId} bootStatus={p.bootStatus} /></RiseIn>)}
              </div>
            </>
          )}

          {tab === "gems" && p.gems}

          {tab === "coins" && (
            <CoinsTab state={state} wage={ctx.weeklyWage} value={value} packs={p.packs}
              onPack={(id) => { const r = p.onPack(id); setToast({ text: r.ok ? "Coins added — test, nothing charged" : r.reason ?? "", ok: r.ok }); }}
              onSwap={(c) => { const r = p.onSwap(c); setToast({ text: r.ok ? `+${MONEY_SIGN}${n(coinsToStars(c, ctx.weeklyWage))}` : r.reason ?? "", ok: r.ok }); }}
            />
          )}
        </div>
      </div>

      {open && (
        <DetailSheet item={open} state={state} ctx={ctx} dateKey={dateKey} equippedWear={equippedWear} bought={bought} celebsOn={celebsOn}
          accessoriesNote={p.accessoriesNote} bootStatus={p.bootStatus}
          onClose={() => setOpenId(null)} onBuy={doBuy} onEquip={doEquip}
          onUnequip={p.onUnequip}
          onUse={p.onUse ? (id) => { const r = p.onUse!(id); setToast({ text: r.ok ? "Used one (test)" : r.reason ?? "", ok: r.ok }); } : undefined} />
      )}

      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-[calc(0.75rem+env(safe-area-inset-top))] z-50 -translate-x-1/2">
          <div key={toast.text} className={`kit-pop whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-black ${toast.ok ? "bg-gradient-to-b from-emerald-300 to-emerald-500 text-emerald-950" : "bg-gradient-to-b from-rose-400 to-rose-600 text-white"}`} style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,.5), 0 10px 24px -8px rgba(0,0,0,.8)" }}>
            {toast.ok ? "✓ " : ""}{toast.text}
          </div>
        </div>
      )}

      {p.children}
    </div>
  );
}

function SectionNote({ left, right, warn = false }: { left: string; right: string; warn?: boolean }) {
  return (
    <div className="mb-2 mt-1 flex items-baseline justify-between gap-2">
      <div className="text-[10.5px] font-black uppercase tracking-[0.2em] text-amber-300">{left}</div>
      <div className={`text-[10.5px] font-bold ${warn ? "text-amber-300" : "text-white/60"}`}>{right}</div>
    </div>
  );
}

function PriceLine({ item, state, ctx, dateKey }: { item: StoreItem; state: StoreState; ctx: PriceContext; dateKey: string }) {
  const { price, full, percentOff } = priceNow(item, ctx, state, dateKey);
  const coins = useContext(CoinsShown);
  if (price.stars === 0) return <span className="text-[12px] font-black text-emerald-300">Free</span>;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] font-black">
      <Stars v={price.stars} />
      {coins && <><span className="text-slate-600">·</span><Coins v={price.coins} className="text-amber-100" /></>}
      {percentOff > 0 && (
        <span className="w-full text-[10px] font-bold text-slate-500 line-through"><Stars v={full.stars} />{coins && <> · {n(full.coins)}</>}</span>
      )}
    </div>
  );
}

function StateBadge({ item, state, equipped }: { item: StoreItem; state: StoreState; equipped?: boolean }) {
  if (isConsumable(item)) {
    const have = state.inventory[item.id] ?? 0;
    return have > 0 ? <span className="text-[11px] font-black text-emerald-300">×{have} held</span> : null;
  }
  if (equipped) return <span className="text-[11px] font-black text-emerald-300">✓ Wearing</span>;
  if (owns(state, item.id)) return <span className="text-[11px] font-black text-sky-300">Owned</span>;
  return null;
}

function ItemCard({ item, state, ctx, dateKey, onOpen, equipped, equippedWear, bootStatus }: {
  item: StoreItem; state: StoreState; ctx: PriceContext; dateKey: string; onOpen: (id: string) => void;
  equipped?: boolean; equippedWear?: AccessoryItem[]; bootStatus?: (bootId: string) => string | null;
}) {
  const bootLine = item.kind === "boot" ? bootStatus?.(item.id) ?? null : null;
  const rar = rarityOf(item);
  const { percentOff } = priceNow(item, ctx, state, dateKey);
  const blurb = item.kind === "animation" ? item.blurb : item.kind === "boot"
    ? `+${item.boot.power} power · +${item.boot.technique} technique${item.boot.curve ? " · curve" : ""}${item.boot.extraTouch ? " · extra touch" : ""}`
    : item.kind === "boost" ? item.effect : SLOT_LABEL[item.slot];
  return (
    <button onClick={() => onOpen(item.id)}
      className="kib-press relative flex w-full flex-col overflow-hidden rounded-2xl p-2 text-left"
      style={cardLook(rar ? RARITY_COLOR[rar] : "#64748b", rar === "legendary" ? 0.36 : 0.26)}
    >
      {rar === "legendary" && <Shine loop every={5} />}
      {percentOff > 0 && <span className="absolute right-3 top-3 z-10 rounded-md bg-rose-500 px-1.5 py-0.5 text-[10px] font-black text-white">−{percentOff}%</span>}
      {rar && <span className="absolute left-3 top-3 z-10"><RarityChip r={rar} /></span>}
      <ItemArt item={item} size={150} equippedWear={item.kind === "accessory" ? [] : equippedWear} />
      <div className="mt-2 truncate text-[13.5px] font-black">{itemName(item)}</div>
      <div className="mt-0.5 line-clamp-2 min-h-[28px] text-[11px] font-semibold leading-snug text-slate-400">{blurb}</div>
      <div className="mt-1.5 flex items-end justify-between gap-1">
        {!isConsumable(item) && owns(state, item.id) ? <span /> : <PriceLine item={item} state={state} ctx={ctx} dateKey={dateKey} />}
        {bootLine ? <span className="text-[11px] font-black text-emerald-300">{bootLine}</span> : <StateBadge item={item} state={state} equipped={equipped} />}
      </div>
    </button>
  );
}

function BoostRow({ item, state, ctx, dateKey, onOpen }: { item: StoreItem; state: StoreState; ctx: PriceContext; dateKey: string; onOpen: (id: string) => void }) {
  if (item.kind !== "boost") return null;
  const { percentOff } = priceNow(item, ctx, state, dateKey);
  return (
    <button onClick={() => onOpen(item.id)} className="kib-press flex w-full items-center gap-3 rounded-2xl p-2.5 text-left" style={cardLook(item.image ? item.color : "#10b981")}>
      <div className="w-16 shrink-0"><ItemArt item={item} size={80} /></div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[14px] font-black">{item.name}</span>
          {item.newToGame && <span className="rounded bg-emerald-500/20 px-1 text-[9px] font-black uppercase text-emerald-200">New</span>}
          {percentOff > 0 && <span className="rounded bg-rose-500 px-1 text-[9px] font-black text-white">−{percentOff}%</span>}
        </div>
        <div className="text-[11.5px] font-semibold text-slate-400">{item.effect}</div>
        <div className="mt-1 flex items-center justify-between"><PriceLine item={item} state={state} ctx={ctx} dateKey={dateKey} /><StateBadge item={item} state={state} /></div>
      </div>
    </button>
  );
}

function DailyTab({ specials, state, ctx, dateKey, now, dayOffset, equippedWear, onOpen, glow, elsewhere }: {
  /** One line under the specials: what is sold in the Shop, not here. */
  elsewhere?: string;
  specials: ReturnType<typeof dailySpecials>; state: StoreState; ctx: PriceContext; dateKey: string; now: number;
  dayOffset: number; equippedWear: AccessoryItem[]; onOpen: (id: string) => void; glow: string;
}) {
  const [head, ...rest] = specials;
  const headItem = head ? findItem(head.itemId) : undefined; // every special can be hidden (celebrations switched off)
  const bought = state.specialsBought[dateKey] ?? [];
  return (
    <>
      <div className="mb-3 mt-1 flex items-end justify-between">
        <div>
          <div className="text-[15px] font-black">Daily specials</div>
          <div className="text-[11px] font-bold text-slate-400">
            {dayOffset > 0 ? `Showing ${dateKey} (+${dayOffset} day${dayOffset > 1 ? "s" : ""})` : "Same for everyone today"}
          </div>
        </div>
        <div className="shrink-0 whitespace-nowrap rounded-full bg-gradient-to-b from-white/[0.16] to-white/[0.05] px-2.5 py-1 text-[12px] font-black tabular-nums text-amber-100 ring-1 ring-amber-300/25" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,.18)" }}>
          ⏱ New in {formatCountdown(msUntilReset(now))}
        </div>
      </div>

      {headItem && (
        <button onClick={() => onOpen(headItem.id)}
          className="kib-press relative mb-3 flex w-full items-center gap-3 overflow-hidden rounded-3xl p-3 text-left"
          style={{
            ...cardLook(RARITY_COLOR[rarityOf(headItem) ?? "rare"], 0.42),
            boxShadow: `inset 0 1px 0 rgba(255,255,255,.14), inset 0 0 0 2px ${rgba(RARITY_COLOR[rarityOf(headItem) ?? "rare"], 0.7)}, 0 16px 30px -14px ${rgba(RARITY_COLOR[rarityOf(headItem) ?? "rare"], 0.7)}`,
          }}>
          <Shine loop every={4.5} />
          <Glow color={glow} alpha={0.35} pulse className="-left-6 top-6 h-40 w-40 blur-2xl" />
          <span className="absolute left-3 top-3 z-10 rounded-md bg-gradient-to-b from-amber-300 to-amber-500 px-1.5 py-0.5 text-[10px] font-black uppercase text-amber-950 shadow">Today&apos;s pick</span>
          <span className="kit-badge-pop absolute right-3 top-3 z-10 rounded-md bg-gradient-to-b from-rose-400 to-rose-600 px-2 py-0.5 text-[13px] font-black text-white shadow-lg shadow-rose-900/60" style={{ animationDelay: "400ms" }}>−{head.percentOff}%</span>
          <div className="w-[46%] max-w-[260px] shrink-0 pt-6"><ItemArt item={headItem} size={150} equippedWear={headItem.kind === "accessory" ? [] : equippedWear} /></div>
          <div className="min-w-0 flex-1 pt-6">
            <div className="text-[18px] font-black leading-tight">{itemName(headItem)}</div>
            <div className="mt-1 flex items-center gap-1.5">
              {rarityOf(headItem) && <RarityChip r={rarityOf(headItem)!} />}
              <span className="text-[11px] font-bold text-slate-400">{headItem.kind === "animation" ? (headItem.set === "penalty" ? "Penalty run-up" : "Free-kick run-up") : headItem.kind === "accessory" ? SLOT_LABEL[headItem.slot] : ""}</span>
            </div>
            <div className="mt-3">{owns(state, headItem.id) ? <span className="text-[12px] font-black text-sky-300">Owned</span> : <PriceLine item={headItem} state={state} ctx={ctx} dateKey={dateKey} />}</div>
            {bought.includes(headItem.id) && <div className="mt-1 text-[11px] font-bold text-slate-500">Bought today</div>}
          </div>
        </button>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {rest.map((s, i) => {
          const it = findItem(s.itemId);
          return it ? (
            <RiseIn key={s.itemId} index={i} step={60}>
              <ItemCard item={it} state={state} ctx={ctx} dateKey={dateKey} onOpen={onOpen}
                equipped={inUse(it, state)}
                equippedWear={equippedWear} />
            </RiseIn>
          ) : null;
        })}
      </div>
      {elsewhere && <div className="mt-4 text-center text-[12px] font-bold text-slate-300">{elsewhere}</div>}
    </>
  );
}

/** A coin pack's picture: the Blender render (a handful of coins up to a heap with a trophy), the old stacked coins if it won't load. */
function PackArt({ id, index }: { id: string; index: number }) {
  const drawn = (
    <div className="mt-1 flex items-center">
      {Array.from({ length: Math.min(5, 1 + index) }).map((_, i) => (
        <CoinIcon key={i} className={`h-7 w-7 ${i ? "-ml-3" : ""}`} />
      ))}
    </div>
  );
  return <StoreRender src={`/shop/store/coins-${id}.webp`} alt="" className="mx-auto h-[96px] w-auto object-contain" fallback={drawn} />;
}

function CoinsTab({ state, wage, value, packs, onPack, onSwap }: {
  state: StoreState; wage: number; value: ReturnType<typeof coinValueLine>; packs: "test" | "soon";
  onPack: (id: string) => void; onSwap: (coins: number) => void;
}) {
  return (
    <>
      {packs === "test" ? (
        <div className="mb-3 mt-1 rounded-2xl border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-[12px] font-bold text-rose-100">
          Test mode — no payment is taken. Buy just adds the Coins.
        </div>
      ) : (
        <div className="mb-3 mt-1 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[12px] font-bold text-slate-300">
          Buying Coins is coming soon.
        </div>
      )}
      <div className="mb-3 rounded-2xl px-3 py-2.5 text-[13px] font-black text-amber-50" style={cardLook("#f59e0b", 0.3)}>
        100 Coins = about {value.weeks} weeks&apos; wages at your level: <Stars v={value.stars} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {COIN_PACKS.map((p) => {
          const now = packCoinsNow(p, state.firstPackBought);
          const doubled = now > p.coins;
          const bonus = packBonusPercent(p);
          return (
            <button key={p.id} onClick={() => { if (packs === "test") onPack(p.id); }} disabled={packs !== "test"}
              className="kib-press relative flex flex-col items-center overflow-hidden rounded-2xl p-3 pt-5 text-center"
              style={cardLook(p.bestValue ? "#fbbf24" : doubled ? "#34d399" : "#f59e0b", p.bestValue ? 0.42 : 0.24)}>
              {p.bestValue && <Shine loop every={4} />}
              {p.bestValue && <span className="absolute inset-x-0 top-0 bg-amber-400 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-950">Best value</span>}
              {doubled && <span className="absolute inset-x-0 top-0 bg-emerald-400 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-950">First purchase ×2</span>}
              <PackArt id={p.id} index={COIN_PACKS.indexOf(p)} />
              <div className="mt-1.5 text-[11px] font-black uppercase tracking-wide text-slate-400">{p.name}</div>
              <div className="text-[20px] font-black tabular-nums text-amber-50">{n(now)}</div>
              <div className="h-4 text-[11px] font-black text-emerald-300">
                {doubled ? <span className="text-slate-400 line-through">{n(p.coins)}</span> : bonus > 0 ? `+${bonus}% bonus` : ""}
              </div>
              <div className="mt-1 text-[10.5px] font-semibold text-slate-400">≈ {n(now / COINS_PER_WAGE_WEEK)} weeks&apos; wages</div>
              {packs === "test"
                ? <div className="mt-2 w-full rounded-xl bg-gradient-to-b from-white to-slate-200 py-1.5 text-[14px] font-black text-slate-900" style={{ boxShadow: "inset 0 1px 0 #fff, 0 4px 10px -4px rgba(0,0,0,.7)" }}>{formatPounds(p.pounds)}</div>
                : <div className="mt-2 w-full rounded-xl bg-white/15 py-1.5 text-[13px] font-black text-slate-200">Coming soon</div>}
            </button>
          );
        })}
      </div>

      <div className="mt-5 rounded-2xl p-3" style={cardLook("#fbbf24", 0.2)}>
        <div className="text-[14px] font-black">Swap Coins for {MONEY_SIGN}</div>
        <div className="mb-2 text-[11.5px] font-semibold text-slate-400">At your wage of <Stars v={wage} /> a week.</div>
        <div className="grid grid-cols-3 gap-2">
          {[100, 500, 1000].map((c) => (
            <PressButton key={c} variant="secondary" size="none" onClick={() => onSwap(c)} disabled={state.coins < c}
              className="rounded-xl py-2 text-[12px] font-black disabled:opacity-35">
              <Coins v={c} className="justify-center" />
              <div className="mt-0.5 text-slate-300">→ <Stars v={coinsToStars(c, wage)} /></div>
            </PressButton>
          ))}
        </div>
      </div>

      {state.log.length > 0 && (
        <div className="mt-5">
          <div className="mb-1.5 text-[12px] font-black uppercase tracking-wider text-slate-400">Receipts</div>
          <div className="grid gap-1">
            {state.log.slice(0, 8).map((l, i) => (
              <div key={i} className="rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-300">{l.what}</div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function DetailSheet({ item, state, ctx, dateKey, equippedWear, accessoriesNote, bootStatus, onClose, onBuy, onEquip, onUnequip, onUse, bought, celebsOn = false }: {
  celebsOn?: boolean;
  item: StoreItem; state: StoreState; ctx: PriceContext; dateKey: string; equippedWear: AccessoryItem[]; bought: number;
  accessoriesNote?: string; bootStatus?: (bootId: string) => string | null;
  onClose: () => void; onBuy: (id: string, c: Currency) => void; onEquip: (id: string) => void;
  onUnequip: (slot: AccessorySlot) => void; onUse?: (id: string) => void;
}) {
  const bootLine = item.kind === "boot" ? bootStatus?.(item.id) ?? null : null;
  const rar = rarityOf(item);
  const { price, full, percentOff } = priceNow(item, ctx, state, dateKey);
  const coins = useContext(CoinsShown);
  const owned = owns(state, item.id);
  const consumable = isConsumable(item);
  const p2w = isPayToWin(item);
  const wearing = inUse(item, state);
  const setWord = item.kind === "animation" ? (item.set === "penalty" ? "penalty" : "free-kick") : "";
  const desc = item.kind === "animation" ? `${item.set === "penalty" ? "Penalty" : "Free-kick"} run-up · ${item.blurb}`
    : item.kind === "accessory" ? (item.slot === "celebration" ? `Celebration · ${celebsOn ? "after every goal you score" : "not in matches yet"}` : `${SLOT_LABEL[item.slot]} · worn over your kit`)
      : item.kind === "boost" ? item.effect
        : `+${item.boot.power} power · +${item.boot.technique} technique · ${item.boot.matches} matches${item.boot.curve ? " · curves the ball" : ""}${item.boot.extraTouch ? " · extra touch" : ""}`;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}
        className="kit-rise relative max-h-[92dvh] w-full max-w-[420px] overflow-y-auto rounded-t-3xl border-t border-white/10 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:rounded-3xl"
        style={{ background: `radial-gradient(100% 45% at 50% 0%, ${rgba(rar ? RARITY_COLOR[rar] : "#8b5cf6", 0.28)} 0%, transparent 70%), var(--sk-card, linear-gradient(180deg, #0f172a, #070b14))`, boxShadow: "0 -20px 50px -20px rgba(0,0,0,.9), inset 0 1px 0 rgba(255,255,255,.1)" }}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {rar && <RarityChip r={rar} />}
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${p2w ? "bg-amber-400/20 text-amber-200" : "bg-white/10 text-slate-300"}`}>{p2w ? "Helps you win" : "Cosmetic"}</span>
          </div>
          <PressButton variant="secondary" size="none" onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full text-[15px] font-black">✕</PressButton>
        </div>
        <div className="relative mx-auto max-w-[300px]">
          <Glow color={rar ? RARITY_COLOR[rar] : "#8b5cf6"} alpha={0.35} className="inset-6 blur-2xl" />
          <div key={bought} className={`relative ${bought ? "kit-pop block" : ""}`}>
            <ItemArt item={item} size={260} equippedWear={item.kind === "accessory" ? equippedWear : undefined} />
          </div>
          <Burst trigger={bought} colors={[rar ? RARITY_COLOR[rar] : "#fde047", "#fde047", "#ffffff", "#34d399"]} count={30} spread={1.2} />
        </div>
        <div className="mt-3 flex items-center gap-2">
          <div className="text-[20px] font-black">{itemName(item)}</div>
          {percentOff > 0 && <span className="rounded-md bg-rose-500 px-1.5 py-0.5 text-[11px] font-black text-white">−{percentOff}% today</span>}
        </div>
        <div className="mt-0.5 text-[13px] font-semibold text-slate-400">{desc}</div>
        {item.kind === "accessory" && item.slot !== "celebration" && accessoriesNote && (
          <div className="mt-1 text-[11px] font-bold text-sky-300">{accessoriesNote}</div>
        )}
        {bootLine && <div className="mt-1 text-[12px] font-black text-emerald-300">{bootLine}</div>}
        {item.kind === "boost" && item.newToGame && (
          <div className="mt-1 text-[11px] font-bold text-emerald-300">New idea — not in the game yet.</div>
        )}

        <div className="mt-4 grid gap-2">
          {(!owned || consumable) && price.stars > 0 && (
            <>
              <div className={`grid gap-2 ${coins ? "grid-cols-2" : ""}`}>
                <PressButton variant="gold" size="none" onClick={() => onBuy(item.id, "stars")} disabled={state.stars < price.stars}
                  style={state.stars < price.stars ? { opacity: 0.35, filter: "grayscale(0.6)" } : undefined}
                  className="relative overflow-hidden rounded-2xl py-3 text-[15px] font-black text-slate-900 disabled:opacity-35">
                  {state.stars >= price.stars && <Shine loop every={3.5} />}
                  <Stars v={price.stars} className="[&>span]:text-slate-900" />
                  {percentOff > 0 && <div className="text-[10px] font-bold line-through opacity-60">{MONEY_SIGN}{n(full.stars)}</div>}
                </PressButton>
                {coins && <PressButton variant="accent" accent="#f59e0b" size="none" onClick={() => onBuy(item.id, "coins")} disabled={state.coins < price.coins}
                  className="rounded-2xl py-3 text-[15px] font-black text-amber-950 disabled:opacity-35">
                  <span className="inline-flex items-center justify-center gap-1"><CoinIcon className="h-4 w-4" />{n(price.coins)}</span>
                  {percentOff > 0 && <div className="text-[10px] font-bold line-through opacity-60">{n(full.coins)}</div>}
                </PressButton>}
              </div>
              {state.stars < price.stars && state.coins < price.coins && (
                <div className="rounded-xl bg-rose-500/15 px-3 py-2 text-center text-[12px] font-black text-rose-200">
                  Not enough yet: you need {MONEY_SIGN}{n(price.stars - state.stars)} more{coins && `, or ${n(price.coins - state.coins)} more Coins`}
                </div>
              )}
              <div className="text-center text-[11px] font-semibold text-slate-500">
                About {price.weeks < 1 ? price.weeks.toFixed(1) : Math.round(price.weeks * 10) / 10} week{price.weeks === 1 ? "" : "s"} of your wages{coins ? " either way" : ""}
              </div>
            </>
          )}
          {owned && !consumable && (item.kind === "animation" || item.kind === "accessory") && (
            wearing
              ? item.kind === "accessory"
                ? <PressButton variant="secondary" size="none" onClick={() => onUnequip(item.slot)} className="rounded-2xl py-3 text-[15px] font-black">{celebsOn && item.slot === "celebration" ? "Stop using it" : "Take off"}</PressButton>
                : <div className="rounded-2xl bg-emerald-500/20 py-3 text-center text-[15px] font-black text-emerald-200">✓ Your {setWord} run-up</div>
              : <PressButton variant="primary" size="none" pulse onClick={() => onEquip(item.id)} className="rounded-2xl py-3 text-[15px] font-black">{item.kind === "animation" ? `Use for ${setWord === "penalty" ? "penalties" : "free kicks"}` : celebsOn && item.kind === "accessory" && item.slot === "celebration" ? "Use after my goals" : "Wear"}</PressButton>
          )}
          {owned && item.kind === "boot" && <div className="rounded-2xl bg-sky-500/15 py-3 text-center text-[14px] font-black text-sky-200">Owned</div>}
          {onUse && consumable && (state.inventory[item.id] ?? 0) > 0 && (
            <PressButton variant="secondary" size="none" onClick={() => onUse(item.id)} className="rounded-2xl py-2.5 text-[13px] font-black">Use one (test) · ×{state.inventory[item.id]} held</PressButton>
          )}
        </div>
      </div>
    </div>
  );
}
