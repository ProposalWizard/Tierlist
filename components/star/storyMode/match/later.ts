/** A timer of the story's football: it stops counting while the phone is locked or the page is hidden, and goes on with what is left. */
export function later(fn: () => void, ms: number): () => void {
  let left = ms, since = performance.now(), id = 0;
  const off = () => { window.clearTimeout(id); document.removeEventListener("visibilitychange", turn); };
  const go = () => { since = performance.now(); id = window.setTimeout(() => { off(); fn(); }, Math.max(0, left)); };
  const turn = () => { window.clearTimeout(id); if (document.hidden) left -= performance.now() - since; else go(); };
  document.addEventListener("visibilitychange", turn);
  if (!document.hidden) go();
  return off;
}
