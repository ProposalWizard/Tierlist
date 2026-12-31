# The other 29 Premier League filters (Harry, 31 Dec 2026: "make all 40 premier league winning and relegation ones"). Jokes are about things that do not
# change (grounds, songs, history), comments are real ones from our own videos. python3 filter_pl.py -> jobs/s_*.json, ORDER.md
import json,glob,re,random,os
import filter as F, filter_series as S
D=S.D
C={'Arsenal':(359,(224,20,40)),'Liverpool':(364,(190,10,40)),'Man United':(360,(214,30,30)),'Chelsea':(363,(10,70,190)),'Spurs':(367,(22,36,96)),'Man City':(382,(100,180,235)),'Newcastle':(361,(60,60,66)),'Villa':(362,(120,20,60)),'Everton':(368,(0,60,190)),'Forest':(393,(220,20,30)),'Leeds':(357,(255,205,0)),'Sunderland':(366,(225,30,45)),'Brighton':(331,(0,100,200)),'Palace':(384,(30,70,170)),'Fulham':(370,(60,60,70)),'Brentford':(337,(220,30,40)),'Bournemouth':(349,(210,20,30)),'Ipswich':(373,(40,90,200)),'Hull':(306,(245,150,20)),'Coventry':(388,(90,180,230))}
FULL={'Man United':'Manchester United','Man City':'Manchester City','Palace':'Crystal Palace','Forest':'Nottingham Forest','Villa':'Aston Villa'}
WON_PL={'Arsenal','Liverpool','Man United','Chelsea','Man City'}
# (club, author, a bit of the comment)
DOWN={
'Man City':('@ReubenTwaits','Manchester city please',["The blue moon's gone very dim.","City fans might have to fill the ground first.","Somebody check on Noel and Liam.","They've spent the whole national debt on a left back.","Man United fans have waited their whole lives for this."]),
'Newcastle':('@OscarHolmes','nufc',["The Geordies will still have their shirts off in January.","Wor flags are going to need a bigger flag.","That's a long away day to Plymouth.","They've still not moved the away end any closer to the pitch.","The Sunderland fans have put the kettle on."]),
'Villa':('@jojovaio','Aston villa',["Holte End's gone very quiet.","Prince William's checking his phone.","Birmingham fans have turned the volume up.","The lion on the badge can't look.","They've won a European Cup, they'll remind you."]),
'Everton':('@jirathiwathwangladapirom8045','Do everton',["Evertonians have rehearsed this for thirty years.","They always get out of it on the last day, always.","Liverpool fans have booked a street party.","New stadium, same heart attacks.","The toffee's gone very chewy."]),
'Forest':('@ComeOnLeicester','see them rot',["Two European Cups, they'll bring that up.","The City Ground's about to lose it.","Leicester fans asked for this one, don't blame me.","Brian Clough would not be having this.","Mull of Kintyre's going very quiet."]),
'Leeds':('@CharlotteDean','Leeds pls',["Elland Road will still be louder than your ground.","They'll say they're a massive club from any division.","Marching on together, straight out the league.","Man United fans have woken up for this.","They did sixteen years out last time, they know the drill."]),
'Sunderland':('@SPORTZEDITZ59','Do Sunderland',["There's a documentary crew already on the way.","Till I die, series forty seven.","Newcastle fans are watching this twice.","The Stadium of Light is flickering.","They've been to League One, nothing scares them."]),
'Brighton':('@Felix','Brighton',["They'd still sell somebody for a hundred million on the way down.","The seagulls are circling.","Their scouts have already found the next three wonderkids.","Palace fans have never been happier.","Brilliant recruitment, terrible timing."]),
'Palace':('@k8686','Crystal Palace',["Glad All Over's gone very quiet.","The eagle's refusing to fly.","Brighton fans are loving every second.","The Holmesdale's still bouncing though.","Forty points, that's all anybody ever wanted."]),
'Fulham':('@VortexVR','Fulham',["The nicest away day in England, gone.","The neutral section will be devastated.","Craven Cottage is too pretty for this.","Fulham fans are too polite to boo.","The river's right there, they can't even look."]),
'Brentford':('@GrahamPrice','Please do Brentford',["The spreadsheet did not see this coming.","Hey Jude's playing very, very slowly.","The bees have stopped buzzing.","Their analysts are checking the numbers again.","The four pubs round the old ground are in mourning."]),
'Bournemouth':('@ArtyMagician675','bournemouth',["The Cherries have been picked.","The smallest ground in the league and the biggest heart.","They'll be on the beach early this year.","Somewhere in Poole a grown man is crying.","Southampton fans are waving."]),
'Ipswich':('@XavierHare','Day 12',["Day thirteen thousand of asking, more like.","The Tractor Boys have run out of diesel.","Ed Sheeran's writing a very sad song about this.","Norwich fans are having the time of their lives.","Portman Road's gone quiet."]),
'Hull':('@LeonHitchcock','Hull City',["The Tigers are not roaring.","Hull to Exeter on a Tuesday night, enjoy that.","They're used to the lift, up and down.","Somebody's switched the Humber lights off.","It's the only way they know."]),
'Coventry':('@covdy26','coventry city',["The Sky Blues have had worse, trust me.","They've shared grounds, they can handle anything.","Lampard's coat has never looked so big.","That ring road's going to be very quiet.","At least they've still got the nineteen eighty seven cup final."]),
}
WIN={
'Liverpool':('@LianKohler','liverpool again',["They'll sing You'll Never Walk Alone for about a week.","This is their year, it's always their year.","The open top bus has been warming up.","Everton fans are moving house.","Slipping is not allowed this time."]),
'Man City':('@aidanDuggan','City and Chelsea',["Another one for the pile.","The parade's at two, about forty people are going.","They've run out of places to put trophies.","The whole league's groaning.","Somebody check the Etihad is actually full."]),
'Chelsea':('@Suiboyyrl','Chelsea pls',["They've had about two hundred managers since the last one.","The squad's so big they need two buses.","Stamford Bridge has never been this loud.","Somebody's lifting it in a contract that ends in twenty two hundred.","Spurs fans can't watch."]),
'Spurs':('@ericohlsen9792','Tottenham next',["Spurs fans, sit down before you watch this.","Lads, this could be the one.","The last one was in black and white.","Arsenal fans are absolutely sweating.","They'd still find a way to do it on goal difference."]),
'Newcastle':('@simonbell3408','NEWCASTLE',["The whole city is taking a week off.","They've waited since before your grandad.","Shearer's crying on the telly.","The Tyne's going black and white.","There will not be a shirt left on in Newcastle."]),
'Forest':('@numberplates4you','Nottingham Forest',["They've got two European Cups and one league, make it two.","Clough would have done it quicker.","The Trent End's going to fall in.","Derby fans are moving abroad.","Robin Hood's got a season ticket."]),
'Sunderland':('@RossWQFSFASXC','Do sunderland',["Somebody said they'd do it before Liverpool, you know.","The documentary's finally getting a happy ending.","Newcastle fans are deleting their apps.","Haway the lads, haway.","The Stadium of Light would be visible from space."]),
'Brighton':('@RobR','Brighton',["Sell the best player, buy a teenager, win the league, simple.","The seagulls are going to eat that trophy.","Palace fans are in pieces.","Data beats money, apparently.","The pier's doing a parade."]),
'Palace':('@Stephenwqq','Crystal palace',["Selhurst Park will never recover.","Glad All Over for about a month.","The eagle's doing a lap of south London.","Brighton fans have turned their phones off.","From the play offs to this."]),
'Fulham':('@CravenEdits','fulham',["The most polite title parade ever.","They'll celebrate with a nice sit down.","Chelsea fans can see it from their window.","The statue's coming back for this.","Riverside seats sold out for once."]),
'Brentford':('@nibbskibbs','brentford',["The spreadsheet said it would happen.","A long throw wins the league, you love to see it.","The big six are filing a complaint.","The bus parade's going past all four pubs.","Nobody had this on their bingo card."]),
'Bournemouth':('@AvishkarBhosale','Day 8',["Day eight hundred of asking.","The beach is getting a parade.","The trophy's bigger than the stadium.","Nobody can believe it, least of all them.","Cherry on top."]),
'Ipswich':('@XavierHare','Day 12',["They did it in sixty two, it's about time.","The tractors are doing a parade.","Sir Alf would be proud.","Norwich fans have left the country.","Ed Sheeran's halftime show is booked."]),
'Hull':('@Quagboy1','champions league',["Somebody asked for the Champions League, let's start with the Prem.","Hull, champions, say it out loud.","The Tigers have eaten the big six.","The whole of Yorkshire's arguing with Leeds about it.","The Humber bridge is turning amber."]),
}
def pick(all_,u,sub):
    m=[o for o in all_ if o.get('author','').startswith(u) and sub.lower() in o.get('comment','').lower()];o=max(m,key=lambda o:o.get('voteCount') or 0)
    t=re.sub(r'[^\x20-\x7e’]','',o['comment'].replace('\n',' ')).strip();return S.CM(o['author'],t,o.get('voteCount') or None)
