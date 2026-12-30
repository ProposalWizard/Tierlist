"use client";
/** THE ONE THING FOR SALE (app only): every world after the first two, once, for good. No pop-ups: you get here by tapping a closed world or by finishing the free ones. */
import { useEffect, useState } from "react";
import { WORLDS } from "../../lib/toss/worlds";
import { asset } from "./asset";
import type { Toss } from "./game";
import { Back } from "./icons";
import { type Bought, FREE, shell } from "./shell";
import { ART } from "./worlds";

export function UnlockPage({ game, click }: { game: Toss; click: (f: () => void) => object }) {
  const app = shell(), [, again] = useState(0), [is, setIs] = useState<Bought | "busy" | "">("");
  useEffect(() => app?.shop.on(() => again((n) => n + 1)), [app]);
  if (!app) return null;
  const more = WORLDS.filter((w, i) => i >= FREE && !w.secret && w.levels.length && ART[w.id]), n = more.reduce((t, w) => t + w.levels.length, 0), owned = app.shop.owned(), price = app.shop.price(), busy = is === "busy";
  const go = (f: () => Promise<Bought>) => { if (busy) return; setIs("busy"); f().then(setIs, () => setIs("failed")); };
  return <div className="mw-page mw-unlock">
    <header className="mw-top"><button className="mw-name" aria-label="Back" {...click(() => game.shut())}><Back /></button></header>
    <div className="mw-worlds">{more.map((w) => <figure key={w.id} style={{ backgroundImage: `url(${asset(`/mind-the-window/${w.id}/map.webp`)})` }}><figcaption>{w.name}</figcaption></figure>)}</div>
    <h2>{owned ? "All yours" : "Keep going"}</h2>
    <p>{owned ? "Every world is paid for." : `${n} more levels. Pay once. No adverts.`}</p>
    <footer>{owned ? <button className="mw-go" {...click(() => game.map(more[0].id))}>Play</button> : <button className="mw-go" disabled={busy} {...click(() => go(app.shop.buy))}>{busy ? "One moment" : price ? `Unlock ${price}` : "Unlock"}</button>}
      <small role="status">{is === "failed" ? "The store didn't answer. Try again." : is === "waiting" ? "Waiting for somebody to say yes." : is === "no" ? "No payment taken." : is === "none" ? "No purchase found on this account." : ""}</small>
      <div>{!owned && <button className="mw-text" {...click(() => go(app.shop.restore))}>Restore purchase</button>}<a className="mw-text" href={app.privacy} target="_blank" rel="noopener">Privacy</a></div></footer>
  </div>;
}
