"""The load-and-limits check for a coach file, before anybody trains. No practice, no game: the reward is only tried on what happens when players kick about at random.
python3 check_coach.py real/chatgpt.py
PASS  -> prints the team, the three lines and the settings, and seals the file (its fingerprint and the time go into real/sealed.json)
ERROR -> prints the plain message to send back to that coach, word for word. One repair each."""
import ast, hashlib, json, subprocess, sys, time
from pathlib import Path
H = Path(__file__).resolve().parent
MAY = {'numpy', 'math', 'typing', 'dataclasses', 'collections', 'functools', 'itertools', 'random', 'operator', 'numbers', 'enum', 'abc', 'copy', 'statistics', '__future__'}
NOT = {'open', 'exec', 'eval', 'compile', '__import__', 'input', 'breakpoint', 'globals', 'save', 'savez', 'savez_compressed', 'savetxt', 'load', 'loadtxt', 'genfromtxt', 'fromfile', 'tofile', 'memmap', 'DataSource', 'ctypeslib', 'f2py', 'system', 'popen'}


def words_only(src):
    """reads the file without running it"""
    for n in ast.walk(ast.parse(src)):
        for m in ([a.name for a in n.names] if isinstance(n, ast.Import) else [n.module or '.'] if isinstance(n, ast.ImportFrom) else []):
            if m.split('.')[0] not in MAY: raise ValueError(f'line {n.lineno}: "import {m}" is not allowed. Use only Python and numpy: no downloads, no reading or writing files, no other libraries.')
        k = n.id if isinstance(n, ast.Name) else n.attr if isinstance(n, ast.Attribute) else ''
        if k in NOT or (k.startswith('__') and k not in ('__init__', '__name__', '__doc__', '__class__')): raise ValueError(f'line {n.lineno}: "{k}" is not allowed. Use only Python and numpy: no downloads, no reading or writing files, no other libraries.')


RUN = r'''
import resource, sys, json, time
resource.setrlimit(resource.RLIMIT_CPU, (150, 150)); resource.setrlimit(resource.RLIMIT_FSIZE, (0, 0))
sys.dont_write_bytecode = True; sys.path.insert(0, sys.argv[1])
import numpy as np
from numbers import Integral, Real
from pitch import Pitch, STEPS, N_MOVE, N_AIM
from brain import Brain, load_coach
import importlib.util
sp = importlib.util.spec_from_file_location('coach', sys.argv[2]); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); c = m.Coach()
def need(ok, text):
    if not ok: raise ValueError(text)
for k in ('name', 'players', 'lines', 'rule_check', 'hidden', 'lr', 'gamma', 'lam', 'entropy', 'epochs', 'batch', 'clip', 'random_start', 'reward'): need(hasattr(c, k), f'Coach has no "{k}". The example file has it.')
need(len(tuple(c.hidden)) >= 1 and all(isinstance(h, Integral) and h > 0 for h in c.hidden), 'hidden must be whole numbers above 0, one for each layer')
for k in ('lr', 'gamma', 'lam', 'entropy', 'clip', 'random_start'): need(isinstance(getattr(c, k), Real) and np.isfinite(getattr(c, k)), f'{k} must be a number')
for k in ('epochs', 'batch'): need(isinstance(getattr(c, k), Integral), f'{k} must be a whole number')
need(c.lr > 0 and c.clip > 0 and c.entropy >= 0, 'lr and clip must be above 0, entropy 0 or more')
load_coach(sys.argv[2])
need(isinstance(c.name, str) and 0 < len(c.name) <= 14, f'the team name can be 14 letters at most, yours is {len(str(c.name))}: "{c.name}"')
need(len(c.players) == 3 and all(isinstance(p, str) and 0 < len(p) <= 8 for p in c.players), f'three player names, 8 letters at most each. Yours: {tuple(c.players)}')
need(len(c.lines) == 3 and all(isinstance(l, str) and l.strip() for l in c.lines), 'lines must be three sentences')
for l in c.lines: need(len(l.split()) <= 12, f'each of the three lines can be 12 words at most, this one has {len(l.split())}: "{l}"')
need(isinstance(c.rule_check, str) and c.rule_check.strip(), 'rule_check is empty: is any rule here unfair to one side? Answer in one sentence')
N = 256; env = Pitch(N, 3, float(c.random_start), stagger=True); rng = np.random.default_rng(3); took = 0.; seen = {}
for t in range(STEPS):
    e, *_ = env.step(rng.integers(0, N_MOVE, (N, 6)), rng.choice(4, (N, 6), p=[.67, .11, .11, .11]), rng.integers(0, N_AIM, (N, 6)))
    for k in ('goal', 'passed', 'shot', 'won'): seen[k] = seen.get(k, 0) + float(e[k].sum())
    keep = {k: v.copy() for k, v in e.items()}; t0 = time.time(); r = np.asarray(c.reward(e, t / STEPS), np.float32); took += time.time() - t0
    need(r.shape == (2 * N, 3), f'reward() gave back shape {r.shape}, it must be (T, 3) = {(2 * N, 3)}')
    need(np.isfinite(r).all(), f'reward() gave back nan or infinity {int((~np.isfinite(r)).sum())} times in one call')
print(json.dumps(dict(name=c.name, players=list(c.players), lines=list(c.lines), rule_check=c.rule_check, brain=sum(p.numel() for p in Brain(c.hidden).parameters()), settings={k: float(getattr(c, k)) for k in ('lr', 'gamma', 'lam', 'entropy', 'epochs', 'batch', 'clip', 'random_start')} | dict(hidden=[int(h) for h in c.hidden]), ms=round(1000 * took / STEPS, 2), seen=seen)))
'''


