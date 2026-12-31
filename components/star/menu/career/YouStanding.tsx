"use client";

/**
 * YOU, STANDING IN THE MENU'S PICTURE (card E1; Harry, 30 Dec 2026). Three things in one place, in this order:
 *   1. the still of him kept on this device (youStill.ts), there with the menu itself;
 *   2. once the opening holds or the menu is up, never before: the man in 3D (you3d.ts), made from the save;
 *   3. he takes over from the still in the very same pose, and only then starts to breathe, so nothing jumps.
 * Low 3D quality, reduced motion or a slow (software) browser: his still, made once if there is none, and no more. No 3D
 * at all, or not on this try: the ready-made picture of the real 3D man, his own head, hair, kit and number (still3d, E8).
 *
 * Thirty pictures a second at most; stopped while the page is hidden; freed when the menu goes. A phone that cannot keep
 * up draws him smaller, and if that is not enough he stands still where he is.
 * Films and stills: window.__menuYou = { hold: 6.1 } holds him at a second; ?you=still keeps the still, ?you=live moves him on any quality and with no graphics card (films).
 */
import { memo, useEffect, useRef, useState, type CSSProperties } from "react";
import type { YouLook } from "@/lib/star/youPicture/look";
import { getYouPicture, putYouPicture, youPictureFromMemory } from "@/lib/star/youPicture/store";
import { endMenuPlayerTry, mayMakeMenuPlayer, startMenuPlayerTry } from "@/lib/star/menu/menuPlayerTry";
import { FIRST_STILL, lastStill, noteStill, stillKey } from "@/lib/star/menu/career/youStill";
import { stillOnMenu, stillUrl } from "@/lib/star/still3d/still";
import { quality3dTier } from "@/lib/star/three3d/quality";
import { softwareDrawing, webglAvailable } from "@/lib/star/three3d/webglProbe";
import type { YouBack } from "@/lib/star/menu/career/you3d";

const FRAME = 1000 / 30, SETTLE = 1.6;
/** How long each part took on this phone (the test page and the films read it). */
export const youStandingStats = { madeMs: 0, firstDrawMs: 0, from: "" as "" | "kept" | "made" | "none", frames: 0 };
type Hold = { hold?: number | null; stats?: typeof youStandingStats };
const hook = () => ((window as unknown as { __menuYou?: Hold }).__menuYou ??= {});
/** Seconds since he took over → his own clock: it starts slowly, so his first breath fades in. */
const own = (s: number) => (s < SETTLE ? (s * s) / (2 * SETTLE) : s - SETTLE / 2);

