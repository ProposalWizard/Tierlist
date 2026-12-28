// Reads the report, the words after the season, the filmed goals and the series score. The long film and the tall short both start here.
import fs from "fs"; import path from "path"; import { story } from "./story.mjs"; import { captions, whose } from "./facts.mjs"; import { pickGoals, smallGoals } from "./goals3d.mjs";
export const HERE = path.dirname(new URL(import.meta.url).pathname), J = f => JSON.parse(fs.readFileSync(f, "utf8")), flag = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
export function load(file, max = 20) {
  const DIR = path.dirname(path.resolve(file)), R = J(file), U = J(path.join(HERE, "../data/united.json")), after = {};
  for (const [k, f] of R.test ? [["a", "test-1-after.txt"], ["b", "test-2-after.txt"]] : [["a", "claude-after.txt"], ["b", "chatgpt-after.txt"]]) { const p = path.join(HERE, "../plans", f); if (fs.existsSync(p)) after[k] = fs.readFileSync(p, "utf8").trim(); }
  const S = story(R, after), men = [...U.squad, ...U.targets]; S.ovr = Object.fromEntries(men.map(p => [p.name, p.ovr])); S.men = Object.fromEntries(men.map(p => [p.name, p]));
  S.models = R.test ? { claude: "model name · High", chatgpt: "model name · High" } : J(path.join(HERE, "../plans/models.json")); S.series = J(path.join(HERE, "../../../_shared/series.json")); S.caps = captions(S, S.ovr);
  const clips = fs.existsSync(`${DIR}/goals/goals.json`) ? J(`${DIR}/goals/goals.json`) : {}; if (fs.existsSync(`${DIR}/goals/small.json`)) for (const [k, v] of Object.entries(J(`${DIR}/goals/small.json`).goals)) clips[k] ||= v;
  const plays = fs.existsSync(`${DIR}/goals/plays.json`) ? J(`${DIR}/goals/plays.json`).plays : {}, picked = pickGoals(R, max), goals = [...picked.filter(j => clips[j.id]?.file && fs.existsSync(clips[j.id].file)), ...smallGoals(R, picked).filter(j => clips[j.id]?.small)].map(j => ({ ...j, tag: whose(S, j), head: /header/.test(clips[j.id].finish || "") }));
  // what is on the screen but not in the report: a change here draws the scenes again. The answers after the season and the series score are only in the ending
  const read = f => fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "", salt = [S.models, S.caps, S.ovr, read(`${DIR}/goals/small.json`), read(`${DIR}/goals/plays.json`)], late = [after, S.series];
  return { DIR, R, S, clips, goals, plays, salt, late };
}
