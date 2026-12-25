/**
 * HOW A LINE FEELS (Harry, 25 Dec 2026: "faces never react"). Every line and every answer gets a face, how strong it
 * is and something the body does. The story may say it (`feel` on a talk node or a reply); when it does not, it is
 * worked out from the words, the answer's tone and what the page says he does ("He shrugs.").
 *
 * Pure and the same every time: no dice, `seed` only picks between equal choices. The 3D side (talkRig.ts) plays it.
 * Test: tests/star/talkFeel.mts.
 */
import type { LifeTone } from "./types";

/** An answer's tone, or saying nothing. */
export type ReplyTone = LifeTone | "silent";

/** The faces a talk plays: the 17 the 3D people know by name (cutscene/types.ts Expression) and six of a talk's own
 *  (what each looks like: talkFace.ts). */
export const FACES = ["neutral", "smile", "grin", "elated", "proud", "determined", "focused", "tense", "sad", "crying", "angry", "shocked", "disappointed", "smirk", "talking", "shout", "eyes-closed", "laughing", "worried", "doubt", "hurt", "embarrassed", "fibbing"] as const;
export type FaceName = (typeof FACES)[number];

/** Something the body does with a line. */
export const ACTS = ["none", "nod", "shake", "shrug", "arms-folded", "hands-on-hips", "head-down", "hands-on-head", "lean-in", "lean-back", "look-away", "point", "open-hands", "palm-out", "rub-neck", "chin", "laugh", "sigh", "clap", "wave", "count", "hand-on-heart"] as const;
export type ActName = (typeof ACTS)[number];

/** What a story may write on a node or a reply: one of the faces, or a face with its strength and a body act. */
export type FeelNote = FaceName | { face?: FaceName; amount?: number; act?: ActName };

export interface TalkFeel { face: FaceName; /** 0..1 */ amount: number; act: ActName; how: "say" | "shout" | "quiet" }

type Guess = Partial<Pick<TalkFeel, "face" | "amount" | "act">> & { how?: TalkFeel["how"] };
type Rule = [RegExp, Guess];

