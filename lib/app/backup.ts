/**
 * lib/app/backup.ts: "BACK UP YOUR CAREERS" IN THE PHONE APP (card C4).
 * Off unless APP_SIGN_IN (lib/app/signInState.ts). NOT YET TESTED ON A REAL PHONE.
 *
 * Nothing about saving changes. The phone's own copy is still written first and
 * is what the app opens with no signal. Signed in, the game's requests to
 * /api/star/career (which lib/app/offline.ts otherwise answers "no account") go
 * to the website's own save routes with the player's login, so every rule there
 * holds here too: the newer copy wins, a different career is never replaced
 * without asking, and a failed upload tries again (lib/star/storage.ts).
 *
 * SIGNING IN. Google refuses to open inside an app's own web page, so it opens in
 * the phone's browser sheet (@capacitor/browser), and comes back to the app at
 * uk.co.knowitball.game://signed-in?code=... (AndroidManifest.xml, Info.plist).
 * That address must be on Supabase's list of allowed redirects.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { PROVIDER_NAME, type Provider } from "@/lib/auth/signInPlaces";
import { APP_SIGN_IN, appBackupOn, readAppAccount, writeAppAccount } from "./signInState";

export const APP_RETURN = "uk.co.knowitball.game://signed-in";
/** The website whose accounts these are. */
const SITE = process.env.NEXT_PUBLIC_KIB_APP_SITE || "https://knowitball.co.uk";
/** A save asked for at start must not hold the game up: with no answer by then, the phone's copy opens. */
export const ASK_MS = 4000;
const SEND_MS = 30_000;
/** Whose careers the phone's sync notes are about (kept after signing out). */
const LAST_KEY = "kib-app-account-last-v1";

export type AuthLike = Pick<SupabaseClient["auth"], "getSession" | "signInWithOAuth" | "exchangeCodeForSession" | "signOut">;

let auth: AuthLike | null = null;
let send: typeof fetch | null = null;
/** For tests: a stand-in login and network. */
export function setBackupParts(p: { auth: AuthLike; fetch: typeof fetch }): void { auth = p.auth; send = p.fetch; }

async function getAuth(): Promise<AuthLike> {
  if (auth) return auth;
  const { createClient } = await import("@supabase/supabase-js");
  // The app's own client: the login is kept in the app's storage. (The website's
  // keeps it in cookies, which an iPhone app's page does not have.)
  auth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "kib-app-login-v1" },
  }).auth;
  return auth;
}

const noSignal = () => typeof navigator !== "undefined" && navigator.onLine === false;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function within<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("too slow")), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

/** The login to send, or null when it has run out. Throws when it could not be renewed for want of signal. */
async function token(): Promise<string | null> {
  const { data, error } = await (await getAuth()).getSession();
  if (data.session) return data.session.access_token;
  if (error) throw error;
  const a = readAppAccount();
  if (a) writeAppAccount({ ...a, expired: true });
  return null;
}

/** The game's save routes the app may pass on to the website. Nothing else ever leaves the phone. */
export function isSaveRoute(path: string): boolean {
  return path === "/api/star/career" || path === "/api/star/career/slots" || path === "/api/star/career/history";
}

/**
 * Answer one of the game's save requests from the account. null = not signed in:
 * offline.ts gives its usual "no account" answer. Throws with no signal, exactly
 * as a website request would, so the game keeps its copy and tries again.
 */
export async function answerFromAccount(url: URL, init: { method: string; headers?: HeadersInit; body?: BodyInit | null; signal?: AbortSignal | null; keepalive?: boolean }): Promise<Response | null> {
  if (!APP_SIGN_IN || !isSaveRoute(url.pathname) || !appBackupOn()) return null;
  if (noSignal()) throw new TypeError("no signal");
  const go = async (): Promise<Response | null> => {
    const t = await token();
    if (!t) return null;
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${t}`);
    return (send ?? fetch)(`${SITE}${url.pathname}${url.search}`, {
      method: init.method, headers, body: init.body ?? undefined, signal: init.signal ?? undefined, keepalive: init.keepalive, credentials: "omit", cache: "no-store",
    });
  };
  return within(go(), init.method === "GET" ? ASK_MS : SEND_MS);
}

/** What the app says to a save request when nobody is signed in: the website's own signed-out answers. */
export function signedOutAnswer(path: string, method: string): Response {
  if (path === "/api/star/career/slots") return json({ mode: "device-only" });
  if (path === "/api/star/career/history") return json(method === "GET" ? { on: false, backups: [] } : { ok: false });
  return json(null);
}

// ── Signing in and out ──────────────────────────────────────────────────────

interface Plug { [m: string]: (...a: unknown[]) => Promise<unknown> | unknown }
function plugin(name: string): Plug | null {
  if (typeof window === "undefined") return null;
  const cap = (window as unknown as { Capacitor?: { Plugins?: Record<string, Plug>; isPluginAvailable?: (n: string) => boolean } }).Capacitor;
  if (!cap?.Plugins?.[name] || (cap.isPluginAvailable && !cap.isPluginAvailable(name))) return null;
  return cap.Plugins[name];
}

type Listener = (e: { error?: string }) => void;
const listeners = new Set<Listener>();
/** The card listens for "back from Google" (an error, or done just before the reload). */
export function onAppSignIn(fn: Listener): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }
const tell = (e: { error?: string }) => listeners.forEach((fn) => { try { fn(e); } catch { /* the card's problem */ } });

const NO_SIGNAL = "No signal. Your careers are safe on this phone. Try again when you're online.";
const NOT_DONE = "Sign-in didn't finish. Try again.";

/** Opens Google (or Apple) in the phone's browser sheet. A string back = why it could not. */
export async function startAppSignIn(provider: Provider = "google"): Promise<string | null> {
  if (!APP_SIGN_IN) return "Sign-in isn't part of this app yet.";
  if (noSignal()) return NO_SIGNAL;
  try {
    const { data, error } = await (await getAuth()).signInWithOAuth({ provider, options: { redirectTo: APP_RETURN, skipBrowserRedirect: true } });
    if (error || !data?.url) return `Couldn't open ${PROVIDER_NAME[provider]}. Try again.`;
    const sheet = plugin("Browser");
    if (sheet) await sheet.open({ url: data.url }); else window.open(data.url, "_blank");
    return null;
  } catch { return `Couldn't open ${PROVIDER_NAME[provider]}. Try again.`; }
}

