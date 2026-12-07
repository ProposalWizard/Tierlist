# Builds index.html (the Video Board artifact) from ideas.json. Statuses: "idea" | "confirmed"; finished videos go in "done".
# Mikey confirms an idea -> change its status to "confirmed"; he confirms a video is done -> move it to "done" with its clip.
import json,html
D=json.load(open('ideas.json'));I=D['ideas'];done=D['done']
conf=[i for i in I if i['status']=='confirmed'];idea=[i for i in I if i['status']=='idea']
e=html.escape
def card(i,tag):return f'<li class="card"><span class="n">{i["n"]}</span><div><b>{e(i["title"])}</b><p>{e(i["line"])}</p></div></li>'
dn=''.join(f'''<article class="vid"><video controls playsinline preload="metadata" poster="{d["poster"]}"><source src="{d["video"]}" type="video/mp4"></video>
<div class="vt"><b>{e(d["title"])}</b><p>{e(d["sub"])}</p><span class="pill">{e(d["len"])}</span> <span class="pill">{e(d.get("note",""))}</span></div></article>''' for d in done) or '<p class="empty">Nothing finished yet.</p>'
cf=''.join(card(i,'c') for i in conf);cf=f'<ol class="list">{cf}</ol>' if cf else '<p class="empty">No confirmed ideas yet. Tell Claude which ones to make.</p>'
ii=f'<ol class="list">{"".join(card(i,"i") for i in idea)}</ol>' if idea else '<p class="empty">No ideas left.</p>'
page=f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Video Board</title>
<meta name="claude:search" content="A board of football video ideas. It shows finished videos ready to upload, ideas that are confirmed and being made, and a list of ideas still to pick from. Each finished video plays on the page. Also called a content tracker or video pipeline.">
<style>
/* layout idea: one stacked column; three status sections, each with a coloured dot */
:root{{--bg:#f4f3fb;--card:#fff;--ink:#1d1250;--mut:#6b6891;--line:#dcd9ee;--ready:#1fa971;--made:#e0a21a;--idea:#6256d9}}
@media (prefers-color-scheme:dark){{:root:not([data-theme="light"]){{--bg:#120d33;--card:#1d1650;--ink:#f3f1ff;--mut:#a9a4d6;--line:#33297a}}}}
:root[data-theme="dark"]{{--bg:#120d33;--card:#1d1650;--ink:#f3f1ff;--mut:#a9a4d6;--line:#33297a;color-scheme:dark}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 "Montserrat",system-ui,sans-serif}}
main{{max-width:720px;margin:0 auto;padding:20px 16px 56px;display:flex;flex-direction:column;gap:28px}}
h1{{font-size:28px;margin:0;letter-spacing:-.5px}}h2{{font-size:13px;letter-spacing:2px;text-transform:uppercase;margin:0 0 12px;display:flex;align-items:center;gap:10px}}
.dot{{width:12px;height:12px;border-radius:50%;display:inline-block}}
.strip{{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}}.strip div{{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;min-width:0}}
.strip b{{display:block;font-size:30px;font-variant-numeric:tabular-nums;line-height:1}}.strip span{{font-size:11px;letter-spacing:1px;color:var(--mut);text-transform:uppercase}}
.vid{{background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden}}video{{display:block;width:100%;max-height:78vh;background:#000}}
.vt{{padding:14px}}.vt p{{margin:2px 0 10px;color:var(--mut)}}.pill{{font-size:12px;border:1px solid var(--line);border-radius:99px;padding:3px 10px;color:var(--mut)}}
.list{{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}}
.card{{display:flex;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;min-width:0}}
.card .n{{flex:none;width:28px;height:28px;border-radius:8px;background:var(--bg);display:grid;place-items:center;font-size:13px;font-weight:700;color:var(--mut);font-variant-numeric:tabular-nums}}
.card div{{min-width:0}}.card p{{margin:2px 0 0;color:var(--mut);font-size:14px}}.empty{{color:var(--mut);margin:0;padding:12px 14px;border:1px dashed var(--line);border-radius:12px}}
</style></head><body><main>
<header><h1>Video Board</h1></header>
<div class="strip"><div><b>{len(done)}</b><span>Ready to upload</span></div><div><b>{len(conf)}</b><span>Being made</span></div><div><b>{len(idea)}</b><span>Ideas left</span></div></div>
<section><h2><i class="dot" style="background:var(--ready)"></i>Ready to upload</h2>{dn}</section>
<section><h2><i class="dot" style="background:var(--made)"></i>Confirmed, being made</h2>{cf}</section>
<section><h2><i class="dot" style="background:var(--idea)"></i>Ideas to pick from</h2>{ii}</section>
</main></body></html>'''
open('index.html','w').write(page);print(len(conf),len(idea),len(done),len(page))
