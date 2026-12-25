# Builds index.html (the Video Board artifact) from ideas.json. Statuses: "idea" | "confirmed"; finished videos go in "done".
# Mikey confirms an idea -> change its status to "confirmed"; he confirms a video is done -> move it to "done" with its clip.
import re,json,html,os
MAN=json.load(open('r2_manifest.json')) if os.path.exists('r2_manifest.json') else {}
def full(d):
    m=MAN.get('board/'+os.path.basename(d['video']));return m['url'] if m else None
def dlv(d):
    u=full(d)
    if u:return f'<a class="fq" href="{u}" target="_blank" rel="noopener">Download full quality</a>'
    return f'<button class="dl" data-src="{d["video"]}" data-name="{html.escape(d["title"])}.mp4">Download video</button>'
D=json.load(open('ideas.json'));I=D['ideas'];done=D['done'];made=D.get('made',[]);upl=D.get('uploaded',[]);photos=D.get('photos',[]);types=D.get('types',[])
conf=[i for i in I if i['status']=='confirmed'];idea=[i for i in I if i['status']=='idea']
e=html.escape
def card(i,tag):return f'<li class="card"><span class="n">{i["n"]}</span><div><b>{e(i["title"])}</b><p>{e(i["line"])}</p></div></li>'
RULES=[('eriksen','Christian Eriksen'),('squad value','Squad value'),('finish every year','Every finish \u00b7 League'),('premier league finish','Every finish \u00b7 League'),('league finish','Every finish \u00b7 League'),('every premier league finish','Every finish \u00b7 League'),('last to stay','Last to stay'),('transfer','Transfer rumours'),('points','Points race'),('top scorer','Awards and top scorers'),('top 5 scorers','Awards and top scorers'),('golden','Awards and top scorers'),('assists','Awards and top scorers'),('player of the','Awards and top scorers'),('young player','Awards and top scorers'),('ballon','Awards and top scorers'),('trophies','Trophies'),('trophy','Trophies'),('winner','Winners every year'),('champions','Winners every year')]
def etag(d):
    if d.get('tag'):return d['tag']
    t=d['title'].lower()
    for k,v in RULES:
        if k in t:return v
    return 'Other'
def secs(d):
    m=re.match(r'\s*(\d+)',d.get('len',''));return int(m.group(1)) if m else 0
def chip(d):return f'<em class="tg">{e(etag(d))}</em>'

def dlt(d):
    m=MAN.get('thumbnails/board/'+d['thumb'].split('/')[-1])
    if m:return f'<a class="fq" href="{m["url"]}" target="_blank" rel="noopener">Download thumbnail</a>'
    return f'<button class="dl" data-src="{d["thumb"]}" data-name="{e(d["title"])} thumbnail.jpg">Download thumbnail</button>'
def tile(d):return f'''<article class="vid" data-k="{d["video"]}" data-tag="{e(etag(d))}" data-s="{secs(d)}" data-t="{e(d["title"].lower())}"><div class="vt"><b>{e(d["title"])}</b><span>{e(d["len"])}</span>{chip(d)}</div><div class="pl"><video controls playsinline preload="metadata" poster="{d["thumb"]}"><source src="{d["video"]}" type="video/mp4"></video></div><div class="th"><img src="{d["thumb"]}" alt="Thumbnail" data-zoom><span>Thumbnail<br><small>tap to zoom</small></span><button class="mv">Move to…</button>{dlv(d)}{dlt(d)}</div></article>'''
def ptile(d):
    on=' checked' if d.get('ticked') else ''
    return f'<article class="vid ph{" tk" if d.get("ticked") else ""}" data-k="{d["img"]}"><div class="vt"><b>{e(d["title"])}</b><span>{e(d["len"])}</span></div><div class="pl"><img src="{d["img"]}" alt="Photo" data-zoom></div><div class="th"><label class="tick"><input type="checkbox"{on}><span>Uploaded or scheduled</span></label><button class="dl" data-src="{d["img"]}" data-name="{d["img"].split("/")[-1]}">Download</button></div></article>'
ps=sorted(photos,key=lambda d:bool(d.get('ticked')))
pn=f'<div class="grid" data-col="photos" data-empty="No photos yet.">{"".join(ptile(d) for d in ps)}</div>'
dn=''.join(tile(d) for d in done);mdn=''.join(tile(d) for d in made);udn=''.join(tile(d) for d in upl)
dn=f'<div class="grid" data-col="ready" data-empty="Nothing ready to upload yet.">{dn}</div>'
mdn=f'<div class="grid" data-col="made" data-empty="Nothing waiting.">{mdn}</div>'
udn=f'<div class="grid" data-col="upl" data-empty="Nothing uploaded yet.">{udn}</div>'
cf=''.join(card(i,'c') for i in conf);cf=f'<ol class="list">{cf}</ol>' if cf else '<p class="empty">No confirmed ideas yet. Tell Claude which ones to make.</p>'
ii=f'<ol class="list">{"".join(card(i,"i") for i in idea)}</ol>' if idea else '<p class="empty">No ideas left.</p>'
VID={x['video']:x for x in done+made+upl}
STAR='<span class="star" title="Perfected: ready to make again with new data">&#9733;</span>'
def vtile(v):
    d=VID[v];return f'<article class="vid tv"><div class="vt"><b>{e(d["title"])}</b><span>{e(d["len"])}</span></div><div class="pl"><video controls playsinline preload="none" poster="{d["thumb"]}"><source src="{d["video"]}" type="video/mp4"></video></div><div class="th">{dlv(d)}</div></article>'
