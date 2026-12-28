"""The load-and-limits check for a learning file, before anybody trains. No practice, no game: the reward is only tried on what happens when players kick about at random.
python3 check_learner.py real/chatgpt.py
PASS  -> prints the settings, and seals the file (its fingerprint and the time go into real/sealed.json)
ERROR -> prints the plain message to send back to that AI, word for word. One repair each."""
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
from pitch import Pitch, ORDER, N_MOVE, N_AIM, N_LOFT
from brain import Brain, load_learner
import importlib.util
sp = importlib.util.spec_from_file_location('learner', sys.argv[2]); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); c = m.Learner()
def need(ok, text):
    if not ok: raise ValueError(text)
for k in ('hidden', 'lr', 'gamma', 'lam', 'entropy', 'epochs', 'batch', 'clip', 'random_start', 'reward'): need(hasattr(c, k), f'Learner has no "{k}". The example file has it.')
need(len(tuple(c.hidden)) >= 1 and all(isinstance(h, Integral) and h > 0 for h in c.hidden), 'hidden must be whole numbers above 0, one for each layer')
for k in ('lr', 'gamma', 'lam', 'entropy', 'clip', 'random_start'): need(isinstance(getattr(c, k), Real) and np.isfinite(getattr(c, k)), f'{k} must be a number')
for k in ('epochs', 'batch'): need(isinstance(getattr(c, k), Integral), f'{k} must be a whole number')
need(c.lr > 0 and c.clip > 0 and c.entropy >= 0, 'lr and clip must be above 0, entropy 0 or more')
load_learner(sys.argv[2])
rng = np.random.default_rng(3); worst = 0.; seen = {}
for stage in ORDER:
    N = 64; env = Pitch(stage, N, 3, float(c.random_start), stagger=True); sh = (N, env.P); took = 0.
    for t in range(200):
        e, *_ = env.step(rng.integers(0, N_MOVE, sh), rng.choice(5, sh, p=[.6, .1, .1, .1, .1]), rng.integers(0, N_AIM, sh), rng.integers(0, N_LOFT, sh)); seen[stage] = seen.get(stage, 0) + int(e['kicked'].sum()); want = e['has_ball'].shape
        t0 = time.time()
        try: r = np.asarray(c.reward(e, stage, t / 200), np.float32)
        except Exception as x: x.args = (f'{x} (in stage {stage})',); raise
        took += time.time() - t0
        need(r.shape == want, f'in stage {stage} reward() gave back shape {r.shape}, it must be (T, P) = {want}')
        need(np.isfinite(r).all(), f'in stage {stage} reward() gave back nan or infinity {int((~np.isfinite(r)).sum())} times in one call')
    worst = max(worst, 1000 * took / 200)
print(json.dumps(dict(brain=sum(p.numel() for p in Brain(c.hidden).parameters()), settings={k: float(getattr(c, k)) for k in ('lr', 'gamma', 'lam', 'entropy', 'epochs', 'batch', 'clip', 'random_start')} | dict(hidden=[int(h) for h in c.hidden]), ms=round(worst, 2), seen=seen)))
'''


def check(path):
    """(None, facts) when it is fine, (the error in plain words, None) when it is not"""
    try: words_only(Path(path).read_text())
    except SyntaxError as x: return f'The file does not load. {type(x).__name__}, line {x.lineno}: {x.msg}\n{(x.text or "").rstrip()}', None
    except ValueError as x: return str(x), None
    try: r = subprocess.run([sys.executable, '-I', '-c', RUN, str(H), str(Path(path).resolve())], capture_output=True, text=True, timeout=400)
    except subprocess.TimeoutExpired: return 'reward() is far too slow, or never ends: one minute of football took more than two minutes.', None
    if r.returncode:
        L = r.stderr.strip().splitlines(); own = [i for i, l in enumerate(L) if str(Path(path).resolve()) in l]
        if not L: return 'The file stopped the program without an error message (too slow, or it tried to write a file).', None
        last = L[-1]; at = '\n'.join(l.replace(str(Path(path).resolve()), 'learner.py') for l in L[own[-1]:own[-1] + 2]) + '\n' if own else ''
        return at + (last.split(': ', 1)[1] if last.startswith(('AssertionError: ', 'ValueError: ')) and not own else last), None
    return None, json.loads(r.stdout.strip().splitlines()[-1])


if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    p = Path(sys.argv[1]); bad, f = check(p)
    if bad:
        print('ERROR. Send this back, word for word:\n' + '-' * 60 + f'\nYour learner.py does not pass the check. The error:\n\n{bad}\n\nRepair it and send back the whole file. You get this one repair.\n' + '-' * 60); sys.exit(1)
    s = p.parent / 'sealed.json'; D = json.loads(s.read_text()) if s.exists() else {}; h = hashlib.sha256(p.read_bytes()).hexdigest()
    if D.get(p.name, {}).get('sha256') != h: D[p.name] = dict(sha256=h, sealed=time.strftime('%Y-%m-%d %H:%M:%S UTC', time.gmtime())); s.write_text(json.dumps(D, indent=1) + '\n')
    print(f'PASS. Brain {f["brain"]:,} of 150,000 numbers. {f["settings"]}\nreward() takes {f["ms"]} ms a call. Sealed {D[p.name]["sealed"]}, sha256 {h[:12]}.')
