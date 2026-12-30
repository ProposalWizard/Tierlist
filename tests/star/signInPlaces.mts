/**
 * What the sign-in screen shows in each place (lib/auth/signInPlaces.ts, card C1), held to the stores' rules:
 *  - Apple 5.1.1(v): the app never needs an account to play;
 *  - Apple 4.8: the iPhone app never shows Google without Sign in with Apple;
 *  - Sign in with Apple is never a dead button: off unless the build says it is set up.
 */
import { readFileSync } from "node:fs";
import { appProviders, appleSignInOn, signInPlan, type SignInPlace } from "../../lib/auth/signInPlaces";
import { appWelcomeDue } from "../../lib/app/welcome";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
const phone = (os: string) => { (globalThis as { window?: unknown }).window = { Capacitor: { getPlatform: () => os } }; };

const all: [SignInPlace, boolean, boolean, boolean][] = [];
for (const place of ["web", "iphone-app", "android-app"] as const) for (const guest of [false, true]) for (const apple of [false, true]) for (const appSignIn of [false, true]) all.push([place, guest, apple, appSignIn]);
for (const [place, guest, apple, appSignIn] of all) {
  const p = signInPlan(place, { guest, apple, appSignIn }), where = `${place} guest=${guest} apple=${apple} signIn=${appSignIn}`;
  const shown = [p.gold, ...p.others];
  check(new Set(shown).size === shown.length, `${where}: no button twice`);
  if (!apple) check(!shown.includes("apple"), `${where}: no Apple button while it is not set up`);
  if (place !== "web") {
    check(p.gold === "play" && !p.email, `${where}: an app always offers Play now first, and no email page (it is not in the app)`);
    if (!appSignIn) check(p.others.length === 0, `${where}: the app's sign-in is off, so no sign-in button`);
  }
  if (place === "iphone-app" && shown.includes("google")) check(p.others[0] === "apple", `${where}: Google only with Apple, and Apple first`);
  check(!/[\u2013\u2014]/.test(p.line + p.small + (p.smallWide ?? "")), `${where}: no dashes`);
}
const first = signInPlan("web", { guest: false, apple: false, appSignIn: false });
check(first.gold === "google" && first.others.length === 0 && first.email, "play first switched off: Google, and email under it");
const today = signInPlan("web", { guest: true, apple: false, appSignIn: false });
check(today.gold === "play" && today.others.join() === "google" && today.email, "the website today (Harry, 28 Dec 2026: the option without forcing it): Play now, then Google and email");
for (const back of ["account-here", "from-game"] as const) {
  const p = signInPlan("web", { guest: true, apple: false, appSignIn: false, back });
  check(p.gold === "google" && !!p.past && p.email && !/[\u2013\u2014]/.test(p.line + p.small + p.past), `${back}: sign in first, and always a way past it`);
}
{
  const C = await import("../../lib/guest/config");
  const off = (v?: string) => { if (v === undefined) delete process.env.NEXT_PUBLIC_PLAY_FIRST; else process.env.NEXT_PUBLIC_PLAY_FIRST = v; };
  off(); check(C.playFirstOn() && C.noSignUpNeeded(), "play first is the default");
  off("off"); check(!C.playFirstOn() && !C.noSignUpNeeded(), "and one word takes it back"); off();
  // who may reach the game at all is decided before this screen, by the launch switch, and knows nothing of play first
  for (const f of ["middleware.ts", "lib/beta/gate.ts"]) check(!/playFirst|deviceGuest|noSignUpNeeded/.test(read(f)), `${f}: the beta gate does not know about play first`);
  check(/if \(!playFirstOn\(\) \|\| PACKED_APP\) return false;/.test(read("lib/guest/deviceGuest.ts")), "the phone apps keep their own way (Mikey)");
}
check(appProviders("iphone-app", false).length === 0 && appProviders("android-app", false).join() === "google", "the backup card in Settings follows the same rule");

check(!appleSignInOn(), "Sign in with Apple is off");
process.env.NEXT_PUBLIC_APPLE_SIGN_IN = "1"; check(!appleSignInOn(), "only the exact word switches it on");
delete process.env.NEXT_PUBLIC_APPLE_SIGN_IN;

const none = [{ empty: true }, { empty: true }, { empty: true }], one = [{ empty: false }, { empty: true }, { empty: true }];
phone("android");
check(!appWelcomeDue(none), "the app as it is today (sign-in off): straight to the main menu");
check(appWelcomeDue(none, true) && !appWelcomeDue(one, true), "sign-in on: the first screen only on a phone with no career");
store.set("kib-app-account-v1", JSON.stringify({ id: "a", email: null })); check(!appWelcomeDue(none, true), "signed in already: not shown"); store.clear();
phone("ios"); check(!appWelcomeDue(none, true), "an iPhone without Apple's sign-in has nothing to offer: straight to the main menu");

const page = read("app/star-dev/page.tsx");
check(/if \(APP_SIGN_IN && appWelcome && titleOpen && !career && appWelcomeDue\(/.test(page), "the first screen is behind the app's sign-in switch");

if (problems.length) { console.error(`signInPlaces: ${problems.length} problem(s)`); for (const x of problems) console.error("  ✗ " + x); process.exit(1); }
console.log("signInPlaces: every place shows the right buttons");
