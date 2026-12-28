/**
 * lib/auth/signInPlaces.ts: WHAT THE SIGN-IN SCREEN SHOWS, PER PLACE (card C1; Harry, 28 Dec 2026: "should it be
 * forced to sign in, how does apple/android/pc differ on this screen and to get passed as apps").
 *
 * One table, pure, so a test can hold the stores' rules (tests/star/signInPlaces.mts):
 *  - Website, on a phone or a computer: Google, and email. Guest play on: a gold Play now first.
 *    (A computer only lays it out wider: signIn.css.) An account played here before: Google is gold again, so nobody
 *    starts a new career by mistake, and playing without it is a quiet line. The same from the game's own Sign in link.
 *  - Phone apps: Play now is always first. Nobody needs an account to play (Apple 5.1.1(v)); signing in only backs
 *    careers up, and only shows while the app's own sign-in is switched on (lib/app/signInState.ts, off).
 *  - iPhone app: Google NEVER without Sign in with Apple beside it (Apple 4.8). Apple off = no sign-in there at all.
 */
export type SignInPlace = "web" | "iphone-app" | "android-app";
export type Provider = "google" | "apple";
export const PROVIDER_NAME: Record<Provider, string> = { google: "Google", apple: "Apple" };

/**
 * Sign in with Apple. OFF: it needs a paid Apple developer account, and Apple switched on in Supabase
 * (Authentication, Providers). When both are done, build with NEXT_PUBLIC_APPLE_SIGN_IN=on. On, it shows everywhere,
 * the website too: a player who signed in with Apple in the app must find the same button there.
 */
export function appleSignInOn(): boolean {
  return process.env.NEXT_PUBLIC_APPLE_SIGN_IN === "on";
}

/** Which phone app this is (the app's shell says so). Android when it cannot be told. */
export function appPlace(): SignInPlace {
  const cap = typeof window === "undefined" ? undefined : (window as unknown as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
  return cap?.getPlatform?.() === "ios" ? "iphone-app" : "android-app";
}

/** The accounts a phone app may offer. None = no sign-in button anywhere in it. */
export function appProviders(place: SignInPlace, apple = appleSignInOn()): Provider[] {
  if (place === "iphone-app") return apple ? ["apple", "google"] : [];
  return apple ? ["google", "apple"] : ["google"];
}

export interface SignInPlan {
  /** The gold button: play, or sign in with this account. */
  gold: "play" | Provider;
  /** The plain buttons under it. */
  others: Provider[];
  email: boolean;
  line: string;
  small: string;
  /** The small line on a computer, when it differs. */
  smallWide?: string;
  /** A quiet way past the gold sign-in button. */
  past?: string;
}

export function signInPlan(place: SignInPlace, on: { guest: boolean; apple: boolean; appSignIn: boolean; back?: "account-here" | "from-game" }): SignInPlan {
  if (place !== "web") {
    const others = on.appSignIn ? appProviders(place, on.apple) : [];
    return { gold: "play", others, email: false, line: "Free. No account needed.", small: others.length ? "Sign in only to back up your careers." : "Plays with no signal. Saves on this phone." };
  }
  const apple: Provider[] = on.apple ? ["apple"] : [];
  if (on.back === "from-game") return { gold: "google", others: apple, email: true, line: "Your careers come with you.", small: "Free. Then play them on any device.", past: "Not now" };
  if (on.guest && on.back) return { gold: "google", others: apple, email: true, line: "Welcome back.", small: "Sign in to carry on your career.", past: "Play without signing in" };
  if (on.guest) return { gold: "play", others: on.apple ? ["google", "apple"] : ["google"], email: true, line: "Free. No sign-up.", small: "Save it with Google whenever you like." };
  return { gold: "google", others: apple, email: true, line: "Free to play. Sign in once.", small: "Your career saves as you go, on every device.", smallWide: "Start here, carry on later on your phone." };
}