const HE = "(?:he|she|they|[A-Z][\\w'’-]+|your \\w+|the \\w+)";
/** What the page says he does: the body does the same. First match wins, so the plainest come first. */
const DOES: Rule[] = [
  [/\bshrugs?\b/i, { act: "shrug", face: "disappointed", amount: 0.3 }],
  [/\bshakes? (?:his|her|their|your) head\b/i, { act: "shake", face: "disappointed", amount: 0.5 }],
  [/\bnods?\b|\bnodding\b/i, { act: "nod", face: "smile", amount: 0.3 }],
  [/\b(?:folds?|crosses|folded) (?:his|her|their|your) arms\b|\barms folded\b/i, { act: "arms-folded", face: "tense", amount: 0.5 }],
  [/\bhands? on (?:his|her|their|your) hips?\b/i, { act: "hands-on-hips", face: "tense", amount: 0.4 }],
  [/\b(?:head in (?:his|her|their|your) hands|hands? (?:on|to|over) (?:his|her|their|your) (?:head|face|eyes))\b/i, { act: "hands-on-head", face: "disappointed", amount: 0.7 }],
  [/\brubs? (?:his|her|their|your|the back of (?:his|her|their|your)) (?:neck|eyes|face|head|knee)\b|\bscratches\b/i, { act: "rub-neck", face: "tense", amount: 0.35 }],
  [/\b(?:rubs?|strokes?) (?:his|her|their|your) (?:chin|jaw|beard)\b|\bthinks (?:about|for)\b/i, { act: "chin", face: "focused", amount: 0.45 }],
  [/\b(?:laughs?|laughing|cracks up|giggles)\b/i, { act: "laugh", face: "laughing", amount: 0.8 }],
  [/\bgrins?\b|\bgrinning\b|\bbeams?\b/i, { act: "none", face: "grin", amount: 0.7 }],
  [/\bsmirks?\b|\bwinks?\b/i, { act: "none", face: "smirk", amount: 0.7 }],
  [/\bsmiles?\b|\bsmiling\b/i, { act: "none", face: "smile", amount: 0.65 }],
  [/\b(?:cries|crying|tears?|wipes? (?:his|her|their|your) eyes|wet eyes|eyes (?:are )?wet)\b/i, { act: "head-down", face: "crying", amount: 0.7 }],
  [/\b(?:sighs?|breathes? out|puffs? out)\b/i, { act: "sigh", face: "disappointed", amount: 0.45 }],
  [/\b(?:slams?|bangs?|punches|kicks the)\b/i, { act: "point", face: "angry", amount: 0.8 }],
  [/\b(?:looks?|looking|stares?|glances?|turns?) (?:down|at (?:his|her|their|your|the) (?:boots?|shoes?|hands?|feet|floor|ground|grass|table|phone|paper))\b/i, { act: "head-down", face: "sad", amount: 0.3 }],
  [/\b(?:looks?|looking|glances?|stares?|turns?|gazes?) (?:away|past you|off|out|back at|over|at the (?:door|wall|window|pitch|sky|clock|stand|car|others|dressing room))\b|\bdoesn['’]t look (?:at you|up)\b|\bwon['’]t look\b/i, { act: "look-away", face: "tense", amount: 0.35 }],
  [/\b(?:leans?|leaning) (?:in|forward|over|closer|down)\b|\bcomes? closer\b|\bsteps? (?:in|closer|forward)\b/i, { act: "lean-in", face: "focused", amount: 0.45 }],
  [/\b(?:leans?|sits?|steps?|backs?) (?:back|away|off)\b/i, { act: "lean-back", face: "neutral", amount: 0.3 }],
  [/\bpoints?\b|\bpointing\b|\bjabs?\b/i, { act: "point", face: "determined", amount: 0.45 }],
  [/\bholds? (?:up )?(?:a|one|his|her|their|your) (?:hand|palm|finger)s?(?: up| out)?\b|\bputs? (?:a|his|her) hand up\b/i, { act: "palm-out", face: "focused", amount: 0.4 }],
  [/\bclaps?\b|\bapplauds?\b/i, { act: "clap", face: "proud", amount: 0.6 }],
  [/\bwaves?\b/i, { act: "wave", face: "smile", amount: 0.5 }],
  [/\b(?:goes? red|blush(?:es|ing)?|looks? embarrassed|bright red)\b/i, { act: "rub-neck", face: "embarrassed", amount: 0.8 }],
  [/\bgoes? (?:white|pale)\b|\bstops? (?:dead|talking)\b|\bfreezes?\b/i, { act: "lean-back", face: "shocked", amount: 0.55 }],
  [/\bgoes? quiet\b|\bsays nothing\b|\bdoesn['’]t (?:answer|say anything)\b|\bwaits?\b|\bsilence\b/i, { act: "none", face: "tense", amount: 0.3 }],
  [/\bshouts?\b|\byells?\b|\broars?\b|\bscreams?\b/i, { act: "point", face: "shout", amount: 0.8, how: "shout" }],
  [/\bwhispers?\b|\bmutters?\b|\bquietly\b/i, { act: "lean-in", face: "focused", amount: 0.4, how: "quiet" }],
];

/** What the words themselves say about the man who speaks them. */
const WORDS: Rule[] = [
  [/\b(?:disgrace|disgusting|how dare|shut up|get out|sack(?:ed)?|liar|lied to me|rubbish|joke\b.*\bnot|sick of|had enough|embarrass(?:ed|ing)?|pathetic)\b/i, { face: "angry", amount: 0.75, act: "point" }],
  [/\b(?:funeral|died|dying|cancer|passed away|gone now|miss (?:him|her)|heartbroken|buried)\b/i, { face: "sad", amount: 0.7, act: "head-down" }],
  [/\b(?:ashamed|don['’]t laugh|felt (?:stupid|an idiot|daft))\b/i, { face: "embarrassed", amount: 0.75, act: "rub-neck" }],
  [/\b(?:sorry|my fault|i was wrong|i let (?:you|them|him|her)|forgive|i shouldn['’]t have)\b/i, { face: "sad", amount: 0.5, act: "rub-neck" }],
  [/\b(?:proud of|well done|brilliant|magnificent|beautiful|best (?:day|night|goal|thing)|amazing|what a (?:goal|night|player))\b/i, { face: "proud", amount: 0.65, act: "nod" }],
  [/\b(?:thank(?:s| you)|cheers|lovely|glad|happy for|good lad|good man|good girl)\b/i, { face: "smile", amount: 0.55, act: "nod" }],
  [/\b(?:ha|haha|funny|joking|kidding|laugh)\b/i, { face: "laughing", amount: 0.55, act: "laugh" }],
  [/\b(?:scared|afraid|frightened|worried|nervous|can['’]t sleep|shaking)\b/i, { face: "worried", amount: 0.65, act: "rub-neck" }],
  [/\b(?:never again|last (?:chance|time|warning)|or else|don['’]t you (?:ever|dare)|i mean it|i['’]m serious|understand\?)\b/i, { face: "determined", amount: 0.65, act: "point" }],
  [/\b(?:stop|wait|hold on|hang on|slow down|careful|easy)\b/i, { face: "tense", amount: 0.45, act: "palm-out" }],
  [/^(?:listen|look|right|now then|here['’]s the thing|trust me|believe me)\b/i, { face: "determined", amount: 0.45, act: "lean-in" }],
  [/\b(?:million|thousand|wages?|money|contract|clause|offer|deal|£|bonus)\b/i, { face: "focused", amount: 0.45, act: "open-hands" }],
  [/\b(?:lost|over|finished|too late|can['’]t|won['’]t|couldn['’]t|nothing left|no chance)\b/i, { face: "disappointed", amount: 0.45, act: "shake" }],
  [/\b(?:don['’]t know|not sure|maybe|perhaps|might|who knows|suppose|whatever)\b/i, { face: "disappointed", amount: 0.25, act: "shrug" }],
  [/\b(?:please|need you|help me|need (?:a|your)|do me a)\b/i, { face: "sad", amount: 0.4, act: "open-hands" }],
  [/^(?:yes|yeah|aye|right|good|fine|deal|done|okay|ok|sure|exactly|true)\b/i, { face: "smile", amount: 0.35, act: "nod" }],
  [/^(?:no|nah|never|not a)\b/i, { face: "tense", amount: 0.4, act: "shake" }],
  [/^(?:what|eh|you what)\?/i, { face: "shocked", amount: 0.5, act: "lean-back" }],
  [/^(?:really|seriously|is that right|is it now|do you now|are you sure|you sure)\b.*\?|\b(?:who told you|says who|don['’]t believe|pull the other)\b/i, { face: "doubt", amount: 0.6, act: "chin" }],
  [/^(?:one|two|three|four|five|first|once|twice)\b/i, { face: "focused", amount: 0.35, act: "count" }],
  [/^(?:…|\.\.\.|(?:well|um|er)\b)/i, { face: "tense", amount: 0.3, act: "rub-neck" }],
];

/** A line with no strong word in it still has a shape: an order, a memory, a worry, a dry joke. Mild faces (Harry: "faces
 *  never react": a man who says fifteen plain things in a row must not look the same for all of them). */
const NAMED = "(?:(?:[A-Z][\\w'’-]+|son|lad|mate|kid|love|no|yes|well|right|so|then|and|but)[.,!]? )?";
const SHAPES: Rule[] = [
  [/^(?:hm+|mm+|wha|oh|ah|huh)\b/i, { face: "neutral", amount: 0.4, act: "chin" }],
  [/\b(?:don['’]t tell|between us|nobody (?:knows|else)|secret|keep (?:it|this) quiet|didn['’]t want (?:him|her|them|you|this lot))\b/i, { face: "tense", amount: 0.5, act: "lean-in" }],
  [/\b(?:swear|promised?|honest(?:ly)?|trust|word|believe)\b/i, { face: "determined", amount: 0.5, act: "hand-on-heart" }],
  [/\b(?:hospital|ward|ill|hurts?|sore|pain|injur\w*|limp\w*|scan|surgery|operation|worry(?:ing)?|police|lawyer|court|debts?|owes?)\b/i, { face: "worried", amount: 0.55, act: "rub-neck" }],
  [/\b(?:hated?|worst|bad|wrong|problem|trouble|tired|alone|empty|odd|strange|matters?|missed|left (?:you|me|us)|without|going without|nobody|nothing)\b/i, { face: "disappointed", amount: 0.45, act: "shake" }],
  [/\b(?:daft|silly|mad|ridiculous|suit yourself|mind you|mind\.|not a good|bet|pint|kettle|biscuits?|grandad|nickname|barber|hair|hat|fines?|rules?)\b/i, { face: "smirk", amount: 0.5, act: "shrug" }],
  [/\b(?:married|wedding|baby|birthday|best man|favourite|honoured|loved?|liked?|nice|good|great|happy|win(?:ner|s)?|won|goals?|scored?|dream|finally|alright|welcome|home)\b/i, { face: "smile", amount: 0.5, act: "open-hands" }],
  [new RegExp(`^${NAMED}(?:come|go|sit|take|tell|get|give|put|don['’]t|keep|watch|ask|bring|leave|stay|try|call|show|let|make|remember|have|meet|play|run|stand|drink|eat|read|sign|pick|turn|be|do|shut|open|close|wear|follow|off you go|last one|this way|phones|again)\\b`, "i"), { face: "determined", amount: 0.45, act: "point" }],
  [/\b(?:once|years? (?:ago|old)|used to|back then|when i was|i was|last (?:year|season|time)|ages ago|sixty|forty|thirty|twenty|since)\b/i, { face: "sad", amount: 0.3, act: "look-away" }],
  [/^i\b|^i['’]/i, { face: "neutral", amount: 0.45, act: "hand-on-heart" }],
  [/\b(?:pounds?|quid|grand|minutes?|yards?|times|hundred|ten|five|half)\b/i, { face: "focused", amount: 0.4, act: "count" }],
  [/^(?:you|your)\b/i, { face: "focused", amount: 0.5, act: "point" }],
];

/** Your answer's tone: how you say it, and how the other person takes it (before anything the story knows). */
const TONES: Record<ReplyTone, { you: Guess; them: Guess }> = {
  humble: { you: { face: "smile", amount: 0.35, act: "nod" }, them: { face: "smile", amount: 0.4, act: "nod" } },
  calm: { you: { face: "neutral", amount: 0.3, act: "open-hands" }, them: { face: "focused", amount: 0.35, act: "nod" } },
  confident: { you: { face: "smirk", amount: 0.6, act: "open-hands" }, them: { face: "smirk", amount: 0.6, act: "nod" } },
  fiery: { you: { face: "angry", amount: 0.7, act: "point" }, them: { face: "shocked", amount: 0.7, act: "lean-back" } },
  honest: { you: { face: "focused", amount: 0.5, act: "open-hands" }, them: { face: "focused", amount: 0.6, act: "nod" } },
  lie: { you: { face: "fibbing", amount: 0.75, act: "rub-neck" }, them: { face: "doubt", amount: 0.7, act: "chin" } },
  kind: { you: { face: "smile", amount: 0.65, act: "nod" }, them: { face: "smile", amount: 0.75, act: "nod" } },
  cold: { you: { face: "tense", amount: 0.55, act: "arms-folded" }, them: { face: "hurt", amount: 0.75, act: "look-away" } },
  brave: { you: { face: "determined", amount: 0.65, act: "lean-in" }, them: { face: "proud", amount: 0.65, act: "nod" } },
  reckless: { you: { face: "grin", amount: 0.6, act: "shrug" }, them: { face: "shocked", amount: 0.7, act: "shake" } },
  silent: { you: { face: "neutral", amount: 0.3, act: "look-away" }, them: { face: "doubt", amount: 0.45, act: "lean-in" } },
};

/** A quiet body for a plain line, taken in turn so the same one never plays twice running. */
const PLAIN: ActName[] = ["open-hands", "none", "nod", "open-hands", "lean-in", "none", "count", "hand-on-heart"];

const pickRule = (rules: Rule[], text: string): Guess | null => { for (const [re, g] of rules) if (re.test(text)) return { ...g }; return null; };
const clamp = (x: number) => Math.max(0, Math.min(1, x));

function noted(n: FeelNote | undefined | null): Guess | null {
  if (!n) return null;
  if (typeof n === "string") return (FACES as readonly string[]).includes(n) ? { face: n, amount: n === "neutral" ? 0.3 : 0.7 } : null;
  return { ...(n.face && (FACES as readonly string[]).includes(n.face) ? { face: n.face, amount: n.amount ?? 0.7 } : {}), ...(n.act && (ACTS as readonly string[]).includes(n.act) ? { act: n.act } : {}) };
}

/** What the page says somebody does in a caption, or null when it says nothing a body can show. `who`: his names, so
 *  "You nod." is not read as him nodding. */
export function doneBy(caption: string, who: "them" | "you", names: string[] = []): TalkFeel | null {
  const parts = caption.split(/(?<=[.!?…])\s+/);
  for (const p of parts) {
    const you = /^(?:then |and |so )?you\b/i.test(p) || /\byou (?:nod|shrug|shake|look|laugh|smile|fold|point|wave)\b/i.test(p);
    if ((who === "you") !== you) continue;
    if (who === "them" && !new RegExp(`^(?:then |and |so )?${HE}\\b`).test(p) && !names.some((n) => n && p.includes(n)) && !/\b(?:he|she|they)\b/i.test(p)) continue;
    const g = pickRule(DOES, p);
    if (g) return { face: g.face ?? "neutral", amount: g.amount ?? 0.4, act: g.act ?? "none", how: g.how ?? "say" };
  }
  return null;
}

export interface FeelInput {
  text: string;
  /** Your answer's tone (a reply), or nothing for his line. */
  tone?: ReplyTone | null;
  /** The story's own word for it. */
  feel?: FeelNote | null;
  /** What the page says about how he says it: "nodding at you", "and grins". */
  how?: string | null;
  /** The caption just before this line (what he was doing). */
  before?: string | null;
  /** Picks between equal choices; the line's place in the talk will do. */
  seed?: number;
  /** How things stand between you, -1 (hates you) … 1 (loves you): it colours a plain line. */
  warmth?: number;
}

/** The feeling of a spoken line. */
export function feelingOf(i: FeelInput): TalkFeel {
  const t = i.text.trim();
  const said = noted(i.feel);
  const shown = i.how ? pickRule(DOES, i.how) : null;
  const words = pickRule(WORDS, t);
  const shape = words ? null : pickRule(SHAPES, t);
  const tone = i.tone ? TONES[i.tone]?.you ?? null : null;
  const caps = /[A-Z]{3}/.test(t) && !/[a-z]/.test(t);
  const loud = caps || (/!/.test(t) && !!words && (words.face === "angry" || words.face === "determined"));
  const ask = /\?\s*$/.test(t);
  // a plain line: how he stands with you, a question looks at you, and the body takes its turn
  const w = i.warmth ?? 0, turn = Math.abs(i.seed ?? 0);
  const plain: Guess = ask ? { face: "focused", amount: 0.45, act: (i.seed ?? 0) % 3 === 0 ? "open-hands" : (i.seed ?? 0) % 3 === 1 ? "lean-in" : "none" }
    : { face: w > 0.35 ? (["smile", "talking", "smirk"] as const)[turn % 3] : w < -0.35 ? (["tense", "focused", "disappointed"] as const)[turn % 3] : (["talking", "focused", "smirk", "neutral"] as const)[turn % 4], amount: 0.45, act: PLAIN[turn % PLAIN.length] };
  // (a cold man does not smile at a kind word, and a friend does not scowl at a plain one)
  if (shape && w < -0.5 && (shape.face === "smile" || shape.face === "smirk")) shape.face = "tense";
  // the same shape twice running is acted another way
  if (shape && turn % 3 === 2) shape.act = PLAIN[turn % PLAIN.length];
  // what the story wrote, then how he is said to say it, then your tone, then the words, then the plain line
  const order = [said, shown, tone, words, shape, plain].filter((g): g is Guess => !!g);
  const f = <K extends "face" | "amount" | "act">(k: K): TalkFeel[K] => (order.find((g) => g[k] !== undefined)?.[k] ?? (k === "amount" ? 0.4 : k === "act" ? "none" : "neutral")) as TalkFeel[K];
  const face = f("face");
  const amount = order.find((g) => g.face === face)?.amount ?? f("amount");
  return { face, amount: clamp(amount * (/!/.test(t) ? 1.15 : 1)), act: f("act"), how: loud || shown?.how === "shout" ? "shout" : shown?.how === "quiet" || /^(?:…|\.\.\.)/.test(t) ? "quiet" : "say" };
}

export interface ReactInput {
  /** Your answer's tone and words. */
  tone?: ReplyTone | null;
  text: string;
  /** What the story does to how he sees you: a reply's `mood` (above 0 he warms, below 0 he goes cold). */
  mood?: number | null;
  /** The story's own word for how he takes it. */
  feel?: FeelNote | null;
  seed?: number;
}

/** What your answer tells him, when the words are plain enough: a joke, good news, bad news. */
const NEWS: [RegExp, Guess[]][] = [
  [/\b(?:ha|haha|joking|kidding|joke|funny|laugh|pull(?:ing)? (?:your|his|my) leg)\b/i, [{ face: "laughing", amount: 0.8, act: "laugh" }]],
  [/\b(?:died|dying|dead|cancer|funeral|passed away|out for (?:the season|months|a year|good)|snapped|ruptured|torn|broke[n]? (?:my|his|her|the) (?:leg|ankle|foot)|never play again|sacked|relegated|we lost|i(?:['’]m| am) (?:leaving|finished|done))\b/i, [{ face: "sad", amount: 0.85, act: "head-down" }, { face: "worried", amount: 0.95, act: "hands-on-head" }]],
  [/\b(?:i(?:['’]ll| will) sign|i signed|i(?:['’]ve| have) signed|signing it|i(?:['’]m| am) staying|we won|we did it|we(?:['’]re| are) (?:up|through|champions)|all clear|passed (?:it|fit)|i(?:['’]m| am) fit|she said yes|having a baby|i(?:['’]ll| will) be there|got the (?:job|part|call))\b/i, [{ face: "elated", amount: 0.85, act: "clap" }, { face: "elated", amount: 0.8, act: "laugh" }]],
];

/** How the man across from you takes your answer. */
export function reactionTo(i: ReactInput): TalkFeel {
  const said = noted(i.feel);
  const base = (i.tone ? TONES[i.tone]?.them : null) ?? { face: "focused" as const, amount: 0.35, act: "nod" as const };
  const m = i.mood ?? 0, s = Math.abs(i.seed ?? 0);
  let g: Guess = base;
  if (m > 0) g = i.tone === "brave" || i.tone === "confident" ? { face: "proud", amount: 0.75, act: "nod" } : m >= 2 ? [{ face: "grin", amount: 0.8, act: "nod" }, { face: "elated", amount: 0.75, act: "open-hands" }, { face: "laughing", amount: 0.75, act: "laugh" }][s % 3] as Guess : { face: "smile", amount: 0.75, act: s % 3 === 2 ? "open-hands" : "nod" };
  else if (m < 0) g = i.tone === "fiery" || i.tone === "reckless" ? { face: "angry", amount: 0.8, act: s % 2 ? "hands-on-hips" : "point" } : i.tone === "lie" ? { face: "doubt", amount: 0.85, act: "arms-folded" } : { face: (["disappointed", "sad", "hurt", "disappointed"] as const)[s % 4], amount: 0.8, act: (["shake", "look-away", "arms-folded", "sigh"] as const)[s % 4] };
  // plain news is taken as what it is, unless the story says he takes it the other way (or you are lying)
  const news = i.tone === "lie" ? null : NEWS.find(([re]) => re.test(i.text));
  if (news) { const n = news[1][s % news[1].length], good = ["elated", "laughing"].includes(n.face!); if (m === 0 || good === m > 0) g = n; }
  const all = [said, g].filter((x): x is Guess => !!x);
  const face = all.find((x) => x.face)?.face ?? "focused";
  return { face, amount: clamp(all.find((x) => x.face === face)?.amount ?? 0.4), act: all.find((x) => x.act !== undefined)?.act ?? "none", how: "say" };
}
