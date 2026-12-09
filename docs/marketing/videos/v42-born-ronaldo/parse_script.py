"""Read script.md section 3 into lines.json: one entry per spoken line (time, chapter, text, tags, pause, on-screen note)."""
import re, json, os
HERE=os.path.dirname(os.path.abspath(__file__))
s=open(os.path.join(HERE,'script.md')).read()
body=s[s.index('## 3. THE FULL SCRIPT'):s.index('## 4. FACT CHECK')]
out=[]; chap='COLD'
for blk in re.split(r'\n(?=\*\*\d+:\d\d\*\*|### )',body):
    if blk.startswith('### '):
        m=re.match(r'### (\S+?)\.? ',blk); chap='COLD' if 'COLD' in blk[:20] else blk.split()[1].rstrip('.'); continue
    m=re.match(r'\*\*(\d+):(\d\d)\*\* — (.*)',blk)
    if not m: continue
    rest=m.group(3).split('\n')[0]
    tags=re.findall(r'`([A-Z\- ]+?)(?: after this line)?`',rest)
    pause=re.search(r'⏸ ([\d.]+) s',rest)
    text=re.sub(r'`[^`]*`','',rest); text=re.sub(r'⏸ [\d.]+ s','',text).strip()
    note=re.search(r'\[ON SCREEN\] (.*)',blk)
    out.append(dict(i=len(out),t0=int(m.group(1))*60+int(m.group(2)),chap=chap,text=text,tags=tags,
        pause=float(pause.group(1)) if pause else 0.0, note=note.group(1) if note else ''))
json.dump(out,open(os.path.join(HERE,'lines.json'),'w'),indent=1,ensure_ascii=False)
print(len(out),'lines', sum(len(o['text'].split()) for o in out),'words')
for o in out: 
    if o['tags'] or o['pause']: print(o['i'],o['chap'],o['tags'],o['pause'],o['text'][:50])
