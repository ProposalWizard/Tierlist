/**
 * lib/star/accountBackups.ts — this device's side of "backups kept with your
 * account" (cards D4 and D8, 24 Dec 2026). Every copy the game stops using is
 * kept on the device first, as always (storage.ts keepCareerBackup); then a
 * copy goes to the account, so any phone or computer can bring it back.
 *
 * It asks the server once whether the account keeps copies at all. Until
 * supabase/migrations/star_career_history.sql has run the answer is no, and
 * nothing is ever sent. Nothing here can stop a save, a delete or a restore:
 * every failure is just "not kept online".
 */
import { gzipText, SAVE_BODY_HEADER } from "./saveBody";
import type { AccountBackup } from "./accountHistory";
import { PACKED_APP } from "@/lib/app/packed";
import { appBackupOn } from "@/lib/app/signInState";

export type { AccountBackup };
export interface AccountBackups { on: boolean; backups: AccountBackup[] }
const NONE: AccountBackups = { on: false, backups: [] };
const URL_ = "/api/star/career/history";
const ASK_AGAIN_MS = 10 * 60_000;

let known: { on: boolean; at: number } | null = null;

/** The account's backups, headlines only. Never throws; no answer reads as none. */
export async function fetchAccountBackups(timeoutMs = 6000): Promise<AccountBackups> {
  if (PACKED_APP && !appBackupOn()) return NONE;
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
  try {
    const res = await fetch(URL_, { cache: "no-store", ...(ctl ? { signal: ctl.signal } : {}) });
    if (!res.ok) return NONE;
    const d = await res.json() as Partial<AccountBackups> | null;
    if (!d || typeof d.on !== "boolean" || !Array.isArray(d.backups)) return NONE;
    known = { on: d.on, at: Date.now() };
    return { on: d.on, backups: d.backups.filter((b) => b && typeof b.id === "string" && typeof b.at === "number") };
  } catch { return NONE; } finally { if (timer) clearTimeout(timer); }
}

async function accountKeeps(): Promise<boolean> {
  if (known && Date.now() - known.at < ASK_AGAIN_MS) return known.on;
  return (await fetchAccountBackups()).on;
}

/** Send one copy (the saved form). True only when the account really holds it. */
export async function sendToAccount(slot: number, why: string, savedForm: unknown): Promise<boolean> {
  if ((PACKED_APP && !appBackupOn()) || slot < 1 || slot > 3) return false;
  try {
    if (!(await accountKeeps())) return false;
    const text = JSON.stringify({ slot, why, career: savedForm });
    const packed = await gzipText(text);
    const res = await fetch(URL_, packed
      ? { method: "POST", headers: { "Content-Type": "application/octet-stream", [SAVE_BODY_HEADER]: "gzip" }, body: packed }
      : { method: "POST", headers: { "Content-Type": "application/json" }, body: text });
    return res.ok && ((await res.json()) as { ok?: unknown } | null)?.ok === true;
  } catch { return false; }
}

/** One whole save from the account, in its saved form, or null. */
export async function fetchAccountCopy(id: string): Promise<unknown | null> {
  try {
    const res = await fetch(`${URL_}?id=${encodeURIComponent(id)}`, { cache: "no-store" });
    if (!res.ok) return null;
    return ((await res.json()) as { career?: unknown } | null)?.career ?? null;
  } catch { return null; }
}
