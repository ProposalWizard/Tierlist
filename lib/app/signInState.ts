/**
 * lib/app/signInState.ts: OPTIONAL SIGN-IN IN THE PHONE APP (card C4), the light
 * half: is it built in, and is this phone signed in? No network, no Supabase, so
 * the save code (lib/star/storage.ts) can ask. The work is lib/app/backup.ts.
 *
 * OFF. The app has no sign-in (Mikey, 5 Nov 2026, FACT-UI-019) until he agrees to
 * change that. To switch it on: build the app with NEXT_PUBLIC_KIB_APP_SIGNIN=on
 * (mobile/README.md, "Optional sign-in"). NOT YET TESTED ON A REAL PHONE.
 *
 * On, the app still starts and plays with no signal and no account. Signing in
 * only adds a copy of the same careers to the player's account.
 */
import { PACKED_APP } from "./packed";

/** Sign-in is part of this app build. Always false on the website. */
export const APP_SIGN_IN = PACKED_APP && process.env.NEXT_PUBLIC_KIB_APP_SIGNIN === "on";

export interface AppAccount {
  id: string;
  email: string | null;
  /** The login ran out: the careers stay on the phone, and it asks to sign in again. */
  expired?: boolean;
}

const ACCOUNT_KEY = "kib-app-account-v1";

export function readAppAccount(): AppAccount | null {
  try {
    const a = JSON.parse(localStorage.getItem(ACCOUNT_KEY) ?? "null") as AppAccount | null;
    return a && typeof a.id === "string" ? { id: a.id, email: typeof a.email === "string" ? a.email : null, ...(a.expired ? { expired: true } : {}) } : null;
  } catch { return null; }
}

export function writeAppAccount(a: AppAccount | null): void {
  try {
    if (a) localStorage.setItem(ACCOUNT_KEY, JSON.stringify(a)); else localStorage.removeItem(ACCOUNT_KEY);
  } catch { /* asked again next time */ }
}

/** This is the phone app AND it is signed in: its careers go to the account too. */
export function appBackupOn(): boolean {
  if (!APP_SIGN_IN) return false;
  const a = readAppAccount();
  return !!a && !a.expired;
}
