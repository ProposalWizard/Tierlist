/**
 * MORE COMMENTARY, AND NO REPEATS (Mikey, 27 Sep 2026: "I am still seeing a
 * lot of the same commentary… it shouldn't do that").
 *
 * Measured before: 25.7 lines a match, 8.9 of them repeats (35%) — the quiet
 * and missed-chance banks had 8 lines each, picked at random with no memory.
 * This file adds lines to every bank, and `pickFresh` stops a line coming
 * back while unused ones are left.
 *
 * `{club}` is your club's short name, `{role}` the team-mate who has it.
 */

/** Put a club's name in a line: "a {club} volley" is "an Arsenal volley". */
export function fillClub(text: string, club: string): string {
  const vowel = /^[aeiou]/i.test(club) && !/^(uni|eu)/i.test(club);
  return text.replace(/\b([Aa]) \{club\}/g, (_, a: string) => `${a}${vowel ? "n" : ""} {club}`).replaceAll("{club}", club);
}

/** A line's short code, for remembering it between matches (commentaryMemory.ts). */
export function lineCode(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}

/**
 * Pick a line that hasn't been used recently. Draws exactly ONE random
 * number, the same as a plain pick, so nothing else in a seeded match moves:
 * if that line was used recently it steps on to the next unused one. When every
 * line has been used, the one heard longest ago comes back.
 *
 * `earlier` (card M14): the codes of lines from your last few matches, oldest
 * first. They come back only when nothing fresher is left.
 */
export function pickFresh(pool: string[], rng: () => number, recent: string[], keep = 90, earlier?: readonly string[]): string {
  const n = pool.length;
  const start = Math.min(n - 1, Math.floor(rng() * n));
  /** -1: never heard. Otherwise the bigger, the more recent. */
  const heard = (l: string) => {
    const now = recent.lastIndexOf(l);
    if (now >= 0) return now + (earlier?.length ?? 0);
    return earlier?.length ? earlier.lastIndexOf(lineCode(l)) : -1;
  };
  let chosen = pool[start], best = Infinity;
  for (let k = 0; k < n && best > -1; k++) {
    const cand = pool[(start + k) % n];
    const h = heard(cand);
    if (h < best) { best = h; chosen = cand; }
  }
  recent.push(chosen);
  if (recent.length > keep) recent.splice(0, recent.length - keep);
  return chosen;
}

export const EXTRA_QUIET_USER = [
  "{club} in midfield, having a look.",
  "Plenty of the ball for {club}. Plenty of it sideways.",
  "One-two from {club}. No room for the two.",
  "{club} throw. Long way up the pitch.",
  "{club} start again. Back to the centre-half.",
  "Down the left go {club}.",
  "{club} try the right this time.",
  "Oh, {club}. That's straight to the other team.",
  "Loose ball... {club} get there. Just.",
  "Free kick, {club}. Halfway line. Don't get excited.",
  "{club}'s full-back's gone again. He never stops.",
  "It's all {club}, this. All {club}.",
  "{club} take their time. And a bit more time.",
  "Nice little flick from {club}. Didn't come off.",
  "{club} go all the way back to the keeper. There's a groan.",
  "{club} win it back high up. Ooh. No.",
  "Long one from {club}. Nobody home.",
  "{club} have had loads of it. Loads.",
  "{club} down the wing. Cross... blocked.",
  "Good tackle. {club} fans enjoyed that.",
  "{club} take the throw short. And lose it.",
  "{club} keep coming. They do keep coming.",
];
export const EXTRA_QUIET_OPP = [
  "They've got it in midfield. Having a look.",
  "Plenty of the ball for them. Plenty of it sideways.",
  "They try a one-two round the box. No room for the two.",
  "Their throw. Long way up the pitch.",
  "They start again. Back to the centre-half.",
  "Down the left they go.",
  "They try the right this time.",
  "Oh, that's a gift. They've given that straight back.",
  "Loose ball... they get there. Just.",
  "Free kick to them. Halfway line. Nothing in it.",
  "Their full-back's gone again. He never stops.",
  "It's all them, this. Nobody can get out.",
  "They take their time. And a bit more time.",
  "Nice little flick from them. Didn't come off.",
  "They go all the way back to their keeper. There's a groan.",
  "They win it back high up. Ooh. No.",
  "Long one from them. Nobody home.",
  "They've had loads of it. Loads.",
  "They're down the wing. Cross... blocked.",
  "Good tackle, that. Their lot enjoyed it.",
  "They take the throw short. And lose it.",
  "They keep coming. They do keep coming.",
];

