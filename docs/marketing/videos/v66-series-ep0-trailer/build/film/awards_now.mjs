// Today's season awards list: opened, the cards come in, then a hold. Page /v81awards of the today copy.
export default async(A)=>{const {p,E}=A;const ready=()=>p.waitForFunction(()=>!!window.__open,null,{timeout:60000});
 await ready();await p.evaluate(()=>window.__open());await p.waitForTimeout(4000);await p.reload({waitUntil:"load"});await ready();await p.waitForTimeout(2500);await A.start();await A.skip(4);await p.evaluate(()=>window.__open());
 const pr=()=>({t:[...document.querySelectorAll("*")].filter(e=>/^\s*Golden Boot/i.test(e.innerText||"")&&e.getBoundingClientRect().height>40&&e.getBoundingClientRect().height<110).map(e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.width,r.height].map(Math.round).concat(e.innerText.replace(/\n/g," / "))}).pop()});
 await A.film(+(E.N??110),pr,2);console.log(JSON.stringify(await p.evaluate(pr)));};
