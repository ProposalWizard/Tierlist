"use client";

/**
 * THE MUSIC BUTTON on the main menu, top right (card B6). The game has eleven tracks of its own and they stay off
 * until the player turns them on (Mikey, 21 Oct 2026), so most never knew. One tap is Settings' own "Game music"
 * switch (lib/star/gameMusic.ts): the two always agree.
 */
import { setGameMusicOn, useGameMusicOn } from "@/lib/star/gameMusic";
import { resumeAudio } from "@/lib/star/audioOut";
import "./musicButton.css";

export default function MusicButton() {
  const on = useGameMusicOn();
  return (
    <button
      type="button"
      className="mm-tile mm-music mm-rise"
      aria-pressed={on}
      aria-label={on ? "Game music is on. Turn it off" : "Game music is off. Turn it on"}
      data-mm-music={on ? "on" : "off"}
      onClick={() => { resumeAudio(); setGameMusicOn(!on); }}
    >
      <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M9 18V6l11-2.2V16" /><circle cx="6.4" cy="18" r="2.6" /><circle cx="17.4" cy="16" r="2.6" />
        {!on && <path d="M3.5 3.5l17 17" />}
      </svg>
      <span>{on ? "On" : "Off"}</span>
    </button>
  );
}
