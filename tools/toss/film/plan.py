import json;R='.recordings/trickshot/'
W=[255,255,255,255];K=[16,18,34,255];G=[255,206,58,255]
J=lambda c:json.load(open(R+f'clips/{c}/clip.json'))['marks']
def sh(c,s,sp=1.,q=0,lead=9,a=None,b=None): m=J(c);return {"clip":c,"from":a if a is not None else max(3,m[f'kick{q}']-lead),"to":b or m[f'down{q}']-2,"say":s,"speed":sp}
base={"music":R+"music.mp3","mgain":.42,"street_bed":"street/street.mp3"}
json.dump({**base,"shots":[sh('g03_1',"Mum said DON'T kick the|ball near the window 😬",.95),sh('g02_2',"So I aimed for the bin",1.05),sh('g06_3',"Sorry, little man 💀",.95),sh('g11_2',"Dad was mowing.|Didn't stop me 😅",1.15,lead=12),sh('s01_1',"Then it went over the wall...",1.4),sh('s05_3',"In off a moving bus 🚌",.9),sh('s06_1',"Whose car is that 🚨",1.3),sh('s07_1',"So I got the ball on a bus",1.2,lead=14),sh('s07_1',"...into someone's bedroom 😭",1.,q=1,lead=16)],"end":{"secs":2.8,"lines":[["MIND THE WINDOW",560,132,None,W,.05],["WHERE NEXT?",760,120,G,K,.35],["TELL US WHERE TO KICK IT",915,62,W,K,.8]]}},open(R+'ad1.json','w'))
H="Which shot is the hardest?|"
json.dump({**base,"shots":[sh('g12_3',H+"1. The washing-up bowl",1.,lead=12),sh('g10_2',H+"2. Off the trampoline",1.15),sh('g09_2',H+"3. Through the tyre",.95),sh('g11_2',H+"4. The moving lawnmower",1.1,lead=12),sh('s05_3',H+"5. In off a bus",.9)],"end":{"secs":3.2,"lines":[["WHICH ONE'S HARDEST?",560,108,None,W,.05],["1   2   3   4   5",740,120,G,K,.3],["WHICH WOULD YOU GET FIRST TRY?",900,54,W,K,.8]]}},open(R+'ad2.json','w'))