let finishing: string | null = null;
/** Back from Google: the app was opened at APP_RETURN. True when it was ours. */
export async function finishAppSignIn(address: string, done: () => void = () => window.location.reload()): Promise<boolean> {
  if (!APP_SIGN_IN || !address.startsWith(APP_RETURN)) return false;
  void Promise.resolve(plugin("Browser")?.close?.()).catch(() => { /* Android closes it by itself */ });
  const code = new URL(address.replace(APP_RETURN, "https://app.invalid/")).searchParams.get("code");
  // The phone can hand over the same address twice (opened by it, then asked for it): one code works once.
  if (code && code === finishing) return true;
  finishing = code;
  if (!code) { tell({ error: NOT_DONE }); return true; }
  try {
    const { data, error } = await (await getAuth()).exchangeCodeForSession(code);
    if (error || !data.user) { tell({ error: NOT_DONE }); return true; }
    await joinAccount({ id: data.user.id, email: data.user.email ?? null });
  } catch { tell({ error: NO_SIGNAL }); return true; }
  tell({});
  done(); // the game loads again, now with the account: the same start as every other
  return true;
}

/**
 * This phone's careers meet the account's, once, right after signing in.
 *  1. Every career on the phone is copied to its backups first (kept 30 days).
 *  2. Slots empty here take the account's career.
 *  3. Every career here goes up. A slot that holds a DIFFERENT career online is
 *     refused by the website: the game then asks which to keep, as it always has.
 */
export async function joinAccount(who: { id: string; email: string | null }): Promise<void> {
  const S = await import("@/lib/star/storage");
  let last: string | null = null;
  try { last = localStorage.getItem(LAST_KEY); } catch { /* treated as new */ }
  // The sync notes say "the account has this already". They are about ONE account.
  if (last !== who.id) S.forgetSync(S.ANON_SCOPE);
  try { localStorage.setItem(LAST_KEY, who.id); } catch { /* the notes are cleared again next time */ }
  const mine: number[] = [];
  for (let slot = 1; slot <= S.MAX_SAVE_SLOTS; slot++) {
    const c = S.peekSlotCareer(S.ANON_SCOPE, slot);
    if (!c) continue;
    mine.push(slot);
    S.keepCareerBackup(S.ANON_SCOPE, slot, c, "before signing in");
  }
  writeAppAccount(who);
  // From here the game's own save calls reach the account. None of them throws: no signal = the usual retry.
  const { clash } = await S.syncSlotsFromCloud(S.ANON_SCOPE, -1);
  for (const slot of mine) {
    const c = clash.includes(slot) ? null : S.peekSlotCareer(S.ANON_SCOPE, slot);
    const scope = S.slotScope(S.ANON_SCOPE, slot);
    if (c && S.hasUnsyncedProgress(scope, c)) await S.saveCareerToCloud(c, slot, { scope });
  }
}

/** Stop backing up. Every career stays on the phone and in the account. */
export async function leaveAccount(): Promise<void> {
  writeAppAccount(null);
  try { await within(Promise.resolve((await getAuth()).signOut({ scope: "local" })), ASK_MS); } catch { /* the phone has already forgotten it */ }
}

/** Once, at start (components/app/AppBoot.tsx): catch the way back from Google. Never waits, never throws. */
export function installAppSignIn(): void {
  if (!APP_SIGN_IN) return;
  const app = plugin("App");
  try {
    void app?.addListener?.("appUrlOpen", (e: unknown) => { const u = (e as { url?: string } | null)?.url; if (u) void finishAppSignIn(u); });
    // The phone closed the app while Google was open: the address it was opened with has the answer.
    if (!readAppAccount()) void Promise.resolve(app?.getLaunchUrl?.()).then((r) => { const u = (r as { url?: string } | undefined)?.url; if (u) void finishAppSignIn(u); }).catch(() => {});
  } catch { /* not in the app shell (a browser test) */ }
}
