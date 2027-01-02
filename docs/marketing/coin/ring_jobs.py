# writes the jobs for ring filters (ring_coin.py draws them). One entry a video in V; everything else is the United one that did 20K in a morning
# (Harry, 2 Jan 2027: "we need to do at least 1 a day if not two, we can do ucl, diff leagues"). python3 ring_jobs.py [key ..]
import json,os,sys
D=os.path.dirname(os.path.abspath(__file__));B=json.load(open(D+'/jobs/r_united_win.json'))
Q={'prem':('WIN THE PREM!?','win the Prem','win the league in'),'ucl':('WIN THE UCL!?','win the Champions League','win the UCL in')}
V=json.load(open(D+'/ring_videos.json'))
def job(k):
    v=V[k];h,say,ln=Q[v['table']];J=json.loads(json.dumps(B));[J.pop(x,0) for x in('caps','cue','last')];n=v['club']
    J.update(no=v['no'],key=v['file'],out=k,club=n,badge=v['badge'],col=v['col'],head=[f"HOW LONG UNTIL {v.get('head',n).upper()}",h],line=f'{n} {ln}',seed=v['seed'],year=v['year'],table_of=v['table'],rows=v['rows'],bg=v['bg'],comments=[dict(user=v['who'][0],text=v['who'][1],likes=v['who'][3],cue='c1')])
    S=J['talk']['sections'];a,b,c,d=v['lines']
    S[0]['say']=[f"How long until {v.get('said',n)} {say}?",f"@c1 Shoutout {v['who'][2]} for commenting.","Comment to see your team!","When it's empty, that's the year."]+a+["Out they go, out they go.","Pick a year, quick.",b,"Come on then, wait, wait, it's going, it's going"]
    S[2]['say']=["Come on, just drop!","Still nothing.","Another season gone."]+c+["Oh, it's right by the gap"];S[3]['say']=[d,'That was so close.','Nearly empty, nearly empty.','Your kids might see it.','I actually can\'t watch this.','It\'s teasing us now.','My heart\'s going here.','Do not look away.','Please, just this once.']
    S[4]['say']=['This is it, this is it.','Look at it, look at it.','Nobody breathe.','Go on, go on, get out.','It\'s going, it\'s GOING']      # enough to fill the long last tease without slowing the voice
    S[0]['own']=a+[b];S[2]['own']=c;S[3]['own']=[d]
    J['talk']['end'][1][1]='@table '+v['end'];json.dump(J,open(D+f'/jobs/{k}.json','w'),indent=1,ensure_ascii=False)
if __name__=='__main__': [job(k) for k in(sys.argv[1:] or V)]
