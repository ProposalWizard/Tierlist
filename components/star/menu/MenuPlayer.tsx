"use client";

/**
 * YOUR PLAYER ON THE MAIN MENU (Harry, 28 Nov 2026, after the dynamic menu: "Well I meant still keep your player
 * next to whatever the start screen has changed too, but it's interesting. I think a mix of the two").
 *
 * He stands beside the trophy plinth, on the same ground line, in the tier's light: his best trophy held by its
 * handles at his chest (the Golden Ball held up once he has won it), or standing proud with nothing won yet. A PICTURE, not live 3D:
 *
 *   1. kept picture in memory (this visit)        shown on the menu's first frame
 *   2. kept picture on the phone (IndexedDB)      faded in a moment later (tens of ms)
 *   3. none matches his look: once the menu is up and idle, the 3D code downloads and makes it once
 *      (lib/star/menu/menuPlayerRender.ts, the cut-scene director cut out), then it fades in and is kept.
 *   4. every quality makes it, Low too (card E1, 28 Dec 2026). A slow phone sees the drawn player until it is ready
 *      (menuPlayerTry.ts STAND_IN_MS). No 3D at all, or the 3D failed: the drawn player (PlayerAvatar, your skin,
 *      hair and drawn face). Never a gap.
 *
 * Nothing here is in the menu's first download: the drawn player and the 3D maker load on demand.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { CareerState } from "@/lib/star/types";
import type { MenuTier } from "@/lib/star/menu/mainMenu";
import { MENU_LIGHT, footSpan, lowestOpaqueRow } from "@/lib/star/menu/menuPlayer";
import { menuPlayerLook } from "@/lib/star/menu/menuPlayerLook";
import { getMenuPlayer, menuPlayerFromMemory, type MenuPlayerPic } from "@/lib/star/menu/menuPlayerStore";
import { lazyScreen } from "@/lib/star/lazyScreen";
import { STAND_IN_MS, endMenuPlayerTry, mayMakeMenuPlayer, startMenuPlayerTry } from "@/lib/star/menu/menuPlayerTry";

const PlayerAvatar = lazyScreen(() => import("@/components/star/PlayerAvatar"));

/** How long after the menu shows before the 3D maker starts (the entrance plays first, untouched). */
export const MAKE_AFTER_MS = 900;

type Shown = { kind: "pic"; pic: MenuPlayerPic; from: "memory" | "device" | "made" } | { kind: "drawn" } | null;

