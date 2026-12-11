#!/usr/bin/env python3
"""Thumbnail lab page for one video (video-concepting skill, section 3e).

Usage: thumb_lab.py <video folder>   e.g. docs/marketing/videos/v50-dele
Reads <folder>/thumb-lab.json; images are paths under its "media" folder
(.recordings/..., never in git). Writes <media>/thumb-lab/index.html + img/,
ready to publish as an artifact (prints the files map).
Round option verdicts: pick / drop / later / ref / test (in YouTube Test & Compare).
A round may carry "notes": a list of lines shown above its pictures (pattern counts, the hypothesis).
"""
import json, os, sys, html
from PIL import Image

folder = sys.argv[1].rstrip('/')
lab = json.load(open(os.path.join(folder, 'thumb-lab.json')))
media = lab['media']
out = os.path.join(media, 'thumb-lab'); os.makedirs(os.path.join(out, 'img'), exist_ok=True)
E = html.escape
files = {}

def img(rel):
    src = os.path.join(media, rel)
    if not os.path.exists(src):
        return None
    name = rel.replace('/', '_').rsplit('.', 1)[0] + '.jpg'
    dst = os.path.join(out, 'img', name)
    im = Image.open(src).convert('RGB'); im.thumbnail((1280, 720)); im.save(dst, quality=82)
    files['img/' + name] = dst
    return 'img/' + name

VERD = {'pick': ('Picked', 'pk'), 'drop': ('Dropped', 'dr'), 'later': ('Later', 'lt'),
        'ref': ('Reference', 'rf'), 'test': ('In YouTube test', 'ts')}
rounds = []
for r in reversed(lab['rounds']):
    cards = []
    for o in r.get('options', []):
        p = img(o['img'])
        if not p:
            continue
        v, cls = VERD.get(o.get('verdict', ''), ('', ''))
        cards.append(f'''<figure class="card"><img src="{p}" alt="{E(o['label'])}" loading="lazy">
<div class="row"><img class="tiny" src="{p}" alt=""><div><b>{E(o['label'])}</b>{f' <span class="v {cls}">{v}</span>' if v else ''}
<p>{E(o.get('note', ''))}</p></div></div></figure>''')
    notes = ''.join(f'<li>{E(n)}</li>' for n in r.get('notes', []))
    notes = f'<ul class="notes">{notes}</ul>' if notes else ''
    body = ''.join(cards) or ('' if notes else f'<p class="wait">{E(r.get("status", "no pictures yet"))}: pictures land here when ready.</p>')
    rounds.append(f'''<section class="round"><h2><span class="id">{E(r['id'])}</span> {E(r['idea'])}</h2>
<p class="meta">{E(r['date'])} · {E(r.get('why', ''))}</p>{notes}<div class="grid">{body}</div></section>''')

titles = ''.join(f'<li><b>{E(t["text"])}</b><span>{E(t.get("note", ""))}</span></li>' for t in lab['titles'])
tests = ''.join(f'<tr><td>{E(t["date"])}</td><td>{E(t["what"])}</td><td>{E(t.get("winner", "running"))}</td><td>{E(str(t.get("ctr", "")))}</td></tr>' for t in lab['tests']) \
    or '<tr><td colspan="4">No YouTube test yet. The top 3 go into Test & Compare; both titles into the title test.</td></tr>'

