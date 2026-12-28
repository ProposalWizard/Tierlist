"use client";

/**
 * THE GEMS TAB of the Store: buy gems (Stripe's own page takes the card), and
 * what gems buy. Shown only when the server says gems are on sale. Rules:
 * lib/star/gemShop.ts. Owned things are the ACCOUNT's, so they work in every
 * career. `GemsTabView` has no network, for the test page (/star-wallet-dev).
 */
import { useState } from "react";
import { useWallet } from "@/lib/star/useWallet";
import { buyPaidItem, buyProblem, owns, type PaidItem, type WalletSnapshot } from "@/lib/star/wallet";
import { GEM_PACKS, poundsOf } from "@/lib/star/gemPacks";
import { GEM_LOOKS, GOLDEN_PASS, RECOVERY_ITEMS } from "@/lib/star/gemShop";
import { askConfirm } from "@/lib/star/askConfirm";
import { findItem } from "@/lib/star/store/catalogue";
import { ItemArt, cardLook } from "./StoreView";
import { SmallGem } from "./SmallGem";
import { PressButton } from "../ui";

/** What you had when you left for the payment page: only to word the message when you come back. */
export const GEMS_BEFORE_KEY = "star-gems-before-pay";

export default function GemsTab({ celebrations }: { celebrations: boolean }) {
  const w = useWallet();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const pay = async (pack: string) => {
    setBusy(pack); setNote("");
    const d = await fetch("/api/star/gems/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pack }) })
      .then((r) => r.json()).catch(() => ({})) as { url?: string; error?: string };
    if (d.url) {
      try { sessionStorage.setItem(GEMS_BEFORE_KEY, String(w.gems)); } catch { /* private window */ }
      window.location.assign(d.url);
      return;
    }
    setBusy(""); setNote(d.error ?? "No connection. Nothing was charged.");
  };
  const buy = async (item: PaidItem) => {
    if (!(await askConfirm(`Buy ${item.name} for ${item.price} gems?`, "Buy", true))) return;
    setBusy(item.id); setNote("");
    const r = await buyPaidItem(item);
    setBusy(""); setNote(r.ok ? `${item.name} is yours, in every career.` : buyProblem(r.error, r.price));
  };
  return <GemsTabView w={w} note={note || (w.status === "ok" ? "" : w.message ?? "")} busy={busy} celebrations={celebrations} onPay={(p) => void pay(p)} onBuy={(i) => void buy(i)} />;
}

export function GemsTabView({ w, note, busy, celebrations, onPay, onBuy }: {
  w: WalletSnapshot; note: string; busy: string; celebrations: boolean; onPay: (pack: string) => void; onBuy: (item: PaidItem) => void;
}) {
  const item = (id: string) => w.catalogue.find((i) => i.id === id);
  const price = (id: string) => {
    const i = item(id);
    if (owns(w, id)) return <span className="text-[13px] font-bold text-emerald-300">✓ Yours</span>;
    if (!i) return null;
    const can = w.status === "ok" && w.gems >= i.price;
    return (
      <PressButton variant="secondary" size="none" onClick={() => onBuy(i)} disabled={!can || !!busy} className="px-3 py-2 text-[13px] font-bold disabled:opacity-45" data-gem-buy={id}>
        <span className="inline-flex items-center gap-1.5"><SmallGem className="h-4 w-4" />{i.price}</span>
      </PressButton>
    );
  };
  const looks = Object.entries(GEM_LOOKS).flatMap(([id, look]) => {
    const it = findItem(look);
    return it && (item(id) || owns(w, id)) && (celebrations || !(it.kind === "accessory" && it.slot === "celebration")) ? [{ id, it }] : [];
  });
  const head = "mb-1.5 mt-5 text-[12.5px] font-bold text-amber-300";
  const row = "flex min-h-[60px] items-center gap-3 px-3 py-2";
  return (
    <div data-gems-tab>
      <div className="mt-1 flex items-center gap-2 text-white">
        <SmallGem className="h-7 w-7" /><span className="sk-num text-[30px] leading-none tabular-nums">{w.gems.toLocaleString("en-GB")}</span>
        <span className="text-[13px] font-bold text-white/70">gems</span>
      </div>
      {note && <div role="status" className="mt-2 px-3 py-2 text-[13px] font-bold text-white" style={{ background: "rgba(0,0,0,.5)" }}>{note}</div>}

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {GEM_PACKS.map((p) => (
          <button key={p.id} onClick={() => onPay(p.id)} disabled={!!busy || w.status !== "ok"} data-gem-pack={p.id}
            className="kib-press flex flex-col items-center rounded-xl p-3 text-center disabled:opacity-60" style={cardLook("#38bdf8", 0.24)}>
            <SmallGem className="h-9 w-11" />
            <span className="sk-num mt-1 text-[22px] leading-none tabular-nums text-white">{p.gems.toLocaleString("en-GB")}</span>
            <span className="mt-2 w-full rounded-lg bg-emerald-600 py-2 text-[14px] font-bold text-white">{busy === p.id ? "Opening…" : poundsOf(p.pence)}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-[12px] font-bold leading-snug text-white/70">Under 18? Ask the person who pays first. Refunds and questions: knowitballcontact@gmail.com</p>

      <h2 className={head}>Get more energy back, every week</h2>
      <div className="divide-y divide-white/10 rounded-xl" style={cardLook("#22c55e", 0.18)}>
        {RECOVERY_ITEMS.map((r) => (
          <div key={r.id} className={row}>
            <span className="w-8 text-center text-[24px]" aria-hidden>{r.icon}</span>
            <span className="min-w-0 flex-1"><span className="block text-[15px] font-bold text-white">{r.name}</span><span className="block text-[12px] font-bold text-white/70">About 6 more energy a week</span></span>
            {price(r.id)}
          </div>
        ))}
      </div>

      <h2 className={head}>Golden Pass</h2>
      <div className={`${row} rounded-xl`} style={cardLook("#fbbf24", 0.32)}>
        <span className="w-8 text-center text-[24px]" aria-hidden>🥫</span>
        <span className="min-w-0 flex-1"><span className="block text-[15px] font-bold text-white">A can every 5 star levels</span><span className="block text-[12px] font-bold text-white/70">And three looks on the way: levels 20, 40 and 60</span></span>
        {price(GOLDEN_PASS)}
      </div>

      <h2 className={head}>Looks</h2>
      <div className="grid grid-cols-2 gap-2.5">
        {looks.map(({ id, it }) => (
          <div key={id} className="rounded-xl p-2" style={cardLook("#a78bfa", 0.24)}>
            <ItemArt item={it} size={150} tryOn={false} />
            <div className="mb-1.5 mt-1.5 truncate text-[13.5px] font-bold text-white">{"name" in it ? it.name : ""}</div>
            {price(id)}
          </div>
        ))}
      </div>
    </div>
  );
}
