// The film, 16:9, from the report alone.   node film.mjs <report.json> [--scale=1] [--only=game,last] [--stills="3,hook@1.5"] [--dir=] [--list] [--cues] [--max=20] [--crf=19]
//   without --stills it renders every scene to its own piece, then writes pieces/all.txt and cues.json for sound.py
import { W, H } from "./kit.mjs"; import { load, flag } from "./load.mjs"; import { render } from "./render.mjs"; import { scenes } from "./scenes.mjs";
const file = process.argv[2], { DIR, R, S, clips, goals, plays, salt, late } = load(file, +flag("max", "20"));
const list = scenes(S, { goals, clips, plays }); await render({ list, DIR, W, H, test: R.test, file, clips, goals, salt, late, bots: S.bots });
process.exit(0);   // a goal clip that is still open would keep the program alive
