// The 40 badge pictures the map uses (.recordings/badges-pl/trim/NN.png, NN = the side's place in ENGINE_CLUBS), from ESPN. node badges.mjs | python3 trims them: see badges.py
import { SIDES, CLUBS } from "./clubs.mjs";
console.log(JSON.stringify(SIDES.map((s, i) => { const c = CLUBS.find(c => s.short === `${c.short} Past` || s.short === `${c.short} Present` || s.key.startsWith(c.short + " ")); return { i, key: s.key, espn: c?.espn }; })));
