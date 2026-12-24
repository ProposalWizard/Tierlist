"""Work through edits for one team folder: kq.py <folder> [names]. FLUX.2 klein 4B on this machine. Names already in edit/ are skipped."""
import torch,sys,time,json,os,gc;from PIL import Image
from diffusers import Flux2KleinPipeline as P
torch.set_num_threads(4);W=sys.argv[1];R=json.load(open(W+'/prompts.json'));names=[n for n in (sys.argv[2:] or R) if not os.path.exists(f'{W}/edit/{n}.png')];os.makedirs(W+'/edit',exist_ok=True)
seed={p['k']:p.get('seed',7) for p in json.load(open(W+'/team.json'))['players']};KT={p['k']:p.get('kit') for p in json.load(open(W+'/team.json'))['players']};t0=time.time();log=lambda *a:print(round(time.time()-t0),*a,flush=True);H=os.path.dirname(os.path.abspath(__file__))+'/hf'
with torch.inference_mode():
    p=P.from_pretrained(H,transformer=None,vae=None,torch_dtype=torch.bfloat16,low_cpu_mem_usage=True);E={}
    for n in names:E[n]=p.encode_prompt(prompt=R[n],device='cpu',num_images_per_prompt=1,max_sequence_length=512)[0].clone();log('text',n)
    del p;gc.collect()
    p=P.from_pretrained(H,text_encoder=None,tokenizer=None,torch_dtype=torch.bfloat16,low_cpu_mem_usage=True);log('model in')
    for n in names:
        im=p(prompt_embeds=E[n],image=[Image.open(f'{W}/in/{x}.png').convert('RGB') for x in ([n,'kit_'+n] if KT.get(n) else [n])],width=768,height=1008,num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator().manual_seed(seed.get(n,7))).images[0]
        im.save(f'{W}/edit/.{n}.png');os.rename(f'{W}/edit/.{n}.png',f'{W}/edit/{n}.png');log('DONE',n)
log('ALL_END')
