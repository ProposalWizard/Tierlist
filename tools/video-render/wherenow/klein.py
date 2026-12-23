"""Free kit swap on this machine: FLUX.2 klein 4B (Apache 2.0), CPU bf16.
klein.py enc           -> reads prompts.json {name: prompt}, saves emb_<name>.pt
klein.py gen <name> <scene> <kit> <w> <h> <seed> [steps]  -> out_<name>_<seed>.png"""
import torch,sys,json,time,gc;from PIL import Image
from diffusers import Flux2KleinPipeline as P
D=torch.bfloat16;torch.set_num_threads(4);t0=time.time()
def log(*a):print(round(time.time()-t0,1),*a,flush=True)
with torch.inference_mode():
    if sys.argv[1]=='enc':
        p=P.from_pretrained('hf',transformer=None,vae=None,torch_dtype=D,low_cpu_mem_usage=True);log('loaded')
        for k,v in json.load(open('prompts.json')).items():
            e=p.encode_prompt(prompt=v,device='cpu',num_images_per_prompt=1,max_sequence_length=512);torch.save(e[0].clone(),f'emb_{k}.pt');log(k,e[0].shape)
    else:
        n,sc,kit,w,h,seed=sys.argv[2:8];st=int(sys.argv[8]) if len(sys.argv)>8 else 4
        p=P.from_pretrained('hf',text_encoder=None,tokenizer=None,torch_dtype=D,low_cpu_mem_usage=True);log('loaded')
        im=p(prompt_embeds=torch.load(f'emb_{n}.pt'),image=[Image.open(f'in/{x}.png').convert('RGB') for x in (sc,kit)],width=int(w),height=int(h),num_inference_steps=st,guidance_scale=1.0,generator=torch.Generator().manual_seed(int(seed)),callback_on_step_end=lambda p,i,t,k:(log('step',i+1),k)[1]).images[0]
        im.save(f'out_{n}_{seed}.png');log('DONE')
