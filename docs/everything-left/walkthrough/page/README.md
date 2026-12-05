# A1 walkthrough page (RUL-TEAM-036)

Each task gets its own page, titled with the task code (Harry, 5 Dec 2026). This folder is A1. For a new task, copy it to `../<code>/` and publish a NEW artifact titled `<code>`.

Harry goes through the Everything Left list task by task. Every task that changes a screen gets a set of tabs on ONE page:
https://claude.ai/artifact/QQqB5fa8bakU41Bgm8w5pq (slug `bd95fbea-a580-45a0-a65c-b167fa317586`).

- `index.html`: all content is the `TASKS` list at the top of the script. A new task is one more entry (tabs: name, what changed, where, `phone` and `pc` picture, optional `before` and `note`).
- `img/`: phone pictures are 390 wide at 2x, computer pictures 1440 wide, both the whole page, JPEG.
- Pictures come from the local build (`next dev`). The launch position is set with `NEXT_PUBLIC_LAUNCH_MODE`; the lock page is `/beta/locked?mode=coming_soon|closed_beta`.
- A picture that uses sample data (admin numbers) must say so in its `note`.
- Republish to the same link with the artifact tools (publish from files, the slug above).
