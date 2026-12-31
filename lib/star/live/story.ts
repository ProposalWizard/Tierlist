/**
 * PRO CAREER: THE STORY (26 Dec 2026, Mikey: "more of an actual game with almost like a story ... rather
 * than just like inputting details"). Who is in your life, what they say, and what your answers change.
 * All words and sums: the pictures are stage.ts, the screens are Talk.tsx and Career.tsx.
 *
 * Every scene follows from something that really happened in the season. Nothing is random, nothing is
 * for sale, and an answer only ever moves three things you can see: the manager, the team and the fans.
 */
import { clamp, type Skills } from "./base";
import { NEMESIS } from "./career";
import { nextUp, average, BENCH, CAL, placeOf, ROUNDS, TEAMS, tierOf, nationOf, type Career, type Fixture, type Played } from "./season";
import type { Actor, Face, Place } from "./stage";

// ─────────── the people ───────────
export type Who = "dez" | "vance" | "nan" | "jojo" | "boss" | "cap" | "tess" | "you" | "note";
const BOSSES = ["Gus Halloran", "Ivor Brisco", "Sal Marchetti", "Ken Oduya", "Per Lindqvist", "Hugo Castellan", "Stan Tennant", "Walt Brandvold"], CAPS = ["Rory Flint", "Ade Bankole", "Cal Whitby", "Jonah Pike", "Tomas Reyl", "Milo Hartnell"];
const pick = <T,>(l: T[], id: string, salt = 0) => { let h = 2166136261 + salt; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return l[h % l.length]; };
export const bossOf = (club: string) => pick(BOSSES, club, 3), capOf = (club: string) => pick(CAPS, club, 11);
/** Who plays them in the 3D: always the same face for the same person. */
export function actorOf(who: Who | null, club: string): Actor | null {
  switch (who) {
    case "dez": return { id: "scout", role: "agent" }; case "vance": return { id: "vance", role: "rival" }; case "nan": return { id: "nan", role: "family", her: { role: "nan", age: 74 } }; case "jojo": return { id: "mate", role: "fan" };
    case "boss": return { id: `boss-${club}`, role: "manager" }; case "cap": return { id: `cap-${club}`, role: "captain" }; case "tess": return { id: "tess", role: "journalist", her: { role: "reporter", age: 32 } }; default: return null;
  }
}
export const nameOf = (who: Who, c: { name: string; club: string }) => ({ dez: "Dez Marlow", vance: NEMESIS, nan: "Nan", jojo: "Jojo", boss: bossOf(c.club), cap: capOf(c.club), tess: "Tess Calder", you: c.name || "You", note: "" })[who];
export const jobOf = (who: Who) => ({ dez: "Your agent", vance: "Your rival", nan: "", jojo: "Best mate", boss: "Manager", cap: "Captain", tess: "Reporter", you: "", note: "" })[who];

