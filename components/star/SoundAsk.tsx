"use client";
/** "Play with sound?", once, before you make your first player (X34, lib/star/soundAsk.ts). */
import { useEffect, useState } from "react";
import { resumeAudio } from "@/lib/star/audioOut";
import { musicInGame, setGameMusicOn } from "@/lib/star/gameMusic";
import { setSfxOn } from "@/lib/star/sfx";
import { soundAskHere } from "@/lib/star/soundAsk";
import { GoldButton } from "./careers/SaveMessage";
import { pitchFont } from "./ui/pitchFont";

export default function SoundAsk({ careers }: { careers: number }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => { setAsk(soundAskHere(careers)); }, [careers]);
  if (!ask) return null;
  const pick = (on: boolean) => {
    if (on) resumeAudio();
    setSfxOn(on); if (musicInGame()) setGameMusicOn(on); setAsk(false);
  };
  return (
    <div className={`yc-over ${pitchFont.variable}`} role="alertdialog" aria-modal="true" aria-label="Play with sound?" data-sound-ask>
      <div className="yc-msg">
        <span className="yc-msg-icon">
          <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 9.500v5h3.500l5 4v-13l-5 4zM16 9a4.200 4.200 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" />
          </svg>
        </span>
        <h2 className="mm-display">Play with sound?</h2>
        <p>{musicInGame() ? "The crowd, the ball and the music." : "The crowd and the ball."} Change it any time in Settings.</p>
        <GoldButton id="sound-on" onClick={() => pick(true)}>Sound on</GoldButton>
        <button type="button" className="kst-quiet" data-yc-do="sound-off" onClick={() => pick(false)}>Play quietly</button>
      </div>
    </div>
  );
}
