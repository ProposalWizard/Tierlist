/**
 * lib/app/welcome.ts: THE PHONE APP'S FIRST SCREEN (card C1): Play now, with the sign-in buttons under it, for a phone
 * with no career on it yet. It is for the player who has a career already and a new phone; everybody else taps Play
 * now. Never drawn while the app's sign-in is off (APP_SIGN_IN, lib/app/signInState.ts), so today the app still opens
 * straight on the main menu.
 */
import { APP_SIGN_IN, readAppAccount } from "./signInState";
import { appPlace, appProviders } from "@/lib/auth/signInPlaces";

export function appWelcomeDue(slots: readonly { empty: boolean }[], signInBuilt = APP_SIGN_IN): boolean {
  return signInBuilt && !readAppAccount() && slots.every((s) => s.empty) && appProviders(appPlace()).length > 0;
}
