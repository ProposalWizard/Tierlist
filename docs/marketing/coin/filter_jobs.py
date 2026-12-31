# the 20 best filter videos of 2025 (hub numbers, 31 Dec 2026), written out again: question, badge, voice lines, running table. python3 filter_jobs.py -> jobs/fNN.json
import json,os,sys,random
D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D);import filter as F
R,W,U,C='relegated','league','ucl','cup'
# key, spoken/shown name, badge, colour, group, header, italic, two or three lines for the fast part, title   (order = views)
T=[('arsenal-down','Arsenal','359',(214,24,40),R,['WHEN WILL ARSENAL GET RELEGATED','FROM THE PREMIER LEAGUE??'],0,["Arteta's still telling them to trust the process.","This could take a while."]),
('liverpool-down','Liverpool','364',(200,16,46),R,['WHEN WILL LIVERPOOL GET RELEGATED','FROM THE PREMIER LEAGUE?'],0,["Van Dijk's on a zimmer frame by now.","Liverpool fans, are you all right?"]),
('leicester-win','Leicester','375',(0,83,160),W,['When WILL Leicester City NEXT','WIN the PREMIER LEAGUE!?'],1,["They've done it once, they can do it again.","Vardy's grandkids are up front now."]),
('blackburn-win','Blackburn','365',(0,110,190),W,['WHEN will BLACKBURN ROVERS','win THE PREMIER LEAGUE!?'],1,["They did win it in ninety-five, remember.","Shearer's not walking through that door."]),
('united-down','Man United','360',(218,41,28),R,['WHEN WILL MANCHESTER','UNITED NEXT GET RELEGATED??'],0,["Every United fan's sweating right now.","The roof's still leaking."]),
('watford-win','Watford','395',(240,200,30),W,['When will WATFORD win','the PREMIER LEAGUE!?'],1,["They've had about fifty managers by now.","Make that fifty-one."]),
('spurs-ucl','Spurs','367',(19,34,87),U,['When Will SPURS Win The','CHAMPIONS LEAGUE!'],1,["Spurs fans, don't hold your breath.","They'd still find a way to bottle it."]),
('chelsea-down','Chelsea','363',(3,70,148),R,['WHEN WILL CHELSEA GET RELEGATED','FROM THE PREMIER LEAGUE?'],0,["They've signed another four hundred players by now.","All on ninety year contracts."]),
('leeds-win','Leeds','357',(29,66,138),W,['When will LEEDS WIN','THE PREMIER LEAGUE!?'],0,["Marching on together. Very slowly.","Leeds fans, get comfortable."]),
('united-win','Man United','360',(218,41,28),W,['WHEN WILL MANCHESTER UNITED','NEXT WIN THE PREMIER LEAGUE??'],0,["This is our year. No, this is our year.","United fans, keep breathing."]),
('galatasaray-ucl','Galatasaray','432',(168,20,50),U,['When Will GALATASARAY','Next Win the UCL'],0,["Imagine the noise in Istanbul.","The flares are ready, just in case."]),
('spurs-down','Spurs','367',(19,34,87),R,['WHEN WILL SPURS','NEXT GET RELEGATED!?'],0,["Arsenal fans are watching this on repeat.","You know they'd make this dramatic."]),
('coventry-win','Coventry','388',(80,170,220),W,['When Will COVENTRY CITY','Next WIN PREMIER LEAGUE!?'],1,["Sky Blues fans, get comfortable.","Nobody panic, it's a long season."]),
('norwich-win','Norwich','381',(0,140,60),W,['When Will NORWICH CITY','WIN THE PREMIER LEAGUE'],1,["Up, down, up, down. That's Norwich.","Let's be having you!"]),
('psg-ucl','PSG','160',(0,65,112),U,['When Will PSG Next','Win The CHAMPIONS LEAGUE!?'],1,["They waited ages for the first one.","Mbappé's watching this on his sofa."]),
('derby-win','Derby','374',(40,40,48),W,['When will DERBY COUNTY next','WIN the PREMIER LEAGUE!?'],1,["They got eleven points in a season once.","It can only get better than that."]),
('arsenal-win','Arsenal','359',(214,24,40),W,['When will Arsenal next win','the premier league?'],0,["Is this the year? Nope.","Arsenal fans, breathe."]),
('everton-win','Everton','368',(0,51,160),W,['When WILL EVERTON Next','WIN the PREMIER LEAGUE!'],1,["Shiny new stadium, same old wait.","Evertonians have seen it all."]),
('westbrom-win','West Brom','383',(18,47,103),W,['When Will WEST BROM Next','win the PREMIER LEAGUE!?'],1,["Boing boing, any day now.","Hang in there, Baggies."]),
('england-cup','England','448',(200,16,46),C,['When Will ENGLAND next','WIN THE WORLD CUP!?'],0,["It's coming home. Eventually.","Every four years, same story."])]
FULL={'Leicester':'Leicester City','Blackburn':'Blackburn Rovers','Man United':'Manchester United','Leeds':'Leeds','Coventry':'Coventry City','Norwich':'Norwich City','Derby':'Derby County','PSG':'PSG'}
ASK={R:"When will {n} get relegated from the Premier League?",W:"When will {n} next win the Premier League?",U:"When will {n} win the Champions League?",C:"When will {n} next win the World Cup?"}
LINE={R:'{n} get relegated in',W:'{n} win the league in',U:'{n} win the UCL in',C:'{n} win the World Cup in'}
END={R:["{y}! {n} are going DOWN!","No way! {n} go down in {y}!","{y}! {n} are relegated!"],W:["{y}! {n} are champions!","Yes! {n} win the league in {y}!","{y}! {n} have DONE it!"],U:["{y}! {n} are champions of Europe!","Yes! {n} win it in {y}!","{y}! {n} have DONE it!"],C:["{y}! Two hundred years later, it's coming home!"]}
NEAR=["OHHH! So close!","NO! That was IN!","HOW has that not gone in?!","NOOO! Every single time!","That was going IN!","Oh COME ON!","Are you JOKING?!","It was RIGHT there!"]
CLOSE={R:["Who's going down next?","Which club should I do next?"],W:["Which club should I do next?","Drop your club in the comments."],U:["Who should I do next?","Drop your club in the comments."],C:["Who should I do next?"]}
def say(y):
    N="zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split();Z=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];two=lambda n:N[n] if n<20 else Z[n//10]+('' if n%10==0 else '-'+N[n%10]);a,b=divmod(y,100);return two(a)+(' hundred' if b==0 else ' oh '+N[b] if b<10 else ' '+two(b))