function YouStanding({ look, first, go, box, w, h }: {
  look: YouLook;
  /** No career yet: his still comes with the game. */
  first: boolean;
  /** The opening is holding, or gone: he may be made now. */
  go: boolean;
  /** Where he is drawn in the picture on show (0 to 1: left, top, width, height), and that box in pixels. */
  box: [number, number, number, number]; w: number; h: number;
}) {
  const key = first ? "first" : stillKey(look);
  const spot = useRef<HTMLDivElement>(null), size = useRef([w, h]);
  size.current = [w, h];
  const [still, setStill] = useState<string | null>(() => (first ? FIRST_STILL : typeof window === "undefined" ? null : youPictureFromMemory(key)));
  const [asked, setAsked] = useState<string | null>(null); // the key we have looked for on this device
  const [alive, setAlive] = useState(false);

  // 1. the kept still (or the last one of him, until the new one is made)
  useEffect(() => {
    let on = true;
    setAlive(false);
    if (first) { setStill(FIRST_STILL); setAsked(key); return; }
    void (async () => {
      const mine = await getYouPicture(key), old = mine ? null : lastStill(look), stand = old ? await getYouPicture(old) : null;
      if (!on) return;
      setStill(mine ?? stand);
      youStandingStats.from = mine ? "kept" : "";
      setAsked(mine ? key : `${key}?`);
    })();
    return () => { on = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  // 2. and 3. the man himself
  useEffect(() => {
    const have = asked === key;
    if (!go || !(have || asked === `${key}?`)) return;
    hook().stats = youStandingStats;
    const calm = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || /[?&]you=still\b/.test(window.location.search);
    const live = /[?&]you=live\b/.test(window.location.search), low = !live && quality3dTier() === "low", still_ = calm || low || (softwareDrawing() && !live);
    if (have && still_) return;
    if (!webglAvailable() || (softwareDrawing() && !live && !have) || !mayMakeMenuPlayer(key)) { youStandingStats.from ||= "none"; return readyMade(); }
    // (in place of an old one of him in last season's kit too)
    function readyMade() {
      let here = true;
      if (!have) void stillUrl(stillOnMenu(look)).then((u) => { if (here && u) setStill(u); });
      return () => { here = false; };
    }
    let on = true, raf = 0, you: YouBack | null = null, timer = 0;
    const stop = () => { on = false; cancelAnimationFrame(raf); clearTimeout(timer); document.removeEventListener("visibilitychange", wake); you?.canvas.remove(); you?.free(); you = null; };
    let last = 0, clock = 0, slow = 0, shrink = 1;
    const fit = () => { const [bw, bh] = size.current, k = Math.min(window.devicePixelRatio || 1, low ? 1.25 : 2, 1500 / bh) * shrink; you?.size(bw * k, bh * k); return `${bw}x${bh}x${k}`; };
    let fitted = "";
    const frame = (now: number) => {
      raf = 0;
      if (!on || !you) return;
      if (you.lost) { stop(); setAlive(false); return; } // the phone took the 3D away: his still
      const gap = now - last;
      if (gap >= FRAME - 3) {
        const held = hook().hold;
        if (last) clock += Math.min(gap, 100) / 1000;
        // too slow for this phone (under about 14 a second, for two seconds): smaller, then still. A tool that holds him is never slow.
        slow = held == null && last && gap > 70 && gap < 1000 ? slow + 1 : Math.max(0, slow - 1);
        last = now;
        if (slow > 28 && !navigator.webdriver) { slow = 0; if (shrink < 1) { document.removeEventListener("visibilitychange", wake); return; } shrink = 0.62; }
        const want = `${size.current.join("x")}x${shrink}`;
        if (want !== fitted) { fitted = want; fit(); }
        you.draw(held ?? own(clock));
        youStandingStats.frames++;
      }
      raf = requestAnimationFrame(frame);
    };
    const wake = () => { cancelAnimationFrame(raf); raf = 0; if (!document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
    const make = async () => {
      const t0 = performance.now();
      startMenuPlayerTry(key);
      try {
        const { makeYouBack } = await import("@/lib/star/menu/career/you3d");
        if (!on) return;
        const made = await makeYouBack(look, { low });
        if (!on) { made.free(); return; }
        you = made;
        fit(); fitted = `${size.current.join("x")}x${shrink}`;
        await you.ready();
        if (!on || !you) return;
        const t1 = performance.now();
        you.draw(hook().hold ?? 0);
        youStandingStats.firstDrawMs = Math.round(performance.now() - t1); youStandingStats.madeMs = Math.round(performance.now() - t0);
        if (!have && hook().hold == null) {
          const blob = await new Promise<Blob | null>((done) => you!.canvas.toBlob(done, "image/webp", 0.92));
          if (blob && !you?.lost) { const url = await putYouPicture(key, blob); noteStill(look); youStandingStats.from = "made"; if (on) setStill(url); }
        }
        if (!on || !you) return;
        if (still_) { stop(); return; }
        you.canvas.className = "cm-you-live";
        spot.current?.append(you.canvas);
        setAlive(true);
        document.addEventListener("visibilitychange", wake);
        raf = requestAnimationFrame(frame);
      } catch (e) {
        console.warn("you on the main menu", e);
        stop(); readyMade();
      } finally { endMenuPlayerTry(); }
    };
    // a moment after the menu (or the opening's last picture) is up, when the phone has nothing better to do
    const idle = (window as unknown as { requestIdleCallback?: (f: () => void, o: { timeout: number }) => number }).requestIdleCallback;
    timer = window.setTimeout(() => (idle ? idle(() => { if (on) void make(); }, { timeout: 900 }) : void make()), have ? 500 : 60);
    if (have && !first) noteStill(look);
    return stop;
  }, [asked, go, key]); // eslint-disable-line react-hooks/exhaustive-deps

  const [x, y, bw, bh] = box;
  return (
    <div ref={spot} className="cm-you" data-cm-you={alive ? "moving" : still ? "still" : "none"} style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${bw * 100}%`, height: `${bh * 100}%` } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {still && <img key={still} src={still} alt="" draggable={false} style={alive ? { visibility: "hidden" } : undefined} />}
    </div>
  );
}
export default memo(YouStanding, (a, b) => a.look.key === b.look.key && a.go === b.go && a.first === b.first && a.w === b.w && a.h === b.h && a.box.join() === b.box.join());