def cat(u):
    b=''.join(f'<li class="ok">{e(x)}</li>' for x in u['built'])+''.join(f'<li class="no">{e(x)} <em>not built yet</em></li>' for x in u['todo'])
    vids=u.get('videos',[]);vh=f'<div class="grid tvg">{"".join(vtile(v) for v in vids)}</div>' if vids else ''
    hs=''
    for h in u.get('handoffs',[]):
        sh=''.join(f'<figure><img src="{e(p)}" alt="" data-zoom><figcaption>{e(c)}</figcaption></figure>' for p,c in h['shots'])
        hs+=f'<div class="ho"><b>{e(h["name"])}</b> <em>{e(h["status"])}</em><div class="shots">{sh}</div><button class="cp" onclick="navigator.clipboard.writeText(this.nextElementSibling.textContent);this.textContent=\'Copied\'">Copy the handoff prompt</button><pre>{e(h["text"])}</pre></div>'
    n=len(vids);meta=f'{n} video{"" if n==1 else "s"}'+(', perfected' if u.get('perfected') else '')
    return f'<details class="cat" data-n="{e(u["name"])}"><summary><span class="hd" title="Drag to move">&#10303;</span><b>{e(u["name"])}</b>{STAR if u.get("perfected") else ""}<small>{meta}</small></summary><div class="cb">{vh}<ul class="chk">{b}</ul>{hs}</div></details>'
def tp(t):
    subs=t['subs'];np_=sum(1 for u in subs if u.get('perfected'))
    star=STAR if np_==len(subs) else ''
    ln=f'<p>{e(t["line"])}</p>' if t['line'] else ''
    pf=f', {np_} perfected' if np_ else ''
    return f'<section class="ty" data-n="{e(t["name"])}"><div class="th2"><span class="hd" title="Drag to move">&#10303;</span><div><b>{e(t["name"])}{star}</b><span>{len(subs)} categor{"y" if len(subs)==1 else "ies"}{pf}</span></div></div>{ln}<div class="cats">{"".join(cat(u) for u in subs)}</div></section>'
