export default async(A)=>{const {p}=A;const E=process.env;
 await p.waitForSelector(E.SEL??"text=/SEASON AWARDS/i",{timeout:80000});await p.waitForTimeout(500);await A.start();
 await A.skip(+(E.SKIP??0)*60);
 if(E.STILLS){for(let i=0;i<16;i++){await A.film(1);await A.skip(60*+E.STILLS);}}else await A.film(+(E.N??90));}
