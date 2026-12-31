# At full time (practised 31 Dec 2026 on Leeds with a made-up result: worked)

0. `df -m /` first: under 100 MB free, clear space before anything else (a full disk cut files short on 31 Dec).
1. Goals from ESPN's report (`facts.py` has the address): minute, foot, where from, which corner. Never from memory.
2. `games/<g>.today.json`: `[["T1","THE GAME","words"], ...]` (2 to 4 lines). Check every ready line still fits the result (Calvert-Lewin did not play? change it).
3. `games/<g>_today.py`: `TODAY = [("T1", G("grey","leeds1","kgreen",(LEE,0,"EVERTON",0),0,"word","R BOX BL",minute="58'",foe="everton")), ...]`. Second goal in one line: add `"word", -.1` after the scene. Headers from a cross: `HD(...)`. Penalties: `R PEN TL`.
4. `python3 vo.py <g>` (7 s), then `bash make.sh <g> <home|away|draw|...>` (about 11 min for 2 min of film, alone on the machine).
5. Look: `FT=<g> python3 ft.py sheet - .9`, `ft.py goals` (ball on the spot, boot near the ball), then the finished film.
6. Thumbnail and title from that night's search (faces left, board and word right), upload, Harry's yes, post.

A restart wipes /dev/shm: photos, cut-outs and voices are on disk in `.recordings`, films are in the hub.
