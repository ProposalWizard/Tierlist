import { useEffect, useState } from "react";
import type { CareerState } from "@/lib/star/types";

export const DISCORD = "https://discord.gg/4kvXDZRBnh";
let openAsk: ((q: { text: string; yes: string; go: () => void }) => void) | null = null;
export const ask = (text: string, yes: string, go: () => void) => openAsk?.({ text, yes, go });

const Join = ({ children }: { children: React.ReactNode }) => (
  <a href={DISCORD} target="_blank" rel="noopener" className="block w-full py-3 rounded-xl bg-emerald-500 text-gray-950 font-black text-center">{children}</a>
);

export function Frame({ children }: { children: React.ReactNode }) {
  const [help, setHelp] = useState(false);
  const [q, setQ] = useState<{ text: string; yes: string; go: () => void } | null>(null);
  useEffect(() => {
    openAsk = setQ;
    const on = () => setHelp(true);
    window.addEventListener("v1-help", on);
    return () => window.removeEventListener("v1-help", on);
  }, []);
  return (
    <>
      <div className="h-11 bg-gray-950 text-white flex items-center justify-between px-3 max-w-md mx-auto">
        <span className="font-black text-sm">Road to the Golden Ball <span className="text-amber-300">Version 1</span></span>
        <button id="broken" onClick={() => setHelp(true)} className="h-9 px-3 rounded-lg bg-gray-800 text-xs font-black">What's broken?</button>
      </div>
      {children}
      {(help || q) && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => { setHelp(false); setQ(null); }}>
          <div className="w-full max-w-sm bg-gray-900 border border-gray-700 rounded-2xl p-5 text-white space-y-3" onClick={(e) => e.stopPropagation()}>
            {q ? (
              <>
                <p className="font-black text-lg">{q.text}</p>
                <button onClick={() => { q.go(); setQ(null); }} className="w-full py-3 rounded-xl bg-red-600 font-black">{q.yes}</button>
                <button onClick={() => setQ(null)} className="w-full py-3 rounded-xl bg-gray-700 font-black">Keep playing</button>
              </>
            ) : (
              <>
                <p className="font-black text-lg">How to play</p>
                <p className="text-sm text-gray-300">Put your finger on the ball, pull back and let go. Then tap where you want to hit it. Press Play for your next match.</p>
                <p className="font-black text-lg">Found something broken?</p>
                <p className="text-sm text-gray-300">Good. Tell us in the Discord. The best ones go in the next video.</p>
                <Join>Tell us in the Discord</Join>
                <button onClick={() => setHelp(false)} className="w-full py-3 rounded-xl bg-gray-700 font-black">Back to the game</button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export function EndCard({ career, onAgain }: { career: CareerState; onAgain: () => void }) {
  const t = [...career.league].sort((a, b) => b.points - a.points || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst));
  const pos = t.findIndex((x) => x.name === career.player.club) + 1;
  return (
    <div className="min-h-[calc(100dvh-44px)] bg-emerald-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4 text-center">
        <h1 className="text-3xl font-black">That's all of version 1</h1>
        <p className="text-lg">{career.player.lastName}: {career.seasonStats.goals} goals, {career.seasonStats.assists} assists. {career.player.club} finished {pos}{["th", "st", "nd", "rd"][pos % 100 > 10 && pos % 100 < 14 ? 0 : pos % 10] ?? "th"}.</p>
        <p className="text-emerald-200">And the other team never had the ball.</p>
        <Join>Join the Discord for version 2</Join>
        <button onClick={onAgain} className="w-full py-3 rounded-xl bg-gray-800 font-black">Play again</button>
      </div>
    </div>
  );
}