if __name__=='__main__':
    G=json.load(open(F.WK+'filter_seeds.json'));rg=random.Random(20)
    P=[g for g in G if 2<=len(g[2])<=4 and 26<g[1]<58];rg.shuffle(P);used=set();TB={};os.makedirs(D+'/jobs',exist_ok=True);ys=set()
    for i,(k,n,b,col,g,hd,it,mid) in enumerate(T):
        J=dict(no=i+1,key=k,out='f%02d'%(i+1),club=n,badge=b+'.png',col=col,head=hd,it=it,line=LINE[g].format(n=n if n!='Man United' else 'United'),intro=2.9,length=rg.choice((14.5,15.5,16.5,17.5)),tail=5.0,group=g)
        if g==C: J.update(step=4,off=3)
        for q in P:
            if q[0] in used: continue
            J['seed']=q[0];j=F.Job(J)
            if (g,j.last) in ys or not(1.8<=j.K<=5.5): continue
            nr=[j.real(x) for x in q[2]]
            if min([b_-a_ for a_,b_ in zip(nr,nr[1:])]+[9])<2.2 or nr[0]<5: continue
            break
        used.add(J['seed']);ys.add((g,j.last));TB.setdefault(g,[]).append((n,j.last));A=[(x,y,r+1) for r,(x,y) in enumerate(sorted(TB[g],key=lambda x:x[1]))];me=(n,j.last);J['table']=A[:6] if any(q[:2]==me for q in A[:6]) else A[:5]+[q for q in A if q[:2]==me]
        f=FULL.get(n,n);V=[[.05,ASK[g].format(n=f),'intro']]
        for m,x in enumerate(q[2]): V.append([round(j.real(x)+.06,2),NEAR[(i*3+m)%len(NEAR)],'near'])
        V.append([round(j.VE+.12,2),END[g][i%len(END[g])].format(n=f,y=say(j.last).capitalize() if '{y}!'==END[g][i%len(END[g])][:4] else say(j.last)),'end']);V.append([None,CLOSE[g][i%len(CLOSE[g])],'close']);J['mid']=mid;J['voice']=V;J['last']=j.last
        json.dump(J,open(D+f"/jobs/{J['out']}.json",'w'),indent=1,ensure_ascii=False);print(J['out'],k,'seed',J['seed'],'x%.1f'%j.K,round(j.total,1),'year',j.last,[v[0] for v in V][1:-1],V[-2][1])
