---
name: frameio-organise
description: Where every Knowitball file goes on Frame.io and how - long videos, shorts, statics, thumbnails, covers, upload copy, versions stacked on the last one, the upload schedule by day, the archive once posted. Load WHENEVER a video, cover, thumbnail or static is uploaded to Frame.io, someone says "put it on frame", "organise frame", "upload schedule", "archive it", "stack the version", or a Frame.io folder is created or moved. Read praise-log.md first. Logging in is a separate skill (frameio-login, in the zocial-gen repo).
---

# Frame.io organisation (Knowitball)

**Why (Harry, 14 Dec 2026):** *"the current organization on Frame isn't great ... It's all about storing things in a good an easy way to understand."*

**Read first:** `praise-log.md` (here). Then:
- `docs/marketing/videos/FRAMEIO_LAYOUT.md` (the tree, what goes where, the posting rule)
- `docs/marketing/videos/NAMING.md` (codes and file names; the code register)
- `docs/marketing/team-system.md` (which tool does which job)
Tool: `docs/marketing/videos/_shared/frameio_kib.py` (run with the frameio-mcp python). It moves and copies; it never deletes.

## The original
No outside video. The model is Harry's own spoken layout of 14 Dec 2026 (quoted in `FRAMEIO_LAYOUT.md`) plus his naming rule of 9 Dec (`NAMING.md`).

## The method, step by step
1. **Right account, right workspace.** Harry's Account > Harry + other clients > Knowitball. Check it before every upload.
2. **Code first.** Take the video's code from the NAMING.md register (or the next free one). Name the file `<code> - <title> - <Short|Long> [- <platform>] [- <hook type>] - v<n> - <ratio>.mp4`.
3. **Long video:** one folder in `YouTube Long Form/Yet to upload/<code> <name>/` with `long/`, `short/` (if any), `thumbnails/recommended/` (our best 3), `thumbnails/used/`.
4. **A video with a day** is ALSO put in `Upload Schedule/<week>/<day>/Long form|Short form|Static`. No day yet = leave it out of the schedule.
5. **Short with no long:** `Short Form/Bank/<series>/` until it goes live, then `Short Form/Archive/<series>/`. Series folders, not one per video (e.g. "Roblox AI Animations", "Last To Win").
6. **A new edit is a new VERSION of the same file** (a version stack), never a new file beside it. v<n> counts that video's edits.
7. **Comments carry the words:** `CAPTION:` (the caption), `TITLE:` on each thumbnail, `COVER` (cover attached), and the upload copy (title, description, tags) on the final file.
8. **When it goes live:** copy the folder to `Archive (uploaded)`, put the thumbnail that went out in `thumbnails/used/`, add the date and the YouTube link to the final file.
9. **Tell Harry** the Frame.io link in chat, with what changed in this version.

## Hard rules (each from Harry)
1. **Never "Personal", never the Zocialgen account.** Harry, 11 Dec: *"oh u dumb guy - dont ever touch 'personal' when doing knowitball stuff - obviously??"*.
2. **Stack versions on the last one.** Harry, 11 Dec: *"remember to place onto previous versions not just put all in the folder"*; 12 Dec: *"remember to repaste the videos over the previous ones"*.
3. **v<n> is per video.** Harry, 14 Dec: *"this vx naming makes no sense - vx shld be per video for the version of the edit"*.
4. **No folder per short; series folders.** Harry, 14 Dec: *"something like the match never ends doesn't need it's own folder ... both mathc never ends and stone keeper say would be 'roblox ai animations' then the last to win would all be one folder"*.
5. **No "not used" folder; the cover goes in the video's comments.** Harry, 14 Dec (same message).
6. **Keep the folders a file came from.** Harry, 14 Dec: *"every folder should keep it's organised folders it comes from"*.
7. **Do not re-upload what is already up.** Harry, 14 Dec: *"everything in to upload has already been uploaded ... v44 to v51 all uploaded alr"*. List the folder first.
8. **Store what we uploaded with.** Harry, 12 Dec: *"store the upload copy as Frame.io comments and the latest version so we can always track what we uploaded with"*.
9. **Long form by status and day, not by week out in the open.** Harry, 14 Dec: *"instead of December week 2, December week 3 just being out in the open, put them into upload schedule. And then also give them days."*

## Before saying it is done
- `frameio_kib.py tree` and paste the part you changed. Every file name matches NAMING.md.
- The version count went up on the stacked file (not a second file).