tn='<div id="tl">'+''.join(tp(t) for t in types)+'</div>'
EXTRA_CSS = r'''
.vid.gone,.vid.tyh{display:none!important}
#mm #mmdel{color:#c0392b;border-color:#c0392b;background:transparent}
#st{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);max-width:92vw;padding:10px 16px;border-radius:999px;font-size:13px;font-weight:700;background:#1d1250;color:#fff;box-shadow:0 6px 24px rgba(0,0,0,.35);display:none;z-index:30;text-align:center}
#st.on{display:block}#st.ok{background:#1fa971}#st.bad{background:#c0392b}#st.wait{background:#6256d9}
#dm,#tp{position:fixed;inset:0;background:rgba(10,6,30,.7);display:none;align-items:center;justify-content:center;z-index:20}
#dm.on,#tp.on{display:flex}
#dm>div,#tp>div{background:var(--card);color:var(--ink);border-radius:14px;padding:16px;width:min(380px,92vw);max-height:86vh;overflow:auto;display:flex;flex-direction:column;gap:10px}
#dm b,#tp b{font-size:14px}#dm p{margin:0;font-size:13px;color:var(--mut)}
#dm button,#tp .row button{font:inherit;font-weight:700;padding:11px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer}
#dm #dmy{background:#c0392b;color:#fff;border-color:#c0392b}
#tp h3{margin:6px 0 0;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:var(--mut)}
#tp .chipbox{display:flex;flex-wrap:wrap;gap:6px;min-height:32px}
#tp .chipbox button{font:inherit;font-size:12px;font-weight:700;padding:6px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}
#tp #tpshow button:after{content:"  ✕";color:var(--mut)}#tp #tphide button:after{content:"  +";color:var(--mut)}#tp #tphide button{opacity:.75}
#tp .row{display:flex;gap:8px;flex-wrap:wrap}
.fb .sq{flex:1 1 100%;font:inherit;font-size:14px;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink)}.fb .dd{position:relative;flex:1 1 100%}.fb .ddb{font:inherit;font-size:13px;font-weight:700;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:8px 12px;cursor:pointer;width:100%;text-align:left}.fb .ddp{display:none;position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:15;background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.3);max-height:60vh;overflow:auto;padding:6px}.fb .ddp.on{display:block}.ddt{display:flex;gap:6px;padding:4px 2px 8px}.ddt button{font:inherit;font-size:12px;font-weight:700;border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:8px;padding:6px 10px;cursor:pointer}.ddi{display:flex;align-items:center;gap:10px;padding:8px 6px;font-size:13px;cursor:pointer;border-radius:8px}.ddi:hover{background:var(--bg)}.ddi input{width:20px;height:20px;accent-color:var(--ready)}
'''
EXTRA_HTML = r'''<div id="st"></div>
<div id="dm"><div><b>Delete this video?</b><p id="dmt"></p><p>It is removed from the board. Ask Claude to also remove it from Cloudflare (the board cannot do that by itself). You can bring it back from the Deleted tab until then.</p><button id="dmy">Yes, delete it</button><button id="dmn">No, keep it</button></div></div>
'''
EXTRA_JS = r'''
var DBP=null;try{DBP=claude.use('db')}catch(e){}
function did(k){return String(k).replace(/[^A-Za-z0-9_\-.~:@+]/g,'_')}
var st=document.getElementById('st'),stT=0;
function say(msg,kind){st.textContent=msg;st.className='on '+(kind||'');clearTimeout(stT);if(kind!=='bad'&&kind!=='wait')stT=setTimeout(function(){st.className=''},2600)}
function lsGet(n){try{return JSON.parse(localStorage.getItem('vb-'+n))||{}}catch(e){return{}}}
function lsPut(n,key,val){var o=lsGet(n);o[key]=val;try{localStorage.setItem('vb-'+n,JSON.stringify(o))}catch(e){}}
async function persist(path,data){var p=path.split('/');lsPut(p[0],p[1],data);say('Saving…','wait');var to;try{var d=await Promise.race([DBP,new Promise(function(r){to=setTimeout(function(){r(null)},20000)})]);clearTimeout(to);if(!d){say("Couldn't save to the board (not connected). Kept on this device only.",'bad');return false}await d.doc(path).set(data);say('Saved ✓','ok');return true}catch(e){say("Couldn't save: "+(e&&e.message?e.message:'error')+". Kept on this device only.",'bad');return false}}
function cardOf(k){return document.querySelector('.vid[data-k="'+k+'"]')}
function newer(a,b){return !a||(b&&(b.at||0)>=(a.at||0))?b:a}
/* ---- delete ---- */
var dm=document.getElementById('dm'),delCard=null;
function titleOf(a){return a.querySelector('.vt b').textContent}
function refreshDel(){var l=document.getElementById('dellist');l.innerHTML='';var g=[].slice.call(document.querySelectorAll('.vid.gone'));g.forEach(function(a){var li=document.createElement('li');li.className='card';var d=document.createElement('div');var b=document.createElement('b');b.textContent=titleOf(a);var bt=document.createElement('button');bt.className='mv';bt.textContent='Restore';bt.onclick=function(){setGone(a.dataset.k,false);persist('deleted/'+did(a.dataset.k),{k:a.dataset.k,gone:false,at:Date.now()})};d.appendChild(b);d.appendChild(bt);li.appendChild(d);l.appendChild(li)});document.getElementById('delnote').style.display=g.length?'none':'block';document.querySelector('[data-t=del] b').textContent=g.length}
function setGone(k,on){var a=cardOf(k);if(!a)return;a.classList.toggle('gone',!!on);refreshDel();recount();if(window.refilter)window.refilter()}
document.getElementById('mmdel').onclick=function(){delCard=cur;mm.classList.remove('on');document.getElementById('dmt').textContent=titleOf(delCard);dm.classList.add('on')};
document.getElementById('dmn').onclick=function(){dm.classList.remove('on');delCard=null};
document.getElementById('dmy').onclick=function(){var k=delCard.dataset.k;dm.classList.remove('on');setGone(k,true);persist('deleted/'+did(k),{k:k,gone:true,title:titleOf(delCard),at:Date.now()});delCard=null};
/* ---- category drop-down (tick = show, untick = hide), the same choice in every list ---- */
var HIDDEN=[];
function allTypes(){var t={};document.querySelectorAll('.vid[data-tag]').forEach(function(a){if(a.classList.contains('gone'))return;t[a.dataset.tag]=(t[a.dataset.tag]||0)+1});return t}
function ddLabel(){var n=Object.keys(allTypes()).length,sh=n-HIDDEN.filter(function(x){return allTypes()[x]}).length;return sh>=n?'Category: all ▾':sh<=0?'Category: none ▾':'Category: '+sh+' of '+n+' ▾'}
function applyTypes(){document.querySelectorAll('.vid[data-tag]').forEach(function(a){a.classList.toggle('tyh',HIDDEN.indexOf(a.dataset.tag)>=0)});recount();if(window.refilter)window.refilter();document.querySelectorAll('.ddb').forEach(function(b){b.textContent=ddLabel()})}
function setHidden(l,quiet){HIDDEN=l||[];applyTypes();if(!quiet)persist('prefs/types',{hidden:HIDDEN,at:Date.now()})}
function closeDD(){document.querySelectorAll('.ddp.on').forEach(function(x){x.classList.remove('on')})}
function drawDD(box){var t=allTypes(),names=Object.keys(t).sort();box.innerHTML='';
 var top=document.createElement('div');top.className='ddt';[['Select all',function(){setHidden([])}],['Clear all',function(){setHidden(names)}]].forEach(function(x){var b=document.createElement('button');b.type='button';b.textContent=x[0];b.onclick=function(){x[1]();drawDD(box)};top.appendChild(b)});box.appendChild(top);
 names.forEach(function(n){var l=document.createElement('label');l.className='ddi';var c=document.createElement('input');c.type='checkbox';c.checked=HIDDEN.indexOf(n)<0;c.onchange=function(){setHidden(c.checked?HIDDEN.filter(function(x){return x!==n}):HIDDEN.concat([n]))};var sp=document.createElement('span');sp.textContent=n+' ('+t[n]+')';l.appendChild(c);l.appendChild(sp);box.appendChild(l)})}
document.addEventListener('click',closeDD);
/* ---- put everything back on load: this device first, then the board's database, newest wins ---- */
async function restoreAll(){
 var lm=lsGet('moves'),ld=lsGet('deleted'),lp=lsGet('prefs');
 try{var d=await DBP;if(d){
  var s=await d.collection('moves').get();s.docs.forEach(function(x){var m=x.data();lm[did(m.k)]=newer(lm[did(m.k)],m)});
  var s2=await d.collection('deleted').get();s2.docs.forEach(function(x){var m=x.data();ld[did(m.k)]=newer(ld[did(m.k)],m)});
  var s3=await d.doc('prefs/types').get();if(s3.exists){lp.types=newer(lp.types,s3.data())}
 }}catch(e){say("Couldn't read saved moves from the board.",'bad')}
 Object.keys(lm).forEach(function(i){place(lm[i].k,lm[i].col)});
 Object.keys(ld).forEach(function(i){var m=ld[i];var a=cardOf(m.k);if(a)a.classList.toggle('gone',!!m.gone)});
 if(lp.types)HIDDEN=lp.types.hidden||[];
 refreshDel();applyTypes();recount();if(window.refilter)window.refilter()}
'''

