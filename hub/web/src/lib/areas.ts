/**
 * Which areas each question depends on. When the hub says "videos changed", every question that lists "videos" is asked
 * again. Kept here so the server's rules never have to be sent to the browser. tests/web.test.ts checks it against them.
 * "numbers" (views and the like) come in every hour, for every account. The lists that only show them in passing don't ask again for that, or a
 * page left open would use up the day's free allowance by itself: they take the new numbers along the next time they ask for another reason.
 */
import type { QueryName } from "../../../worker/core/areas";
import type { Area } from "../../../worker/core/kit";

export const AREAS_OF: Record<QueryName, readonly Area[]> = {
  "accounts.list": ["accounts", "results", "numbers"],
  "asks.list": ["asks", "videos", "swipes"],
  basics: ["people", "settings"],
  "board.get": ["boards", "things"],
  "board.read": ["boards", "things"],
  "boards.list": ["boards"],
  "calendar.range": ["posts", "results", "videos", "accounts"],
  "choices.list": ["settings", "videos", "swipes"],
  "comments.list": ["comments"],
  "doc.get": ["docs"],
  "doc.history": ["docs"],
  "doc.version": ["docs"],
  "docs.list": ["docs"],
  "events.list": ["events"],
  "file.links": ["files"],
  "file.look": ["files"],
  "file.way": [],
  "notes.for": ["notes", "videos"],
  "out.find": ["results", "numbers"],
  "videos.doing": ["videos", "files", "notes", "posts", "results"],
  find: ["videos", "swipes", "docs", "partners", "boards"],
  "hooks.list": ["settings"],
  "id.find": ["videos", "notes", "files", "posts", "docs"],
  "library.list": ["videos", "files", "notes"],
  "link.find": ["swipes", "results", "accounts"],
  "notebook.list": ["docs", "boards", "videos"],
  "notes.list": ["notes"],
  "partners.list": ["partners"],
  "post.get": ["posts", "accounts", "videos", "files"],
  "posts.list": ["posts", "accounts", "videos"],
  "published.get": ["results", "numbers", "comments"],
  "push.news": ["events", "posts", "accounts"],
  "results.data": ["results", "numbers", "accounts", "videos", "settings"],
  "results.pictures": ["videos"],
  "results.read": ["results", "numbers", "accounts", "videos", "settings"],
  "scripts.find": ["docs"],
  "swipe.get": ["swipes", "files"],
  "swipe.many": ["swipes", "files"],
  "swipes.list": ["swipes", "files"],
  today: ["posts", "videos", "notes", "accounts", "asks", "results"],
  usage: ["settings"],
  "video.find": ["videos", "files", "notes", "posts", "results"],
  "video.get": ["videos", "files", "notes", "posts", "docs", "boards", "swipes", "results", "numbers", "events"],
  "videos.list": ["videos", "files", "notes", "posts", "results"],
  "words.first": ["videos", "accounts"],
  "words.get": ["videos"],
};