export default function MenuPlayer({ career, tier, shown, kit }: { career: CareerState; tier: Exclude<MenuTier, "first">; shown: boolean; kit: { shirt: string; trim: string } }) {
  const look = useMemo(() => menuPlayerLook(career, tier), [career, tier]);
  const [state, setState] = useState<Shown>(() => {
    const m = menuPlayerFromMemory(look.key);
    return m ? { kind: "pic", pic: m, from: "memory" } : null;
  });
  const [t0] = useState(() => (typeof performance !== "undefined" ? performance.now() : 0));

  /** No kept picture for this look: it is made once the menu is on screen (never under the opening). */
  const [need, setNeed] = useState<string | null>(null);
  useEffect(() => {
    let dead = false;
    setNeed(null);
    const m = menuPlayerFromMemory(look.key);
    if (m) { setState({ kind: "pic", pic: m, from: "memory" }); return; }
    setState(null);
    (async () => {
      const kept = await getMenuPlayer(look.key);
      if (dead) return;
      if (kept) { setState({ kind: "pic", pic: kept, from: "device" }); return; }
      // no 3D in this browser (or forced off on a test page, or it died here twice): the drawn player at once
      const { webglAvailable, softwareDrawing } = await import("@/lib/star/three3d/webglProbe");
      if (dead) return;
      // or it draws 3D without the graphics chip: making it froze the menu for many seconds there (as Home, the garden: softwareDrawing)
      const no3d = /[?&]menu3d=0/.test(window.location.search) || !webglAvailable() || softwareDrawing() || !mayMakeMenuPlayer(look.key);
      if (no3d) { setState({ kind: "drawn" }); return; }
      setNeed(look.key);
    })();
    return () => { dead = true; };
  }, [look.key]);

  useEffect(() => {
    if (!need || need !== look.key || !shown) return;
    let dead = false;
    const standIn = window.setTimeout(() => { if (!dead) setState((s) => s ?? { kind: "drawn" }); }, MAKE_AFTER_MS + STAND_IN_MS);
    const timer = window.setTimeout(async () => {
      const idle = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
      await new Promise<void>((r) => (idle ? idle(() => r(), { timeout: 1500 }) : r()));
      if (dead) return;
      try {
        const { makeMenuPlayer } = await import("@/lib/star/menu/menuPlayerRender");
        startMenuPlayerTry(look.key);
        const pic = await makeMenuPlayer(career, tier).finally(endMenuPlayerTry);
        if (!dead) setState(pic ? { kind: "pic", pic, from: "made" } : { kind: "drawn" });
      } catch { if (!dead) setState({ kind: "drawn" }); }
    }, MAKE_AFTER_MS);
    return () => { dead = true; clearTimeout(timer); clearTimeout(standIn); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [need, shown, look.key]);

  // timings, for the test page and the measuring script
  useEffect(() => {
    if (!state) return;
    const w = window as unknown as { __menuPlayer?: Record<string, unknown> };
    w.__menuPlayer = { kind: state.kind, from: state.kind === "pic" ? state.from : "drawn", ms: Math.round(performance.now() - t0), key: look.key };
  }, [state, t0, look.key]);

  const light = MENU_LIGHT[tier];
  const style = { "--mm-rim": light.rim, "--mm-pf": light.filter } as CSSProperties;
  if (!state) return <div className="mm-player" data-mm-player="waiting" style={style} />;
  if (state.kind === "drawn") return <DrawnPlayer career={career} style={style} />;
  const { pic } = state;
  // stand him on the ground line: his boots (pic.foot, the picture's lowest opaque row) on it, the contact
  // shadow under his boots (pic.fx / pic.fw, measured from the same rows)
  return (
    <div className="mm-player" data-mm-player={state.from} data-mm-in-player={shown || state.from !== "made" ? "" : undefined} data-mm-flash={light.flashes ? "" : undefined}
      style={{ ...style, ...footVars(pic.foot, pic.fx, pic.fw), "--mm-kit": kit.shirt } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={pic.url} alt="" draggable={false} decoding="async" className="mm-player-img" />
    </div>
  );
}

/** The CSS that stands a picture on the ground line: shifted down by what is under his boots, the shadow under them. */
function footVars(foot: number, fx = 0.5, fw = 0.3): CSSProperties {
  return { "--mm-below": `${((1 - foot) * 100).toFixed(2)}%`, "--mm-fx": `${(fx * 100).toFixed(1)}%`, "--mm-fw": `${(Math.max(0.12, fw) * 100).toFixed(1)}%` } as CSSProperties;
}

/**
 * The drawn player (no 3D here, the 3D failed, or a slow phone still making the picture): the old title figure, stood on the same ground line by
 * the same measure (his lowest solid pixel, read off its canvas once it has drawn; its own soft floor shadow is
 * fainter than the cut-off, so it never counts as a boot).
 */
function DrawnPlayer({ career, style }: { career: CareerState; style: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const [feet, setFeet] = useState<CSSProperties | null>(null);
  useEffect(() => {
    let dead = false, tries = 0;
    const read = () => {
      if (dead) return;
      const cv = ref.current?.querySelector("canvas");
      const g = cv && cv.width ? cv.getContext("2d", { willReadFrequently: true }) : null;
      if (cv && g) {
        try {
          const px = g.getImageData(0, 0, cv.width, cv.height).data;
          const foot = lowestOpaqueRow(px, cv.width, cv.height, 180);
          if (foot > cv.height * 0.3) {
            const sole = footSpan(px, cv.width, foot, Math.max(2, Math.round(cv.height * 0.04)), 180);
            setFeet(footVars((foot + 1) / cv.height, sole.x, sole.w));
            // the face can land a moment later and redraw: one more read
            if (tries < 12) { tries = 12; window.setTimeout(read, 600); }
            return;
          }
        } catch { /* a tainted canvas: the box's own bottom */ }
      }
      if (++tries < 30) window.setTimeout(read, 100);
    };
    read();
    return () => { dead = true; };
  }, [career]);
  return (
    <div ref={ref} className="mm-player mm-player-drawn" data-mm-player="drawn" data-mm-in-player="" data-mm-feet={feet ? "" : undefined} style={{ ...style, ...feet }}>
      <div className="mm-player-img"><PlayerAvatar career={career} width={150} height={250} look="A2" ball={false} /></div>
    </div>
  );
}

/**
 * No save (the other choice, MENU_NO_SAVE = "silhouette"): a player-shaped shadow against the icon's gold light,
 * arms up, rimmed in gold: "every legend starts here", before you have made yours.
 */
export function MenuSilhouette() {
  return (
    <div className="mm-player mm-silhouette" data-mm-player="silhouette" data-mm-in-player="">
      <svg viewBox="0 0 100 200" aria-hidden>
        <g stroke="#140a02" strokeLinecap="round" strokeLinejoin="round" fill="#140a02">
          {/* arms up in a V, then the legs apart */}
          <path d="M37 50 L24 30 L15 9" strokeWidth="8.5" fill="none" />
          <path d="M63 50 L76 30 L85 9" strokeWidth="8.5" fill="none" />
          <path d="M43 118 L38 152 L33 186" strokeWidth="10" fill="none" />
          <path d="M57 118 L63 152 L69 186" strokeWidth="10" fill="none" />
          {/* boots */}
          <path d="M27 188 h12 l-1 5 h-13 z M63 188 h12 l2 5 h-13 z" strokeWidth="1.5" />
          {/* head, the shirt, the shorts */}
          <circle cx="50" cy="31" r="10" strokeWidth="0" />
          <path d="M34 47 Q50 41 66 47 L63 98 L37 98 Z" strokeWidth="2" />
          <path d="M37 96 L63 96 L66 122 L52 122 L50 112 L48 122 L34 122 Z" strokeWidth="2" />
        </g>
      </svg>
    </div>
  );
}