def main():
    A=json.load(open(F.WK+'comments/all.json'));seeds=[]
    for f in sorted(glob.glob(F.WK+'seeds_*.json'))+[F.WK+'filter_seeds2.json']: seeds+=[o for o in json.load(open(f)) if o[0] not in [s[0] for s in seeds]]
    used={json.load(open(f)).get('seed') for f in glob.glob(D+'/jobs/s_*.json')};table=json.load(open(D+'/series.json'));rg=random.Random(31)
    S.FULL.update(FULL);keys=[]
    for g,T in(('relegated',DOWN),('prem',WIN)):
        have=len(table[g]['done']);years={r[1] for r in table[g]['done']}
        for i,(n,(u,sub,own)) in enumerate(T.items()):
            no=have+1+i;k=f"{n.lower().replace(' ','-')}-{'down' if g=='relegated' else 'win'}"
            pool=[o for o in seeds if o[0] not in used];rg.shuffle(pool)
            for o in pool:
                rate=round(rg.uniform(1.2,5.2),2);y=2027+int((o[1]-.75)*rate)
                if y not in years: break
            used.add(o[0]);years.add(y);S.V[k]=(g,no,n,o[0],rate,pick(A,u,sub),None,own);keys.append(k)
            name=FULL.get(n,n).upper();h=(['WHEN WILL '+name+' GET RELEGATED','FROM THE PREMIER LEAGUE??'],0) if g=='relegated' else (['When will '+name+(' NEXT' if n in WON_PL else ''),'WIN THE PREMIER LEAGUE!?'],1)
            S.H[k]=(k,n,str(C[n][0]),C[n][1],'relegated' if g=='relegated' else 'league',h[0],h[1])
    S.WON=WON_PL;S.CAP=1.5;S.build(keys);json.dump(keys,open('/tmp/plkeys.json','w'));open('/tmp/ks','w').write(''.join('s_'+k.replace('-','_')+'\n' for k in keys))
if __name__=='__main__': main()
