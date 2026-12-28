import Link from "next/link";
import type { ReactNode } from "react";
import { DISCORD_INVITE } from "@/lib/discord";
import { modeWord, queueLine, type LockProps } from "./words";
import { placesLine } from "@/lib/beta/launchMode";
import BetaQueue from "../BetaQueue";
import AdminPlayButton from "../AdminPlayButton";
import TileArt from "../TileArt";
import TeamGames from "../TeamGames";
import { MAIN_GAME, MORE_GAMES } from "../games";
import { STORE_LINKS } from "../storeLinks";
import { LOCK_LOOKS, type LockLook } from "./looks";

/** The slim top line: whose game it is, and the Discord. No site menu on purpose (one page, one job). */
export function TopLine() {
  return (
    <header className="lk-top">
      <Link href="/games" aria-label="Knowitball: all games" className="lk-logo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/knowitball-logo.png" width={119} height={40} alt="KNOWITBALL" />
      </Link>
      {DISCORD_INVITE && (
        <a href={DISCORD_INVITE} className="lk-discord" target="_blank" rel="noopener noreferrer" data-home-discord>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path fill="currentColor" d="M19.3 5.3A17 17 0 0 0 15 4l-.5 1a15.6 15.6 0 0 0-5 0L9 4a17 17 0 0 0-4.3 1.3C2 9.3 1.3 13.2 1.6 17a17 17 0 0 0 5.2 2.6l1.1-1.8c-.6-.2-1.2-.5-1.7-.8l.4-.3a12.2 12.2 0 0 0 10.800 0l.4.3c-.5.3-1.100.6-1.700.8l1.100 1.800a17 17 0 0 0 5.200-2.600c.4-4.400-.7-8.300-3.100-11.700ZM8.700 14.600c-1 0-1.900-.9-1.900-2.100s.8-2.100 1.900-2.100 1.900 1 1.900 2.100-.8 2.100-1.900 2.100Zm6.600 0c-1 0-1.900-.9-1.900-2.100s.8-2.100 1.900-2.100 1.900 1 1.900 2.100-.8 2.100-1.900 2.100Z" /></svg>
          Discord
        </a>
      )}
    </header>
  );
}

/** The game's name with the launch word over it: the same lettering on all four pages. */
export function Title({ mode, children }: { mode: LockProps["mode"]; children?: ReactNode }) {
  return (
    <div className="lk-title">
      <span className="lk-chip">{modeWord(mode)}</span>
      {children}
      <h1 id="lk-title">Road to the <em>Golden Ball</em></h1>
    </div>
  );
}

/** The sign-up (BetaQueue, as on today's page) with the number of places above it and one short line below. */
export function Join({ mode, waveSize, source, back, places = true, children }: LockProps & { places?: boolean; children?: ReactNode }) {
  return (
    <div className="lk-join" data-hero="beta">
      {children}
      {places && <p className="lk-places" data-places={waveSize}><b>{placesLine(mode, waveSize)}</b></p>}
      <div className="lk-queue"><BetaQueue source={source} back={back} line={queueLine(mode)} gameHref={MAIN_GAME.href} /></div>
      <AdminPlayButton href={MAIN_GAME.href} />
    </div>
  );
}

/** Below the first screen, the same facts on every look: how it works, the real game, the other games. */
export function Below({ mode, links, look, shots = true, test }: LockProps & { look: LockLook; shots?: boolean; test?: boolean }) {
  const stores = STORE_LINKS.filter((s) => links[s.id]);
  return (
    <main className="lk-below">
      <section className="lk-sec" aria-labelledby="lk-how">
        <h2 id="lk-how" className="lk-h2">How you get in</h2>
        <ol className="lk-steps">
          <li><b>Join the queue</b><span>Your place is kept on your account.</span></li>
          <li><b>Move up</b><span>Every friend who joins through your link moves you up 10 places.</span></li>
          <li><b>Get the email</b><span>{mode === "coming_soon" ? "We email you the moment your wave opens." : "We email you the moment you're in."}</span></li>
        </ol>
        <p className="lk-founding">The first 100 players get the <b>Founding Player</b> role on our Discord, for good.</p>
      </section>

      {shots && (
        <section className="lk-sec" aria-labelledby="lk-game">
          <h2 id="lk-game" className="lk-h2">What you&apos;ll be playing</h2>
          <p className="lk-sub">{MAIN_GAME.line}</p>
          <ul className="lk-shots">
            {SHOTS.map((s) => (
              <li key={s.src}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} width={s.w} height={s.h} alt={s.alt} loading="lazy" decoding="async" />
                <span>{s.line}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {stores.length > 0 && (
        <section className="lk-sec">
          <h2 className="lk-h2">Get the beta app</h2>
          <div className="lk-stores">
            {stores.map((s) => <a key={s.id} href={links[s.id]!} target="_blank" rel="noopener noreferrer" data-store={s.id}>{s.name}</a>)}
          </div>
        </section>
      )}

      <section className="lk-sec" aria-labelledby="lk-more">
        <h2 id="lk-more" className="lk-h2">Play these while you wait</h2>
        <ul className="lk-games">
          {MORE_GAMES.map((g) => (
            <li key={g.id}>
              <Link href={g.href} prefetch={false}><span className="lk-game-art"><TileArt id={g.id} /></span><b>{g.name}</b></Link>
            </li>
          ))}
        </ul>
        <TeamGames />
      </section>

      <footer className="lk-foot">
        <a href="mailto:knowitballcontact@gmail.com">knowitballcontact@gmail.com</a>
        <span><Link href="/legal">Privacy and Terms</Link><Link href="/credits">Credits</Link></span>
        {test && <nav className="lk-test" aria-label="Test page">
          Test page:
          {[...LOCK_LOOKS, { id: "0", name: "Today" }].map((l) => (
            <a key={l.id} href={`/beta/locked?look=${l.id}&mode=${mode}`} aria-current={l.id === look ? "page" : undefined}>{l.name}</a>
          ))}
          <a href={`/beta/locked?look=${look}&mode=${mode === "coming_soon" ? "closed_beta" : "coming_soon"}`}>Show {mode === "coming_soon" ? "closed beta" : "coming soon"} words</a>
        </nav>}
      </footer>
    </main>
  );
}

/** Real pictures from the game (docs: public/home/site). */
const SHOTS = [
  { src: "/home/site/game-match.webp", w: 378, h: 790, line: "Play your chances", alt: "A match in the game, seen from above" },
  { src: "/home/site/game-goal.webp", w: 378, h: 674, line: "Score. Celebrate.", alt: "A goal celebration in the game" },
  { src: "/home/site/game-home.webp", w: 390, h: 844, line: "Run your career", alt: "The game's home screen before the next match" },
];
