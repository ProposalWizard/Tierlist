import { readFileSync, writeFileSync } from 'fs';
let s = readFileSync(new URL('./run.mjs', import.meta.url),'utf8'); const i=s.indexOf("let i=0; const files=[]");
s = s.slice(0,i)+"const d=await p.evaluate(()=>window.first(900)); fs.writeFileSync(out, Buffer.from(d.split(',')[1],'base64')); await b.close();"; writeFileSync(new URL('./first_.mjs', import.meta.url), s);
