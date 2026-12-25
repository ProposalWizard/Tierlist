"""Makes a throwaway copy of the game in /dev/shm/old, ready to film. The live game's code is never touched.

    python3 old_copy.py goalie   4f3ce12de, 21 Sep 2026 20:12 UTC   the last version before the goalkeeper mode got its grass
    python3 old_copy.py mates    15fd6a297, 21 Sep 2026 11:27 UTC   the last version before team-mates were moved out of a long shot
    python3 old_copy.py awards   b08c900ef,  8 Oct 2026 02:44 UTC   the last version before the Golden Boot fix (note 0.37, commit 187ceb6f7)
    python3 old_copy.py today    HEAD                               today's game

The version's own code runs and draws everything. The changes made in the copy, all of them listed here:
  * read-only hooks on `window` so the filmer knows where the ball is (nothing on screen changes)
  * the goalkeeper picture is drawn with more dots (3 per point, not 2): same picture, sharper
  * mates: every man wears one of that day's own stand-in faces, because we never put real player photos in a video
  * mates: React's dev-only "run everything twice" is off, so the copy deals the same match as the live site did
  * awards: the filmer may open the season awards screen directly (normally you get there by finishing a season)
  * awards: the invented faces are taken out, every man is the game's own grey silhouette
  * today: a small page with only the match and the goalkeeper mode on it (the full page needs too much memory here), and the filmer may ask for a kind of chance
"""
import os, shutil, subprocess, sys
REPO = "/home/user/Tierlist"; OLD = "/dev/shm/old"
VER = {"goalie": "4f3ce12de", "mates": "15fd6a297", "awards": "b08c900ef", "today": "HEAD"}
SKIP = "docs patch-notes scripts tools sofifa_data .recordings brain roblox marketing playtest-notes".split()


def edit(path, pairs):
    s = open(path).read()
    for a, b, n in pairs: assert s.count(a) == n, (path, a[:60], s.count(a)); s = s.replace(a, b)
    open(path, "w").write(s)


GM_HOOK = '''  if (typeof window !== "undefined") {   // FILMING HOOK (copy only): where the shot is, and metres to screen
    (window as any).__gm = animRef;
    (window as any).__gmpt = (x: number, z: number) => { const c = canvasRef.current!; const r = c.getBoundingClientRect(); const cam = buildCamera(sizeRef.current.w, sizeRef.current.h); return [r.left + cam.W / 2 + x * cam.focal / CAM_Y, r.top + cam.horizon + (cam.eye - z) * cam.focal / CAM_Y]; };
  }
'''
M_HOOK = '''  if (typeof window !== "undefined") {   // FILMING HOOK (copy only): reads the chance, and lists which match numbers deal which first chance
    const w = window as any;
    w.__m = { power: powerFromDrag, act: actionBanner, sc: scenarioRef, ball: ballRef, vp: viewportRef, phase, seed: seedRef, outcome, min: matchMinuteRef, canvas: canvasRef };
    w.__scan = (seeds: number[]) => seeds.map(s0 => {
      const st = newMatch(mulberry32(s0)); const r1 = mulberry32(s0 + 1);
      const step = advanceUntilInvolved(st, hiddenInputs(), r1, matchCeilingRef.current);
      const rq = step.request; if (!rq || rq.dribble) return null;
      const r2 = mulberry32(s0 + 2);
      const plan = selectChance({ request: rq, position: positionRef.current, rng: r2, memory: newSelectionMemory(), shape: formationShapeFor() });
      if (!plan || plan.kind !== "long_range") return null;
      const sc = buildScenario(plan.kind, r2, strengthRef.current, teamRef.current, visionRef.current); fixBaseScenario(sc); applyChancePlan(sc, plan, r2);
      return { seed: s0, minute: st.minute, ball: sc.ball, vp: sc.viewport, keeper: { x: sc.keeper.x, y: sc.keeper.y }, mates: [sc.runner?.pos, ...sc.secondaryRunners.map(r => r.pos), sc.follower].filter(Boolean), defs: sc.defenders.map(d => ({ x: d.x, y: d.y })) };
    }).filter(Boolean);
  }

'''


T_HOOK = """    w.__starMatch = {
      min: () => matchMinuteRef.current,
      // FILMING HOOK (copy only): what the chance maker would deal for picture numbers a to b
      scan: (kind: any, a: number, b: number) => { const o: any[] = []; for (let i = a; i < b; i++) {
        const m = makeChance({ deal: undefined as any, source: { from: "kind", kind }, rng: mulberry32(i), strength: { keeper: strengthRef.current, team: teamRef.current, vision: visionRef.current }, memory: null, selection: newSelectionMemory(), formation: formationShapeFor() });
        const q: any = m.sc; o.push({ cs: i, how: (m as any).how ?? null, ball: { ...q.ball }, keeper: { x: q.keeper.x, y: q.keeper.y }, mates: [q.runner?.pos, ...(q.secondaryRunners ?? []).map((r: any) => r.pos), q.follower].filter(Boolean).map((v: any) => ({ x: v.x, y: v.y })), defs: q.defenders.map((v: any) => ({ x: v.x, y: v.y })) }); } return o; },
"""