page = f'''<title>Thumbnail lab · {E(lab['video'])}</title>
<meta name="claude:search" content="A thumbnail lab for one YouTube video: every round of thumbnail options in order, newest first, each shown full size and at phone size with a verdict. Also lists the title options and the YouTube A/B test results. Like a contact sheet or a test log.">
<meta name="claude:viewport-fit-sides" content="cover">
<style>
/* VOICE work
   IDEA a contact sheet on a light table: rounds of prints, marked with a grease pencil
   PICTURE the thumbnails themselves, full size, each with its phone-size twin
   COLOUR near-black ground, white ink, pitch green #1fd36b for picks, red for drops
   TYPE Poppins 800 + system sans
   LAYOUT title and order strip, then rounds newest first in a 2-col grid; 1 col on phone */
:root{{color-scheme:dark;--bg:#0f1112;--card:#191c1e;--ink:#f2f3f1;--mut:#9aa19c;--g:#1fd36b;--r:#ff5a4f;--y:#ffd23f}}
*{{box-sizing:border-box;min-width:0}}
body{{background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif;margin:0;overflow-x:clip}}
.band{{padding-block:28px;padding-left:max(5vw,16px,env(safe-area-inset-left,0px));padding-right:max(5vw,16px,env(safe-area-inset-right,0px));max-width:1240px;margin:0 auto}}
h1{{font:800 clamp(30px,5vw,46px)/1.05 Poppins,system-ui,sans-serif;letter-spacing:-.02em;margin:0 0 8px}}
h2{{font:800 22px/1.2 Poppins,system-ui,sans-serif;margin:0}}
.id{{background:var(--g);color:#06140b;border-radius:6px;padding:2px 8px;font-size:16px;vertical-align:3px}}
.order{{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 0;padding:0;list-style:none;font-size:14px}}
.order li{{background:var(--card);border-radius:20px;padding:5px 12px;color:var(--mut)}}
.titles{{list-style:none;padding:0;margin:16px 0 0;display:grid;gap:8px}}
.titles li{{background:var(--card);border-radius:10px;padding:12px 14px}}
.titles span{{display:block;color:var(--mut);font-size:14px}}
.round{{margin-top:34px}}.meta{{color:var(--mut);margin:6px 0 14px}}
.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:16px}}
.card{{margin:0;background:var(--card);border-radius:12px;overflow:hidden}}
.card>img{{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}}
.row{{display:flex;gap:12px;padding:12px;align-items:flex-start}}
.tiny{{width:120px;aspect-ratio:16/9;object-fit:cover;border-radius:4px;flex:none}}
.row p{{margin:4px 0 0;color:var(--mut);font-size:14px}}
.v{{font-size:13px;border-radius:5px;padding:1px 7px;white-space:nowrap}}
.pk{{background:var(--g);color:#06140b}}.dr{{background:var(--r);color:#fff}}.lt{{background:var(--y);color:#222}}.rf{{background:#3a3f42}}.ts{{background:#4aa3ff;color:#04121f}}
.notes{{background:var(--card);border-radius:12px;padding:14px 14px 14px 34px;margin:0 0 16px;display:grid;gap:6px}}
.wait{{background:var(--card);border-radius:12px;padding:28px;color:var(--mut);margin:0}}
.scroll{{overflow-x:auto}}table{{border-collapse:collapse;width:100%;font-size:14px}}td,th{{text-align:left;padding:8px;border-bottom:1px solid #2a2e30}}
</style>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@800&display=swap" rel="stylesheet">
<div class="band"><h1>Thumbnail lab: {E(lab['video'])}</h1>
<p style="color:var(--mut);margin:0">Each round tests one idea the research points to. The small picture beside each card is roughly how it looks in a phone feed.</p>
<ol class="order"><li>1 · Title from the script</li><li>2 · Sketch rounds</li><li>3 · Rounds the research picks (sketch, stills, Blender, crops)</li><li>4 · Higgsfield finish (ask first)</li><li>5 · YouTube Test & Compare</li></ol>
<h2 style="margin-top:26px">Titles</h2><ul class="titles">{titles}</ul>
{''.join(rounds)}
<section class="round"><h2>YouTube tests</h2><div class="scroll"><table><tr><th>Date</th><th>What</th><th>Winner</th><th>CTR</th></tr>{tests}</table></div></section>
</div>'''
open(os.path.join(out, 'index.html'), 'w').write(page)
print(os.path.join(out, 'index.html'))
print(json.dumps(files))
