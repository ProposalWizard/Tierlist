"""Are the rules and the code still exactly the frozen ones? Run before every real training and before the real matches."""
import hashlib, json, sys
from pathlib import Path
H = Path(__file__).resolve().parent; bad = [f for f, h in json.loads((H / 'FROZEN.json').read_text())['sha256'].items() if hashlib.sha256((H / f).read_bytes()).hexdigest() != h]
print('CHANGED: ' + ', '.join(bad) if bad else 'all frozen files match'); sys.exit(bool(bad))
