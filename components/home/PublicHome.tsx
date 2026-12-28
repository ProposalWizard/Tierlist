import Link from "next/link";
import ObjectivesToast from "@/components/ObjectivesToast";
import { MAIN_GAME, MORE_GAMES, type HomeLook } from "./games";
import { STORE_LINKS } from "./storeLinks";
import TileArt from "./TileArt";
import TeamGames from "./TeamGames";
import LoadingIntro from "./LoadingIntro";
import InstallButton from "./InstallButton";
import BetaSignup from "./BetaSignup";
import AdminPlayButton from "./AdminPlayButton";
import BetaQueue from "./BetaQueue";
import { DEFAULT_NEXT_WAVE, NO_APP_LINKS, heroButton, modeLocksGame, placesLine, storeWords, type AppLinks, type LaunchMode } from "@/lib/beta/launchMode";
import { DISCORD_INVITE } from "@/lib/discord";
import { guestAccountsOn } from "@/lib/guest/config";
import "./home.css";

/**
 * THE PUBLIC HOME (Harry, 12 Nov 2026, from his recording).
 *
 * "Road to the Golden Ball is like the main thing on the site. Play now." /
 * "A Friv style … then we have our games kind of laid out." / "Try the beta,
 * sign up … buy it on Steam or download it on the App Store."
 *
 * One page, one order, three looks (paint and layout in home.css):
 *   a  Stadium night   dark, the game's stadium, a gold PLAY NOW
 *   b  Friv Classic    bright, chunky picture tiles, the game is the giant tile
 *   c  Clean arcade    light, big type, the game shown on a phone
 * Order: loading picture, the game, Get the game, Join the beta, More games,
 * contact. Nothing here is invented: no player counts, no reviews, no prices,
 * no store links until a real address is set on Admin → Launch (the `links`
 * prop; storeLinks.ts only names the two stores).
 *
 * This is also THE LOCK SCREEN (Harry, 5 Dec 2026: "it should basically just
 * be the current page, but instead of play now it says coming soon, closed
 * beta or open beta play now"): app/beta/locked renders it in the locked mode.
 *
 * To make this the real home: app/page.tsx returns <PublicHome look="…" />
 * and exports HOME_METADATA (meta.ts).
 */
