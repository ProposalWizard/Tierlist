"""Free agent badge, same white shield as the retired one -> badges/fa.png"""
from PIL import Image,ImageDraw,ImageFont
S=4;im=Image.new('RGBA',(400*S,440*S));d=ImageDraw.Draw(im);f=lambda p:[(x*S,y*S) for x,y in p]
d.polygon(f([(20,20),(380,20),(380,230),(340,320),(200,430),(60,320),(20,230)]),fill=(20,20,24));d.polygon(f([(36,36),(364,36),(364,226),(326,310),(200,408),(74,310),(36,226)]),fill=(255,255,255))
F=lambda z:ImageFont.truetype('/home/user/Tierlist/.recordings/fonts/Poppins-ExtraBold.ttf',z*S)
d.text((200*S,130*S),'FREE',font=F(100),fill=(20,20,24),anchor='mm');d.text((200*S,226*S),'AGENT',font=F(78),fill=(214,40,40),anchor='mm');d.rounded_rectangle((150*S,290*S,250*S,304*S),6*S,fill=(20,20,24))
im.resize((400,440),1).save('badges/fa.png')
