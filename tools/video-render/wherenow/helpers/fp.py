"""fp.py team : prompts after prep: the old crest and sponsor must go"""
import json,sys
t=sys.argv[1];o=json.load(open('oldwords.json'))[t];p=json.load(open(t+'/prompts.json'))
for k in p:
    if 'crest is gone' in p[k] or 'crest and' in p[k][-60:]:continue
    p[k]+=o.get(k,o['*'])
json.dump(p,open(t+'/prompts.json','w'),indent=1);print(t,list(p))
