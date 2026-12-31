from epost import *
e=E('wh23','ogbonna');e.paint([(925,221),(935,223),(950,235),(970,238),(968,253),(948,252),(931,245),(922,234)],(13,13,14));e.save()
q=json.load(open('wh23/team.json'))
for x in q['players']:
    if x['k']=='emerson':x['tint']=[[[[156,528],[176,528],[176,545],[156,545]],[238,236,234],'h',95,128,60,0]]
q.setdefault('thumb',{});json.dump(q,open('wh23/team.json','w'),indent=1,ensure_ascii=False)