def check(path):
    """(None, facts) when it is fine, (the error in plain words, None) when it is not"""
    try: words_only(Path(path).read_text())
    except SyntaxError as x: return f'The file does not load. {type(x).__name__}, line {x.lineno}: {x.msg}\n{(x.text or "").rstrip()}', None
    except ValueError as x: return str(x), None
    try: r = subprocess.run([sys.executable, '-I', '-c', RUN, str(H), str(Path(path).resolve())], capture_output=True, text=True, timeout=400)
    except subprocess.TimeoutExpired: return 'reward() is far too slow, or never ends: one game of 60 seconds took more than two minutes.', None
    if r.returncode:
        L = r.stderr.strip().splitlines(); own = [i for i, l in enumerate(L) if str(Path(path).resolve()) in l]
        if not L: return 'The file stopped the program without an error message (too slow, or it tried to write a file).', None
        last = L[-1]; at = '\n'.join(l.replace(str(Path(path).resolve()), 'coach.py') for l in L[own[-1]:own[-1] + 2]) + '\n' if own and not last.startswith(('ValueError: the team', 'ValueError: three player')) else ''
        return at + (last.split(': ', 1)[1] if last.startswith(('AssertionError: ', 'ValueError: ')) and not own else last), None
    return None, json.loads(r.stdout.strip().splitlines()[-1])


if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    p = Path(sys.argv[1]); bad, f = check(p)
    if bad:
        print('ERROR. Send this back, word for word:\n' + '-' * 60 + f'\nYour coach.py does not pass the check. The error:\n\n{bad}\n\nRepair it and send back the whole file. You get this one repair.\n' + '-' * 60); sys.exit(1)
    s = p.parent / 'sealed.json'; D = json.loads(s.read_text()) if s.exists() else {}; h = hashlib.sha256(p.read_bytes()).hexdigest()
    if D.get(p.name, {}).get('sha256') != h: D[p.name] = dict(sha256=h, sealed=time.strftime('%Y-%m-%d %H:%M:%S UTC', time.gmtime())); s.write_text(json.dumps(D, indent=1) + '\n')
    print(f'PASS. {f["name"]}: {", ".join(f["players"])}. Brain {f["brain"]:,} of 150,000 numbers. {f["settings"]}'); [print(f'  {t}: {l}') for t, l in zip(('going for  ', 'rewards    ', 'afraid of  '), f['lines'])]; print('  rule check :', f['rule_check'])
    print(f'  reward() takes {f["ms"]} ms a call. Sealed {D[p.name]["sealed"]}, sha256 {h[:12]}. LOOK YOURSELF: no real clubs, players, brands or AI companies in the names.')
