"use client";

/**
 * HOW TO PLAY (card E6, 28 Dec 2026): the main menu's one page of help, in place of the old Tutorial link. Four short
 * cards, one button. The trial still teaches by doing, so this never grows into a tutorial.
 */
import type { ReactNode } from "react";
import "./howToPlay.css";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** The four cards. The words match the game's own hints (CanvasMatch "Drag back from the ball…", "Tap the part of the ball…"). */
export const HOW_TO_PLAY: { title: string; text: string; art: ReactNode }[] = [
  {
    title: "Aim", text: "Drag back from the ball. Further back means more power. Let go.",
    // the ball, the finger below it, the shot going up
    art: <><path d="M30 25V8M24 13l6-6 6 6" stroke="#fff" /><circle cx="30" cy="31" r="6" fill="#ffd24a" stroke="none" /><path d="M30 40v8" strokeDasharray="1 5" /><circle cx="30" cy="54" r="4.500" /></>,
  },
  {
    title: "Strike", text: "Tap the spot on the ball where your boot should hit it.",
    // a big ball with the tapped spot low and left
    art: <><circle cx="30" cy="30" r="21" /><path d="M30 20l9 6.500-3.500 10.500h-11L21 26.500z" fill="currentColor" stroke="none" opacity=".35" /><circle cx="22" cy="41" r="5" fill="#fff" stroke="none" /><circle cx="22" cy="41" r="9" stroke="#fff" /></>,
  },
  {
    title: "Your week", text: "Train, rest, then tap Play. Watch your energy bar.",
    // an energy bar, part full
    art: <><rect x="7" y="21" width="42" height="18" rx="5" /><path d="M53 27v6" /><rect x="11" y="25" width="23" height="10" rx="2" fill="#7bd76a" stroke="none" /></>,
  },
  {
    title: "The goal", text: "Win your matches, move up to bigger clubs and lift the Golden Ball.",
    // the Golden Ball on its stand
    art: <><circle cx="30" cy="23" r="15" fill="#ffd24a" stroke="none" /><path d="M30 15l7.500 5.500-3 9h-9l-3-9z" fill="#7a4a0a" stroke="none" /><path d="M30 38v7M18 51h24M22 45h16" /></>,
  },
];

export default function HowToPlay({ onClose }: { onClose: () => void }) {
  return (
    <div className="hp-root" role="dialog" aria-modal aria-label="How to play" data-how-to-play>
      <div className="hp-page">
        <h2 className="mm-display hp-title">How to play</h2>
        <ol className="hp-list">
          {HOW_TO_PLAY.map((c, i) => (
            <li key={c.title} className="hp-card">
              <span className="mm-display hp-no" aria-hidden>{i + 1}</span>
              <span className="hp-words"><b>{c.title}</b><span>{c.text}</span></span>
              <svg viewBox="0 0 60 60" width="54" height="54" className="hp-art" aria-hidden {...S}>{c.art}</svg>
            </li>
          ))}
        </ol>
        <button type="button" className="mm-display hp-ok" onClick={onClose} autoFocus>Got it</button>
      </div>
    </div>
  );
}