export const EXTRA_MISS_USER = [
  "Ooh. Just past the post from {club}.",
  "{club} header... off the bar!",
  "{club} are in... straight at him. Straight at him!",
  "Oh, {club}. Twelve yards out, and he's scuffed it.",
  "{club} let fly... beaten away.",
  "Penalty? {club} want one. Ref says no.",
  "Low one from {club}. The keeper's down to it.",
  "{club} on the volley... row Z.",
  "It's bouncing about in there! {club}... cleared. How?",
  "{club} shoot... it's hit somebody. Just wide.",
  "{club} from close in... how's he saved that?",
  "{club} go for the chip... and that's over everything.",
  "Side netting from {club}. Half the ground thought it was in.",
  "{club} free kick... tipped over!",
];
export const EXTRA_MISS_OPP = [
  "Ooh. That's just past the post from them.",
  "Their header... off the bar!",
  "They're in... straight at the keeper. Phew.",
  "Twelve yards out, and they've scuffed it. Phew.",
  "They let fly... beaten away.",
  "Penalty? They want one. Ref says no.",
  "Low one from them. The keeper's down to it.",
  "They hit it on the volley... row Z.",
  "It's bouncing about in there! They... cleared. How?",
  "They shoot... it's hit somebody. Just wide.",
  "They're right on top of him... how's he saved that?",
  "They go for the chip... and that's over everything.",
  "Side netting. Their lot thought it was in.",
  "Their free kick... tipped over!",
];

/** Your side's goal, named: `{name}` is the scorer. */
export const GOAL_LINES = [
  "⚽ {name} scores!",
  "⚽ GOAL! {name}!",
  "⚽ {name}'s got one!",
  "⚽ {name} puts it away!",
  "⚽ It's in! {name}!",
  "⚽ {name}! What a finish!",
  "⚽ It's {name}! He's scored!",
  "⚽ {name} makes no mistake!",
];
export const ASSIST_LINES = [
  "🎯 {name} set it up.",
  "🎯 Good ball from {name}.",
  "🎯 {name} with the pass.",
  "🎯 {name} laid it on.",
  "🎯 That's all {name}, that goal.",
];

/** Extra lines for the per-chance commentary pools, keyed like the pools. */
export const EXTRA_BUILDUP: Record<string, string[]> = {
  one_on_one: [
    "Nobody near him. The keeper's got to come.",
    "Where's the defence gone? He's in!",
    "No flag. There's no flag! Go on...",
    "He's away from them. He's away...",
    "Big chance, this. Big, big chance.",
  ],
  tight_angle: [
    "He's nearly run out of pitch.",
    "Cross it? No. He's looking at goal.",
    "You don't shoot from there. Do you?",
    "He can see about a foot of that goal.",
  ],
  long_range: [
    "They've backed off him. They've all backed off.",
    "He's got room. He's had a look up...",
    "They're all shouting shoot at him.",
    "Miles out. Doesn't seem bothered.",
  ],
  volley: [
    "It's dropping. It's dropping for him...",
    "That's sat up. Oh, that's sat up.",
    "Nobody's picked him up. Nobody!",
    "Not easy, this. Not easy at all.",
  ],
  header: [
    "It's hanging. It's hanging up there...",
    "There's a crowd in there. Who wants it?",
    "He's got a run on them here.",
    "He's lost his man. He's lost him!",
  ],
  cutback: [
    "He's round the full-back. He's round him.",
    "There's a man free. There's a man free in the middle!",
    "Look up. Look up...",
    "Oh, that's a good run. Now find somebody.",
  ],
  byline_cross: [
    "Who's in there? Anybody?",
    "The full-back's given him the outside. Don't do that.",
    "He's looking. He's still looking...",
    "He can put one in here, if he likes.",
  ],
  through_ball: [
    "Play it now. Now. Now!",
    "He's got his head up...",
    "That centre-half's asleep. He's fast asleep.",
    "There's a man on the shoulder. Is he on? He's on.",
  ],
  midfield_pass: [
    "Round the middle. Nothing doing.",
    "Somebody show for him.",
    "He can walk with that, if he wants.",
    "Keeps his foot on it.",
  ],
  penalty: [
    "The keeper's saying something. Don't listen to him.",
    "Oh, it's gone quiet. It's gone very quiet.",
    "Everybody out of the box, please. Everybody.",
    "He's looking at one corner. He's looking at it too much.",
  ],
  free_kick: [
    "The keeper's still moving his wall about.",
    "He's stood over it. He wants this.",
    "Daft one to give away, that.",
    "He's looking at the top corner. We can all see him looking.",
  ],
  corner: [
    "Up goes the arm. I never know what that means.",
    "The keeper wants a bit of room. He's not getting any.",
    "They're all at it in there. Shirts, everything.",
    "Get it past the first man. Please.",
  ],
  buildup: [
    "They're on to him. Quick...",
    "He turns. He's got time, actually.",
    "Slowly, this. Slowly.",
    "He's pointing. Go on, then, somebody go.",
  ],
};

