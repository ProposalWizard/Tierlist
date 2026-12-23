import json,urllib.request,os,subprocess
b='https://huggingface.co/';r='black-forest-labs/FLUX.2-klein-4B'
for x in json.load(urllib.request.urlopen(b+'api/models/'+r+'/tree/main?recursive=true')):
    p=x['path']
    if x['type']=='file' and '/' in p or p=='model_index.json':
        os.makedirs(os.path.dirname('hf/'+p) or 'hf',exist_ok=True);subprocess.run(['curl','-sL','--retry','4','-o','hf/'+p,b+r+'/resolve/main/'+p]);print(p,os.path.getsize('hf/'+p),x['size'],flush=True)
print('DL_OK')
