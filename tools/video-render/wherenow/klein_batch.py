import torch,sys,time;from PIL import Image
from diffusers import Flux2KleinPipeline as P
torch.set_num_threads(4);seed=int(sys.argv[1]);t0=time.time()
with torch.inference_mode():
    p=P.from_pretrained('hf',text_encoder=None,tokenizer=None,torch_dtype=torch.bfloat16,low_cpu_mem_usage=True)
    for n in sys.argv[2:]:
        im=p(prompt_embeds=torch.load(f'emb_{n}.pt'),image=[Image.open(f'in/{x}.png').convert('RGB') for x in (n,'kit_'+n)],width=768,height=1008,num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator().manual_seed(seed)).images[0]
        im.save(f'tmp.png');import os;os.rename('tmp.png',f'out_{n}_{seed}.png');print(n,round(time.time()-t0),'DONE',flush=True)
