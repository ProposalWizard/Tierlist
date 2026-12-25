"""A five-hour job must survive a restart. python3 test_restart.py coaches/direct.py [folder]
Trains a small team twice: once in one go, and once killed at a random moment half way and started again. Both must end with exactly the same numbers. About 3 minutes."""
import os, random, shutil, signal, subprocess, sys, tempfile, time, torch
from pathlib import Path
H = Path(__file__).resolve().parent; coach = sys.argv[1]; W = Path(sys.argv[2] if len(sys.argv) > 2 else tempfile.mkdtemp()); G = ['--games', '700', '--n', '64']; env = dict(os.environ, OMP_NUM_THREADS='1', MKL_NUM_THREADS='1')
run = lambda out: subprocess.Popen([sys.executable, str(H / 'train.py'), coach, str(W / out), *G], env=env, cwd=H)
for d in ('whole', 'broken'): shutil.rmtree(W / d, ignore_errors=True)
assert run('whole').wait() == 0
p = run('broken')
while not (W / 'broken/last.pt').exists(): time.sleep(.2)
time.sleep(random.uniform(1, 9)); p.send_signal(signal.SIGKILL); p.wait(); at = torch.load(W / 'broken/last.pt', weights_only=False)
print(f"killed. The last saved step was {at['games']:.0f} of 700 games, the finished team is there: {(W / 'broken/final.pt').exists()}"); assert run('broken').wait() == 0
a, b = (torch.load(W / d / 'final.pt', weights_only=True) for d in ('whole', 'broken')); same = all(torch.equal(a['net'][k], b['net'][k]) for k in a['net']); n = sum(v.numel() for v in a['net'].values())
print('SAME' if same else 'NOT THE SAME', f"- {n:,} numbers compared, {a['games']} and {b['games']} games"); sys.exit(not same)