export const EXTRA_STRIKE: Record<string, string[]> = {
  one_on_one: ["Picks his spot...", "He's hit it early!", "Round him? No. He's hit it!", "Now!"],
  tight_angle: ["Well, he's tried it!", "Squeezes it...", "He's only gone and hit it!"],
  long_range: ["What's he doing? Oh, hang on...", "That's moving. That's moving!", "He's had a pop..."],
  volley: ["Doesn't wait for it!", "Oh, what a thing to try!", "Whack!"],
  header: ["Up above the lot of them!", "Off the forehead...", "He's won it!"],
  cutback: ["Rolls it back...", "Looks for somebody...", "Cuts it back. Is there anybody?"],
  byline_cross: ["Big cross...", "Hangs it up...", "In towards the middle..."],
  through_ball: ["He's seen him. He's seen him!", "Run. Run!", "Nice idea..."],
  midfield_pass: ["And again.", "Nice and simple.", "There it goes."],
  penalty: ["In he runs...", "Goes...", "Whack!"],
  free_kick: ["Here it comes...", "Whips it...", "Good contact..."],
  corner: ["Here's the corner...", "Big ball in...", "Put it on somebody's head..."],
  buildup: ["Off it goes...", "He's seen something...", "Up there somewhere..."],
};

export const EXTRA_RECEIVED = [
  "has a look up...",
  "gets it out of his feet...",
  "kills it. Lovely...",
  "turns with it...",
  "has got time here...",
  "steadies himself...",
];

export const EXTRA_RECEIVER_SHOT = [
  "first time!",
  "doesn't wait!",
  "swings at it!",
  "lets go!",
  "must score!",
  "has hit that!",
];

export const EXTRA_RESULT_SELF: Record<string, string[]> = {
  goal: ["GOAL! Listen to that. Just listen.", "He's scored! He's only gone and scored!", "GOAL! No stopping that. No stopping that!", "It's there! It is there! Oh, get in!"],
  rebound: ["GOAL! First one there. Nobody else moved!", "He's missed... he hasn't! Second go! GOAL!"],
  saved: ["No! Saved! He had his arm half up.", "Big hand. Big, big hand.", "The keeper's gone the right way. Saved."],
  caught: ["Into his arms. Thank you very much.", "The keeper's barely had to move."],
  tipped: ["That was in! That was in, and he's got to it.", "Pushed away. How's he got there?"],
  over: ["Over the bar. He's having a look at the grass.", "That's in the car park.", "Get your head over it. Over the bar."],
  post: ["That is still shaking.", "The post! How's that not gone in?"],
  wide: ["Nope. Wide.", "He's missed! He's missed it!", "Wide. He'll see that one again tonight."],
  blocked: ["Hit the defender. He knew nothing about it.", "Blocked. That'll leave a mark."],
  tackled: ["Nicked off his toe!", "Good defending, that. Fair play."],
  out: ["Goal kick. Never mind.", "Straight out. Nobody near it."],
  short: ["Oh, he's scuffed it.", "That's never getting there."],
  offside: ["No, no. Flag.", "The linesman's not having it."],
};

export const EXTRA_RESULT_TEAMMATE: Record<string, string[]> = {
  goal: ["GOAL! {role}! Half of that's the pass. More than half.", "It's there! {role}'s put it away!", "GOAL! {role}! Go and thank him. Go on, go and thank him!"],
  rebound: ["{role} gets there first! GOAL!"],
  saved: ["Good save. What more can {role} do?", "{role}'s hit that well. It's been saved better."],
  caught: ["{role}'ll want that one back.", "Easy for the keeper. Oh, {role}."],
  tipped: ["{role}... tipped away! Oh, that's a save."],
  over: ["Over. {role} had all day.", "{role} leans back. Up it goes."],
  post: ["Woodwork! {role} can't believe it!", "Oh, {role}! It's come back off the frame!"],
  wide: ["Wide from {role}. What a ball, though.", "{role}... wide. That was the chance."],
  blocked: ["{role} hits it straight into a defender.", "Somebody's thrown himself in front of {role}."],
  tackled: ["{role} wanted one more touch. Gone."],
  offside: ["{role} was off. He knows he was off."],
  out: ["That's gone out off {role}."],
  short: ["{role} hasn't got hold of that at all."],
};