// ─────────── how it is kept ───────────
export interface Look { skin: string; hair: string; head: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" }
export const LOOK: Look = { skin: "#a9714b", hair: "#17110d", head: "h1" };
export interface Tale {
  /** How the dressing room and the fans feel about you, 0 to 100. The manager is Career.trust. */ team: number; fans: number;
  /** Scenes you've had, things you've said, and scenes waiting for you. */ seen: string[]; flags: string[]; next: string[];
  /** The week you've already spent, and what it did for you. */ week: string; edge: "" | "sharp" | "fresh"; /** Weeks since anybody spoke to you. */ quiet: number;
  look: Look; /** The last match, for people to talk about. */ last: { foe: string; you: number; them: number; goals: number; assists: number; rating: number } | null;
}
export const newTale = (look: Look = LOOK, flags: string[] = []): Tale => ({ team: 40, fans: 30, seen: [], flags, next: [], week: "", edge: "", quiet: 0, look, last: null });
/** The story so far. A career from before there was one starts it in the middle. */
export const taleOf = (c: Career): Tale => ({ ...newTale(), ...(c.tale ?? {}) });
const keep = (c: Career, t: Partial<Tale>): Career => ({ ...c, tale: { ...taleOf(c), ...t } });

// ─────────── scenes ───────────
export interface Say { who: Who; text: string; face?: Face; shot?: "wide" | "close"; /** Who the camera is on, if not the one talking. */ on?: "you" | "them" }
export interface Fx { boss?: number; team?: number; fans?: number; flag?: string }
export interface Pick { text: string; then?: Say[]; fx?: Fx }
export type Film = "signing" | "trophy" | "award" | "walkout" | "farewell" | "promoted";
export interface Scene { id: string; place: Place; with: Who | null; phone?: boolean; lines: Say[]; ask?: Pick[]; film?: Film; /** Words over a film. */ title?: string; sub?: string }
const s = (who: Who, text: string, face?: Face, shot?: Say["shot"]): Say => ({ who, text, face, shot });
const p = (text: string, fx: Fx, ...then: Say[]): Pick => ({ text, fx, then });

/** What a scene looks at to decide if it's its turn. */
interface Now { c: Career; was: Career; f: Fixture; m: Played; won: boolean; lost: boolean; next: Fixture | null; t: Tale; tier: number; first: boolean; has: (flag: string) => boolean }
/** `when`: 0 not now; 1 to 49 an ordinary week; 50 and up it can't wait. `again`: once a season instead of once ever. */
interface Def extends Scene { when: (n: Now) => number; before?: boolean; again?: boolean }

const DEFS: Def[] = [
  // ── the first season ──
  { id: "debut", place: "dressing", with: "cap", when: (n) => (n.first && !n.m.rested ? 60 : 0), lines: [s("cap", "So that's your first one done. How are the legs?"), s("you", "Can't feel them.", "smile"), s("cap", "Good. That means you ran. Boots off, tea's on, and nobody sits in that corner. That's mine.", "smile")],
    ask: [p("Sit in the corner", { team: 5, boss: -1 }, s("note", "The room goes quiet. Then it falls about laughing."), s("cap", "Oh, I like him.", "grin")), p("Make the tea for everyone", { team: 7 }, s("cap", "Two sugars. You'll go far, you will.", "smile")), p("Go back out and practise", { boss: 5, team: -2 }, s("note", "The manager watches you from the window until the lights go off."))] },
  { id: "first-goal", place: "home", with: "nan", when: (n) => (n.m.goals > 0 && n.c.tot.goals === n.m.goals ? 70 : 0), lines: [s("nan", "There he is! I heard it on the radio. I screamed so loud next door came round.", "grin"), s("you", "It was only one goal, Nan."), s("nan", "Only one goal. Your grandad waited three years for his first. He kept the ball in the airing cupboard.")],
    ask: [p("\"I'll get you to a match, Nan.\"", { flag: "ticket" }, s("nan", "Don't you waste a ticket on me. ... What time does it start?", "smile")), p("\"I want a hundred more.\"", { fans: 3, flag: "hungry" }, s("nan", "That's him talking, that is. That's your grandad all over.", "proud"))] },
  { id: "vance-1", place: "tunnel", with: "vance", before: true, when: (n) => (n.next?.vance ? 80 : 0), lines: [s("vance", "Well, look. The boy from the park.", "smirk"), s("vance", "They've told me to mark you. I said, is that all? I was hoping for a proper game.", "smirk", "close")],
    ask: [p("\"You'll be looking at my back all day.\"", { fans: 5, team: 2, boss: -2, flag: "heat" }, s("vance", "We'll see.", "angry")), p("\"May the best man win.\"", { boss: 4, flag: "respect" }, s("vance", "Huh. Someone brought you up right.", "neutral")), p("Say nothing. Walk out first", { team: 4 }, s("note", "Your captain grins. Vance is still talking when you reach the grass."))] },
  { id: "vance-won", place: "night", with: "vance", when: (n) => (n.f.vance && n.won && !n.m.rested ? 75 : 0), lines: [s("vance", "Don't get used to it."), s("you", "Good game.", "smile"), s("vance", "I'm serious. I've never lost to the same man twice.", "determined", "close")],
    ask: [p("Offer your shirt", { fans: 4, flag: "respect" }, s("note", "He looks at it for a long second. Then he pulls off his own.")), p("\"First time for everything.\"", { fans: 6, boss: -2, flag: "heat" }, s("vance", "Enjoy it. I'll be waiting.", "angry"))] },
  { id: "vance-lost", place: "night", with: "vance", when: (n) => (n.f.vance && n.lost && !n.m.rested ? 72 : 0), lines: [s("vance", "Told you.", "smirk"), s("vance", "You're quick, I'll give you that. But you always go the same way. Everyone knows it.")],
    ask: [p("\"Thanks for the tip.\"", { boss: 4, flag: "respect" }, s("vance", "... You weren't supposed to thank me.", "shocked")), p("\"Next time you won't see me.\"", { fans: 5, flag: "heat" }, s("vance", "That's what they all say.", "smirk"))] },
  { id: "boss-1", place: "office", with: "boss", when: (n) => (n.c.year === 1 && n.c.me.apps === 3 && n.c.trust >= BENCH ? 40 : 0), lines: [s("boss", "Sit down. You're not in trouble."), s("boss", "Three matches in. I've had lads here five years who still hide when it gets hard. So I want to know. What are you here for?")],
    ask: [p("\"To win things with this team.\"", { boss: 5, team: 4 }, s("boss", "Good answer. Now go and prove it.", "smile")), p("\"To be the best in the world.\"", { fans: 4, boss: 2, flag: "hungry" }, s("boss", "In this division? On that pitch? ... All right. Then train like it.", "smirk")), p("\"Honestly? I just love playing.\"", { team: 5, boss: 1 }, s("boss", "Don't ever lose that. I did.", "sad"))] },
  // ── the manager ──
  { id: "dropped", place: "office", with: "boss", again: true, when: (n) => (n.c.trust < BENCH && n.was.trust >= BENCH ? 95 : 0), lines: [s("boss", "I'll say it straight. You're not starting this week."), s("you", "Why?", "shocked"), s("boss", "Because the other lads are doing what I ask. Change my mind from the bench.")],
    ask: [p("\"I'll be ready when you need me.\"", { boss: 5 }, s("boss", "That's what I wanted to hear.", "neutral")), p("\"You're making a mistake.\"", { fans: 4, boss: -3, flag: "stubborn" }, s("boss", "Then show me I am.", "determined")), p("Ask what you should do better", { boss: 6, team: 2 }, s("boss", "Keep the ball. Win it back when you lose it. The goals will come."))] },
  { id: "back-in", place: "dressing", with: "cap", again: true, when: (n) => (n.c.trust >= BENCH && n.was.trust < BENCH ? 85 : 0), lines: [s("cap", "Your name's back on the board. Number nine, starting.", "smile"), s("cap", "He told me something. He said he only drops the ones he believes in. Don't tell him I said.")],
    ask: [p("\"I won't let you down.\"", { team: 5 }, s("cap", "I know you won't.", "smile")), p("\"About time.\"", { team: 1, fans: 2 }, s("cap", "Ha! Careful.", "grin"))] },
  { id: "boss-proud", place: "office", with: "boss", when: (n) => (n.c.trust >= 82 && n.c.me.apps > 3 ? 45 : 0), lines: [s("boss", "I've been doing this job thirty years. I've had two players I'd build a team around."), s("boss", "You're the second.", "proud", "close")],
    ask: [p("\"Who was the first?\"", { boss: 3 }, s("boss", "He packed it in at twenty two. Thought he'd made it. So: extra session, tomorrow, eight o'clock.", "smirk")), p("\"Then give me the armband.\"", { boss: 1, team: -4, fans: 3, flag: "armband" }, s("boss", "There's already a captain in there. Ask him nicely.", "neutral")), p("\"I couldn't do it without the lads.\"", { team: 6, boss: 2 }, s("boss", "And that is why.", "smile"))] },
  { id: "walked", place: "office", with: "boss", again: true, when: (n) => (n.m.rested && n.c.me.apps > 0 ? 44 : 0), lines: [s("boss", "They played without you, and I had to explain it to a full room."), s("boss", "What am I supposed to tell them?")],
    ask: [p("\"I needed the rest. I'm ready now.\"", { boss: 3 }, s("boss", "Next time, tell me before they ask me.")), p("\"Tell them I'm sorry.\"", { team: 5 }, s("boss", "Tell them yourself. They're next door."))] },
  // ── the dressing room ──
  { id: "assists", place: "canteen", with: "cap", again: true, when: (n) => (n.m.assists >= 2 ? 42 : 0), lines: [s("cap", "Two you made today. You could have shot, both times."), s("you", "You were in a better place."), s("cap", "Twelve years I've played. You know how many strikers say that?")],
    ask: [p("\"We win together.\"", { team: 8 }, s("cap", "Lunch is on me. Don't get used to it.", "grin")), p("\"Don't tell anyone.\"", { team: 5, fans: 2 }, s("cap", "Too late. It's on the wall.", "smile"))] },
  { id: "greedy", place: "canteen", with: "cap", when: (n) => (n.c.me.goals >= 4 && n.c.me.assists === 0 ? 41 : 0), lines: [s("cap", "Can I say something? The lads won't, so I will."), s("cap", "You don't pass. You score, fair enough. But we're running all day for a ball that never comes.", "tense")],
    ask: [p("\"You're right. I'll look up more.\"", { team: 7 }, s("cap", "That's all we want.", "smile")), p("\"I'm there to score.\"", { team: -6, fans: 5 }, s("cap", "Right. Well. Good chat.", "disappointed")), p("\"Shout louder.\"", { team: -1 }, s("cap", "Oh, we will.", "smirk"))] },
  { id: "new-lad", place: "dressing", with: "cap", when: (n) => (n.c.year >= 2 && n.c.slot >= 3 && n.t.team < 60 ? 28 : 0), lines: [s("cap", "Young lad's joined. Seventeen. Hasn't said a word since Monday. Remind you of anyone?"), s("cap", "Someone should show him round.")],
    ask: [p("Take him for something to eat", { team: 8 }, s("note", "He talks for two hours. Mostly about his dog.")), p("Stay behind and practise with him", { team: 5, boss: 4 }, s("note", "He has a left foot like a hammer. You tell the manager so.")), p("\"Nobody showed me.\"", { team: -5 }, s("cap", "I did.", "sad"))] },
  { id: "bad-run", place: "dressing", with: "cap", again: true, when: (n) => (n.lost && n.c.table.some((l) => l.id === n.c.club && l.l >= 3 && l.l > l.w) ? 46 : 0), lines: [s("note", "Nobody has taken their boots off. Nobody has said a thing."), s("cap", "Somebody say something. I've run out.", "disappointed")],
    ask: [p("Stand up. \"We're better than this.\"", { team: 7, boss: 2 }, s("cap", "You heard him. Heads up.", "determined")), p("\"That one was my fault.\"", { team: 9, fans: -2 }, s("cap", "It wasn't. But they needed to hear it.", "neutral")), p("Leave them to it", { team: -5 }, s("note", "The door closes behind you. It's a long walk to the car."))] },
  { id: "armband", place: "dressing", with: "cap", when: (n) => (n.t.team >= 80 && n.c.stay >= 1 ? 48 : 0), lines: [s("cap", "Hold your arm out."), s("note", "Captain's armband. Yellow, frayed at the edge."), s("cap", "I'm thirty four. My knee's shot. The lads had a vote and it took about four seconds.", "smile", "close")],
    ask: [p("Take it", { team: 8, boss: 3, flag: "captain" }, s("cap", "It's heavier than it looks.", "proud")), p("\"It's yours. I'll carry your bag.\"", { team: 10 }, s("cap", "... You're a strange one. Thank you.", "smile"))] },
  // ── the papers ──
  { id: "hattrick", place: "press", with: "tess", again: true, when: (n) => (n.m.goals >= 3 ? 78 : 0), lines: [s("tess", "Tess Calder, the Evening Post. Three goals today. What's going through your head?"), s("tess", "They're singing your name out there. Can you hear it?", "smile")],
    ask: [p("\"My team made those goals.\"", { team: 7, boss: 2 }, s("tess", "Modest. The readers will hate that. I like it.", "smile")), p("\"Four next week.\"", { fans: 8, team: -2 }, s("tess", "Can I print that?", "grin"), s("you", "Big letters.", "smirk")), p("\"That one's for my Nan.\"", { fans: 5 }, s("tess", "Oh, that's the headline.", "smile"))] },
  { id: "tess-1", place: "press", with: "tess", when: (n) => (n.c.me.apps >= 2 && n.won && n.m.rating >= 7.3 ? 34 : 0), lines: [s("tess", "You're the one everybody's asking me about. Tess Calder, Evening Post."), s("tess", "People say you came from nowhere. Did you?")],
    ask: [p("\"From the park. Same as everyone.\"", { fans: 6 }, s("tess", "Good. That's the story, then.", "smile")), p("\"I'll do my talking on the pitch.\"", { boss: 4 }, s("tess", "They always say that. Then they always talk.", "smirk")), p("\"Ask Vance. He'll tell you.\"", { fans: 4, flag: "heat" }, s("tess", "Ooh. I will.", "grin"))] },
  { id: "critic", place: "press", with: "tess", when: (n) => (n.c.me.apps >= 3 && average(n.c.me) < 6.4 ? 36 : 0), lines: [s("tess", "Can I be blunt? Some of my readers want you out of the team."), s("tess", "What do you say to them?")],
    ask: [p("\"They're right to want more.\"", { fans: 6, boss: 2 }, s("tess", "I've never had anyone say that.", "shocked")), p("\"Come and try it yourselves.\"", { fans: -5, team: 4 }, s("tess", "Well. That's tomorrow's back page.", "smirk")), p("Walk away", { boss: 1, fans: -2 }, s("note", "She writes that down too."))] },
  { id: "streak", place: "street", with: "tess", when: (n) => (n.won && placeOf(n.c) === 1 && n.c.slot >= 4 && tierOf(n.c) === tierOf(n.was) ? 38 : 0), lines: [s("tess", "Top of the table. There are kids outside with your number on their backs. In marker pen.", "smile")],
    ask: [p("Go out and sign everything", { fans: 9 }, s("note", "It takes an hour and ten minutes. One of them has written it upside down.")), p("\"We haven't won anything yet.\"", { boss: 5 }, s("tess", "Your manager said the same thing. Word for word."))] },
  // ── home ──
  { id: "jojo-1", place: "pub", with: "jojo", when: (n) => (n.c.year === 1 && n.c.slot >= 3 ? 30 : 0), lines: [s("jojo", "I told everyone at work I know you. They think I'm lying.", "grin"), s("jojo", "Five a side's on Thursday. Just us lot, like it was. You in?")],
    ask: [p("\"Wouldn't miss it.\"", { fans: 3, boss: -3, flag: "jojo" }, s("jojo", "You're in goal, by the way.", "grin")), p("\"I can't. Not in the season.\"", { boss: 3 }, s("jojo", "Yeah. No. Course. ... Look at you, though.", "smile")), p("\"I'll come and shout at you.\"", { team: 1, flag: "jojo" }, s("jojo", "That's worse!", "grin"))] },
  { id: "jojo-2", place: "pub", with: "jojo", when: (n) => (n.c.year >= 3 ? 26 : 0), lines: [s("jojo", "They're selling the park. Houses. The council's got the signs up already.", "sad"), s("you", "Our park?", "shocked"), s("jojo", "I've got four hundred names. I need someone they'll listen to.")],
    ask: [p("\"I'll be there. I'll bring the team.\"", { fans: 10, team: 3, flag: "park" }, s("jojo", "You're joking. You're not joking.", "elated")), p("\"Put my name at the top.\"", { fans: 5, flag: "park" }, s("jojo", "Four hundred and one.", "smile")), p("\"I don't live there any more.\"", { fans: -8 }, s("jojo", "No. I suppose you don't.", "disappointed"))] },
  { id: "jojo-3", place: "park", with: "jojo", when: (n) => (n.has("park") && n.c.year >= 4 ? 39 : 0), lines: [s("jojo", "Go on. Read the sign.", "grin"), s("note", "\"{name} Park. Open to everyone, for good.\""), s("jojo", "They wanted to call it something else. I said over my dead body.")],
    ask: [p("\"Get a ball. First to three.\"", { fans: 6 }, s("jojo", "You're on. Loser buys.", "elated")), p("Say nothing for a bit", { fans: 4 }, s("note", "There's a lad on the far goal, on his own, in the rain. He hasn't seen you."))] },
  { id: "nan-low", place: "home", with: "nan", again: true, when: (n) => (n.lost && n.c.trust < 45 ? 33 : 0), lines: [s("nan", "You've got a face like a wet weekend."), s("you", "Everything I do is wrong at the moment.", "sad"), s("nan", "Your grandad missed a penalty in front of six thousand people. You know what he did on the Monday?")],
    ask: [p("\"What?\"", { boss: 2, team: 2 }, s("nan", "Took another one. Eat your dinner.", "smile")), p("\"I'm not him, Nan.\"", {}, s("nan", "No, love. You're better. That's why it hurts.", "sad"))] },
  { id: "nan-watch", place: "street", with: "nan", when: (n) => (n.has("ticket") && n.won && n.c.year >= 1 && n.c.slot >= 5 ? 43 : 0), lines: [s("nan", "Forty years I've not been in a ground. They've got seats now!", "grin"), s("nan", "A man behind me was shouting at you. I had a word with him.")],
    ask: [p("\"What did you say?\"", { fans: 6 }, s("nan", "Never you mind. He bought me a tea.", "smirk")), p("Give her your shirt", { fans: 7 }, s("nan", "It's soaking wet, you daft thing.", "crying"), s("note", "She doesn't let go of it all the way home."))] },
  // ── big weeks, before the match ──
  { id: "final-eve", place: "night", with: "boss", before: true, again: true, when: (n) => (n.next?.kind === "cup" && n.next.n === 2 ? 90 : 0), lines: [s("boss", "I always come and stand here the night before a final. It's quiet, isn't it?"), s("boss", "Tomorrow you won't hear yourself think. {foe}. Ninety minutes. What do I tell the lads?")],
    ask: [p("\"Tell them to enjoy it.\"", { team: 7 }, s("boss", "Thirty years, and I never thought of that.", "smile")), p("\"Tell them to give me the ball.\"", { fans: 3, boss: 3 }, s("boss", "I was going to anyway.", "smirk")), p("\"Tell them we've already lost if we're scared.\"", { boss: 4, team: 3 }, s("boss", "Hm. That'll do.", "determined"))] },
  { id: "last-up", place: "dressing", with: "boss", before: true, again: true, when: (n) => (n.next?.kind === "league" && n.next.n === ROUNDS - 1 && placeOf(n.c) <= 2 && n.tier < 6 ? 88 : 0), lines: [s("boss", "Last match. You all know what it's worth. I'm not going to make a speech."), s("boss", "Actually, I am. Nine. Come here. You say it.", "smirk")],
    ask: [p("\"Nobody remembers who came third.\"", { team: 6 }, s("note", "Somebody bangs the lockers. Then everybody does.")), p("\"Look at the man next to you. Play for him.\"", { team: 9 }, s("boss", "I couldn't have put it better.", "proud")), p("\"Just give me one chance.\"", { fans: 3, boss: 2 }, s("boss", "You'll get one. Take it.", "determined"))] },
  { id: "last-down", place: "dressing", with: "boss", before: true, again: true, when: (n) => (n.next?.kind === "league" && n.next.n === ROUNDS - 1 && placeOf(n.c) >= 6 && n.tier > 0 ? 88 : 0), lines: [s("boss", "People have jobs here. The lady on the gate. The lad who cuts the grass. If we go down, some of them go."), s("boss", "I'm not saying it to scare you. I'm saying it because they asked me to say good luck.")],
    ask: [p("\"We're staying up.\"", { team: 6, fans: 3 }, s("boss", "Say it to the lads. Just like that.", "determined")), p("\"Leave it to me.\"", { fans: 5, boss: 2 }, s("boss", "I might have to.", "tense"))] },
  { id: "nations", place: "home", with: "dez", phone: true, before: true, again: true, when: (n) => (n.next?.kind === "nations" && n.next.n === 0 ? 96 : 0), lines: [s("dez", "Are you sitting down? Sit down."), s("dez", "{nation}. The Nations Cup. You're in the squad.", "elated"), s("you", "Say that again.", "shocked")],
    ask: [p("Ring Nan", { fans: 4 }, s("note", "She already knows. She's known for an hour. She has told the whole street.")), p("\"Who's in our half of the draw?\"", { boss: 3 }, s("dez", "That's my boy. {foe} first.", "grin"))] },
  { id: "nations-final", place: "night", with: "dez", before: true, again: true, when: (n) => (n.next?.kind === "nations" && n.next.n === 2 ? 97 : 0), lines: [s("dez", "Remember the park? The rain? I nearly didn't get out of the car."), s("dez", "One match from being champions of the world. I just wanted to say it to your face.", "proud", "close")],
    ask: [p("\"Thanks for getting out of the car.\"", { team: 4 }, s("dez", "Don't. I'll go.", "crying")), p("\"Say it to me tomorrow night.\"", { fans: 4 }, s("dez", "Deal.", "grin"))] },
  // ── Marco Vance, over the years ──
  { id: "vance-2", place: "tunnel", with: "vance", before: true, again: true, when: (n) => (n.next?.vance && n.c.year >= 2 ? 62 : 0), lines: [s("vance", "You again. They keep putting me in your way."), s("vance", "I watch your matches, you know. All of them. I'm not proud of it.", "neutral", "close")],
    ask: [p("\"I watch yours too.\"", { boss: 2, flag: "respect" }, s("vance", "... Did you see the one in October?", "smile")), p("\"Taking notes?\"", { fans: 4, flag: "heat" }, s("vance", "Pages.", "smirk")), p("\"Then you know what's coming.\"", { fans: 3, team: 2 }, s("vance", "I know what you do. I don't know how to stop it. Yet.", "determined"))] },
  { id: "vance-friend", place: "canteen", with: "vance", when: (n) => (n.has("respect") && n.c.year >= 4 && !n.f.vance ? 35 : 0), lines: [s("vance", "I was passing. That's a lie. I drove two hours."), s("vance", "My dad stopped coming to matches. Said I'd never be as good as you. And I thought: who else would understand that?", "sad", "close")],
    ask: [p("\"You made me this good.\"", { fans: 3, flag: "friends" }, s("vance", "... Yeah. You too.", "smile")), p("\"Then get better.\"", { boss: 2 }, s("vance", "Ha! That's exactly what I needed.", "grin"))] },
  { id: "vance-row", place: "street", with: "vance", when: (n) => (n.has("heat") && !n.has("respect") && n.c.year >= 3 && !n.f.vance ? 35 : 0), lines: [s("vance", "You told the papers I was finished.", "angry"), s("you", "I never said that."), s("vance", "I've got it here. In print.", "angry", "close")],
    ask: [p("\"Then I was wrong. I'm sorry.\"", { boss: 3, flag: "respect" }, s("vance", "... I had a whole speech ready.", "shocked")), p("\"Prove them wrong, then.\"", { fans: 6 }, s("vance", "Oh, I will. I'll do it to you.", "determined"))] },
  // ── growing up ──
  { id: "dez-boots", place: "street", with: "dez", when: (n) => (n.c.year >= 2 && n.tier >= 2 ? 29 : 0), lines: [s("dez", "Boot company. Your name on the side. They want you on every bus in the city."), s("dez", "Only thing is, the photos are Friday. Day before the match.")],
    ask: [p("\"Tell them Monday.\"", { boss: 5 }, s("dez", "I'll tell them Monday. They'll say yes. They always do.", "smirk")), p("\"Friday's fine.\"", { fans: 7, boss: -5 }, s("dez", "Your manager's going to ring me, isn't he?", "tense")), p("\"Give the boots to the kids at the park.\"", { fans: 9, boss: 1 }, s("dez", "You're going to make me very poor and very proud.", "smile"))] },
  { id: "thirty", place: "home", with: "nan", when: (n) => (n.c.age >= 30 ? 47 : 0), lines: [s("nan", "Thirty! I've got shoes older than you.", "grin"), s("you", "My legs feel older than your shoes."), s("nan", "So use your head. Your grandad was his best at thirty two. Couldn't run for a bus.")],
    ask: [p("\"I'll slow down when I'm finished.\"", { fans: 3 }, s("nan", "That's what he said. Twice.", "smile")), p("\"What if I don't know what else to be?\"", { team: 2 }, s("nan", "Then you'll be my grandson. That's always been the main job.", "smile"))] },
  { id: "last-year", place: "training" as Place, with: "dez", when: (n) => (n.c.age >= 34 ? 49 : 0), lines: [s("dez", "I've had a call from every club you ever played for. They want to know when."), s("dez", "I said, he'll tell us. He's earned that.")],
    ask: [p("\"One more year.\"", { fans: 5 }, s("dez", "Then let's make it a good one.", "smile")), p("\"This is the last one.\"", { fans: 8, team: 4 }, s("dez", "Right. Then every ground you walk into, they're going to stand up. Get ready for that.", "crying"))] },
];
DEFS.forEach((d) => { if ((d.place as string) === "training") d.place = "park"; });

/** Scenes that a season's end, or signing somewhere, brings: asked for by name. */
const TOLD: Scene[] = [
  { id: "film-cup", place: "pitch", with: null, film: "trophy", title: "Cup winners", sub: "{club}", lines: [] },
  { id: "film-title", place: "pitch", with: null, film: "trophy", title: "Champions", sub: "{club}", lines: [] },
  { id: "film-up", place: "pitch", with: null, film: "promoted", title: "Promoted", sub: "{club} are going up", lines: [] },
  { id: "film-nations", place: "pitch", with: null, film: "trophy", title: "Champions of the world", sub: "{nation}", lines: [] },
  { id: "film-ball", place: "night", with: null, film: "award", title: "The Golden Ball", sub: "{name}", lines: [] },
  { id: "film-sign", place: "office", with: "boss", film: "signing", title: "{name}", sub: "{club}", lines: [] },
  { id: "film-debut", place: "tunnel", with: null, film: "walkout", title: "Season {year}", sub: "{division}", lines: [] },
  { id: "film-bye", place: "pitch", with: null, film: "farewell", title: "Thank you, {name}", sub: "{age} years old. The last time.", lines: [] },
  { id: "ball-nan", place: "home", with: "nan", lines: [s("nan", "Put it there. No, there. Next to your grandad."), s("note", "A gold ball and a black and white photograph. Same grin."), s("nan", "He'd have said your left foot needs work.", "crying", "close")], ask: [p("\"He'd have been right.\"", { fans: 3 }, s("nan", "Go on, put the kettle on, best player in the world.", "smile"))] },
  { id: "ball-vance", place: "street", with: "vance", lines: [s("vance", "I voted for you. I wanted you to hear it from me."), s("vance", "I've hated you since you were seventeen. Best thing that ever happened to me.", "smile", "close")], ask: [p("Shake his hand", { fans: 5, flag: "respect" }, s("vance", "Next year it's mine.", "grin")), p("\"You'll get yours.\"", { fans: 3 }, s("vance", "Don't you dare feel sorry for me.", "smirk"))] },
  { id: "ball-close", place: "home", with: "dez", phone: true, lines: [s("dez", "I've just seen the vote. You were in the room with the best eight players alive."), s("dez", "They're all looking over their shoulders tonight. At you.")], ask: [p("\"Next year.\"", { boss: 2, flag: "hungry" }, s("dez", "Next year.", "determined"))] },
  { id: "down", place: "dressing", with: "cap", lines: [s("note", "Relegated. The kit man folds the shirts anyway."), s("cap", "I've been down twice. You find out who people are.", "sad"), s("cap", "So who are you?", "neutral", "close")], ask: [p("\"The one who gets us back up.\"", { team: 9, fans: 8 }, s("cap", "Then I'll see you on day one.", "determined")), p("\"I don't know if I'm staying.\"", { team: -6, fans: -6 }, s("cap", "At least you said it to my face.", "disappointed"))] },
  { id: "freed", place: "home", with: "dez", phone: true, lines: [s("dez", "They've let you go. I'm sorry. They didn't even ring you themselves."), s("you", "So that's it.", "sad"), s("dez", "That's it at that club. I've got two others who'd have you tomorrow. Pick one and make them look stupid.", "determined")] },
  { id: "summer-up", place: "home", with: "dez", phone: true, lines: [s("dez", "My phone's melting. Bigger clubs. Proper clubs."), s("dez", "Stay and they'll love you for it. Go and you play in front of the whole world. I can't choose for you.")] },
  { id: "summer", place: "home", with: "dez", phone: true, lines: [s("dez", "Another one done. There are a couple of clubs asking."), s("dez", "Or you stay, and the lads who know you play better for it. Have a think.")] },
  { id: "hello", place: "office", with: "boss", lines: [s("boss", "So you're the one I've been losing sleep over. Welcome to {club}.", "smile"), s("boss", "This season I want this from the team: {want}. And from you: {wantme}. Can you do that?")], ask: [p("\"Yes, boss.\"", { boss: 4 }, s("boss", "Good. Boots on.", "neutral")), p("\"I'll do better than that.\"", { boss: 1, fans: 5 }, s("boss", "I'm writing that down.", "smirk")), p("\"If the lads are behind me.\"", { team: 6 }, s("boss", "That bit's up to you.", "neutral"))] },
  { id: "stayed", place: "dressing", with: "cap", lines: [s("cap", "You stayed. I owe the kit man a tenner.", "grin"), s("cap", "There were bigger clubs. We all saw. Why?")], ask: [p("\"I'm not finished here.\"", { team: 9, fans: 8 }, s("cap", "No. We're not.", "determined")), p("\"Who'd make your tea?\"", { team: 10 }, s("cap", "Two sugars. Still.", "smile"))] },
];
const ALL = new Map<string, Scene>([...DEFS, ...TOLD].map((d) => [d.id, d]));
export const everyScene = () => Array.from(ALL.values());

// ─────────── what happens when ───────────
const says = (t: Tale, id: string, year: number, again?: boolean) => t.seen.includes(again ? `${id}@${year}` : id);
/** After a match: what people make of it, and what they say before the next one. */
export function told(was: Career, c: Career, f: Fixture, m: Played): Career {
  const t = taleOf(c), res = m.score[0] - m.score[1] || (m.pens === 0 ? 1 : m.pens === 1 ? -1 : 0), n: Now = { c, was, f, m, won: res > 0, lost: res < 0, next: nextUp(c), t, tier: tierOf(was), first: c.tot.apps === 1 && was.tot.apps === 0, has: (q) => t.flags.includes(q) }, out: string[] = [];
  const free = (d: Def) => !says(t, d.id, c.year, d.again) && !t.next.includes(d.id), best = (before: boolean) => DEFS.filter((d) => !!d.before === before && free(d)).map((d) => ({ d, w: d.when(n) })).filter((q) => q.w > 0).sort((a, b) => b.w - a.w)[0];
  // the crowd and the lads have eyes too
  const team = clamp(t.team + (m.rested ? -2 : Math.min(4, m.assists * 2) + (res > 0 ? 1 : 0)), 0, 100), fans = clamp(t.fans + (m.rested ? -2 : Math.min(6, m.goals * 2) + (res > 0 ? 1 : res < 0 ? -1 : 0)), 0, 100);
  const sum = c.phase === "summer" && was.phase !== "summer", r = c.review;
  if (c.cup.won && !was.cup.won) out.push("film-cup"); if (c.nat?.won && !was.nat?.won) out.push("film-nations");
  if (r && !was.review) { if (r.outcome === "champions") out.push("film-title"); else if (r.outcome === "promoted") out.push("film-up"); if (r.outcome === "relegated") out.push("down"); if (r.rank === 1) out.push("film-ball", "ball-nan", ...(t.seen.includes("ball-vance") ? [] : ["ball-vance"])); else if (r.rank <= 8) out.push("ball-close"); }
  if (!out.length && !sum) { const a = best(false); if (a && (a.w >= 50 || t.quiet >= 1)) out.push(a.d.id); }
  if (!sum) { const b = best(true); if (b && (b.w >= 60 || !out.length)) out.push(b.d.id); }
  if (sum && r) out.push(r.released ? "freed" : r.offers.some((o) => tierOf(c, o) > r.to) ? "summer-up" : "summer");
  return keep(c, { team, fans, next: [...t.next, ...out], quiet: out.length ? 0 : t.quiet + 1, edge: "", last: m.rested ? t.last : { foe: f.foe.name, you: m.score[0], them: m.score[1], goals: m.goals, assists: m.assists, rating: m.rating } });
}
/** You've signed, or stayed: what greets you. */
export function greeted(was: Career, c: Career): Career {
  const t = taleOf(c), moved = was.club !== c.club; return keep(c, { ...(moved ? { team: 38, fans: Math.round(28 + t.fans * 0.15), flags: t.flags.filter((q) => q !== "captain") } : { team: clamp(t.team + 6, 0, 100), fans: clamp(t.fans + 6, 0, 100) }), week: "", edge: "", quiet: 0, next: moved ? ["film-sign", "hello", "film-debut"] : [...(t.seen.includes(`stayed#${c.club}`) ? [] : ["stayed"]), "film-debut"] });
}
/** The scene waiting for you, with the names filled in. */
export function waiting(c: Career, more: Record<string, string> = {}): Scene | null {
  const t = taleOf(c); const id = t.next.find((q) => ALL.has(q)); if (!id) return null; return filled(ALL.get(id)!, words(c, more));
}
export const words = (c: Career, more: Record<string, string> = {}) => { const f = nextUp(c); return { name: c.name, club: TEAMS[c.club].name, foe: f?.foe.name ?? "", nation: nationOf(c.nation).name, year: String(c.year), age: String(c.age), boss: bossOf(c.club), ...more }; };
const fill = (x: string, w: Record<string, string>) => x.replace(/\{(\w+)\}/g, (_, k: string) => w[k] ?? k);
export const filled = (d: Scene, w: Record<string, string>): Scene => { const l = (q: Say[]) => q.map((y) => ({ ...y, text: fill(y.text, w) })); return { ...d, title: d.title && fill(d.title, w), sub: d.sub && fill(d.sub, w), lines: l(d.lines), ask: d.ask?.map((a) => ({ ...a, text: fill(a.text, w), then: l(a.then ?? []) })) }; };
/** That scene is over, and this is what you said (or nothing). */
export function answered(c: Career, id: string, i: number | null): Career {
  const t = taleOf(c), d = ALL.get(id), fx = (i !== null && d?.ask?.[i]?.fx) || {}, k = t.next.indexOf(id), again = (d as Def | undefined)?.again;
  const seen = Array.from(new Set([...t.seen, again ? `${id}@${c.year}` : id === "stayed" ? `stayed#${c.club}` : id])).slice(-160), flags = fx.flag ? Array.from(new Set([...t.flags, fx.flag])) : t.flags;
  return keep({ ...c, trust: clamp(c.trust + (fx.boss ?? 0), 0, 100) }, { team: clamp(t.team + (fx.team ?? 0), 0, 100), fans: clamp(t.fans + (fx.fans ?? 0), 0, 100), seen, flags, next: k < 0 ? t.next : t.next.filter((_, j) => j !== k) });
}
/** What an answer did, in words. */
export const effect = (fx?: Fx): { text: string; good: boolean }[] => ([["boss", "The manager"], ["team", "The team"], ["fans", "The fans"]] as const).filter(([k]) => fx?.[k]).map(([k, w]) => ({ good: fx![k]! > 0, text: `${w} ${fx![k]! >= 7 ? k === "boss" ? "loved that" : "love you for that" : fx![k]! > 0 ? "liked that" : fx![k]! <= -5 ? k === "boss" ? "is not happy" : "won't forget that" : "didn't like that"}`}));

// ─────────── the week ───────────
export type Spot = "train" | "team" | "fans" | "rest";
export const SPOTS: { id: Spot; name: string; line: string; place: Place; with: Who }[] = [
  { id: "train", name: "Extra training", line: "Sharper passing and shooting in the next match. The manager notices.", place: "park", with: "boss" },
  { id: "team", name: "Lunch with the team", line: "They look for you more and play better with you.", place: "canteen", with: "cap" },
  { id: "fans", name: "Meet the fans", line: "A louder ground. At home it gives you more time on the ball.", place: "street", with: "jojo" },
  { id: "rest", name: "Go and see Nan", line: "Fresh legs: quicker and stronger in the next match.", place: "home", with: "nan" },
];
const WEEK: Record<Spot, Say[][]> = {
  train: [[s("boss", "Again. Same corner. And again.", "determined"), s("note", "By the end, the ball goes where you look.")], [s("boss", "Everybody else went home an hour ago."), s("you", "I know. One more.", "determined")], [s("boss", "Left foot only. I'll tell you when you can stop.", "smirk"), s("note", "He doesn't tell you for a long time.")], [s("boss", "See that? You looked up first. That's the whole job.", "smile")], [s("note", "It rains. You stay. So does he."), s("boss", "You'll do.", "smile")]],
  team: [[s("cap", "Pasta again. I'm going to turn into pasta.", "grin"), s("note", "They argue about the best goal ever scored until the plates are cold.")], [s("cap", "When I go short, you go long. Every time. Deal?"), s("you", "Deal.", "smile")], [s("cap", "Who put salt in the sugar?", "angry"), s("note", "Nobody says a word. Everybody looks at the keeper.")], [s("cap", "I've drawn it on a napkin. You start here. I'll find you."), s("note", "It's a terrible drawing. It's a good idea.")], [s("cap", "It's my little girl's birthday. She wants you there. Not me. You.", "smile")]],
  fans: [[s("jojo", "There's a queue. For YOU. I've been telling people I'm your manager.", "grin"), s("note", "You sign shirts, a plaster cast and somebody's lunchbox.")], [s("jojo", "That old fella's had a season ticket since before the roof."), s("note", "He tells you about every striker they've ever had. He says you'd have got in the team.")], [s("jojo", "School on the corner wants you to kick a ball about."), s("note", "Thirty against one. You lose nine one.")], [s("jojo", "They've got a song for you. It doesn't rhyme.", "grin"), s("you", "What's it say?", "smile"), s("jojo", "Mostly your name.")]],
  rest: [[s("nan", "Feet up. Phone off. I've made a pie."), s("note", "You sleep for eleven hours.")], [s("nan", "You're thin. Are they feeding you?"), s("you", "Pasta, Nan.", "smile"), s("nan", "Pasta.", "disappointed")], [s("nan", "Beat me at cards and you can go home early.", "smirk"), s("note", "You do not go home early.")], [s("nan", "I've kept every cutting. Even the bad ones. They're good for you.", "smile")], [s("note", "You fix the shelf. It takes four hours. It's the best afternoon of the month."), s("nan", "It's not straight.", "smirk")]],
};
export const weekOf = (c: Career) => `${c.year}-${c.phase}-${c.phase === "nations" ? c.nat?.round ?? 0 : c.slot}`;
export const spent = (c: Career) => taleOf(c).week === weekOf(c);
/** How you spend the days before a match. Once a week, and only if you feel like it. */
export function week(c: Career, id: Spot): { career: Career; scene: Scene } | null {
  if (spent(c) || !nextUp(c)) return null; const t = taleOf(c), q = SPOTS.find((z) => z.id === id)!, l = WEEK[id], k = (c.year * 11 + c.slot) % l.length;
  return { career: keep({ ...c, trust: clamp(c.trust + (id === "train" ? 2 : 0), 0, 100) }, { week: weekOf(c), edge: id === "train" ? "sharp" : id === "rest" ? "fresh" : "", team: clamp(t.team + (id === "team" ? 6 : 0), 0, 100), fans: clamp(t.fans + (id === "fans" ? 7 : 0), 0, 100) }), scene: filled({ id: `week-${id}`, place: q.place, with: q.with, lines: l[k] }, words(c)) };
}
/** What all of that is worth on the grass. Small on purpose: how you play matters far more. */
export function onPitch(c: Career, f: Fixture): { mates: number; me: Partial<Skills>; help: number } {
  const t = taleOf(c); return { mates: f.kind === "nations" ? 0 : clamp((t.team - 40) * 0.045, -1.8, 2.7), me: t.edge === "sharp" ? { shoot: 3, pass: 3, tech: 2 } : t.edge === "fresh" ? { pace: 2, phys: 3, power: 2 } : {}, help: f.home && f.kind !== "nations" ? clamp((t.fans - 30) * 0.001, 0, 0.07) : 0 };
}
export const mood = (v: number, k: "team" | "fans") => (k === "team" ? v < 25 ? "They don't trust you yet." : v < 50 ? "They're getting to know you." : v < 78 ? "They like playing with you." : "They'd run through a wall for you." : v < 25 ? "They're not sure about you." : v < 50 ? "They know your name." : v < 78 ? "They sing your name." : "They've painted you on a wall.");
/** How far through the season you are, in words. */
export const partOf = (c: Career) => (c.slot < 3 ? "Early days" : c.slot < 7 ? "Half way" : CAL[c.slot]?.cup ? "The last match" : "The run-in");

// ─────────── how it all begins ───────────
export type Need = "look" | "name" | "nation" | "style" | "club";
export interface Trial { /** Which step of the beginning you're on. */ at: number; won: number; look: Look; name: string; nation: string; flag: string; seed: number }
export const newTrial = (seed: number): Trial => ({ at: 0, won: 0, look: LOOK, name: "", nation: "eng", flag: "", seed });
/** The three chances you get in the trial. */
export const TRIAL = ["round-keeper", "give-go", "three-two"] as const;
export const OPENING = {
  meet: { id: "o-meet", place: "rainpark", with: "dez", lines: [s("note", "Sunday morning. Trial day."), s("dez", "Number nine? You're late.", "neutral"), s("you", "The bus didn't come. I ran.", "tense"), s("dez", "You ran. In this. ... Dez Marlow. I find players nobody else has found.", "smile")] } as Scene,
  look: { id: "o-look", place: "rainpark", with: "dez", lines: [{ ...s("dez", "Hood down, then. Let me get a proper look at you.", undefined, "close"), on: "you" }] } as Scene,
  ready: { id: "o-ready", place: "rainpark", with: "dez", lines: [s("dez", "Forty lads came today. Three clubs are watching, and they've only got eyes for one: Marco Vance, over there, with the new boots."), s("dez", "You get three chances. That's all anybody gets. Played much?")], ask: [p("\"Show me the controls first.\"", {}, s("dez", "Ten minutes. Then you're on.", "smile")), p("\"All my life. Let's go.\"", {}, s("dez", "Then go and show them.", "determined"))] } as Scene,
  after: (won: number): Scene => ({ id: "o-after", place: "rainpark", with: "dez", lines: [won >= 3 ? s("dez", "Three out of three. Where have you been hiding?", "elated") : won === 2 ? s("dez", "Two out of three. In the rain. On that pitch.", "smile") : won === 1 ? s("dez", "One. But one's all a striker needs, some days.", "neutral") : s("dez", "None went in. But you kept asking for the ball. Most lads hide.", "neutral"), s("dez", won >= 2 ? "See those three with the notebooks? They've stopped watching Vance." : "One of those three wrote something down. I saw him. I'll find out what.", "smile")] }),
  vance: { id: "o-vance", place: "rainpark", with: "vance", lines: [s("vance", "Not bad. For the park.", "smirk"), s("vance", "I'm Marco Vance. You'll want to remember that. I won't be learning yours.", "smirk", "close")], ask: [p("\"You'll hear it soon enough.\"", { flag: "heat" }, s("vance", "Cute.", "smirk")), p("\"Good luck, Marco.\"", { flag: "respect" }, s("vance", "... Yeah. You too, I suppose.", "neutral")), p("Say nothing", { flag: "quiet" }, s("note", "You hold his eye. He looks away first."))] } as Scene,
  who: { id: "o-who", place: "rainpark", with: "dez", lines: [s("dez", "Ignore him. He's scared of you, he just doesn't know it yet."), s("dez", "What do I call you?")] } as Scene,
  home: (name: string): Scene => ({ id: "o-home", place: "rainpark", with: "dez", lines: [s("dez", `${name}. I'll be saying that a lot, I think.`, "smile"), s("dez", "Where's home?")] }),
  best: (nation: string): Scene => ({ id: "o-best", place: "rainpark", with: "dez", lines: [s("dez", `${nation}. They could do with one like you.`, "smile"), s("dez", "Last thing. When it's hard, when you're losing, what do you do best?")] }),
  nan: (name: string): Scene => ({ id: "o-nan", place: "home", with: "nan", lines: [s("nan", "Well? Don't just stand there dripping. Did you get in?"), s("you", "I don't know, Nan. He said he'd ring.", "tense"), s("nan", "Your grandad had a trial once. He never told anyone. He just came home and cleaned his boots."), s("note", "The phone rings."), s("nan", `${name}. Your phone. Your PHONE.`, "elated", "close")] }),
  clubs: { id: "o-clubs", place: "home", with: "dez", phone: true, lines: [s("dez", "Three clubs. All at the very bottom, all of them skint, and all of them want you."), s("dez", "Go where you'll play. Which one?")] } as Scene,
};
/** What each kind of first club says to you. */
export const PITCH = { finish: "We make nothing and score nothing. Come and change that.", create: "We keep the ball. You get in the box. It'll find you.", guard: "Nobody scores against us. We just need one at the other end." };
