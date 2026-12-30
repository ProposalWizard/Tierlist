/**
 * The first step of the storage form is what the real hub was made with. A profile that exists never runs it again, so a change to it would
 * reach new profiles only, and every older one would miss it without a word. Anything new goes into a step of its own at the end of the list.
 */
import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { BOOK_MIGRATIONS } from "../worker/core/book";
import { MIGRATIONS } from "../worker/core/schema";

/** What the step does: its statements, without comments and without how they are laid out. */
const print = (sql: string) => createHash("sha256").update(sql.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/--[^\n]*/g, " ").replace(/\s+/g, " ").trim()).digest("hex").slice(0, 16);
const SENTENCE = "The real hub already has this step. Leave it as it was, and add a new step at the end of the list.";
/** One line for each step that has gone live, oldest first. After a deploy with a new step, add its print here. */
const LIVE = { space: ["d5ca8925fe090c71", "bb4c1b68a55e379f", "81d94aaae977bdab", "45e3247b52435a52", "95294aeb06247bd8", "a225759fa4599b30", "fe7e11b037260c99", "7f86550ddd2a343f"], book: ["d0e3a33aca85e49f"] };

test.each(LIVE.space.map((p, i) => [i + 1, p] as const))("step %i of a profile's storage is as it went live", (n, p) => { expect(print(MIGRATIONS[n - 1]!), SENTENCE).toBe(p); });
test.each(LIVE.book.map((p, i) => [i + 1, p] as const))("step %i of the address book's storage is as it went live", (n, p) => { expect(print(BOOK_MIGRATIONS[n - 1]!), SENTENCE).toBe(p); });
