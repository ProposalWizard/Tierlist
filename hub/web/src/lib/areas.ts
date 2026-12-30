/**
 * Which areas each question depends on. When the hub says "videos changed", every question that lists "videos" is asked
 * again. Kept here so the server's rules never have to be sent to the browser. tests/web.test.ts checks it against them.
 *
 * A "~" stands before what a page only shows in passing: a video's name next to its views, the first words of a page in the notebook, the views on
 * a card. Every asking reads the database, and when too much was read the whole hub stops for the day, posts too: one page left open on a second
 * screen can do that by itself. So the answer is only marked as old. It is asked for again when somebody opens that page or comes back to it, when
 * they changed something themselves, and with any other news once it is an hour old.
 */
import type { QueryName } from "../../../worker/core/areas";
import type { Area } from "../../../worker/core/kit";

export const AREAS_OF: Record<QueryName, readonly (Area | `~${Area}`)[]> = {
  "accounts.list": ["accounts", "results", "numbers"],
  "asks.list": ["asks", "~videos", "~swipes"],
  basics: ["people", "settings"],
  "board.get": ["boards", "things"],
  "board.read": ["boards", "things"],
  "boards.list": ["pages", "~boards", "~videos"],
  "calendar.range": ["posts", "results", "videos", "accounts", "~numbers"],
  "choices.list": ["settings", "~videos", "~swipes"],
  "comments.list": ["comments", "~results"],
  "doc.get": ["docs"],
  "doc.history": ["docs"],
  "doc.version": ["docs"],
  "docs.list": ["docs"],
  "events.list": ["events"],
  "file.links": ["files"],
  "file.look": ["files"],
  "file.way": [],
  "notes.for": ["notes", "videos"], "notes.open": ["notes", "videos", "files", "posts", "results", "numbers"],
  "out.find": ["results", "numbers"],
  "videos.doing": ["videos", "files", "notes", "posts", "results", "~numbers"],
  find: ["~videos", "~swipes", "~docs", "~partners", "~boards"],
  "hooks.list": ["settings"],
  "id.find": ["videos", "notes", "files", "posts", "docs"],
  "share.look": ["videos", "files", "notes"],
  "library.list": ["files", "~videos", "~notes"],
  "added.list": ["videos", "files", "notes", "posts", "results", "numbers", "swipes", "pages", "docs", "boards", "partners", "people"],
  "link.find": ["swipes", "results", "accounts"],
  "notebook.list": ["pages", "~docs", "~boards", "~videos"],
  "notes.list": ["notes"],
  "partners.list": ["partners"],
  "post.get": ["posts", "accounts", "videos", "files"],
  "posts.list": ["posts", "accounts", "~videos"],
  "published.get": ["results", "numbers", "comments", "~accounts", "~videos"],
  "push.news": ["events", "posts", "accounts"],
  "results.data": ["results", "numbers", "accounts", "~videos", "~settings"],
  "results.pictures": ["~videos"],
  "results.read": ["results", "numbers", "accounts", "~videos", "~settings"],
  "scripts.find": ["~docs"],
  "swipe.get": ["swipes", "files", "~videos"],
  "swipe.many": ["swipes", "files", "~videos"],
  "swipes.list": ["swipes", "~files", "~videos"],
  today: ["posts", "videos", "accounts", "asks", "results", "~notes", "~numbers"],
  usage: ["settings"],
  "video.find": ["videos", "files", "notes", "posts", "results", "~numbers"],
  "video.get": ["videos", "files", "notes", "posts", "docs", "boards", "swipes", "results", "numbers", "events"],
  "videos.list": ["videos", "files", "notes", "posts", "results", "~numbers"],
  "words.first": ["videos", "accounts"],
  "words.get": ["videos"],
};
