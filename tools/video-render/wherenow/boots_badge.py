from PIL import Image,ImageDraw
# retired badge: white shield with a pair of hanging boots
S=4;im=Image.new('RGBA',(400*S,440*S));d=ImageDraw.Draw(im);f=lambda p:[(x*S,y*S) for x,y in p]
sh=[(20,20),(380,20),(380,230),(340,320),(200,430),(60,320),(20,230)]
d.polygon(f(sh),fill=(20,20,24));d.polygon(f([(36,36),(364,36),(364,226),(326,310),(200,408),(74,310),(36,226)]),fill=(255,255,255))
k=(20,20,24)
d.line(f([(150,150),(200,66),(250,150)]),fill=k,width=9*S,joint='curve');d.ellipse(f([(190,52),(210,72)])[0]+f([(210,72)])[0],fill=k)
def boot(cx,cy,m,ang):
    import math
    P=[(-34,-52),(8,-56),(20,-22),(58,2),(92,14),(104,34),(98,46),(-38,46),(-44,10)]
    R=lambda x,y:(lambda X:(cx+1.3*(X*math.cos(ang)-y*math.sin(ang)),cy+1.3*(X*math.sin(ang)+y*math.cos(ang))))(x if m else -x)
    d.polygon(f([R(*q) for q in P]),fill=k)
    for x in(-30,-8,40,64,84):d.polygon(f([R(x,46),R(x+11,46),R(x+9,60),R(x+2,60)]),fill=k)
    for t in(0,1,2):d.line(f([R(14+t*13,-20+t*9),R(26+t*13,-32+t*9)]),fill=(255,255,255),width=5*S)
boot(238,205,True,.95);boot(162,205,False,-.95)
im.resize((400,440),1).save('b/ret.png')
