# v80: what Harry does
There is no voiceover and no facecam. You don't film yourself.
Nothing is faked: each AI makes its advert once, and we show what it made (RUL-KIB-002, RUL-KIB-004).
The video's own music is in neither advert. Sharing a song with one of them would make that one sound like our favourite.

| Job | Needed? | Your time | Then you wait |
|---|---|---|---|
| 1. ChatGPT's advert, in Codex | **Yes** | about 10 minutes | NOT KNOWN. We have never run Codex on this kit |
| 2. Claude's advert, in your own Claude app | Your choice, see below | about 10 minutes | NOT KNOWN |
| 3. Record the first 2 minutes of each screen | Only if you do job 2 | 5 minutes | - |
| 4. Watch the finished video once, with sound | **Yes** | 3 minutes | - |

## Job 1: ChatGPT's advert
Do the five steps at the top of `PROMPT.md`. Send back the zip and its last two answers.

## Job 2: whose Claude?
Decide this BEFORE you watch Claude's advert. Say "ours" or "mine".

| | What happens | Good | Not so good |
|---|---|---|---|
| **Ours** | Nothing for you to do. It is made: a new Claude helper got the same zip and the same messages | Free, and it is finished | It runs inside our own project, so our general project notes were in its view. It was told to ignore them. We say so in the description |
| **Mine** | You run it in your own Claude app, the same way as ChatGPT | The cleanest test, and we get both screens on film | 10 more minutes of your time |

**One rule:** if you choose "mine", we use yours, even if ours looks better. Picking the better one of two would give Claude two goes and ChatGPT one.

**If you choose "mine":**
1. Unzip `halfturn-starter.zip` again, into a second new folder on your Desktop. Not inside the Knowitball project.
2. Open the Claude Code desktop app, start a **new chat**, and open that folder in it.
3. Pick **Opus 5.6** and **High**.
4. Paste message 1. When it has finished, paste message 2. The same rules as ChatGPT: type nothing else.
5. Zip the folder, put it in Drive, and copy its last two answers into our chat.

## Job 3: the two screen recordings
OBS, 1080p, one file for each app.
1. Start recording before you paste message 1.
2. Show the model and the word High for 3 seconds.
3. Paste message 1, press Enter, and let it work for 2 minutes. Stop.

**Stop before its film is on the screen.** Seeing it would tell the viewer who made which.
No notifications, and no email address or other chats in the picture.

## Job 4: before it goes up
- [ ] Watch it once from start to finish, with sound. Claude can measure the sound here but can't hear it.
- [ ] The words under "What changed" don't name the AI, or show which one it is.
- [ ] Pick the title and the thumbnail (`upload.md`).

## What Claude does when both adverts are in
| Step | How long |
|---|---|
| Put ChatGPT's advert in (`node edit/take-in.mjs chatgpt <zip>`) | 1 to 2.5 hours at full size, both tries. This computer has no graphics card. Claude's is done |
| Look at the measured moments, and type in each AI's idea and three changes | 15 minutes |
| Build the video (`python3 edit/build_edit.py`) | NOT MEASURED at full size yet |

Changing one part later only makes that part again.