page=f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Video Board</title>
<meta name="claude:search" content="A board of football video ideas. It shows finished videos ready to upload, ideas that are confirmed and being made, and a list of ideas still to pick from. Each finished video plays on the page. Also called a content tracker or video pipeline.">
<style>{EXTRA_CSS}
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
.tabs{{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:6px}}.tabs button{{font:inherit;text-align:left;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:10px;min-width:0;cursor:pointer}}.tabs button.on{{border-color:var(--idea);box-shadow:0 0 0 2px var(--idea) inset}}.tabs b{{display:block;font-size:26px;font-variant-numeric:tabular-nums;line-height:1}}.tabs span{{font-size:10px;letter-spacing:.8px;color:var(--mut);text-transform:uppercase;display:block;margin-top:4px}}.tabs i{{width:9px;height:9px;border-radius:50%;display:inline-block;margin-right:5px}}.tab{{display:none}}.tab.on{{display:block}}@media (max-width:640px){{.tabs{{grid-template-columns:repeat(3,1fr)}}}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px}}
.vid{{background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:hidden;min-width:0;display:flex;flex-direction:column}}video{{display:block;width:100%;aspect-ratio:9/16;object-fit:contain;background:#000}}video:fullscreen{{object-fit:contain;width:100%;height:100%}}video:-webkit-full-screen{{object-fit:contain}}
.pl{{position:relative}}.pb{{position:absolute;inset:0;margin:auto;width:56px;height:56px;border-radius:50%;border:0;background:rgba(29,18,80,.8);color:#fff;font-size:22px;cursor:pointer}}.pl.on .pb{{opacity:0}}.bar{{position:absolute;left:0;right:0;bottom:0;height:5px;background:rgba(255,255,255,.3)}}.bar i{{display:block;height:100%;width:0;background:#ffd65a}}.fs{{position:absolute;right:6px;top:6px;width:32px;height:32px;border-radius:8px;border:0;background:rgba(29,18,80,.7);color:#fff;font-size:18px;cursor:pointer}}
.th{{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px 8px;border-top:1px solid var(--line);color:var(--mut);font-size:11px}}.th img{{width:30px;height:53px;object-fit:cover;border-radius:4px;cursor:zoom-in}}.th span{{flex:1;line-height:1.2}}.th small{{font-size:10px}}.th .fq{{display:block;font-family:inherit;flex:1 1 100%;text-align:center;color:var(--ink);font-weight:700;font-size:11px;border:1px solid var(--line);border-radius:8px;padding:6px 8px;text-decoration:none}}.th .dl{{font-family:inherit;background:none;cursor:pointer;flex:1 1 100%;text-align:center;color:var(--ink);font-weight:700;font-size:11px;border:1px solid var(--line);border-radius:8px;padding:6px 8px;text-decoration:none}}
#lb{{position:fixed;inset:0;background:rgba(10,6,30,.92);display:none;align-items:center;justify-content:center;z-index:9;cursor:zoom-out}}#lb.on{{display:flex}}#lb img{{max-width:96vw;max-height:94vh;border-radius:10px}}
.vt{{padding:6px 8px;display:flex;flex-direction:column;gap:1px;min-height:46px}}.vt b{{font-size:11px;line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}.vt span{{font-size:10px;color:var(--mut)}}
.list{{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:6px}}
.card{{display:flex;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-width:0}}
.card .n{{flex:none;width:28px;height:28px;border-radius:8px;background:var(--bg);display:grid;place-items:center;font-size:13px;font-weight:700;color:var(--mut);font-variant-numeric:tabular-nums}}
.card div{{min-width:0}}.card b{{font-size:14px}}.card p{{margin:1px 0 0;color:var(--mut);font-size:12.5px;line-height:1.35}}.empty{{color:var(--mut);margin:0;padding:12px 14px;border:1px dashed var(--line);border-radius:12px}}
.ph img{{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;cursor:zoom-in}}.tick{{display:flex;align-items:center;gap:8px;flex:1 1 100%;color:var(--ink);font-size:12px;font-weight:700;cursor:pointer}}.tick input{{width:22px;height:22px;accent-color:var(--ready)}}.ph.tk{{opacity:.55}}.ph.tk .vt b{{text-decoration:line-through}}
.grid:empty::before{{content:attr(data-empty);display:block;grid-column:1/-1;color:var(--mut);padding:12px 14px;border:1px dashed var(--line);border-radius:12px}}.mv{{font-family:inherit;background:var(--idea);color:#fff;cursor:pointer;flex:1 1 100%;text-align:center;font-weight:700;font-size:11px;border:0;border-radius:8px;padding:7px 8px}}#mm{{position:fixed;inset:0;background:rgba(10,6,30,.7);display:none;align-items:center;justify-content:center;z-index:10}}#mm.on{{display:flex}}#mm div{{background:var(--card);color:var(--ink);border-radius:14px;padding:16px;width:min(300px,90vw);display:flex;flex-direction:column;gap:8px}}#mm b{{font-size:13px}}#mm button{{font:inherit;font-weight:700;padding:11px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);cursor:pointer}}#mm button:disabled{{opacity:.4}}#mm small{{color:var(--mut);font-size:11px}}
.ty{{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:8px}}.ty.dragging,.cat.dragging{{opacity:.55;box-shadow:0 6px 18px rgba(0,0,0,.25)}}.th2{{display:flex;gap:10px;align-items:center}}.th2 b{{font-size:15px}}.th2 span:not(.hd):not(.star){{display:block;font-size:12px;color:var(--mut)}}.hd{{flex:none;width:28px;height:28px;display:grid;place-items:center;font-size:18px;color:var(--mut);cursor:grab;touch-action:none;user-select:none;border-radius:8px;background:var(--bg)}}.star{{color:#f2b01e;margin-left:6px;font-size:16px}}.ty>p{{font-size:12px;color:var(--mut);margin:4px 0 0 38px}}.cats{{margin:8px 0 0 38px;display:flex;flex-direction:column;gap:6px}}.cat{{border:1px solid var(--line);border-radius:10px;padding:6px 8px;background:var(--bg)}}.cat summary{{cursor:pointer;display:flex;align-items:center;gap:8px;list-style:none}}.cat summary::-webkit-details-marker{{display:none}}.cat summary b{{font-size:13px;letter-spacing:.3px}}.cat summary small{{margin-left:auto;font-size:11px;color:var(--mut)}}.cb{{margin-top:8px}}.tvg{{margin-bottom:8px}}.chk{{margin:0 0 6px;padding:0;list-style:none;display:flex;flex-direction:column;gap:3px}}.chk li{{font-size:13px}}.chk li.ok::before{{content:'\\2713 ';color:var(--ready);font-weight:700}}.chk li.no{{color:var(--mut)}}.chk li.no::before{{content:'\\25CB ';color:var(--made)}}.chk em{{font-size:11px;color:var(--made);font-style:normal;font-weight:700}}
.tg{{font-style:normal;font-size:9.5px;font-weight:700;background:var(--idea);color:#fff;border-radius:6px;padding:1px 6px;align-self:flex-start;margin-top:3px}}.ho{{margin-top:12px;border-top:1px solid var(--line);padding-top:8px}}.ho summary{{cursor:pointer;font-size:13px}}.ho em{{font-style:normal;font-size:11px;color:var(--mut)}}.shots{{display:flex;gap:8px;overflow-x:auto;margin:8px 0}}.shots figure{{margin:0;flex:none;width:120px}}.shots img{{width:120px;border-radius:6px;cursor:zoom-in}}.shots figcaption{{font-size:10px;color:var(--mut)}}.cp{{font:inherit;font-size:12px;font-weight:700;background:var(--idea);color:#fff;border:0;border-radius:8px;padding:6px 10px;cursor:pointer}}.ho pre{{white-space:pre-wrap;font-size:11.5px;line-height:1.4;max-height:360px;overflow:auto;background:var(--bg);border-radius:8px;padding:10px;margin:8px 0 0}}
.fb{{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}}.fb .chips{{display:flex;flex-wrap:wrap;gap:6px;flex:1 1 100%}}.fb button.c{{font:inherit;font-size:12px;font-weight:700;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:4px 10px;cursor:pointer}}.fb button.c.on{{background:var(--idea);color:#fff;border-color:var(--idea)}}.fb label{{font-size:12px;color:var(--mut);display:flex;align-items:center;gap:6px}}.fb select{{font:inherit;font-size:12px;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:4px 6px}}.fb .cnt{{font-size:12px;color:var(--mut);margin-left:auto}}.vid.hid{{display:none}}
</style></head><body><main>
<header><h1>Video Board</h1></header>
<nav class="tabs" role="tablist">
<button data-t="ready"><b>{len(done)}</b><span><i style="background:var(--ready)"></i>Ready to upload</span></button>
<button data-t="made" class="on"><b>{len(made)}</b><span><i style="background:#3aa0ff"></i>Waiting for OK</span></button>
<button data-t="conf"><b>{len(conf)}</b><span><i style="background:var(--made)"></i>Being made</span></button>
<button data-t="idea"><b>{len(idea)}</b><span><i style="background:var(--idea)"></i>Ideas left</span></button>
<button data-t="upl"><b>{len(upl)}</b><span><i style="background:#8a86b3"></i>Uploaded</span></button>
<button data-t="photos"><b>{len(photos)}</b><span><i style="background:#e0559c"></i>Photos</span></button>
<button data-t="types"><b>{len(types)}</b><span><i style="background:#2bb3b3"></i>Types</span></button>
<button data-t="del"><b>0</b><span><i style="background:#c0392b"></i>Deleted</span></button></nav>
<section class="tab" id="t-ready"><h2><i class="dot" style="background:var(--ready)"></i>Ready to upload</h2>{dn}</section>
<section class="tab on" id="t-made"><h2><i class="dot" style="background:#3aa0ff"></i>Made, waiting for your OK</h2>{mdn}</section>
<section class="tab" id="t-upl"><h2><i class="dot" style="background:#8a86b3"></i>Uploaded</h2>{udn}</section>
<section class="tab" id="t-photos"><h2><i class="dot" style="background:#e0559c"></i>Photos</h2>{pn}</section>
<section class="tab" id="t-conf"><h2><i class="dot" style="background:var(--made)"></i>Confirmed, being made</h2>{cf}</section>
<section class="tab" id="t-idea"><h2><i class="dot" style="background:var(--idea)"></i>Ideas to pick from</h2>{ii}</section>
<section class="tab" id="t-del"><h2><i class="dot" style="background:#c0392b"></i>Deleted (hidden from the board)</h2><p class="empty" id="delnote">Nothing deleted.</p><ol class="list" id="dellist"></ol></section>
<section class="tab" id="t-types"><h2><i class="dot" style="background:#2bb3b3"></i>Video types and their categories</h2>{tn}</section>
</main><div id="lb"><img alt="Thumbnail"></div>{EXTRA_HTML}<div id="mm"><div><b></b><small>Move to:</small><button data-c="ready">Ready to upload</button><button data-c="made">Waiting for OK</button><button data-c="upl">Uploaded</button><button id="mmdel" type="button">Delete this video</button><button id="mmx">Cancel</button></div></div>
<script>
{EXTRA_JS}
document.querySelectorAll('.tabs button').forEach(function(b){{b.onclick=function(){{document.querySelectorAll('.tabs button,.tab').forEach(function(x){{x.classList.remove('on')}});b.classList.add('on');document.getElementById('t-'+b.dataset.t).classList.add('on');document.querySelectorAll('video').forEach(function(v){{v.pause()}})}}}});

var COLS={{ready:'Ready to upload',made:'Waiting for OK',upl:'Uploaded'}},cur=null,db=null;
function grid(c){{return document.querySelector('.grid[data-col="'+c+'"]')}}
function recount(){{var n={{ready:0,made:0,upl:0}};Object.keys(n).forEach(function(c){{n[c]=grid(c).querySelectorAll('.vid:not(.gone):not(.tyh)').length}});document.querySelector('[data-t=ready] b').textContent=n.ready;document.querySelector('[data-t=made] b').textContent=n.made;document.querySelector('[data-t=upl] b').textContent=n.upl}}
function place(k,c){{var a=document.querySelector('.vid[data-k="'+k+'"]');if(a&&grid(c)&&a.parentNode!==grid(c)){{grid(c).insertBefore(a,grid(c).firstChild)}}}}
var mm=document.getElementById('mm');
function openMove(a){{cur=a;var here=a.parentNode.dataset.col;mm.querySelector('b').textContent=a.querySelector('.vt b').textContent;mm.querySelectorAll('button[data-c]').forEach(function(b){{b.disabled=b.dataset.c===here}});mm.classList.add('on')}}
document.querySelectorAll('.mv').forEach(function(b){{b.onclick=function(){{openMove(b.closest('.vid'))}}}});
mm.querySelectorAll('button[data-c]').forEach(function(b){{b.onclick=async function(){{var k=cur.dataset.k;place(k,b.dataset.c);recount();if(window.refilter)window.refilter();mm.classList.remove('on');persist('moves/'+did(k),{{k:k,col:b.dataset.c,at:Date.now()}})}}}});
document.getElementById('mmx').onclick=function(){{mm.classList.remove('on')}};
restoreAll();
document.querySelectorAll('.ph .tick input').forEach(function(c){{c.onchange=async function(){{var a=c.closest('.ph'),g=a.parentNode;a.classList.toggle('tk',c.checked);if(c.checked)g.appendChild(a);else g.insertBefore(a,g.firstChild);persist('ticks/'+did(a.dataset.k),{{k:a.dataset.k,on:c.checked,at:Date.now()}})}}}});
(async function(){{try{{var d2=await claude.use('db');if(!d2)return;var sn=await d2.collection('ticks').get();sn.docs.forEach(function(x){{var m=x.data(),a=document.querySelector('.ph[data-k="'+m.k+'"]');if(!a)return;var c=a.querySelector('input');c.checked=m.on;a.classList.toggle('tk',m.on);if(m.on)a.parentNode.appendChild(a)}})}}catch(e){{}}}})();

(function(){{
var tl=document.getElementById('tl'),store=null;
function load(){{return (async function(){{try{{store=await claude.use('db')}}catch(e){{}}}})()}}
function key(c){{return c===tl?'types':'cats-'+encodeURIComponent(c.closest('.ty').dataset.n)}}
function save(c){{var l=Array.prototype.map.call(c.children,function(x){{return x.dataset.n}});try{{localStorage.setItem(key(c),JSON.stringify(l))}}catch(e){{}};persist('order/'+did(key(c)),{{k:key(c),list:l,at:Date.now()}})}}
function apply(c,l){{if(!l)return;l.forEach(function(n){{var x=Array.prototype.find.call(c.children,function(y){{return y.dataset.n===n}});if(x)c.appendChild(x)}})}}
async function restore(){{await load();var saved={{}};if(store){{try{{var sn=await store.collection('order').get();sn.docs.forEach(function(d){{var m=d.data();saved[m.k]=m.list}})}}catch(e){{}}}};var all=[tl].concat(Array.prototype.slice.call(document.querySelectorAll('.cats')));all.forEach(function(c){{var l=saved[key(c)];if(!l){{try{{l=JSON.parse(localStorage.getItem(key(c)))}}catch(e){{}}}};apply(c,l)}})}}
document.querySelectorAll('.hd').forEach(function(h){{
h.onclick=function(ev){{ev.preventDefault();ev.stopPropagation()}};
h.onpointerdown=function(ev){{ev.preventDefault();var it=h.closest('.cat,.ty'),c=it.parentNode;it.classList.add('dragging');
function mv(m){{var y=m.clientY;var sib=Array.prototype.filter.call(c.children,function(x){{return x!==it}});var before=null;for(var i=0;i<sib.length;i++){{var r=sib[i].getBoundingClientRect();if(y<r.top+r.height/2){{before=sib[i];break}}}}if(before!==it.nextSibling&&before!==it)c.insertBefore(it,before)}}
function up(){{it.classList.remove('dragging');document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);save(c)}}
document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up)}}}});
restore()}})();

(function(){{
var SORTS={{new:'Newest first',old:'Oldest first',az:'Title A to Z',long:'Longest first',short:'Shortest first'}};
var QUERY='';
function matchQ(a){{var q=QUERY.toLowerCase().split(/\s+/).filter(Boolean);if(!q.length)return true;var w=((a.querySelector('.vt b')||a).textContent+' '+(a.dataset.tag||'')).toLowerCase().split(/[^a-z0-9\u00c0-\u024f]+/);return q.every(function(t){{return w.some(function(x){{return x.indexOf(t)===0}})}})}}
function bar(g){{
 var cards=[].slice.call(g.children);cards.forEach(function(a,i){{if(!a.dataset.i)a.dataset.i=i}});
 var fb=document.createElement('div');fb.className='fb';g.parentNode.insertBefore(fb,g);g._fb=fb;g._tag='';g._sort='new';
 fb.innerHTML='<input class="sq" type="search" placeholder="Search videos (e.g. che, chelsea every finish)" autocomplete="off"><div class="dd"><button class="ddb" type="button">Category ▾</button><div class="ddp"></div></div><label>Sort by <select>'+Object.keys(SORTS).map(function(k){{return '<option value="'+k+'">'+SORTS[k]+'</option>'}}).join('')+'</select></label><span class="cnt"></span>';
 var sq=fb.querySelector('.sq');sq.value=QUERY;sq.oninput=function(){{QUERY=sq.value;document.querySelectorAll('.sq').forEach(function(x){{if(x!==sq)x.value=QUERY}});if(window.refilter)window.refilter()}};
 var ddb=fb.querySelector('.ddb'),ddp=fb.querySelector('.ddp');ddb.onclick=function(e){{e.stopPropagation();var on=ddp.classList.contains('on');closeDD();if(!on){{drawDD(ddp);ddp.classList.add('on')}}}};ddp.onclick=function(e){{e.stopPropagation()}};
 fb.querySelector('select').onchange=function(){{g._sort=this.value;run(g)}};
 run(g)}}
function run(g){{
 var cards=[].slice.call(g.children),tags={{}};
 var vis=cards.filter(function(a){{return !a.classList.contains('gone')&&!a.classList.contains('tyh')}});vis.forEach(function(a){{tags[a.dataset.tag]=(tags[a.dataset.tag]||0)+1}});
 if(g._tag&&!tags[g._tag])g._tag='';
 
 var by={{new:function(a,b){{return a.dataset.i-b.dataset.i}},old:function(a,b){{return b.dataset.i-a.dataset.i}},az:function(a,b){{return a.dataset.t<b.dataset.t?-1:1}},long:function(a,b){{return b.dataset.s-a.dataset.s}},short:function(a,b){{return a.dataset.s-b.dataset.s}}}}[g._sort];
 cards.sort(by).forEach(function(a){{g.appendChild(a)}});
 var shown=0;cards.forEach(function(a){{var h=(g._tag&&a.dataset.tag!==g._tag)||!matchQ(a);a.classList.toggle('hid',!!h);if(!h&&vis.indexOf(a)>=0)shown++}});
 g._fb.querySelector('.cnt').textContent='Showing '+shown+' of '+vis.length}}
var gs=['ready','made','upl'].map(function(c){{return document.querySelector('.grid[data-col="'+c+'"]')}});
gs.forEach(bar);
window.refilter=function(){{gs.forEach(run)}};
}})();
var lb=document.getElementById('lb');document.querySelectorAll('[data-zoom]').forEach(function(i){{i.onclick=function(){{lb.querySelector('img').src=i.src;lb.classList.add('on')}}}});
document.querySelectorAll('.dl').forEach(function(b){{b.onclick=async function(){{try{{var d=await claude.use('downloads');if(!d){{b.textContent='Not available here';return}}var r=await fetch(b.dataset.src);var blob=await r.blob();await d.save({{filename:b.dataset.name,data:blob}});b.textContent='Saved'}}catch(x){{b.textContent='Could not save'}}}}}});
lb.onclick=function(){{lb.classList.remove('on')}};
</script></body></html>'''
# thumbnails come from sheets/ (thumb_sheets.py): poster and small picture are filled in when a card comes near the screen
TS=json.load(open('thumbs.json'));LAZY='''<style>img[data-th]:not([src]){visibility:hidden}</style><script>{
const TS=%s,got={};
const sheet=n=>got[n]=got[n]||fetch('sheets/t'+n+'.jpg',{priority:'high'}).then(r=>r.blob()).then(createImageBitmap).then(async b=>{const c=document.createElement('canvas');c.width=405;c.height=720;const g=c.getContext('2d'),u=[];
 for(let i=0;i<16;i++){if(Math.floor(i/4)*720>=b.height)break;g.drawImage(b,i%%4*405,Math.floor(i/4)*720,405,720,0,0,405,720);u.push(URL.createObjectURL(await new Promise(r=>c.toBlob(r,'image/jpeg',.9))))}b.close();return u});
const fill=async(el)=>{const p=el.dataset.th,t=TS[p];try{const u=(await sheet(t[0]))[t[1]];el.tagName=='VIDEO'?el.poster=u:el.src=u}catch(x){delete got[t[0]]}};
const io=new IntersectionObserver(l=>l.forEach(x=>{if(x.isIntersecting){io.unobserve(x.target);x.target.querySelectorAll('[data-th]').forEach(fill)}}),{rootMargin:'700px'});
document.querySelectorAll('article').forEach(a=>{if(a.querySelector('[data-th]'))io.observe(a)});
}</script>'''%json.dumps(TS,separators=(',',':'))
page=re.sub(r'(?<!-)\b(?:poster|src)="(img/[\w.-]+)"',lambda m:f'data-th="{m[1]}"' if m[1] in TS else m[0],page).replace('</body></html>',LAZY+'</body></html>')
if 'claude:search' not in page:page=page.replace('</title>','</title><meta name="claude:search" content="A video planning board for football short videos. Cards show each finished video with a player, its thumbnail and download links; tabs sort them into ready, waiting, uploaded, photos, ideas and video types. Has search, category filter and sorting. Works like a Kanban content calendar.">',1)
open('index.html','w').write(page);print(len(conf),len(idea),len(done),len(made),len(upl),len(page))
