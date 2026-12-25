"""Makes the throwaway copies Episode 1 is filmed on, in /dev/shm/old. The live game's code is never touched.

    python3 ep1_copy.py august                      33f75be09, 19 Aug 2026 14:33 UTC   the real match of August (possession, runs, a keeper), for line E08
    python3 ep1_copy.py today                       HEAD                               today's game, plus the three small filming pages below
    python3 ep1_copy.py mates | goalie | awards     the shorts' own three old versions, unchanged (../../../v81-devlog-shorts/build/film/old_copy.py)

What this changes in a copy, on top of the shorts' list:
  * august: a page /v81 with only the match on it (that day's page asked you to sign in first), and read-only hooks so the filmer knows where the ball is
  * today: the match may be drawn with 5 dots per point, not 2 (same picture, sharp when we go in close)
  * today: the page tells us when a goal's own recording is ready, and where a cross is in its flight (both read-only)
  * today: /v81clip plays the game's own goal video of a recorded goal; /v81home is the Home screen on its own, /v81awards the season awards list (grey silhouettes, no faces)
"""
import os, shutil, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.abspath(H + "/../../../v81-devlog-shorts/build/film")); import old_copy as O
AUGUST = "33f75be09"
A_HOOK = '''  if (typeof window !== "undefined") {   // FILMING HOOK (copy only): reads the chance
    (window as any).__m = { power: powerFromDrag, sc: scenarioRef, ball: ballRef, vp: viewportRef, phase, seed: seedRef, outcome, min: matchMinuteRef, canvas: canvasRef, face: facingRef };
  }

'''


# that day the page asked the site for the club list; this is the same list, from that version's own kit table
MK = O.MK.replace('import { PREMIER_LEAGUE_CLUBS } from "./lib/star/clubs";', 'import { CLUB_KITS } from "./lib/star/kits"; const PREMIER_LEAGUE_CLUBS = Object.keys(CLUB_KITS);')


def page(d, name, src): os.makedirs(f"{d}/app/{name}", exist_ok=True); shutil.copy(f"{H}/{src}", f"{d}/app/{name}/page.tsx")


def today(d):
    p = f"{d}/components/star/CanvasMatch.tsx"
    O.edit(p, [("const dpr = Math.min(3, window.devicePixelRatio || 1);", "const dpr = Math.min(5, window.devicePixelRatio || 1);", 1),
               ("    w.__starMatch = {\n", "    w.__starMatch = {\n      airLab: () => { const f = airLabFrame(); return f && { ...f, z: airZOf(scenarioRef.current) }; },   // FILMING HOOK (copy only): the clock of the cross\n", 1)])
    O.edit(f"{d}/app/v81/page.tsx", [("onComplete={() => {}} ", "onComplete={() => {}} onGoalClip={(t: any) => { (window as any).__track = t; }} startMinute={+((window as any).__min ?? 0)} ", 1)])
    O.edit(f"{d}/components/star/SeasonAwardsScreen.tsx", [('import { faceOrFake } from "@/lib/star/fakeFaces";', 'import { SILHOUETTE_SRC } from "@/lib/silhouette";\nconst faceOrFake = (_image: unknown, _name: unknown) => SILHOUETTE_SRC;', 1)])
    page(d, "v81clip", "clip-page.tsx.txt"); page(d, "v81home", "home-page.tsx.txt"); page(d, "v81awards", "awards-page.tsx.txt")


def august():
    d = f"{O.OLD}/august"; assert not os.path.exists(d), d + " is already there"; os.makedirs(d)
    subprocess.run(f"git -C {O.REPO} archive {AUGUST} -- . {' '.join(chr(39) + ':!' + s + chr(39) for s in ('docs', 'tests', 'scripts', 'tools', 'supabase'))} | tar -x -C {d}", shell=True, check=True)
    os.symlink(f"{O.REPO}/node_modules", f"{d}/node_modules")
    env = open(f"{O.REPO}/.env.local").read().splitlines()
    open(f"{d}/.env.local", "w").write("\n".join(l for l in env if l.startswith(("NEXT_PUBLIC_SUPABASE_URL=", "NEXT_PUBLIC_SUPABASE_ANON_KEY="))) + "\n")
    p = f"{d}/components/star/CanvasMatch.tsx"; a = "  const restartSession = () => {\n    attemptsRef.current = 0;"
    O.edit(p, [(a, A_HOOK + a, 1)]); page(d, "v81", "august-page.tsx.txt")
    O.edit(f"{d}/next.config.mjs", [("const nextConfig = {", "const nextConfig = {\n  reactStrictMode: false,", 1), ("  webpack: (config) => {\n", "  webpack: (config) => {\n    config.cache = false;\n", 1)])
    open(f"{d}/mk.mts", "w").write(MK); subprocess.run(["npx", "tsx", "mk.mts", f"{O.OLD}/save-august.json"], cwd=d, check=True); print("copy ready:", d, AUGUST)


if __name__ == "__main__":
    k = sys.argv[1]
    if k == "august": august()
    else:
        subprocess.run([sys.executable, O.__file__, k], check=True)
        if k == "today": today(f"{O.OLD}/today")
