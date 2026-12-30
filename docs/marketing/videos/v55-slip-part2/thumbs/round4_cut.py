import sys; from rembg import remove,new_session; from PIL import Image
s=new_session('birefnet-general'); P='/home/user/Tierlist/.recordings/v55-slip2/alaves/'; O='/home/user/Tierlist/.recordings/thumbs/v55-slip-part2/round4/'
for f,n in(('29acba10-eb76-11f1-8090-899b04cabb99.jpg','fall'),):
    im=Image.open(P+f).convert('RGB').resize((2048,1152),Image.LANCZOS); remove(im,session=s).save(O+n+'.png'); print(n,flush=True)
print('CUTDONE')
