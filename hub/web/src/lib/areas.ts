/**
 * Which areas each question depends on. When the hub says "videos changed", every question that lists "videos" is asked
 * again. Kept here so the server's rules never have to be sent to the browser. tests/web.test.ts checks it against them.
 */
import type { QueryName } from "../../../worker/core/areas";
import type { Area } from "../../../worker/core/kit";

export const AREAS_OF: Record<QueryName, readonly Area[]> = {
  "accounts.list": ["accounts", "results"],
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
  find: ["videos", "swipes", "docs", "partners"],
  "hooks.list": ["settings"],
  "id.find": ["videos", "notes", "files", "posts", "docs"],
  "library.list": ["videos", "files", "notes"],
  "link.find": ["swipes", "results", "accounts"],
  "notebook.list": ["docs", "boards", "videos"],
  "notes.list": ["notes"],
  "partners.list": ["partners"],
  "post.get": ["posts", "accounts", "videos", "files"],
  "posts.list": ["posts", "accounts", "videos"],
  "published.get": ["results", "comments"],
  "results.data": ["results", "accounts", "videos", "settings"],
  "results.read": ["results", "accounts", "videos", "settings"],
  "scripts.find": ["docs"],
  "swipe.get": ["swipes", "files"],
  "swipe.many": ["swipes", "files"],
  "swipes.list": ["swipes", "files"],
  today: ["posts", "videos", "notes", "accounts", "asks", "results"],
  usage: ["settings"],
  "video.find": ["videos", "files", "notes", "posts", "results"],
  "video.get": ["videos", "files", "notes", "posts", "docs", "boards", "swipes", "results", "events"],
  "videos.list": ["videos", "files", "notes", "posts", "results"],
  "words.first": ["videos", "accounts"],
  "words.get": ["videos"],
};
