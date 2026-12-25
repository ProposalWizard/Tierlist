/**
 * One connector, one key for each chat or bot, and every key has a job.
 * A key lets a chat or bot look at its one profile; the job decides what it can change. It is only shown the tools its job needs,
 * which also keeps it cheap: fewer tools means fewer tokens in every conversation.
 * Never given to any key: deleting, connecting accounts, people, keys, app keys. Those need a person on the website.
 */
export interface KeyJob {
  name: string;
  /** Who usually gets it. */ who: string;
  /** What it can do, in honest words. tests/jobs.test.ts checks these sentences against the rules. */ says: string;
  /** What it can change. null means everything a chat may do. "script" lets it write a video's script; "upload" lets it send new versions. */ may: readonly string[] | null;
  /** The only questions it may ask. Left out: all of them. */ asks?: readonly string[];
  /** Can "may pass on my yes" be offered with it? */ yes: boolean;
  /** Made by the hub itself, not offered in the list. */ hidden?: true;
}
const IDEAS = ["video.create", "swipe.save", "note.add", "ask.create", "ask.take", "ask.done"] as const;
export const KEY_JOBS = {
  helper: { name: "Can do everything a chat may do", who: "Your own Claude", says: "Writes, plans, uploads and gets posts ready. It can't connect accounts, change people or empty anything.", may: null, yes: true },
  social: { name: "Runs the posting", who: "Grok, or any social media bot", says: "Gets posts ready and moves them, writes the words, logs posts made by hand, adds ideas and keeps the partner list. It can't change scripts or whiteboards.", may: [...IDEAS, "video.update", "video.working", "words.save", "post.prepare", "post.accounts", "post.words", "post.move", "post.version", "post.note", "post.approve", "post.cancel", "post.retry", "post.handDone", "post.handSkip", "post.log", "published.numbers", "published.match", "published.link", "read.save", "partner.save"], yes: true },
  maker: { name: "Makes videos", who: "A creator bot", says: "Writes scripts, plans on the whiteboard, uploads versions, answers notes and saves examples. It can't touch posts.", may: [...IDEAS, "script", "upload", "video.update", "video.working", "video.example", "words.save", "doc.save", "doc.belong", "board.open", "board.create", "board.rename", "board.put", "board.take", "board.write", "file.start", "version.note", "note.edit", "note.done", "swipe.update", "swipe.write"], yes: false },
  game: { name: "Brings game news", who: "A game dev bot", says: "Adds video ideas from the game, leaves notes, saves examples and writes pages. It can't touch posts, or change a video that is already there.", may: [...IDEAS, "doc.save"], yes: false },
  scout: { name: "Finds ideas and people", who: "A bot that looks around", says: "Saves examples and says why they work, adds ideas, writes pages and keeps the list of creators to work with. It can't touch posts, or change a video that is already there.", may: [...IDEAS, "swipe.update", "swipe.write", "doc.save", "partner.save"], yes: false },
  look: { name: "Only looks", who: "A bot you are trying out", says: "Can read everything in this profile and change nothing.", may: [], yes: false },
  button: { name: "Saves examples", who: "The browser button", says: "Saves the page you are on to the swipe file. It sees nothing else.", may: ["swipe.save", "file.start"], asks: ["swipe.get", "basics"], yes: false, hidden: true },
} as const satisfies Record<string, KeyJob>;
export type KeyJobId = keyof typeof KEY_JOBS;
export const KEY_JOB_IDS = Object.keys(KEY_JOBS) as [KeyJobId, ...KeyJobId[]];
export const keyJob = (id: KeyJobId): KeyJob => KEY_JOBS[id];
/** What a key with this job is cut down to. "look" stands for every question. null means no cut. */
export const onlyFor = (id: KeyJobId): string[] | null => { const j = keyJob(id); return j.may ? [...(j.asks ?? ["look"]), ...j.may] : null; };
