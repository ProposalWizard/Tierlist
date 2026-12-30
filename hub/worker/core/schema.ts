/** The profile's database, as numbered steps. NEVER edit a step that has shipped: add a new one at the end. */
export const MIGRATIONS: string[] = [
  /* 1 */ `
CREATE TABLE people (id TEXT PRIMARY KEY, name TEXT NOT NULL, colour TEXT NOT NULL, role TEXT NOT NULL, canApprove INTEGER NOT NULL DEFAULT 0, goneAt INTEGER);
/* auto: a video or an example brought the word in, nobody put it on the list. It goes again with the last one that uses it. */
CREATE TABLE lists (kind TEXT NOT NULL, value TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0, auto INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (kind, value)) WITHOUT ROWID;

CREATE TABLE videos (id TEXT PRIMARY KEY, kind TEXT NOT NULL, num INTEGER NOT NULL, code TEXT NOT NULL, title TEXT NOT NULL, stage TEXT NOT NULL, who TEXT,
  hook TEXT, series TEXT, audience TEXT, note TEXT, planDate TEXT, planTime TEXT, planAccounts TEXT, words TEXT,
  approvedVersionId TEXT, latestVersionId TEXT, coverId TEXT, swipeId TEXT,
  by TEXT NOT NULL, via TEXT NOT NULL, label TEXT, at INTEGER NOT NULL, changedAt INTEGER NOT NULL, stageAt INTEGER NOT NULL, archivedAt INTEGER);
CREATE UNIQUE INDEX videos_code ON videos (kind, num);
CREATE INDEX videos_plan ON videos (planDate);

CREATE TABLE files (id TEXT PRIMARY KEY, key TEXT NOT NULL, name TEXT NOT NULL, type TEXT NOT NULL, bytes INTEGER, kind TEXT NOT NULL, width INTEGER, height INTEGER, seconds REAL,
  state TEXT NOT NULL, what TEXT, up TEXT, by TEXT NOT NULL, via TEXT NOT NULL, label TEXT, at INTEGER NOT NULL, readyAt INTEGER);
CREATE TABLE versions (id TEXT PRIMARY KEY, videoId TEXT NOT NULL, n INTEGER NOT NULL, files TEXT NOT NULL, posterId TEXT, sheetId TEXT, note TEXT, seconds REAL, width INTEGER, height INTEGER,
  by TEXT NOT NULL, via TEXT NOT NULL, label TEXT, at INTEGER NOT NULL, approvedBy TEXT, approvedAt INTEGER, approvedVia TEXT);
CREATE UNIQUE INDEX versions_n ON versions (videoId, n);

CREATE TABLE docs (id TEXT PRIMARY KEY, videoId TEXT, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, rev INTEGER NOT NULL, by TEXT NOT NULL, via TEXT NOT NULL, label TEXT, at INTEGER NOT NULL,
  changedBy TEXT NOT NULL, changedVia TEXT NOT NULL, changedAt INTEGER NOT NULL, archivedAt INTEGER, changedLabel TEXT);
CREATE INDEX docs_video ON docs (videoId);
CREATE TABLE docRevs (id TEXT PRIMARY KEY, docId TEXT NOT NULL, rev INTEGER NOT NULL, body TEXT NOT NULL, by TEXT NOT NULL, via TEXT NOT NULL, at INTEGER NOT NULL, label TEXT);
CREATE INDEX docRevs_doc ON docRevs (docId, rev);
CREATE TABLE boards (id TEXT PRIMARY KEY, videoId TEXT, title TEXT NOT NULL, by TEXT NOT NULL, via TEXT NOT NULL DEFAULT 'site', label TEXT, at INTEGER NOT NULL, changedAt INTEGER NOT NULL, archivedAt INTEGER);
CREATE INDEX boards_video ON boards (videoId);
CREATE TABLE boardItems (id TEXT PRIMARY KEY, boardId TEXT NOT NULL, kind TEXT NOT NULL, x REAL NOT NULL, y REAL NOT NULL, w REAL NOT NULL, h REAL NOT NULL, z REAL NOT NULL, data TEXT NOT NULL,
  by TEXT NOT NULL, changedAt INTEGER NOT NULL, goneAt INTEGER);
CREATE INDEX boardItems_board ON boardItems (boardId, changedAt);

/* joinedTo: where a joined example went. lookAt: when its link is next looked up, lookedAt: when that last happened. titleGuess: the line in the
   activity log that still holds the hub's own guess at its title. swipeLinks: every link that leads to one example, short ones too. */
CREATE TABLE swipes (id TEXT PRIMARY KEY, url TEXT, platform TEXT NOT NULL, title TEXT NOT NULL, author TEXT, authorUrl TEXT, externalId TEXT, thumbId TEXT, thumbUrl TEXT, fileId TEXT, sheetId TEXT, note TEXT, tags TEXT,
  kind TEXT, hook TEXT, seconds REAL, views INTEGER, state TEXT NOT NULL, stateNote TEXT, read TEXT, readBy TEXT, readAt INTEGER, by TEXT NOT NULL, via TEXT NOT NULL, label TEXT, at INTEGER NOT NULL, archivedAt INTEGER, joinedTo TEXT,
  lookAt INTEGER, lookTries INTEGER, lookedAt INTEGER, titleGuess INTEGER);
CREATE INDEX swipes_url ON swipes (url);
CREATE INDEX swipes_post ON swipes (platform, externalId);
CREATE INDEX swipes_look ON swipes (lookAt) WHERE lookAt IS NOT NULL;
CREATE TABLE swipeLinks (link TEXT PRIMARY KEY, swipeId TEXT NOT NULL) WITHOUT ROWID;
CREATE TABLE videoSwipes (videoId TEXT NOT NULL, swipeId TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (videoId, swipeId)) WITHOUT ROWID;
CREATE INDEX videoSwipes_swipe ON videoSwipes (swipeId);

/* page: which picture of a static the note is on, counted from 0 */
CREATE TABLE notes (id TEXT PRIMARY KEY, videoId TEXT NOT NULL, versionId TEXT NOT NULL, page INTEGER, atS REAL, toS REAL, x REAL, y REAL, drawing TEXT, text TEXT NOT NULL, by TEXT NOT NULL, via TEXT NOT NULL, label TEXT,
  at INTEGER NOT NULL, doneBy TEXT, doneAt INTEGER, parentId TEXT);
CREATE INDEX notes_video ON notes (videoId);

CREATE TABLE groups (id TEXT PRIMARY KEY, name TEXT NOT NULL, sort INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE TABLE accounts (id TEXT PRIMARY KEY, groupId TEXT NOT NULL, platform TEXT NOT NULL, name TEXT NOT NULL, handle TEXT, url TEXT, pictureId TEXT, pictureUrl TEXT, how TEXT NOT NULL, externalId TEXT,
  state TEXT NOT NULL, stateNote TEXT, can TEXT, target TEXT, times TEXT, words TEXT, sort INTEGER NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL,
  connectedBy TEXT, connectedAt INTEGER, syncedAt INTEGER, syncNote TEXT, archivedAt INTEGER);
CREATE TABLE secrets (name TEXT PRIMARY KEY, sealed TEXT NOT NULL, hint TEXT, by TEXT NOT NULL, at INTEGER NOT NULL, endsAt INTEGER) WITHOUT ROWID;

CREATE TABLE posts (id TEXT PRIMARY KEY, videoId TEXT NOT NULL, versionId TEXT NOT NULL, kind TEXT NOT NULL, state TEXT NOT NULL, at INTEGER, note TEXT, repeatOk INTEGER NOT NULL DEFAULT 0, pinned INTEGER NOT NULL DEFAULT 0,
  approvedBy TEXT, approvedAt INTEGER, approvedHow TEXT, approvedPrint TEXT, by TEXT NOT NULL, via TEXT NOT NULL, label TEXT, madeAt INTEGER NOT NULL, changedAt INTEGER NOT NULL, doneAt INTEGER);
CREATE INDEX posts_at ON posts (at);
CREATE INDEX posts_video ON posts (videoId);
CREATE TABLE targets (id TEXT PRIMARY KEY, postId TEXT NOT NULL, accountId TEXT NOT NULL, words TEXT NOT NULL, options TEXT, edited INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL, step TEXT,
  tries INTEGER NOT NULL DEFAULT 0, error TEXT, externalId TEXT, link TEXT, doneAt INTEGER, changedAt INTEGER NOT NULL);
CREATE UNIQUE INDEX targets_one ON targets (postId, accountId);
CREATE INDEX targets_account ON targets (accountId);
CREATE INDEX targets_step ON targets (accountId) WHERE step IS NOT NULL;

/* post: one account's own words and settings for a video, kept before there is a post */
CREATE TABLE videoWords (videoId TEXT NOT NULL, accountId TEXT NOT NULL, words TEXT, options TEXT, by TEXT NOT NULL, via TEXT NOT NULL, label TEXT, at INTEGER NOT NULL, PRIMARY KEY (videoId, accountId)) WITHOUT ROWID;

CREATE TABLE published (id TEXT PRIMARY KEY, accountId TEXT NOT NULL, videoId TEXT, versionId TEXT, targetId TEXT, source TEXT NOT NULL, externalId TEXT, link TEXT, kind TEXT NOT NULL, title TEXT NOT NULL,
  caption TEXT, thumb TEXT, seconds REAL, at INTEGER NOT NULL, views INTEGER, likes INTEGER, comments INTEGER, shares INTEGER, saves INTEGER, reach INTEGER, follows INTEGER, avgPct REAL, avgSeconds REAL,
  minutes REAL, impressions INTEGER, clickRate REAL, skipRate REAL, v1 INTEGER, v3 INTEGER, v7 INTEGER, v28 INTEGER, numbersAt INTEGER, hitAt INTEGER, goneAt INTEGER, by TEXT, alone INTEGER);
CREATE UNIQUE INDEX published_ext ON published (accountId, externalId);
CREATE INDEX published_at ON published (at);
CREATE INDEX published_video ON published (videoId);
CREATE INDEX published_target ON published (targetId);
CREATE TABLE snaps (publishedId TEXT NOT NULL, at INTEGER NOT NULL, views INTEGER, likes INTEGER, comments INTEGER, shares INTEGER, saves INTEGER, reach INTEGER, avgPct REAL, PRIMARY KEY (publishedId, at)) WITHOUT ROWID;
CREATE TABLE days (accountId TEXT NOT NULL, day TEXT NOT NULL, followers INTEGER, views INTEGER, reach INTEGER, minutes REAL, PRIMARY KEY (accountId, day)) WITHOUT ROWID;
CREATE TABLE details (publishedId TEXT NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (publishedId, kind)) WITHOUT ROWID;
CREATE TABLE comments (id TEXT PRIMARY KEY, publishedId TEXT NOT NULL, externalId TEXT NOT NULL, author TEXT NOT NULL, text TEXT NOT NULL, likes INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL,
  replies INTEGER NOT NULL DEFAULT 0, replied INTEGER NOT NULL DEFAULT 0, hiddenAt INTEGER);
CREATE UNIQUE INDEX comments_ext ON comments (publishedId, externalId);

CREATE TABLE partners (id TEXT PRIMARY KEY, name TEXT NOT NULL, platform TEXT, link TEXT, contact TEXT, followers INTEGER, idea TEXT, state TEXT NOT NULL, who TEXT, by TEXT NOT NULL, via TEXT NOT NULL, label TEXT, at INTEGER NOT NULL,
  changedAt INTEGER NOT NULL, archivedAt INTEGER);
CREATE TABLE reads (id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, data TEXT, fromDay TEXT, toDay TEXT, by TEXT NOT NULL, via TEXT NOT NULL, label TEXT, at INTEGER NOT NULL);
/* forId: left for the Claude of this person. forLabel: left for one chat or bot, by its name. */
CREATE TABLE asks (id TEXT PRIMARY KEY, kind TEXT NOT NULL, videoId TEXT, swipeId TEXT, forId TEXT, forLabel TEXT, text TEXT NOT NULL, state TEXT NOT NULL, by TEXT NOT NULL, via TEXT NOT NULL DEFAULT 'site', label TEXT, at INTEGER NOT NULL, takenBy TEXT, takenAt INTEGER, doneAt INTEGER, answer TEXT);
CREATE INDEX asks_state ON asks (state);
CREATE TABLE events (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, kind TEXT NOT NULL, by TEXT NOT NULL, via TEXT NOT NULL, label TEXT, text TEXT, videoId TEXT, postId TEXT, accountId TEXT, data TEXT);
CREATE INDEX events_video ON events (videoId);
CREATE INDEX events_at ON events (at);
CREATE TABLE savedViews (id TEXT PRIMARY KEY, name TEXT NOT NULL, screen TEXT NOT NULL, data TEXT NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE rules (id TEXT PRIMARY KEY, data TEXT NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE hooks (id TEXT PRIMARY KEY, name TEXT NOT NULL, url TEXT NOT NULL, kinds TEXT NOT NULL, format TEXT NOT NULL, sealed TEXT, isOn INTEGER NOT NULL DEFAULT 1, by TEXT NOT NULL, at INTEGER NOT NULL, lastAt INTEGER, lastState TEXT);
CREATE TABLE jobs (id TEXT PRIMARY KEY, kind TEXT NOT NULL, key TEXT NOT NULL, runAt INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, data TEXT, busyUntil INTEGER);
CREATE INDEX jobs_run ON jobs (runAt);
CREATE INDEX jobs_busy ON jobs (busyUntil) WHERE busyUntil IS NOT NULL;

/* service: what has been let out to phones, so nobody hears about one thing twice (worker/core/push.ts) */
CREATE TABLE buzzes (eventId INTEGER PRIMARY KEY, at INTEGER NOT NULL);
`,
  /* 2: ways to look things up. Without them a question asked all day long reads a list that grows for years from end to end (tests/usage.test.ts
     holds that each one is used). After a year of work, opening one video read the whole activity log: 79,000 rows, now 350. */ `
CREATE INDEX events_kind ON events (kind, at);
CREATE INDEX notes_version ON notes (versionId);
CREATE INDEX versions_at ON versions (at);
CREATE INDEX posts_state ON posts (state);
CREATE INDEX published_account ON published (accountId, at);
CREATE INDEX comments_at ON comments (at);
CREATE INDEX swipes_at ON swipes (at);
/* A version nobody has looked at yet. The question in today (posts.ts) says it in the same words, or this one isn't used. */
CREATE INDEX videos_look ON videos (changedAt) WHERE latestVersionId IS NOT NULL AND approvedVersionId IS NOT latestVersionId;
`,
  /* 3: what waits for a look comes from the ready-made cards now (cards.ts), so that index only cost writing. The notes nobody has ticked off yet are counted for every list of files,
     and they are few among all the notes there ever were. A pasted link is looked for among everything that is out. */ `
DROP INDEX videos_look;
DROP INDEX notes_version;
CREATE INDEX notes_open ON notes (videoId, versionId) WHERE doneAt IS NULL AND parentId IS NULL;
CREATE INDEX published_link ON published (link) WHERE link IS NOT NULL;
`,
  /* posts.again: what somebody was asked about when they ticked "post it again" (askedAbout in ./views.ts). */ `
ALTER TABLE posts ADD COLUMN again TEXT;
`,
  /* 5: "ready" stands between review and scheduled since 28 December: Edits shows what somebody has to look at, Ready to upload what is finished. What was made before the hub is finished
     (its film is still elsewhere), and so is a video whose newest cut has its yes. */ `
UPDATE videos SET stage='ready' WHERE stage='review' AND (latestVersionId IS NULL OR approvedVersionId=latestVersionId);
`,
  /* 6: a short can belong to a long video: cut from it, or made to lead people to it. The long one shows its shorts, and each of them leads back. */ `
ALTER TABLE videos ADD COLUMN partOf TEXT;
CREATE INDEX videosPartOf ON videos (partOf) WHERE partOf IS NOT NULL;
`,
  /* 7: a link that lets anyone holding it watch and download one version, without the hub. Empty means there is none. */ `
ALTER TABLE versions ADD COLUMN share TEXT;
`,
  /* 8: a second link that also lets its holder leave comments, and putting a comment out of sight. */ `
ALTER TABLE versions ADD COLUMN talk TEXT;
ALTER TABLE notes ADD COLUMN hiddenAt INTEGER;
`,
];
