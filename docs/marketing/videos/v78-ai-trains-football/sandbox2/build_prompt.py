"""Writes ../THE-PROMPT-2.txt from RULES.md, train.py (the amounts) and learners/example.py. Both AIs get it word for word."""
from pathlib import Path
from pitch import OBS
from brain import LIMIT
from train_plan import PLAN
H = Path(__file__).resolve().parent
rules = (H / 'RULES.md').read_text().replace('@obs@', str(OBS))
for k, v in PLAN.items(): rules = rules.replace(f'@{k}@', f'{v[0]:,}')
assert '@' not in rules
total = sum(v[0] for k, v in PLAN.items() if k != 'bar')
prompt = f'''Two small computer players are going to learn football from nothing. One is yours. The other one belongs to another AI. They start one against one, and end up eleven against eleven in a final.

You can not play for yours. You write one short Python file that says how he learns: what he is rewarded for while he practises, and a few settings. After that he is on his own. He practises {total:,} games and {PLAN['bar'][0]:,} kicks at the crossbar, exactly as many as the other one, and works out the football himself.

The two AIs are ChatGPT and Claude. Claude also built the pitch. Both get exactly this message, and neither sees the other's file.

- Send back one complete file called learner.py, ready to run, with the same class and method names as the example at the end.
- Python and numpy only. No downloads, no files, no other libraries.
- Limits: {LIMIT:,} numbers in the brain, epochs 1 to 4, batch 2,048 or more.
- reward() must work in all six stages, give back shape (T, P), the same as e['has_ball'], and never a nan.
- You get one go and see no results first. If the file does not run, you get the error back and can repair it once.
- Do not build or run your own copy of the pitch. Think it through from the rules.

===== THE RULES =====
{rules}
===== THE EXAMPLE FILE (learner.py) =====
```python
{(H / "learners/example.py").read_text()}```
'''
(H.parent / 'THE-PROMPT-2.txt').write_text(prompt); print(len(prompt.split()), 'words', total, 'games')
