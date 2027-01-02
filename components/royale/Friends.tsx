/** PLAY A FRIEND: a five-letter code, two names, and the coach. What happens is in friendly.ts. */
import { useState } from "react";
import { cleanCode, CODE_LEN } from "@/lib/party/party";
import { Ob, Page, Pic, T } from "./bits";
import type { Game } from "./game";
export function Friends({ g }: { g: Game }) {
  const F = g.friendly, v = F?.view ?? null, [code, setCode] = useState(""), [copied, setCopied] = useState(false);
  if (!F) return <Page g={g} title="Friends"><div className="friends"><Pic n="stadium2r" c="big" /><T>Friends play on the Knowitball site</T></div></Page>;
  if (F.finder) return <Page g={g} title="Friends"><div className="friends"><Pic n="o-coach" c="big drive" /><T>Looking for somebody</T>{F.waited >= 12 && <T c="small gold">Nobody about yet. Send a friend a code</T>}<Ob pic="o-card" word="Stop" onClick={() => F.leave()} /></div></Page>;
  if (v && (v.phase === "full" || v.phase === "old" || v.phase === "closed")) return <Page g={g} title="Friends"><div className="friends"><T>{v.phase === "full" ? "That game is full" : "One of you needs to load the page again"}</T><Ob pic="o-card" word="Back" onClick={() => F.leave()} /></div></Page>;
  if (v) {
    const me = v.mates.find((m) => m.me), him = F.mate, go = F.party?.canStart, wait = v.phase === "playing";
    return <Page g={g} title="Friends" foot={<footer className="foot"><Ob pic="o-card" word="Leave" onClick={() => F.leave()} />{him && !wait && (v.host ? <Ob pic="o-coach" word="Start" tone="gold" c="go" off={!go} onClick={() => F.ready()} /> : <Ob pic="o-coach" word={me?.ready ? "Not yet" : "Ready"} tone="gold" c="go" onClick={() => F.ready()} />)}</footer>}><div className="friends">
      {!him && <><T c="gold small">{v.line === "on" ? "Give a friend this code" : "Getting a line"}</T><span className="code"><T>{v.code}</T></span><Ob pic="o-horn" c="line" word={copied ? "Link copied" : "Send the link"} onClick={() => { const url = F.link(); const done = () => { setCopied(true); setTimeout(() => setCopied(false), 1800); }; if (navigator.share) void navigator.share({ url }).catch(() => undefined); else void navigator.clipboard?.writeText(url).then(done).catch(() => undefined); }} /></>}
      <div className="sides">{[me, him].map((m, i) => <div key={i} data-off={!m || m.lost || undefined}><Pic n={`stadium${Math.max(1, Math.min(3, m?.look ?? 1))}${i ? "r" : ""}`} /><T>{m?.name ?? "Waiting"}</T><T c="small gold">{!m ? "Nobody yet" : m.lost ? "Lost the line" : m.host ? "Starts the game" : m.ready ? "Ready" : "Not ready"}</T></div>)}</div>
      {him && (wait ? <T c="gold">Coaches are on the way</T> : v.host ? <div className="where"><button data-on={F.where === "yours" || undefined} onClick={() => { F.where = "yours"; g.say(); }}><T c={F.where === "yours" ? "gold" : undefined}>Raid each other</T></button><button data-on={F.where === "same" || undefined} onClick={() => { F.where = "same"; g.say(); }}><T c={F.where === "same" ? "gold" : undefined}>Same ground</T></button></div> : null)}
      {him && <T c="small">Same squad for both. Most stars wins</T>}</div></Page>;
  }
  return <Page g={g} title="Friends"><div className="friends"><Ob pic="stadium2" c="host" word="New game" tone="gold" onClick={() => F.make()} /><form onSubmit={(e) => { e.preventDefault(); if (!F.join(code)) g.tell("Five letters, please"); }}><input value={code} onChange={(e) => setCode(cleanCode(e.target.value))} placeholder="CODE" maxLength={CODE_LEN + 4} autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-label="A friend's code" /><button className="join" disabled={code.length !== CODE_LEN}><T>Join</T></button></form><Ob pic="o-coach" c="line" word="Play anybody" onClick={() => F.find()} /></div></Page>;
}