def hooks(k, d):
    if k in ("goalie", "today"):
        p = f"{d}/components/star/GoalieMode.tsx"; a = "  const commitAt = useCallback((clientX: number, clientY: number) => {"
        edit(p, [(a, GM_HOOK + a, 1)]); s = open(p).read(); s = s.replace("Math.min(2, window.devicePixelRatio || 1)", "Math.min(3, window.devicePixelRatio || 1)"); open(p, "w").write(s)
    if k == "today":   # a small page with only the match and the goalkeeper mode on it, and no build cache (memory)
        os.makedirs(f"{d}/app/v81"); shutil.copy(os.path.dirname(os.path.abspath(__file__)) + "/v81-match.tsx.txt", f"{d}/app/v81/page.tsx")
        edit(f"{d}/next.config.mjs", [("  webpack: (config) => {\n", "  webpack: (config) => {\n    config.cache = false;\n", 1)])
    if k == "today":   # the match: ask today's own chance maker for a long shot (window.__kind), from picture number window.__cs. The game places everybody
        p = f"{d}/components/star/CanvasMatch.tsx"; a = "          : request ? { from: \"request\", request, position: positionRef.current }"
        edit(p, [(a, "          : !chain && (window as any).__kind ? { from: \"kind\", kind: (window as any).__kind }\n" + a, 1), ("        rng,\n        strength: { keeper: strengthRef.current, team: teamRef.current, vision: visionRef.current },\n        memory: pictureMemory(\"game\"),", "        rng: !chain && (window as any).__cs ? mulberry32((window as any).__cs) : rng,\n        strength: { keeper: strengthRef.current, team: teamRef.current, vision: visionRef.current },\n        memory: (window as any).__cs ? null : pictureMemory(\"game\"),", 1),
                 ("    w.__starMatch = {\n", T_HOOK, 1), ("const dpr = Math.min(2, window.devicePixelRatio || 1);", "const dpr = Math.min(3, window.devicePixelRatio || 1);", 1)])
    if k == "awards":   # the filmer may ask the page for the season awards screen (normally you get there by finishing a season)
        a = '  if (phase === "season-awards" && career?.lastSeasonAwardStats) {'
        edit(f"{d}/app/star-dev/page.tsx", [(a, '  if (typeof window !== "undefined") (window as any).__setPhase = setPhase;   // FILMING HOOK (copy only)\n' + a, 1)])
        # every man on that screen gets the game's own grey silhouette: its invented faces look like photos, next to real names (the team, 25 Dec)
        edit(f"{d}/components/star/SeasonAwardsScreen.tsx", [('import { faceOrFake } from "@/lib/star/fakeFaces";', 'import { SILHOUETTE_SRC } from "@/lib/silhouette";\nconst faceOrFake = (_image: unknown, _name: unknown) => SILHOUETTE_SRC;', 1)])
    if k == "mates":
        p = f"{d}/components/star/CanvasMatch.tsx"; a = "  const restartSession = () => {\n    sceneGenRef.current += 1;"
        edit(p, [(a, M_HOOK + a, 1), ("    faceImageCacheRef.current.get(url);", "    faceImageCacheRef.current.get(url && /^https?:|player-portraits/.test(url) ? fakeFaceFor(url) : url);", 1)])
        edit(f"{d}/app/star-dev/page.tsx", [("seed={career.season * 1000 + career.week}", 'seed={(typeof window !== "undefined" && (window as any).__seed) || career.season * 1000 + career.week}', 1)])
        edit(f"{d}/next.config.mjs", [("const nextConfig = {", "const nextConfig = {\n  reactStrictMode: false,", 1)])


MK = '''import { makeInitialCareer } from "./lib/star/careerFlow"; import { PREMIER_LEAGUE_CLUBS } from "./lib/star/clubs"; import fs from "node:fs";
const c: any = makeInitialCareer({ firstName: "Harry", lastName: "Star", age: 18, skinTone: "medium", club: "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2026 } as any, PREMIER_LEAGUE_CLUBS as any);
c.money = 50000; for (const k in c.skills) c.skills[k] = ({ power: 84, technique: 84 } as any)[k] ?? 70; fs.writeFileSync(process.argv[2], JSON.stringify(c)); console.log(process.argv[2], Object.keys(c).length, "fields");
'''

if __name__ == "__main__":
    k = sys.argv[1]; c = VER[k]; d = f"{OLD}/{k}"; assert c, "no version given"; assert not os.path.exists(d), d + " is already there"; os.makedirs(d)
    subprocess.run(f"git -C {REPO} archive {c} -- . {' '.join(chr(39) + ':!' + s + chr(39) for s in SKIP if not (k == 'today' and s in ('scripts', 'marketing')))} | tar -x -C {d}", shell=True, check=True)
    os.symlink(f"{REPO}/node_modules", f"{d}/node_modules")
    env = open(f"{REPO}/.env.local").read().splitlines() if os.path.exists(f"{REPO}/.env.local") else []
    open(f"{d}/.env.local", "w").write("\n".join(l for l in env if l.startswith(("NEXT_PUBLIC_SUPABASE_URL=", "NEXT_PUBLIC_SUPABASE_ANON_KEY="))) + "\n")
    hooks(k, d); open(f"{d}/mk.mts", "w").write(MK); subprocess.run(["npx", "tsx", "mk.mts", f"{OLD}/save-{k}.json"], cwd=d, check=True)
    print("copy ready:", d, c)
