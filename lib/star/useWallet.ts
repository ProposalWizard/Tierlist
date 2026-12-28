"use client";
/**
 * useWallet — the gem wallet for a screen (lib/star/wallet.ts).
 *
 * Asks the server once when the first screen that needs it opens, then
 * follows every change (a buy, a refresh). The answer only ever comes from
 * GET /api/star/wallet: never from the save or this browser's storage.
 */
import { useEffect, useState } from "react";
import { loadWallet, onWallet, walletNow, type WalletSnapshot } from "./wallet";

export function useWallet(): WalletSnapshot {
  const [w, setW] = useState<WalletSnapshot>(walletNow());
  useEffect(() => {
    const stop = onWallet(setW);
    loadWallet().then(setW);
    return stop;
  }, []);
  return w;
}

/** Are gems on sale to this account? The server says (off until Stripe is set up). Asked once a visit. */
let gemsOnAsk: Promise<boolean> | null = null;
export function useGemsOn(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    gemsOnAsk ??= fetch("/api/star/gems/checkout", { cache: "no-store" }).then((r) => r.json()).then((d) => d?.on === true).catch(() => { gemsOnAsk = null; return false; });
    void gemsOnAsk.then((v) => { if (alive) setOn(v); });
    return () => { alive = false; };
  }, []);
  return on;
}
