/** Game hub: which area of the game a changed file belongs to. Pure. */
export const AREAS = [
  { key: "match", name: "Match engine", re: /(canvasEngine|hiddenMatch|CanvasMatch|EnginePlay|ScenarioPlay|authoredChance|scenarioRules|kindRules|playOn|lib\/star\/legs)/ },
  { key: "3d", name: "3D and cut scenes", re: /(3d|cutscene|garden|people|^tools\/)/i },
  { key: "media", name: "Media and sound", re: /(lib\/star\/media|components\/star\/media|commentary|goalClip|public\/sfx|music)/i },
  { key: "money", name: "Shop and money", re: /(shop|sponsor|invest|negotiation|money|marketValue|casino|StarPass|star-pass|xp)/i },
  { key: "career", name: "Career and season", re: /(career|season|cups|euro|competitions|calendar|promotion|transfer|lib\/star\/world|lib\/star\/data)/i },
  { key: "marketing", name: "Marketing and videos", re: /(^marketing\/|lib\/publish|lib\/studio|lib\/marketing|app\/admin\/marketing)/ },
  { key: "admin", name: "Admin and team tools", re: /(app\/admin|app\/api\/admin|components\/admin|teamRoom|lib\/hub|app\/api\/hub)/ },
  { key: "screens", name: "Game screens", re: /(components\/star|app\/star|lib\/star)/ },
  { key: "website", name: "Website games", re: /(draft|tierlist|tenable|tictactoe|unsaveable|read-the-game|mind-the-window|fans-fc)/i },
] as const;

/** Notes, patch notes and tests say nothing about which area moved. */
const IGNORE = /^(brain|docs|team|patch-notes|tests)\/|\.md$|brainBundle|patchNote/;

export const areaOf = (path: string): string | null =>
  IGNORE.test(path) ? null : AREAS.find((a) => a.re.test(path))?.key ?? null;

export interface Change { sha: string; title: string; at: string; url: string; files: string[] }
export interface AreaView { key: string; name: string; count: number; last: string | null; latest: { title: string; at: string; url: string }[] }

export function areaViews(changes: Change[]): AreaView[] {
  const sorted = [...changes].sort((a, b) => b.at.localeCompare(a.at));
  return AREAS.map((a) => {
    const mine = sorted.filter((c) => c.files.some((f) => areaOf(f) === a.key));
    return { key: a.key, name: a.name, count: mine.length, last: mine[0]?.at ?? null, latest: mine.slice(0, 3).map(({ title, at, url }) => ({ title, at, url })) };
  }).sort((a, b) => (b.last ?? "").localeCompare(a.last ?? ""));
}
