"use client";
import Link from "next/link";
import { useIsTester } from "@/lib/useIsAdmin";
import { TEAM_GAMES } from "./games";

/**
 * The games only the team and testers can open, as one more row of tiles
 * (Harry, 25 Dec 2026: "put the 3 new games on the site"). Nobody else sees
 * the row; the lock itself is each page's DevGate. To open a game to everyone:
 * take the gate off its page and move its line to ALL_MORE_GAMES (games.ts).
 */
export default function TeamGames() {
  if (!useIsTester()) return null;
  return (
    <section className="kh-team" aria-labelledby="kh-team-title" data-team-games>
      <h2 id="kh-team-title" className="kh-team-h">Team only</h2>
      <ul className="kh-grid">
        {TEAM_GAMES.map((g) => (
          <li key={g.href} className="kh-cell">
            <Link href={g.href} className="kh-tile" prefetch={false}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="kh-tile-art"><img src={g.art} width={600} height={600} alt="" loading="lazy" decoding="async" /></span>
              <span className="kh-tile-text"><span className="kh-tile-name">{g.name}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
