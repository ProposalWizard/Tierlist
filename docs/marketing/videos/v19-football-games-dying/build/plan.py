import json
W=json.load(open('words_out.json'))
EM={"dying","help","everything","score","fixed","capture","3d","gta 6","aim"}
out=[];i=0
while i<len(W):
    w,s,e=W[i]
    if w=="One" and W[i+1][0]=="-on": w="one-on-ones"; e=W[i+2][2]; i+=2
    elif w=="GTA": w="GTA 6"; e=W[i+1][2]; i+=1
    else: w=w.lower().rstrip(".,")
    if w=="3d": w="3D"
    out.append({"w":w,"t":s,"end":e,"em":w.lower() in EM}); i+=1
words=[x for x in out if x["t"]<29.3]
S=json.load(open('segs.json'))
P={"words":words,"wordsFrom":0,"wordsTo":29.3,"capY":1400,"top":[0,29.3],"topText":"what should we fix next? 👇",
   "stamps":S.get("stamps",[]),"tags":S.get("tags",[]),"stat":S.get("stat"),
   "q":{"t0":29.3,"t1":S["endcardAt"],"y":760,"step":0.0,"lines":[{"s":"what should","px":120,"gap":150},{"s":"we fix next?","px":120,"gap":150},{"s":"👇","px":170,"gap":210},{"s":"comment below","px":72,"gap":130,"col":"#F8C86C"}]}}
P["q"]["step"]=0.0001
json.dump(P,open('plan.json','w'),indent=1); print(len(words),"words")
