/**
 * THE TEST CAREER'S DOOR (Harry, 28 Dec 2026: "test career shouldn't even show for others").
 *
 * Its button was always for admins only (components/star/TestCareerCard.tsx), but the phone remembers which save was
 * open last, and that memory was trusted: somebody who stopped being an admin while in the test career came back into
 * it, £50m and all. Now the save to open is asked for here, and the test career opens for an admin alone. Anyone else
 * gets their own Save 1. No signal to ask with: Save 1 too, and the phone still remembers for next time.
 */
import { TEST_SLOT } from "./testCareerFlag";
import { loadActiveSlot, saveActiveSlot } from "./storage";
import { isAdminNow } from "@/lib/useIsAdmin";

export async function openingSlot(accountScope: string, ask: typeof isAdminNow = isAdminNow): Promise<number> {
  const slot = loadActiveSlot(accountScope);
  if (slot !== TEST_SLOT) return slot;
  const { admin, sure } = await ask();
  if (admin) return slot;
  if (sure) saveActiveSlot(accountScope, 1);
  return 1;
}
