#!/usr/bin/env python3
"""Everything Left, N to Z: builds the page from list.json + verdicts.txt + steps.json + fixes.json.
A verdict of "-" means Harry took the item off the list: it is not shown and not counted.
Run: python3 docs/everything-left/nz/build.py <out folder>   (pictures come from nz/img/)"""
import json, sys, os, shutil, collections
here=os.path.dirname(os.path.abspath(__file__)); out=sys.argv[1]
L=json.load(open(here+'/../list.json')); steps=json.load(open(here+'/steps.json')); fx=json.load(open(here+'/fixes.json'))
V={}
for l in open(here+'/verdicts.txt'):
    a=l.strip().split('|',2)
    if len(a)==3: V[a[0]]=(a[1],a[2])
groups=[{'k':g['key'],'t':g['title'],'i':[{'id':i['id'],'n':i['name'],'w':i['what'],'v':V[i['id']][0],'s':V[i['id']][1]} for i in g['items'] if V[i['id']][0]!='-']} for g in L['groups'] if g['key']>='N' and g['key']<='Z']
c=collections.Counter(i['v'] for g in groups for i in g['i']); n=sum(c.values())
data=json.dumps({'groups':groups,'steps':steps,'fx':fx,'c':c,'n':n},ensure_ascii=False).replace('<','\\u003c')
html=open(here+'/page.html').read().replace('/*DATA*/null',data)
os.makedirs(out+'/img',exist_ok=True); open(out+'/index.html','w').write(html)
used={p for f in fx['fixed'] for p in (f.get('b'),f.get('a')) if p}
for p in used: shutil.copy(here+'/img/'+p,out+'/img/'+p)
print(n,dict(c),'pictures',len(used),'bytes',len(html))
