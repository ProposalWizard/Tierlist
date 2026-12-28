/** What the server already said along with the page (worker/page.ts). It is put where the screens look first, so they don't have to ask. */
import { cache } from "./hub";

export const start = { out: false };
export function readStart() {
  const el = document.getElementById("start"); if (!el) return; el.remove();
  try {
    const s = JSON.parse(el.textContent ?? "") as { out?: true; me?: unknown; space?: string; said?: [string, unknown, unknown][] };
    if (s.out) start.out = true; if (s.me) cache.setQueryData(["me"], s.me); /* They are as old as the page, not as old as this line. */ for (const [name, args, value] of s.said ?? []) cache.setQueryData([s.space, name, args], value, { updatedAt: performance.timeOrigin });
  } catch { /* the screens ask for themselves */ }
}
