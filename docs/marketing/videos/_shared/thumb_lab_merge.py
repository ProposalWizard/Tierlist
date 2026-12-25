#!/usr/bin/env python3
"""One thumbnail lab page from several built ones, light enough to publish in a few files.

    python3 thumb_lab_merge.py <out dir> <base lab dir> <newer lab dir> [<newer lab dir> ...]

The base lab (thumb_feed_lab.py's output) keeps its img/ files as they are: those are already on the live page, so only
index.html has to go up again. The tabs of the newer labs come first, and each brings its pictures as ONE file,
packs/<tab>.json (a record per picture, a little smaller), fetched when the tab is opened.
"""
import base64, io, json, os, re, sys
from PIL import Image

out, base, *newer = sys.argv[1:]
os.makedirs(os.path.join(out, "packs"), exist_ok=True)
GIF = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
page = open(os.path.join(base, "index.html")).read()


def parts(s):
    """tabs, panels"""
    tabs = re.findall(r'<button type="button" role="tab" class="tab".*?</button>', s)
    panels = re.findall(r'<section class="panel".*?(?=<section class="panel"|<p class="foot">)', s, re.S)
    assert len(tabs) == len(panels), (len(tabs), len(panels))
    return tabs, panels


def small(path, name):
    im = Image.open(path).convert("RGB")
    w, q = (1400, 70) if "_sheet_" in name else (600, 76) if name.endswith("_720.jpg") else (1100, 80)
    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "JPEG", quality=q); return base64.b64encode(b.getvalue()).decode()


new_tabs, new_panels, total = [], [], 0
for lab in newer:
    tabs, panels = parts(open(os.path.join(lab, "index.html")).read())
    for t, p in zip(tabs, panels):
        slug = re.search(r'data-slug="([^"]+)"', p).group(1)
        names = sorted(set(re.findall(r'(?:src|data-img)="(img/[^"]+)"', p)))
        rows = [json.dumps({"n": n, "b": small(os.path.join(lab, n), n)}) for n in names]
        f = os.path.join(out, "packs", slug + ".json"); open(f, "w").write("[\n" + ",\n".join(rows) + "\n]\n"); total += os.path.getsize(f)
        p = re.sub(r'(<img[^>]*?) src="(img/[^"]+)"', lambda m: f'{m.group(1)} src="{GIF}" data-p="{m.group(2)}"', p)
        p = p.replace(f'data-slug="{slug}"', f'data-slug="{slug}" data-pack="{len(names)}"', 1)
        p = re.sub(r'(<section class="panel"[^>]*>)', r'\1<p class="lead" data-load>Loading the pictures…</p>', p, count=1)
        new_tabs.append(t); new_panels.append(p); print(slug, len(names), "pictures", round(os.path.getsize(f) / 1e6, 1), "MB")
old_tabs, _ = parts(page)
page = page.replace(old_tabs[0], "".join(new_tabs) + old_tabs[0], 1)
page = page.replace('<section class="panel"', "".join(new_panels) + '<section class="panel"', 1)
a = "panels.forEach(p=>{p.hidden=p.dataset.slug!==id;if(!p.hidden)centre(p);});"
assert page.count(a) == 1
page = page.replace(a, "panels.forEach(p=>{p.hidden=p.dataset.slug!==id;if(!p.hidden){centre(p);fill(p);}});")
b = "function show(id){"
assert page.count(b) == 1
page = page.replace(b, """const packs={};
async function fill(p){                                 // a tab's pictures come in one file, the first time it is opened
  const s=p.dataset.slug,say=p.querySelector('[data-load]');if(!p.dataset.pack||packs[s])return;
  packs[s]={};
  try{
    const r=await fetch('packs/'+s+'.json');if(!r.ok)throw new Error(r.status);
    for(const x of await r.json()){const raw=atob(x.b),u=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)u[i]=raw.charCodeAt(i);packs[s][x.n]=URL.createObjectURL(new Blob([u],{type:'image/jpeg'}));}
    await Promise.all([...p.querySelectorAll('img[data-p]')].map(i=>new Promise(ok=>{i.onload=i.onerror=ok;i.src=packs[s][i.dataset.p];})));
    if(say)say.remove();centre(p);
  }catch(e){delete packs[s];if(say)say.textContent='The pictures did not load. Tap the tab again.';}
}
""" + b, 1)
c = "document.getElementById(b.dataset.to).src=b.dataset.img;"
assert page.count(c) == 1
page = page.replace(c, "const m=packs[b.closest('.panel').dataset.slug];document.getElementById(b.dataset.to).src=m&&m[b.dataset.img]||b.dataset.img;")
open(os.path.join(out, "index.html"), "w").write(page)
print("index.html", round(len(page) / 1e3), "KB, packs", round(total / 1e6, 1), "MB")
