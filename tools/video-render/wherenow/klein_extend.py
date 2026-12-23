import torch,os;from PIL import Image
from diffusers import Flux2KleinPipeline as P
torch.set_num_threads(4)
with torch.inference_mode():
    p=P.from_pretrained('hf',text_encoder=None,tokenizer=None,torch_dtype=torch.bfloat16,low_cpu_mem_usage=True)
    for s in(7,8):
        p(prompt_embeds=torch.load('emb_ext.pt'),image=[Image.open('in/ext.png').convert('RGB')],width=576,height=1024,num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator().manual_seed(s)).images[0].save('tmp.png');os.rename('tmp.png',f'out_ext_{s}.png');print('DONE',s,flush=True)
