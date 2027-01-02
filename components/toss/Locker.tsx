"use client";
/**
 * THE LOCKER and THE DAILY GIFT: two plain pages over the picture.
 * Neither is ever put in front of anybody: the gift is a word on the title, the locker a picture on the map, and on the
 * first day there is no sign of either (lib/toss/gifts.ts giftsOn).
 */
import { useState } from "react";
import { type Gift, gift, LOOKS, lookAt } from "../../lib/toss/gifts";
import { type Secret, SECRETS } from "../../lib/toss/secrets";
import { WORLDS } from "../../lib/toss/worlds";
import { asset } from "./asset";
import type { Snap, Toss } from "./game";
import { Chest, Star, Back, Line, Magnet, Tick } from "./icons";
import { due, gifts, nearly, leftFor, secretOpen } from "./save";
import { shell } from "./shell";
import { ART } from "./worlds";

const ball = (id: string) => asset(`/mind-the-window/balls/${id}.webp`), prize = (id: string) => asset(`/mind-the-window/prizes/${id}.webp`);
const HELP = { line: { name: "Long line", say: "Shows the whole kick, for one level", Icon: Line }, magnet: { name: "Magnet", say: "Pulls one kick in. First star only", Icon: Magnet } } as const;
type HelpId = keyof typeof HELP;

/** What is in a gift: a ball on top of everything, then the helps. */
function Inside({ g, big }: { g: Gift; big?: boolean }) {
  const size = big ? 54 : g.ball ? 24 : 38;
  return <span className="mw-in">{g.ball && <img src={ball(g.ball)} alt={LOOKS[lookAt(g.ball)].name} draggable={false} />}{(["line", "magnet"] as HelpId[]).some((k) => g[k]) && <span>{(["line", "magnet"] as HelpId[]).map((k) => { const { Icon, name } = HELP[k]; return g[k] ? <i key={k} aria-label={`${g[k]} ${name}`}><Icon size={size} />{g[k]}</i> : null; })}</span>}</span>;
}

/** Seven days, each better than the last. Yours is the gold one. */
export function GiftPage({ game, s, click }: { game: Toss; s: Snap; click: (f: () => void) => object }) {
  const got = s.gift, ready = due(s.save), n = s.save.taken - (ready ? 0 : 1), week = Math.max(0, Math.floor(n / 7)) * 7, now = n - week;
  if (got) return <div className="mw-page mw-got">
    <div><h2>{got.ball ? LOOKS[lookAt(got.ball)].name : "Yours"}</h2><Inside g={got} big />{!got.ball && <ul>{(["line", "magnet"] as HelpId[]).map((k) => got[k] ? <li key={k}><b>{HELP[k].name}</b>{HELP[k].say}</li> : null)}</ul>}</div>
    <footer>{got.ball && <button className="mw-go" {...click(() => { game.wear(got.ball!); game.shut(); })}>Play with it</button>}<button className={got.ball ? "mw-text" : "mw-go"} {...click(() => game.shut())}>{got.ball ? "Keep it for later" : "Done"}</button></footer>
  </div>;
  return <div className="mw-page mw-gift">
    <header className="mw-top"><button className="mw-name" aria-label="Back" {...click(() => game.shut())}><Back /><b>Daily gift</b></button></header>
    <ol>{Array.from({ length: 7 }, (_, d) => { const g = gift(week + d), had = d < now || (d === now && !ready); return <li key={d} data-had={had || undefined} data-now={(d === now && ready) || undefined}><b>Day {d + 1}</b><Inside g={g} />{had && <Tick size={d === 6 ? 54 : 38} />}</li>; })}</ol>
    <footer>{ready ? <button className="mw-go" {...click(() => game.claim())}>Take it</button> : <p>Next one tomorrow</p>}</footer>
  </div>;
}

/** Your balls, what you have found, and how near the secret world is. */
export function LockerPage({ game, s, links, click }: { game: Toss; s: Snap; /** where the other games live; none inside the app */ links?: string; click: (f: () => void) => object }) {
  const { save } = s, [see, setSee] = useState<Secret | null>(null), moon = WORLDS.findIndex((w) => w.secret), M = moon >= 0 && WORLDS[moon].levels.length && ART[WORLDS[moon].id] ? WORLDS[moon] : null, k = nearly(save), n = save.found.length, open = secretOpen(save), left = leftFor(save);
  if (see) return <div className="mw-page mw-got">
    <div><h2>{see.name}</h2><span className="mw-in"><img src={prize(see.id)} alt="" draggable={false} /></span>{see.game !== "Mind the Window" && <p>From {see.game}</p>}</div>
    <footer>{links !== undefined && see.href && <a className="mw-go" href={links + see.href} {...(links ? { target: "_blank", rel: "noopener" } : {})}>Play {see.game.replace("Knowitball ", "").replace("Road to the ", "")}</a>}<button className="mw-text" {...click(() => setSee(null))}><Back />Locker</button></footer>
  </div>;
  return <div className="mw-page mw-locker">
    <header className="mw-top"><button className="mw-name" aria-label="Back" {...click(() => game.shut())}><Back /><b>Locker</b></button>{gifts(save) && <button className="mw-word" data-due={due(save) || undefined} {...click(() => game.page("gift"))}>Daily gift</button>}</header>
    <section><h3>Ball<em>{LOOKS[lookAt(save.ball)].name}</em></h3><div className="mw-balls">{LOOKS.map((l) => { const own = save.balls.includes(l.id); return <button key={l.id} disabled={!own} aria-label={own ? l.name : "Not yours yet"} aria-pressed={save.ball === l.id} {...click(() => game.wear(l.id))}><img src={ball(l.id)} alt="" draggable={false} /></button>; })}</div></section>
    <section><h3>Found<em>{n}/{SECRETS.length}</em></h3><div className="mw-shelf">{SECRETS.map((x) => { const own = save.found.includes(x.id); return <button key={x.id} disabled={!own} aria-label={own ? x.name : `Hidden in ${WORLDS.find((w) => w.id === x.world)!.name}`} {...click(() => setSee(x))}><img src={prize(x.id)} alt="" draggable={false} /><span>{own ? x.game.replace("Knowitball ", "").replace("Road to the ", "") : WORLDS.find((w) => w.id === x.world)!.name.replace(/^The /, "")}</span></button>; })}</div></section>
    <section className="mw-helps">{(["line", "magnet"] as HelpId[]).map((h) => { const { Icon, name, say } = HELP[h]; return <div key={h}><Icon size={34} /><p><b>{name}</b>{say}</p><strong>{save[h]}</strong></div>; })}</section>
    {M && <section className="mw-moon" {...(open ? click(() => game.map(M.id)) : {})}><i style={open ? { backgroundImage: `url(${asset(`/mind-the-window/${M.id}/map.webp`)})` } : undefined} /><p>{open ? <b>{M.name}</b> : <b className="mw-wants">{left.stars}<Star size={22} on />{left.hidden}<Chest size={24} /> left</b>}<u role="progressbar" aria-label="How near it is" aria-valuenow={Math.round(k * 100)}><s style={{ width: `${Math.max(1.5, k * 100)}%` }} /></u></p></section>}
    {shell() && <a className="mw-text mw-privacy" href={shell()!.privacy} target="_blank" rel="noopener">Privacy</a>}
  </div>;
}
