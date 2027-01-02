/** What the regulars say across the board, and the few things you can say to somebody online (a fixed list: nobody can type). */
export type Cue = "hi" | "score" | "concede" | "take" | "win" | "lose";
export const TALK: Record<Cue, string>[] = [
  { hi: "Go easy on me!", score: "I did it! Did you see?", concede: "Aw. That was good.", take: "Got one!", win: "I won? I won!", lose: "Show me how you did that." },
  { hi: "Sit down, love.", score: "Ooh, lovely.", concede: "Well, I never.", take: "I'll have him.", win: "Time for a biscuit.", lose: "My tea's gone cold." },
  { hi: "Quick one. I'm on my round.", score: "Delivered!", concede: "Return to sender.", take: "Signed for.", win: "Must dash.", lose: "I'm late now." },
  { hi: "You're going down.", score: "HAVE THAT!", concede: "Lucky.", take: "Mine.", win: "Told you.", lose: "Best of three." },
  { hi: "Surprise me.", score: "Did you see it coming?", concede: "Beautiful.", take: "Thank you.", win: "You were close.", lose: "I want that one back." },
  { hi: "We're ready. So are we.", score: "That was me. No, me!", concede: "Your fault! Yours!", take: "Ours now.", win: "We win! Both of us.", lose: "He chose that move." },
  { hi: "Page one.", score: "As I wrote.", concede: "A footnote. No more.", take: "Elementary.", win: "Read my book.", lose: "I shall need a new chapter." },
  { hi: "Nobody beats me here.", score: "Seen it all before.", concede: "Hm. First one in years.", take: "Patience.", win: "Come back tomorrow.", lose: "Well played. At last." },
];
export const SAY = ["Hello!", "Good move", "Ouch!", "Well played", "Close one", "Play again?"] as const;
