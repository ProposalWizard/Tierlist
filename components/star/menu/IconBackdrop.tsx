"use client";

/**
 * THE TITLE PICTURE of the front door: the app icon at the opening's last pose, with its confetti. Drawn by the main
 * menu with no save (until 30 Dec 2026) and by the sign-in screen (SignInScreen.tsx, card C1). Styles: mainMenu.css.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import "./mainMenu.css";

/** A picture that stays dark until it has decoded, then fades up (never a pop, never a half-drawn frame). */
export function Plate({ src, className, style }: { src: string; className: string; style?: CSSProperties }) {
  const [ready, setReady] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const done = () => { if (alive) setReady(true); };
    if (el.complete && el.naturalWidth) { (el.decode ? el.decode() : Promise.resolve()).then(done, done); }
    else { el.onload = () => { (el.decode ? el.decode() : Promise.resolve()).then(done, done); }; el.onerror = done; }
    return () => { alive = false; };
  }, [src]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={src} alt="" decoding="async" draggable={false} className={`mm-plate ${className}`} data-ready={ready ? "" : undefined} style={style} />;
}

/** Confetti: few, slow, gold and white with a touch of the club colour. [x %, delay s, fall s, spin deg]. */
const CONFETTI: [number, number, number, number][] = Array.from({ length: 16 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return [Math.round(r(1) * 100), +(r(2) * 6).toFixed(2), +(5 + r(3) * 4).toFixed(2), Math.round(r(4) * 720 - 360)];
});
/** The app icon at the intro's last pose: the crowd, the light, the cup nearer. */
export function IconPicture() {
  return (
    <div className="mm-icon">
      <Plate src="/star/loading/intro-icon.webp" className="mm-icon-far" />
      <div className="mm-icon-rays" />
      <Plate src="/star/loading/intro-icon-cup.webp" className="mm-icon-near" />
    </div>
  );
}
export function Confetti({ colours }: { colours: string[] }) {
  return (
    <div className="mm-conf">
      {CONFETTI.map(([x, d, dur, r], k) => <i key={k} style={{ left: `${x}%`, "--d": `${d}s`, "--dur": `${dur}s`, "--r": `${r}deg`, background: colours[k % colours.length] } as CSSProperties} />)}
    </div>
  );
}
export const GOLD = ["#f5c542", "#fff4cf", "#e8b130", "#ffffff"];
/** The title picture on its own (the sign-in screen, SignInScreen.tsx). */
export function IconBackdrop() {
  return <div className="mm-bg" aria-hidden><IconPicture /><Confetti colours={GOLD} /><div className="mm-shade" /></div>;
}
