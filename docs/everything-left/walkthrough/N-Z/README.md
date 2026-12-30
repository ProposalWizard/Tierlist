# N to Z Decisions

Harry, 30 Dec 2026: "Can you make a full N to Z artifact just like this" (the A to M page). Groups N to Z, every item, one card each: the problem, how it is now, what is suggested or built, and one question.

- `index.html` the page (the A to M page's own, plus: a card can be built and still ask its own question, `ask`; a card can carry extra films, `films`). `cards.json` the cards. `now/`, `fix/`, `real/` the pictures. `packs/` and `clips/` are made by the build and not kept here.
- `source/assemble.py` builds it from the writers' cards (`source/cards-full.json`) and the builders' notes (`source/built.json`).
- Answers save in the page's own database: collection `answers`, one entry per item code (`pick`, `note`, `at`).
- The cards were checked against the game on 30 Dec 2026. Check an item again before building it.

Page: https://claude.ai/artifact/2x76VV9XQEdsb2hjmrZGbU (slug 0fcacd4e-ff20-49b8-8be3-13b4b2a680fb, created 30 Dec 2026). Before a republish read the version, and read `answers` first: his answers are the point of the page.
