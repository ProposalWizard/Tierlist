"""Dated international goals from RSSSF's player pages: {date:goals}."""
import re,html
W='/home/user/Tierlist/.recordings/plscorers/w5/rs/'
def caps(f):
    s=html.unescape(re.sub(r'<[^>]*>','',open(W+f+'.html',encoding='latin-1').read()));o={}
    for l in s.splitlines():
        m=re.match(r'^\s*(\d+)?\s+((?:\d+\s+){0,2})(\d{1,2})-\s?(\d{1,2})-(\d{2})\s+(.*)',l) or re.match(r'^\s*(\d+)()\s+(\d{1,2})-\s?(\d{1,2})-(\d{2})\s+(.*)',l)
        if not m:continue
        g=m[2].split();y=int(m[5]);d=f'{2000+y if y<50 else 1900+y}-{int(m[4]):02}-{int(m[3]):02}'
        if len(g)==2:o[d]=int(g[0])
    return o
