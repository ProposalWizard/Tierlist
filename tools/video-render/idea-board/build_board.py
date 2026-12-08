# Builds index.html (the Video Board artifact) from ideas.json. Statuses: "idea" | "confirmed"; finished videos go in "done".
# Mikey confirms an idea -> change its status to "confirmed"; he confirms a video is done -> move it to "done" with its clip.
import json,html
D=json.load(open('ideas.json'));I=D['ideas'];done=D['done'];made=D.get('made',[]);upl=D.get('uploaded',[])
conf=[i for i in I if i['status']=='confirmed'];idea=[i for i in I if i['status']=='idea']
e=html.escape
def card(i,tag):return f'<li class="card"><span class="n">{i["n"]}</span><div><b>{e(i["title"])}</b><p>{e(i["line"])}</p></div></li>'
def tile(d):return f'''<article class="vid"><div class="vt"><b>{e(d["title"])}</b><span>{e(d["len"])}</span></div><div class="pl"><video playsinline preload="metadata" poster="{d["thumb"]}"><source src="{d["video"]}" type="video/mp4"></video><button class="pb" aria-label="Play video">&#9654;</button><div class="bar"><i></i></div><button class="fs" aria-label="Full screen">&#x26F6;</button></div><div class="th"><img src="{d["thumb"]}" alt="Thumbnail" data-zoom><span>Thumbnail<br><small>tap to zoom</small></span><button class="dl" data-src="{d["thumb"]}" data-name="{e(d["title"])} thumbnail.jpg">Download</button></div></article>'''
dn=''.join(tile(d) for d in done);mdn=''.join(tile(d) for d in made);udn=''.join(tile(d) for d in upl)
dn=f'<div class="grid">{dn}</div>' if dn else '<p class="empty">Nothing ready to upload yet. Videos you have confirmed show here until they are posted.</p>'
mdn=f'<div class="grid">{mdn}</div>' if mdn else '<p class="empty">Nothing waiting.</p>'
udn=f'<div class="grid">{udn}</div>' if udn else '<p class="empty">Nothing uploaded yet.</p>'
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
main{{max-width:960px;margin:0 auto;padding:20px 16px 56px;display:flex;flex-direction:column;gap:28px}}
h1{{font-size:28px;margin:0;letter-spacing:-.5px}}h2{{font-size:13px;letter-spacing:2px;text-transform:uppercase;margin:0 0 12px;display:flex;align-items:center;gap:10px}}
.dot{{width:12px;height:12px;border-radius:50%;display:inline-block}}
.strip{{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}}.strip div{{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;min-width:0}}
.strip b{{display:block;font-size:30px;font-variant-numeric:tabular-nums;line-height:1}}.strip span{{font-size:11px;letter-spacing:1px;color:var(--mut);text-transform:uppercase}}
.tabs{{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}}.tabs button{{font:inherit;text-align:left;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:10px;min-width:0;cursor:pointer}}.tabs button.on{{border-color:var(--idea);box-shadow:0 0 0 2px var(--idea) inset}}.tabs b{{display:block;font-size:26px;font-variant-numeric:tabular-nums;line-height:1}}.tabs span{{font-size:10px;letter-spacing:.8px;color:var(--mut);text-transform:uppercase;display:block;margin-top:4px}}.tabs i{{width:9px;height:9px;border-radius:50%;display:inline-block;margin-right:5px}}.tab{{display:none}}.tab.on{{display:block}}@media (max-width:640px){{.tabs{{grid-template-columns:repeat(3,1fr)}}}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px}}
.vid{{background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:hidden;min-width:0;display:flex;flex-direction:column}}video{{display:block;width:100%;aspect-ratio:9/16;object-fit:cover;background:#000}}
.pl{{position:relative}}.pb{{position:absolute;inset:0;margin:auto;width:56px;height:56px;border-radius:50%;border:0;background:rgba(29,18,80,.8);color:#fff;font-size:22px;cursor:pointer}}.pl.on .pb{{opacity:0}}.bar{{position:absolute;left:0;right:0;bottom:0;height:5px;background:rgba(255,255,255,.3)}}.bar i{{display:block;height:100%;width:0;background:#ffd65a}}.fs{{position:absolute;right:6px;top:6px;width:32px;height:32px;border-radius:8px;border:0;background:rgba(29,18,80,.7);color:#fff;font-size:18px;cursor:pointer}}
.th{{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px 8px;border-top:1px solid var(--line);color:var(--mut);font-size:11px}}.th img{{width:30px;height:53px;object-fit:cover;border-radius:4px;cursor:zoom-in}}.th span{{flex:1;line-height:1.2}}.th small{{font-size:10px}}.th .dl{{font-family:inherit;background:none;cursor:pointer;flex:1 1 100%;text-align:center;color:var(--ink);font-weight:700;font-size:11px;border:1px solid var(--line);border-radius:8px;padding:6px 8px;text-decoration:none}}
#lb{{position:fixed;inset:0;background:rgba(10,6,30,.92);display:none;align-items:center;justify-content:center;z-index:9;cursor:zoom-out}}#lb.on{{display:flex}}#lb img{{max-width:96vw;max-height:94vh;border-radius:10px}}
.vt{{padding:6px 8px;display:flex;flex-direction:column;gap:1px;min-height:46px}}.vt b{{font-size:11px;line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}.vt span{{font-size:10px;color:var(--mut)}}
.list{{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:6px}}
.card{{display:flex;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-width:0}}
.card .n{{flex:none;width:28px;height:28px;border-radius:8px;background:var(--bg);display:grid;place-items:center;font-size:13px;font-weight:700;color:var(--mut);font-variant-numeric:tabular-nums}}
.card div{{min-width:0}}.card b{{font-size:14px}}.card p{{margin:1px 0 0;color:var(--mut);font-size:12.5px;line-height:1.35}}.empty{{color:var(--mut);margin:0;padding:12px 14px;border:1px dashed var(--line);border-radius:12px}}
</style></head><body><main>
<header><h1>Video Board</h1></header>
<nav class="tabs" role="tablist">
<button data-t="ready"><b>{len(done)}</b><span><i style="background:var(--ready)"></i>Ready to upload</span></button>
<button data-t="made" class="on"><b>{len(made)}</b><span><i style="background:#3aa0ff"></i>Waiting for OK</span></button>
<button data-t="upl"><b>{len(upl)}</b><span><i style="background:#8a86b3"></i>Uploaded</span></button>
<button data-t="conf"><b>{len(conf)}</b><span><i style="background:var(--made)"></i>Being made</span></button>
<button data-t="idea"><b>{len(idea)}</b><span><i style="background:var(--idea)"></i>Ideas left</span></button></nav>
<section class="tab" id="t-ready"><h2><i class="dot" style="background:var(--ready)"></i>Ready to upload</h2>{dn}</section>
<section class="tab on" id="t-made"><h2><i class="dot" style="background:#3aa0ff"></i>Made, waiting for your OK</h2>{mdn}</section>
<section class="tab" id="t-upl"><h2><i class="dot" style="background:#8a86b3"></i>Uploaded</h2>{udn}</section>
<section class="tab" id="t-conf"><h2><i class="dot" style="background:var(--made)"></i>Confirmed, being made</h2>{cf}</section>
<section class="tab" id="t-idea"><h2><i class="dot" style="background:var(--idea)"></i>Ideas to pick from</h2>{ii}</section>
</main><div id="lb"><img alt="Thumbnail"></div>
<script>
document.querySelectorAll('.tabs button').forEach(function(b){{b.onclick=function(){{document.querySelectorAll('.tabs button,.tab').forEach(function(x){{x.classList.remove('on')}});b.classList.add('on');document.getElementById('t-'+b.dataset.t).classList.add('on');document.querySelectorAll('video').forEach(function(v){{v.pause()}})}}}});
document.querySelectorAll('.pl').forEach(function(p){{var v=p.querySelector('video'),b=p.querySelector('.pb'),f=p.querySelector('i');
function t(){{v.paused?v.play():v.pause()}}
b.onclick=t;v.onclick=t;v.onplay=function(){{p.classList.add('on')}};v.onpause=function(){{p.classList.remove('on')}};
v.ontimeupdate=function(){{f.style.width=(v.currentTime/v.duration*100)+'%'}};
p.querySelector('.fs').onclick=function(){{(v.requestFullscreen||v.webkitEnterFullscreen||function(){{}}).call(v)}};
p.querySelector('.bar').onclick=function(e){{var r=this.getBoundingClientRect();v.currentTime=(e.clientX-r.left)/r.width*v.duration}};}});
var lb=document.getElementById('lb');document.querySelectorAll('[data-zoom]').forEach(function(i){{i.onclick=function(){{lb.querySelector('img').src=i.src;lb.classList.add('on')}}}});
document.querySelectorAll('.dl').forEach(function(b){{b.onclick=async function(){{try{{var d=await claude.use('downloads');if(!d){{b.textContent='Not available here';return}}var r=await fetch(b.dataset.src);var blob=await r.blob();await d.save({{filename:b.dataset.name,data:blob}});b.textContent='Saved'}}catch(x){{b.textContent='Could not save'}}}}}});
lb.onclick=function(){{lb.classList.remove('on')}};
</script></body></html>'''
open('index.html','w').write(page);print(len(conf),len(idea),len(done),len(made),len(upl),len(page))
