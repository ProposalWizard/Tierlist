import torch,time,cv2,gc,os;from PIL import Image
from diffusers import Flux2KleinPipeline as P
torch.set_num_threads(4);t0=time.time();L=lambda *a:print(round(time.time()-t0),*a,flush=True);H='/home/user/Tierlist/.recordings/openedit/hf'
B={'a':(90,0,1114,576),'b':(1056,0,1760,576)};im=Image.open('uefa.jpg').convert('RGB')
Q="Remove every white circle with a black number from this photo. Behind the circles continue exactly what is around them: the blurred stadium crowd, the dark stand, the orange advertising boards, and the plain dark navy blue football shirts and arms of the players. No circles, no numbers, no new people, no new faces. Keep every player, face, hair, shirt, pose, framing and light exactly the same. Realistic photo."
with torch.inference_mode():
    p=P.from_pretrained(H,transformer=None,vae=None,torch_dtype=torch.bfloat16,low_cpu_mem_usage=True);E=p.encode_prompt(prompt=Q,device='cpu',num_images_per_prompt=1,max_sequence_length=512)[0].clone();del p;gc.collect();L('text')
    p=P.from_pretrained(H,text_encoder=None,tokenizer=None,torch_dtype=torch.bfloat16,low_cpu_mem_usage=True);L('in')
    for k,b in B.items():
        c=im.crop(b);p(prompt_embeds=E,image=[c],width=c.width,height=c.height,num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator().manual_seed(7)).images[0].save(f'c/{k}.png');L('DONE',k)
L('END')
