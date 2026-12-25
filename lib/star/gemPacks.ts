/**
 * THE GEM PACKS sold for real money. The server prices the checkout from this
 * list and the webhook turns a paid pack id back into gems from it, so nothing
 * the browser sends sets an amount. Pure.
 */
export interface GemPack { id: string; name: string; gems: number; pence: number }

export const GEM_PACKS: readonly GemPack[] = [
  { id: "gems-200", name: "Handful", gems: 200, pence: 199 },
  { id: "gems-550", name: "Kit bag", gems: 550, pence: 499 },
  { id: "gems-1200", name: "Boot room", gems: 1200, pence: 999 },
  { id: "gems-2600", name: "Trophy room", gems: 2600, pence: 1999 },
];

export const gemPack = (id: unknown): GemPack | undefined => GEM_PACKS.find((p) => p.id === id);

export const poundsOf = (pence: number) => `£${(pence / 100).toFixed(2)}`;