export default function PublicHome({ look, v, mode = "live", links = NO_APP_LINKS, waveSize = DEFAULT_NEXT_WAVE }: { look: HomeLook; v?: "1" | "2" | "3"; mode?: LaunchMode; links?: AppLinks; waveSize?: number }) {
  // The launch switch (lib/beta/launchMode.ts, Harry 28 Nov 2026): in Coming
  // soon and Closed beta the big button goes to /beta, and the beta box shows
  // on phones too (home.css, .kh-beta-on). Live and Open beta: as before.
  const hero = heroButton(mode, MAIN_GAME.href, guestAccountsOn());
  const locks = modeLocksGame(mode);
  // Open beta (Harry, 5 Dec 2026): the beta box is "very clear on the homepage
  // straight away", on phones too. An app link shows Get the game on phones.
  // Coming soon / Closed beta (Harry, 5 Dec 2026: "this needs to go into the
  // first screen so they instantly can sign up, and make it clear how many
  // spaces are in this batch"): the sign-up IS the hero, so no beta box below.
  // Live: the beta is over, so no beta box at all.
  const betaOn = mode === "open_beta";
  const appsOn = !!(links.appStore || links.steam);
  return (
    <div className={`kh kh-${look === "d" ? "c kh-d" : look}${look === "b" && v ? ` kh-bv-${v}` : ""}${look === "d" ? ` kh-dv-${v === "2" ? "2" : "1"}` : ""}${betaOn ? " kh-beta-on" : ""}${appsOn ? " kh-apps-on" : ""}`} data-home-look={look} data-launch-mode={mode}>
      <LoadingIntro />
      <ObjectivesToast />

      {look === "d" && <HomeTabs active="home" />}

      {/* Work-in-progress tape (Harry, 5 Dec 2026: "police caution wrapped over the site when it's in closed beta"). */}
      {locks && <CautionTape words={mode === "coming_soon" ? "Coming soon" : "Closed beta"} />}

      <main className="kh-main">
        {/* 1. The game */}
        <section className="kh-hero" aria-labelledby="kh-hero-title">
          <div className="kh-hero-in">
            <div className="kh-hero-copy">
              <p className="kh-kicker">{hero.tag && <span className="kh-beta-tag">{hero.tag}</span>}<span>{hero.line}</span></p>
              <h1 id="kh-hero-title" className="kh-title">Road to the <span className="kh-gold">Golden Ball</span></h1>
              <p className="kh-line">{MAIN_GAME.line}</p>
              {locks ? (
                <div className="kh-hero-join" data-hero="beta">
                  <p className="kh-places" data-places={waveSize}><b>{placesLine(mode, waveSize)}</b><span>{mode === "coming_soon" ? "The first in the queue play first." : "Players get in by wave, in queue order."}</span></p>
                  <BetaQueue source="home" gameHref={MAIN_GAME.href} />
                </div>
              ) : (
                <Link href={hero.href} className="kh-play" prefetch={false} data-hero={hero.kind} data-long={hero.label.length > 12 ? "" : undefined}>
                  {hero.kind === "play" && <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg>}
                  {hero.label}
                </Link>
              )}
              {hero.kind !== "play" && <AdminPlayButton href={MAIN_GAME.href} />}
            </div>
            {locks ? (
              <div className="kh-media-wrap">
                <HeroMedia look={look === "d" ? "c" : look} />
                <CautionTape words="Work in progress" cross />
              </div>
            ) : (
              <HeroMedia look={look === "d" ? "c" : look} />
            )}
          </div>
        </section>

        <div className="kh-band">
          {/* 2. Get the game */}
          <section className="kh-get" aria-labelledby="kh-get-title">
            <h2 id="kh-get-title" className="kh-h2">Get the game</h2>
            <div className="kh-get-row">
              <InstallButton />
              {STORE_LINKS.map((s) => {
                const href = links[s.id] ?? s.href;
                return href ? (
                  <a key={s.id} href={href} className="kh-get-item kh-get-btn" target="_blank" rel="noopener noreferrer" data-store={s.id}>
                    <StoreIcon id={s.id} /><span><b>{s.name}</b><small>{storeWords(mode, true)}</small></span>
                  </a>
                ) : (
                  <div key={s.id} className="kh-get-item kh-get-soon" data-store={s.id}>
                    <StoreIcon id={s.id} /><span><b>{s.name}</b><small>{storeWords(mode, false)}</small></span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. Join the open beta (only in Open beta: Coming soon / Closed beta sign up in the hero; Live has no beta) */}
          {betaOn && (
            <section className="kh-beta" aria-labelledby="kh-beta-title">
              <h2 id="kh-beta-title" className="kh-h2">Join the open beta</h2>
              <p className="kh-sub">It&apos;s open to everyone and free. {guestAccountsOn() ? <>No sign-up: one tap and you&apos;re playing.</> : <>Sign in with Google and you&apos;re playing.</>}</p>
              <p style={{ margin: "0 0 12px" }}><Link href={MAIN_GAME.href} className="kh-beta-btn" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} prefetch={false} data-open-beta>{guestAccountsOn() ? "Play now" : "Sign in and play"} →</Link></p>
              <p className="kh-sub">Or leave your email for news:</p>
              <BetaSignup />
            </section>
          )}
        </div>

        {/* 4. More games */}
        <section className="kh-more" aria-labelledby="kh-more-title">
          <h2 id="kh-more-title" className="kh-h2">More games</h2>
          <ul className="kh-grid">
            {look === "d" && (
              <li className="kh-cell kh-cell-main">
                <Link href={MAIN_GAME.href} className="kh-tile" prefetch={false}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className="kh-tile-art"><img src="/home/site/rtgb-icon.webp" width={600} height={600} alt="" loading="lazy" decoding="async" /></span>
                  <span className="kh-tile-text">
                    <span className="kh-tile-name">Golden Ball</span>
                    <span className="kh-tile-line">Your football career</span>
                  </span>
                </Link>
              </li>
            )}
            {MORE_GAMES.map((g) => (
              <li key={g.id} className="kh-cell">
                <Link href={g.href} className="kh-tile" prefetch={false}>
                  <span className="kh-tile-art"><TileArt id={g.id} /></span>
                  <span className="kh-tile-text">
                    <span className="kh-tile-name">{g.name}</span>
                    <span className="kh-tile-line">{g.line}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <TeamGames />
        </section>

        {/* 5. Contact */}
        <footer className="kh-foot">
          <span>Questions or ideas? <a href="mailto:knowitballcontact@gmail.com">knowitballcontact@gmail.com</a></span>
          <span className="kh-foot-links"><Link href="/legal">Privacy and Terms</Link><Link href="/credits">Credits</Link></span>
        </footer>
      </main>
    </div>
  );
}

/** A strip of yellow and black caution tape with repeated words. `cross` = the slanted one over the phone picture. Decoration only. */
function CautionTape({ words, cross = false }: { words: string; cross?: boolean }) {
  return (
    <div className={`kh-tape${cross ? " kh-tape-cross" : ""}`} aria-hidden data-tape>
      <span>{Array.from({ length: 12 }, () => words).join("  ·  ")}</span>
    </div>
  );
}

/** Home | All games. The second tab is the games and nothing else. */
export function HomeTabs({ active }: { active: "home" | "games" }) {
  return (
    <nav className="kh-tabs" aria-label="Home sections">
      <Link href="/" className={`kh-tab${active === "home" ? " kh-tab-on" : ""}`} aria-current={active === "home" ? "page" : undefined}>Home</Link>
      <Link href="/games" className={`kh-tab${active === "games" ? " kh-tab-on" : ""}`} aria-current={active === "games" ? "page" : undefined}>All games</Link>
      {/* Harry, 5 Dec 2026: "the discord should be higher up, like where home / all games are: a very obvious button". */}
      {DISCORD_INVITE && (
        <a href={DISCORD_INVITE} className="kh-tab kh-tab-discord" target="_blank" rel="noopener noreferrer" data-home-discord>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path fill="currentColor" d="M19.3 5.3A17 17 0 0 0 15 4l-.5 1a15.6 15.6 0 0 0-5 0L9 4a17 17 0 0 0-4.3 1.3C2 9.3 1.3 13.2 1.6 17a17 17 0 0 0 5.2 2.6l1.100-1.800c-.6-.2-1.200-.5-1.700-.8l.4-.3a12.200 12.200 0 0 0 10.800 0l.4.3c-.5.3-1.100.6-1.700.8l1.100 1.800a17 17 0 0 0 5.200-2.600c.4-4.400-.7-8.300-3.100-11.700ZM8.700 14.600c-1 0-1.900-.9-1.900-2.100s.8-2.100 1.900-2.100 1.900 1 1.900 2.100-.8 2.100-1.900 2.100Zm6.600 0c-1 0-1.900-.9-1.900-2.100s.8-2.100 1.900-2.100 1.900 1 1.900 2.100-.8 2.100-1.900 2.100Z" /></svg>
          Discord
        </a>
      )}
    </nav>
  );
}

/** The All games tab (/games): every game as a tile, names only. */
export function AllGames({ paused = false }: { paused?: boolean } = {}) {
  return (
    <div className="kh kh-c kh-d kh-dv-2 kh-all" data-home-look="d">
      {!paused && <HomeTabs active="games" />}
      <main className="kh-main">
        {paused ? (
          /* The Rankings pause (lib/rankingsPaused.ts, app/paused). */
          <section data-rankings-paused style={{ textAlign: "center", padding: "28px 16px 20px" }}>
            <h1 style={{ margin: "0 0 8px", fontSize: 24, lineHeight: 1.15, fontWeight: 900, letterSpacing: "-.02em" }}>Rankings isn&apos;t running right now</h1>
            <p className="kh-sub" style={{ marginBottom: 18 }}>It&apos;s switched off for a while. Try one of our other games below.</p>
            <Link href="/" className="kh-tab kh-tab-on" style={{ display: "inline-block", padding: "12px 28px", fontWeight: 800 }}>
              Back to home
            </Link>
          </section>
        ) : (
          <h1 className="kh-sr">All games</h1>
        )}
        <ul className="kh-grid">
          <li className="kh-cell kh-cell-main">
            <Link href={MAIN_GAME.href} className="kh-tile" prefetch={false}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="kh-tile-art"><img src="/home/site/rtgb-icon.webp" width={600} height={600} alt="" decoding="async" /></span>
              <span className="kh-tile-text"><span className="kh-tile-name">Golden Ball</span></span>
            </Link>
          </li>
          {MORE_GAMES.map((g) => (
            <li key={g.id} className="kh-cell">
              <Link href={g.href} className="kh-tile" prefetch={false}>
                <span className="kh-tile-art"><TileArt id={g.id} /></span>
                <span className="kh-tile-text"><span className="kh-tile-name">{g.name}</span></span>
              </Link>
            </li>
          ))}
        </ul>
        {!paused && <TeamGames />}
      </main>
    </div>
  );
}

/** The real pictures from the game. Each look frames them its own way. */
function HeroMedia({ look }: { look: HomeLook }) {
  if (look === "c") {
    return (
      <div className="kh-hero-media kh-devices" aria-hidden={false}>
        <div className="kh-card-back">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/home/site/game-match.webp" width={378} height={790} alt="A match in the game, seen from above" decoding="async" />
        </div>
        <div className="kh-phone">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/home/site/game-home.webp" width={390} height={844} alt="The game's home screen: your player in the stadium before the next match" decoding="async" fetchPriority="high" />
        </div>
      </div>
    );
  }
  return (
    <div className="kh-hero-media kh-shot">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/home/site/hero-player.webp" width={750} height={709} alt="Your player in the stadium, a picture from the game" decoding="async" fetchPriority="high" />
      {look === "a" && (
        <div className="kh-shot-side">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/home/site/game-goal.webp" width={378} height={674} alt="A goal celebration in the game" decoding="async" />
        </div>
      )}
    </div>
  );
}

function StoreIcon({ id }: { id: "appStore" | "steam" }) {
  if (id === "appStore") {
    return (
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <path d="M9 16l4.5-8M15 16l-2.2-3.9M7.5 16h9" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2.5" y="5" width="19" height="13" rx="2.5" />
      <path d="M9 21h6M12 18v3M7 11.5h4M9 9.5v4" /><circle cx="16" cy="11.5" r="1.2" fill="currentColor" />
    </svg>
  );
}
