/**
 * One connector, one key for each chat or bot, and every key has a job.
 * A key lets a chat or bot look at its one profile; the job decides what it can change. It is only shown the tools its job needs,
 * which also keeps it cheap: fewer tools means fewer tokens in every conversation.
 * Never given to any key: deleting for good, connecting accounts, people, keys, app keys. Those need a person on the website. Putting something away is not deleting:
 * it can be brought back, so a key may do that with what it may change. One record can go for good: a post somebody typed in by hand that never was one. The history keeps what it said.
 */
/**
 * Words in a job that are not the name of a rule. They open a rule further, and the rule itself asks for them:
 *   script  may write a video's script, and change any page of a video
 *   upload  may send versions and covers
 *   clip    may hand over a clip for a video, and files for pages, whiteboards and examples, but no version
 *   videos  may change every video, not only the ideas it brought itself
 *   team    works for everybody: it may pass on the yes of anyone who can say yes (it says whose), not only of the person the key belongs to
 */
export const JOB_WORDS = ["script", "upload", "clip", "videos", "team"] as const;
export interface KeyJob {
  name: string;
  /** Who usually gets it. */ who: string;
  /** What it can do, in honest words. tests/jobs.test.ts checks these sentences against the rules. */ says: string;
  /** What it can change: names of rules, and JOB_WORDS. null means everything a chat may do. */ may: readonly string[] | null;
  /** The only questions it may ask. Left out: all of them. */ asks?: readonly string[];
  /** Can "may pass on my yes" be offered with it? */ yes: boolean;
  /** Made by the hub itself, not offered in the list. */ hidden?: true;
}
const IDEAS = ["video.create", "swipe.save", "note.add", "video.jot", "ask.create", "ask.take", "ask.done", "ask.open"] as const;
/** Putting things away, and bringing them back. The rules look at whose they are. */
const AWAY = ["video.archive", "swipe.archive"] as const;
export const KEY_JOBS = {
  helper: { name: "Can do everything a chat may do", who: "Your own Claude", says: "Writes, plans, uploads and gets posts ready. It can put things away, but it can't delete anything for good, connect accounts or change people.", may: null, yes: true },
  social: { name: "Runs the posting", who: "Grok, or any social media bot", says: "Gets posts ready and moves them, writes the words, logs posts made by hand, adds ideas and keeps the partner list. It can't change scripts or whiteboards.", may: [...IDEAS, ...AWAY, "videos", "team", "video.update", "video.working", "words.save", "post.prepare", "post.accounts", "post.words", "post.move", "post.version", "post.note", "post.approve", "post.cancel", "post.retry", "post.handDone", "post.handSkip", "post.log", "published.remove", "published.numbers", "numbers.save", "published.match", "published.link", "read.save", "partner.save"], yes: true },
  maker: { name: "Makes videos", who: "A creator bot", says: "Writes scripts, plans on the whiteboard, uploads versions, answers notes, saves examples and logs what somebody posted by hand. It can't book, change or approve posts.", may: [...IDEAS, ...AWAY, "videos", "script", "upload", "post.handDone", "published.match", "video.update", "video.working", "video.example", "words.save", "doc.save", "doc.belong", "board.open", "board.create", "board.rename", "board.put", "board.take", "board.write", "file.start", "version.note", "note.edit", "note.done", "swipe.update", "swipe.write", "doc.archive", "board.archive", "post.log", "published.remove", "published.link", "published.numbers"], yes: false },
  game: { name: "Brings game news", who: "A game dev bot", says: "Adds video ideas from the game, hands over clips, leaves notes, saves examples and writes pages. It can change an idea it brought until somebody else works on it. It can't change other videos, or touch posts.", may: [...IDEAS, ...AWAY, "clip", "file.start", "video.update", "doc.save", "doc.archive"], yes: false },
  scout: { name: "Finds ideas and people", who: "A bot that looks around", says: "Saves examples and says why they work, adds ideas, leaves notes, writes pages and keeps the list of creators to work with. It can change an idea it brought until somebody else works on it. It can't change other videos, or touch posts.", may: [...IDEAS, ...AWAY, "video.update", "swipe.update", "swipe.write", "doc.save", "doc.archive", "partner.save"], yes: false },
  look: { name: "Only looks", who: "A bot you are trying out", says: "Can read everything in this profile and change nothing.", may: [], yes: false },
  button: { name: "Saves examples", who: "The browser button", says: "Saves the page you are on to the swipe file. It also reads people's names and your lists, and nothing else.", may: ["swipe.save", "file.start"], asks: ["swipe.get", "basics"], yes: false, hidden: true },
} as const satisfies Record<string, KeyJob>;
export type KeyJobId = keyof typeof KEY_JOBS;
export const KEY_JOB_IDS = Object.keys(KEY_JOBS) as [KeyJobId, ...KeyJobId[]];
export const keyJob = (id: KeyJobId): KeyJob => KEY_JOBS[id];
/** What a key with this job is cut down to. "look" stands for every question. null means no cut. */
export const onlyFor = (id: KeyJobId): string[] | null => { const j = keyJob(id); return j.may ? [...(j.asks ?? ["look"]), ...j.may] : null; };
