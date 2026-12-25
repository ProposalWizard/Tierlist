"use client";
/**
 * What the account has paid for, put into the career on Home by itself
 * (lib/star/gemShop.ts withPaidThings), and the line shown when you come back
 * from the payment page (/star-dev?gems=paid).
 */
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { CareerState } from "./types";
import { withPaidThings } from "./gemShop";
import { starStatus } from "./starPoints";
import { useIntroGate } from "./loading/introGate";
import { useWallet } from "./useWallet";
import { loadWallet } from "./wallet";

/** The stripe webhook lands a second or two after the player does. */
const TRIES = 8, EVERY_MS = 2500;

export function usePaidThings(career: CareerState | null, setCareer: Dispatch<SetStateAction<CareerState | null>>, atHome: boolean, say: (line: string) => void): void {
  const w = useWallet();
  /** Never while the opening still covers the screen: a line shown then is a line nobody reads. */
  const onHome = useIntroGate() && atHome;
  const said = useRef(say); said.current = say;
  /** "Paid. You have 1,200 gems." waits here until Home is on screen. */
  const [payLine, setPayLine] = useState("");
  useEffect(() => { if (payLine && onHome) { said.current(payLine); setPayLine(""); } }, [payLine, onHome]);

  useEffect(() => {
    if (!career || !onHome || w.status !== "ok" || w.owned.length === 0) return;
    const r = withPaidThings(career, starStatus(career).stars);
    if (r.career === career) return;
    setCareer((c) => (c ? withPaidThings(c, starStatus(c).stars).career : c));
    if (r.cans > 0) said.current(`Golden Pass: +${r.cans} energy ${r.cans === 1 ? "can" : "cans"}`);
  }, [career, onHome, w, setCareer]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("gems") !== "paid") return;
    url.searchParams.delete("gems");
    window.history.replaceState(window.history.state, "", url);
    let before = 0;
    try { before = Number(sessionStorage.getItem("star-gems-before-pay")) || 0; } catch { /* private window */ }
    let left = TRIES, timer = 0;
    const ask = async () => {
      const now = await loadWallet({ force: true });
      if (now.status === "ok" && now.gems > before) { setPayLine(`Paid. You have ${now.gems.toLocaleString("en-GB")} gems.`); return; }
      if (--left > 0) timer = window.setTimeout(() => void ask(), EVERY_MS);
      else setPayLine("Your gems are on their way. Look in the Store in a minute.");
    };
    void ask();
    return () => window.clearTimeout(timer);
  }, []);
}
