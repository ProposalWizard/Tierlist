window.SCENES={};
SCENES.sheet=o=>{
  let s=`<svg width="1920" height="1080" viewBox="0 0 1920 1080"><rect width="1920" height="1080" fill="#cfc8b8"/>`;
  const ex=['neutral','happy','sad','cry','wail','determined','scared','laugh'];
  ex.forEach((e,i)=>s+=kid({x:120+i*230,y:470,h:380,expr:e,kit:i%2?'andorinha':'sporting',pose:['stand','run','juggle','cry','armsOut','handUp','sit','cheer'][i]}));
  const ae=['neutral','smile','grin','sad','cry','wink','shock','determined'];
  ae.forEach((e,i)=>s+=cr({hx:130+i*235,hy:620,u:42,expr:e,kit:['sporting','united','portugal','madrid','juve','nassr','united','portugal'][i],arms:['down','siu','up','faceHands','clap','hips','point','trophy'][i],legs:['stand','walk','run','kneel','stand','wide','stand','stand'][i]}));
  return s+'</svg>';
};
SCENES.heads=o=>{
  let s=`<svg width="1920" height="1080" viewBox="0 0 1920 1080"><rect width="1920" height="1080" fill="#3a4250"/>`;
  ['neutral','smile','grin','cry','wink','shock'].forEach((e,i)=>s+=cr({hx:170+i*320,hy:330,u:120,expr:e,kit:i<3?'united':'portugal',crop:true,rim:'#bfe0ff'}));
  return s+'</svg>';
};
