"""Turns the 24 July build into a version 1 people can play on its own. Run by build.sh: patch.py <folder>."""
import sys, os
os.chdir(sys.argv[1])
def r(path, *pairs):
    s = open(path).read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, s.count(a), a[:70])
        s = s.replace(a, b)
    open(path, 'w').write(s)

# No server: clubs and award rivals come from v1data.ts.
r('components/star/ProfileSetup.tsx',
  ('import type { StarPlayer }', 'import { localFetch } from "@/lib/v1data";\nimport type { StarPlayer }'),
  ('fetch("/api/draft/clubs")', 'localFetch("clubs")'))
r('components/star/BallonDor.tsx',
  ('import type { CareerState }', 'import { localFetch } from "@/lib/v1data";\nimport type { CareerState }'),
  ('fetch("/api/draft/clubs")', 'localFetch("clubs")'),
  ('await fetch(`/api/draft/roster?club=${encodeURIComponent(c.name)}&year=2026`)', 'await localFetch(c.name)'),
  ('Ballon d&apos;Or', 'Golden Ball'), ("BALLON D&apos;OR!", 'GOLDEN BALL!'))
# Other people's names and brands out.
r('components/star/SecondaryScreens.tsx', ('Ballon d&apos;Or', 'Golden Ball'))
r('lib/star/achievements.ts', ("Ballon d'Or Winner", 'Golden Ball Winner'), ("Win the Ballon d'Or", 'Win the Golden Ball'))
r('lib/star/shopData.ts', ('"Diamond Rolex"', '"Diamond Watch"'),
  ('  { id: "stable", name: "Horse Stable", category: "property", price: 150, lifestyleValue: 45 },\n', ''))
# The casino is undecided, so it is taken out, not hidden.
r('components/star/LifeScreen.tsx',
  ('        <QuickBtn label="Casino" icon="🎰" onClick={onOpenCasino} />\n', ''),
  ('grid-cols-4', 'grid-cols-3'), ('  onOpenCasino: () => void;\n', ''), (' onOpenCasino,', ''))
s = open('lib/star/dilemmas.ts').read()
i = s.index('  {\n    id: "gambling-invite"'); j = s.index('  {\n    id: "sponsor-launch"')
open('lib/star/dilemmas.ts', 'w').write(s[:i] + s[j:])

# One season, then the end card. Pop-up questions become in-page ones.
r('components/star/DashboardShell.tsx',
  ('<button className="w-8 h-8 rounded-lg bg-gray-600', '<button onClick={() => window.dispatchEvent(new Event("v1-help"))} className="w-8 h-8 rounded-lg bg-gray-600'))
p = 'app/star-dev/page.tsx'
s = open(p).read()
i = s.index('  const handleBallonDorContinue'); j = s.index('  const handleFullReset')
s = s[:i] + '''  const handleBallonDorContinue = useCallback((userWon: boolean) => {
    if (!career) return;
    setCareer({ ...career, ballonDorWins: career.ballonDorWins + (userWon ? 1 : 0) });
    setPhase("v1-end" as StarPhase);
  }, [career]);

''' + s[j:]
i = s.index('  const handleCasinoExit'); j = s.index('  const handleContractComplete'); s = s[:i] + s[j:]
i = s.index('  if (phase === "casino-menu")'); j = s.index('  if (phase === "sponsors")'); s = s[:i] + s[j:]
i = s.index('  const handleBuyHorse'); j = s.index('  const handleOpenRelationshipGame'); s = s[:i] + s[j:]
open(p, 'w').write(s)
r(p, ('import Casino from "@/components/star/Casino";\n', 'import { EndCard, ask } from "@/app/v1ui";\n'),
  ('            onOpenCasino={() => setPhase("casino-menu")}\n', ''),
  (' advanceSeason,', ''), (', Horse }', ' }'),
  ('      setPhase("dashboard");\n    }\n  }, []);', '      setPhase(saved.fixtures.some((f) => !f.played) ? "dashboard" : ("v1-end" as StarPhase));\n    }\n  }, []);'),
  ('    if (confirm("Exit career? Progress is auto-saved.")) {\n      window.location.href = "/";\n    }',
   '    ask("Leave this career and start again?", "Start again", () => { clearCareer(); setCareer(null); setPhase("profile-setup"); });'),
  ('    if (confirm("Delete this career and start over?")) {\n      clearCareer();\n      setCareer(null);\n      setPhase("profile-setup");\n    }',
   '    ask("Delete this career and start again?", "Start again", () => { clearCareer(); setCareer(null); setPhase("profile-setup"); });'),
  ('[dev] Reset career', 'Start again'),
  # The old game could never finish a season: after the last match there is no next one, so full time never showed.
  # It also names the NEXT opponent at full time. That one is left in on purpose: it's funny and hurts nobody.
  ('  if (phase === "post-match" && lastMatchStats && nextFixture) {\n', '  if (phase === "post-match" && lastMatchStats) {\n    const shown = nextFixture ?? career.fixtures[career.fixtures.length - 1];\n'),
  ('homeTeam={nextFixture.home ? career.player.club : nextFixture.opponent}', 'homeTeam={shown.home ? career.player.club : shown.opponent}'),
  ('awayTeam={nextFixture.home ? nextFixture.opponent : career.player.club}', 'awayTeam={shown.home ? shown.opponent : career.player.club}'),
  ('  if (phase === "ballon-dor") {', '  if (phase === ("v1-end" as StarPhase)) {\n    return <EndCard career={career} onAgain={() => { clearCareer(); setCareer(null); setPhase("profile-setup"); }} />;\n  }\n\n  if (phase === "ballon-dor") {'))
# Its own save, so it can never touch a real career.
r('lib/star/storage.ts', ('"star-career-v2"', '"golden-ball-version-1"'), ('"star-career-v1"', '"golden-ball-version-1-old"'))
