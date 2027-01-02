"""Brighton v United, Harry 2 Jan: Bruno faded behind with ONE battery over his head (like a player's status in a game), full and roaring for a win, empty and head down for a loss. The words stand alone.
python3 thumb_bri_mood.py   (run in the folder with cut/)"""
import os
__file__=os.path.abspath(__file__);exec(open(os.path.dirname(__file__)+"/thumb_bri_energy.py").read().split('if __name__')[0])
def mood(win,a,b,out):
    im=bg((255,255,255),(214,216,222),420,330)
    if win:fade(im,"p815",1.42,425,122,.68,490,695,(450,0,900,729));battery(im,545,42,165,74,1,GR,True)
    else:fade(im,"p170",1.56,418,128,.68,490,695,(440,0,740,729));battery(im,512,42,165,74,.13,(222,26,38))
    k=455/310;man(im,"p802",k,int(268-735*k),int(62-85*k));words(im,a,b,1030,225,410,340,130,210);im.save(out,quality=93);return im
def sheet(V,out):
    S=Image.new("RGB",(1300,370*((len(V)+1)//2)+130),(24,24,26));d=ImageDraw.Draw(S)
    for i,v in enumerate(V):
        x,y=i%2*650,i//2*370;S.paste(v.resize((640,360)),(x,y));d.rectangle([x,y,x+44,y+44],fill=(16,16,18));d.text((x+22,y+22),str(i+1),font=ImageFont.truetype(F,32),fill=(255,255,255),anchor="mm");S.paste(v.resize((210,118)),(i*216,370*((len(V)+1)//2)+6))
    S.save(out,quality=93)
if __name__=="__main__":
    sheet([mood(1,"WHAT DID","HE CHANGE?","bm1.jpg"),mood(0,"WHAT DID","HE CHANGE?","bm2.jpg"),mood(1,"HOW DID HE","FIX THIS?","bm3.jpg"),mood(0,"STILL","TOO SLOW?","bm4.jpg"),mood(1,"WHERE DID","THIS COME FROM?","bm5.jpg"),mood(0,"IS IT","WORKING?","bm6.jpg")],"bms.jpg")
