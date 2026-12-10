from PIL import Image,ImageDraw
from players import PL
ks=list(PL);h=300;W=Image.new('RGB',(5*2*210,3*h),(85,85,85))
for i,k in enumerate(ks):
    for j,s in enumerate('AB'):
        im=Image.open(f'out/{k}_{s}.png');w=int(im.width*h/im.height);im=im.resize((w,h))
        if w>205:im=im.crop((w//2-102,0,w//2+103,h))
        x=((i%5)*2+j)*210;y=(i//5)*h;W.paste(im,(x,y),im);ImageDraw.Draw(W).text((x+4,y+4),k+s,fill='yellow')
W.save('/tmp/claude-0/s/538042242448/scratchpad/ab3.jpg')
