# The Filter as a series (the Arsenal video of 31 Dec 2026 is the template: Harry, "this is great, this is the template"). Writes jobs/<key>.json.
# Jokes are checked first: Wikipedia 2026-27 Premier League and match reports, read 31 Dec 2026. Comments are real ones from our own channel.
import json,os,sys
import filter as F, filter_jobs as B
D=os.path.dirname(os.path.abspath(__file__));H={t[0]:t for t in B.T}
CM=lambda u,t,l=None:dict(user=u,text=t,likes=l)
# key: table, no., spoken name, seed, seasons a second, opening comment, second comment + line that reads it, own lines, words for the end
V={
'liverpool-down':('relegated',2,'Liverpool',9567,2.9,CM('@Fighting24-y5r','Do Liverpool'),None,["Van Dijk's playing at centre half on a zimmer frame.","They've had about forty new managers since Slot.","Everton fans have booked the day off for this.","They'd still sing You'll Never Walk Alone in League One, to be fair."]),
'united-down':('relegated',3,'Man United',18446,1.7,CM('@flaymes','do united'),(CM('@JS-xu4wl','The filter broke like man united fans since 2013',8),"@c2 Somebody said the filter broke like United fans since 2013. Ouch."),["Pochettino's been sacked, un-sacked and sacked again by now.","They've sacked thirty managers and the roof's still leaking.","Carrick's sat at home absolutely loving this.","This is a rebuilding year, apparently.","Fergie's stopped watching."]),
'chelsea-down':('relegated',4,'Chelsea',13557,3.6,CM('@Chelseachamps-oj15','Do Chelsea plz u subbed'),None,["They've signed another four hundred players by now.","Half that squad's still under contract, by the way.","They've loaned out the whole starting eleven.","Cole Palmer's still cold, he's just very old now.","They've just paid ninety million for a baby."]),
'spurs-down':('relegated',5,'Spurs',19764,1.25,CM('@mikirafastudios',"How about Tottenham Hotspur? I'm a spurs fan... do me good."),(CM('@flaymes','genuinely might get relegated before they win the prem',7),"@c2 Seven likes on this one. They might get relegated before they win the Prem."),["Arsenal fans are watching this on repeat.","This is the most Spurs thing I've ever seen.","They'd find a way to do it on the last day, wouldn't they?","At least it'd be something for the trophy cabinet.","Lads, it's Tottenham."]),
'leeds-win':('prem',1,'Leeds',12178,2.3,CM('@Mason10697','Leeds pls',2),None,["They've actually been decent this season, so don't laugh.","Marching on together, very, very slowly.","Man United fans, look away now.","Elland Road would actually fall over.","They've not won it since ninety-two."]),
'united-win':('prem',2,'Man United',16139,3.1,CM('@sajeevanmanuvalavan','do manutd'),None,["This is our year. No, this is our year.","Every manager gets told he needs three more windows.","Pochettino's on his ninth rebuild.","Fergie won it thirteen times, and since then it's been vibes.","They've blamed the pitch, the roof and the weather."]),
'arsenal-win':('prem',3,'Arsenal',21116,1.5,CM('@flaymes','Do Arsenal I subbed'),(CM('@flaymes','2nd forever',10),"@c2 And the top comment here just says second forever."),["Arsenal fans are telling everybody this is the one.","They were top at Christmas, and we all know how that goes.","It'll be a corner that wins it, it's always a corner.","Arteta's got the light bulb out again.","City are right behind them, just saying."]),
'everton-win':('prem',4,'Everton',20059,3.9,CM('@amurleopardinthesnow8347','Can you please do Everton?',4),(CM('@Noedie_pro','Everton will never ever win the premier league',2),"@c2 This one says Everton will never ever win it. Bit harsh."),["Shiny new stadium, same old wait.","Evertonians have seen it all.","They're nowhere near it this season, so give it a minute.","Pickford's still screaming at everybody.","Liverpool fans think this is hilarious."]),
'coventry-win':('prem',5,'Coventry',25605,4.6,CM('@Breadman692','Do coventry'),None,["They've just lost six nil at home to Villa, so it might be a while.","Sky Blues fans, get comfortable.","Lampard's still in a big coat on the touchline.","Just staying up would do for now, to be honest.","Imagine the parade round the ring road."]),
'villa-win':('prem',6,'Aston Villa',25026,2.0,CM('@AVFCfan1982','Aston villa please?',4),None,["They've just put six past Coventry, they could do this.","Emery's still pointing at things nobody else can see.","Prince William's moved into the dressing room.","They've won a European Cup, don't forget that.","Birmingham fans have switched this off."]),
}
MISS=[("OHHHH! So close!","NOOOO! How has that not gone in?!","OH COME ON! It was right there!"),("WHAAAT?! How is that not in?!","OHHHH! I had it! I had it!","NOOO WAY! Are you joking?!"),("NOOOO! That was going in!","OHHHH! You have to be kidding me!","WHAT?! It was half way in!")]
LEAD=["Come on then, wait, wait, wait, it's going, it's going","Hang on, hang on, it's lining up, it's lining up","Oh, look at this, look at this, it's going in","This is it, this is it, go on, go on"]
SPARE=["Look at it bounce.","I can't believe that.","My heart's going here.","That was so close, honestly.","Another season gone.","Still nothing.","This thing does not want to go in.","Come on, just drop."]
FOL=["@follow Make sure to follow if you haven't, by the way.","@follow Quick one, make sure to follow if you haven't.","@follow And make sure to follow if you haven't."]
ORD=['','top','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth','thirteenth','fourteenth','fifteenth','sixteenth','seventeenth','eighteenth','nineteenth','twentieth']
FULL={'Man United':'Manchester United'};WON=None;CAP=None      # filter_pl.py fills these for the full set of 40
def build(keys):
    S=json.load(open(D+'/series.json'))
    for k in keys:
        g,no,n,seed,rate,c1,c2,own=V[k];z=list(V).index(k);h=H.get(k) or (k,n,'362',(120,20,60),'league',['When will ASTON VILLA next','WIN the PREMIER LEAGUE!?'],1);full=FULL.get(n,n);down=g=='relegated'
        J=dict(no=no+(0 if down else 20),key=k,out='s_'+k.replace('-','_'),club=n,badge=h[2]+'.png',col=h[3],head=h[5],it=h[6],line=(n if n!='Man United' else 'United')+(' get relegated in' if down else ' win the league in'),intro=2.6,tail=5,group=h[4],seed=seed,rate=rate,fast=2.2,slow=.38,table=[],table_of=g);j=F.Job(J)
        done=[r for r in S[g]['done'] if r[0]!=n and V.get(r[3] if len(r)>3 else '',(0,0))[1]<no]+[[n,j.last,J['badge'],k]];J['rows']=done;S[g]['done']=[r for r in S[g]['done'] if r[0]!=n]+[[n,j.last,J['badge'],k]];rank=sorted(r[1] for r in done).index(j.last)+1;assert len({r[1] for r in done})==len(done),(k,'same year')
        q=[f"You asked for it. When will {full} get relegated from the Premier League?",f"Another one from the comments. When will {full} get relegated from the Premier League?"][z%2] if down else [f"You asked for it. When will {full} next win the Premier League?",f"Another one from the comments. When will {full} win the Premier League?"][z%2]
        if WON is not None and not down: q=["You asked for it. ","Another one from the comments. "][z%2]+f"When will {full} "+("next win" if n in WON else "win")+" the Premier League?"
        W=len(j.win);sec=[];o=list(own);sp=SPARE[z%4:]+SPARE[:z%4]
        at=[j.real(w[0]) for w in j.win]+[j.VE];gp=[y-x for x,y in zip(at,at[1:])];big=1+gp.index(max(gp))
        for a in range(W+1):
            say=[];must=0;mine=[]
            if a==0: say=[q];must=1;mine=o[:1] if j.win and j.real(j.win[0][0])>6 else [];say+=mine+["Right, let's find out.","When that bar drops in, that's the year.","The years are flying by up there.","Every second that's another season gone."]
            else:
                if a==big and c2: say=[c2[1]];must=1
                rest=[x for x in o if x not in sum([s.get('own',[]) for s in sec],[])];mine=rest if a==W else rest[:max(1,len(rest)*2//3)] if W>1 else rest;say+=mine+sp[(a*3)%6:][:4]
            say.append(LEAD[(z+a)%4] if a<W else "Here we go, it's in the middle, it's going, it's GOING");d=dict(how=['[excited, loud, talking fast]','[laughing, talking fast]','[breathless, talking fast]'][a%3] if a<W or a==0 else '[excited, talking fast]',must=must,lead=1,own=mine,say=say)
            if a<W: d.update(miss=MISS[z%3][a],misshow=['[shouting in disbelief]','[screaming in disbelief]','[shouting, furious]'][a])
            sec.append(d)
        t='relegation' if down else 'title';who='they' if n in('Man United','Aston Villa','Villa') else n
        J['talk']=dict(seed=21,**({'cap':CAP} if CAP else {}),sections=sec,follow=FOL[z%3],end=[['[screaming, ecstatic]',"IT'S IN! {y}!"],['[shouting, laughing]',(f"{full} are going DOWN! " if down else f"{full} win the LEAGUE! ")+["I don't believe it!","Oh my days!"][z%2]],['[laughing, talking fast]',f"@table So {who} go top of the {t} table." if rank==1 else f"@table That puts them {ORD[rank]} in the {t} table."],['',["Who's next? Comment your club.","Who should I do next? Comment your club."][z%2]]])
        J['comments']=[dict(c1,at=0,to=3.1)]+([dict(c2[0],cue='c2')] if c2 else []);json.dump(J,open(D+f"/jobs/{J['out']}.json",'w'),indent=1,ensure_ascii=False);print(k,j.last,'rank',rank,'drop',round(j.VE,1),'near',[round(j.real(w[0]),1) for w in j.win])
    json.dump(S,open(D+'/series.json','w'),indent=1,ensure_ascii=False)
if __name__=='__main__': build(sys.argv[1:] or list(V))
