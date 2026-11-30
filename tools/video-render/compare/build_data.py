# Season-to-date comparison data (Mikey, 30 Nov 2026): goals after each of the first 17 club games.
# Sources: Raphinha = FotMob (13 La Liga + 4 Champions League); Ronaldo 96/97 and Suarez 15/16 = BDFutbol match pages (all competitions).
import json, sys
S="/tmp/claude-0/-home-user-Tierlist/84a0c395-3776-5543-b933-7d1eba9d58ff/scratchpad/twin"
def seq(rows):
    g=0; out=[]
    for r in rows[:17]: g+=r; out.append(g)
    return out
rap=json.load(open(S+"/raphinha_17.json"))
R=[m["goals"] for m in rap]
ron=[len(r["goals"]) for r in json.load(open(S+"/ronaldo_9697.json")) if r["played"]]
sua=[len(r["goals"]) for r in json.load(open(S+"/suarez_1516.json")) if r["played"]]
pens=lambda f:sum(len(r.get("pens",[])) for r in [x for x in json.load(open(S+f)) if x["played"]][:17])
D={"players":[
 {"name":"RAPHINHA","sub":"Barcelona 2026/27","col":"#ff3d6e","cum":seq(R),"pens":3,"assists":3,"rating":"8.29","cut":"/home/user/Tierlist/docs/marketing/videos/r01-ballon-ranking-assets/cut/Raphinha.png","init":"R"},
 {"name":"RONALDO","sub":"Barcelona 1996/97","col":"#35d07f","cum":seq(ron),"pens":pens("/ronaldo_9697.json"),"assists":None,"rating":None,"init":"R9"},
 {"name":"SUÁREZ","sub":"Barcelona 2015/16","col":"#4aa8ff","cum":seq(sua),"pens":pens("/suarez_1516.json"),"assists":None,"rating":None,"init":"LS"}]}
json.dump(D,open("data.json","w"),ensure_ascii=False,indent=1); print([p["cum"] for p in D["players"]])
