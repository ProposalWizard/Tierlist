"use client";

/**
 * THE MENU'S CREDITS (card E7, 28 Dec 2026): the three names first, one short line each for the free work in the game,
 * then the full list one tap away. Both read lib/star/dataCredits.ts (the list Settings and /credits show).
 */
import { useState } from "react";
import { SHORT_CREDITS } from "@/lib/star/dataCredits";
import DataCredits from "@/components/star/DataCredits";
import "./menuCredits.css";

export default function MenuCredits() {
  const [all, setAll] = useState(false);
  if (all) {
    return (
      <div className="mc-all" data-menu-credits="all">
        <button type="button" className="mc-btn" onClick={() => setAll(false)}>‹ Back to the short list</button>
        <DataCredits />
      </div>
    );
  }
  return (
    <div className="mc-root" data-menu-credits="short">
      <div className="mm-caps">Knowitball</div>
      <div className="mm-display mm-credits-title">Road to the <span>Golden Ball</span></div>
      <dl>
        <div><dt>Made by</dt><dd>Harry, Mikey and Leo</dd></div>
        {SHORT_CREDITS.map((c) => <div key={c.label}><dt>{c.label}</dt><dd>{c.words}</dd></div>)}
      </dl>
      <button type="button" className="mc-btn" onClick={() => setAll(true)}>See every credit ›</button>
      <p>knowitball.co.uk</p>
    </div>
  );
}
