/**
 * THE LAST PICTURE, HELD. A kick that starts where the scene stands must feel like the next shot of the same film, and
 * there is one 3D picture in the game: the scene has to let go of it before the match can have it. So the last frame is
 * copied, laid over everything and pushed in very slowly, until what comes next is there. No black, no card.
 */
export class HeldPicture {
  private c: HTMLCanvasElement | null = null;
  constructor(private readonly box: HTMLElement) {}
  get on() { return !!this.c; }

  /** Copy this picture (drawn in this very task, or it is empty) and lay it over everything. False: nothing was on it. */
  take(from: HTMLCanvasElement | null | undefined): boolean {
    if (!from?.width || !from.height) return false;
    const c = document.createElement("canvas");
    c.width = from.width; c.height = from.height;
    const g = c.getContext("2d");
    if (!g) return false;
    try { g.drawImage(from, 0, 0); if (empty(c)) return false; } catch { return false; }
    this.drop();
    this.c = c;
    this.box.appendChild(c);
    return true;
  }
  private kept: HTMLCanvasElement | null = null;
  /** Remember this picture without showing it (the match, again and again while its goal is still up). */
  keep(from: HTMLCanvasElement | null | undefined) {
    if (!from?.width || !from.height) return;
    const c = this.kept?.width === from.width && this.kept.height === from.height ? this.kept : Object.assign(document.createElement("canvas"), { width: from.width, height: from.height });
    try { c.getContext("2d")?.drawImage(from, 0, 0); this.kept = c; } catch { /* no picture */ }
  }
  /** Lay the one remembered last over everything. False: there is none. */
  takeKept(): boolean {
    const c = this.kept;
    this.kept = null;
    if (!c || empty(c)) return false;
    this.drop();
    this.c = c;
    this.box.appendChild(c);
    return true;
  }
  /** What comes next is there. */
  lift(seconds = 0) {
    const c = this.c;
    if (!c) return;
    this.c = null;
    if (seconds <= 0) { c.remove(); return; }
    c.style.transition = `opacity ${seconds}s linear`;
    c.style.opacity = "0";
    setTimeout(() => c.remove(), seconds * 1000 + 60);
  }
  private drop() { this.c?.remove(); this.c = null; }
}

/** A 3D picture that was not drawn in this task comes out see-through or black all over. */
function empty(c: HTMLCanvasElement): boolean {
  const s = document.createElement("canvas");
  s.width = s.height = 6;
  const g = s.getContext("2d", { willReadFrequently: true });
  if (!g) return false;
  g.drawImage(c, 0, 0, 6, 6);
  const d = g.getImageData(0, 0, 6, 6).data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && d[i] + d[i + 1] + d[i + 2] > 18) return false;
  return true;
}

/** The match's picture as it stands: asked for after its own frame is drawn, and tried a few times. */
export async function lastOfMatch(held: HeldPicture): Promise<boolean> {
  for (let k = 0; k < 3; k++) {
    // (a timer first, so this frame's callback is asked for after the match has asked for its own)
    await new Promise<void>((ok) => { setTimeout(ok, 0); });
    const got = await new Promise<boolean>((ok) => { requestAnimationFrame(() => ok(held.take(document.querySelector<HTMLCanvasElement>("[data-story-match-root] [data-real3d] canvas")))); });
    if (got) return true;
  }
  return false;
}
