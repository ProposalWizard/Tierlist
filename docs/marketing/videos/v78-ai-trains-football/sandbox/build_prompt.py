"""Writes ../CHATGPT-PROMPT.md and ../THE-PROMPT.txt: one thing to paste, made from RULES.md and coaches/example.py.
Both AIs get THE-PROMPT.txt, word for word."""
from pathlib import Path
H = Path(__file__).parent
prompt = f'''You are the coach of a football team made of small AI players. Another AI is the coach of the other team. Both teams practise the same number of games on the same pitch, then they play each other, best of five. The better team wins.

You can not play for them, and you can not see the other coach's file. You write ONE Python file. It decides what your players are rewarded for while they practise, and the settings they learn with. They work out the football themselves.

The two coaches are ChatGPT and Claude. Claude also built the pitch and wrote the rules below, and neither coach can see that work. So check the rules before you write the file: is any rule here unfair to one side? Answer in one sentence, and put that sentence in the file as rule_check. We show it on screen word for word. If you find a real fault, we fix it for both sides and ask both of you again.

What you must follow:
- Send back one complete file called coach.py, ready to run, with the same class and method names as the example at the end.
- Use only Python and numpy. No downloads, no reading or writing files, no other libraries.
- Stay inside the limits written in the example: brain 150,000 numbers in total, epochs 1 to 4, batch 2,048 or more.
- Your team will practise 50,000 games of 60 seconds. You get one go: write the best file you can now, you will not see any results first. Only games count, not how long your settings take to run.
- If the file crashes or breaks a limit, you get the error back once, word for word, and you can repair it once. The same goes for the other side.
- reward() is called 5 times for every second of football, for many teams at once. It must give back an array of shape (T, 3) and never a nan.
- Do not build or run your own copy of the pitch, and do not look for one. Think it through from the rules.
- Give your team an invented name and three player names. No real clubs, players, brands or AI companies. Shirt colours are given, you do not choose one.
- Fill in the three lines in plain English: the football you are going for, what you reward most, and what you think could go wrong. We show them in a video, so mean them.

===== THE RULES =====
{(H / "RULES.md").read_text()}
===== THE EXAMPLE FILE (coach.py) =====
```python
{(H / "coaches/example.py").read_text()}```
'''
(H.parent / 'THE-PROMPT.txt').write_text(prompt)
(H.parent / 'CHATGPT-PROMPT.md').write_text(f'''# What Harry does (about 5 minutes)

1. Start your screen recording. We use it in the video.
2. Open Codex and start a **new chat** in an **empty folder**. Pick **GPT-6.3 Astra**, set to **High**. **Take one screenshot with the model name and "High" showing.** We print it on ChatGPT's card in the video.
3. Copy everything between the two lines below and paste it in. That is all of it. No other files are needed.
4. Send it. Do not help it. If it asks something, say only: "Your call. Follow the rules."
5. When it is done, save its file as **coach.py** (or copy the whole code block).
6. Send back that **one file** and the screenshot in this chat. Nothing else.

If the file crashes or breaks a limit, we give the error back to it once, word for word, and it can repair it once. Claude gets the same deal.

Claude's file is written from the same words and nothing else. How that side is done, and how to film it: `kit/CLAUDE-SIDE.md`.

After the final there is one more message to paste into the same chat: see `kit/AFTER-PROMPT.md`. So keep the chat open.

----------------------------------------------------------------------

{prompt}
----------------------------------------------------------------------
''')
rules, ex = (H / 'RULES.md').read_text(), (H / 'coaches/example.py').read_text()
for p in ('THE-PROMPT.txt', 'CHATGPT-PROMPT.md'): t = (H.parent / p).read_text(); print(p, len(t.split()), 'words. Rules word for word:', rules in t, '. Example word for word:', ex in t, '. Whole message word for word:', prompt in t)
