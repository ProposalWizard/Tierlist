// Today's career Home screen, one player at a club in the lowest league you can start in: he stands there, then a thumb opens the league table row.
export default async(A)=>{const {p,E}=A;await A.start();await p.evaluate(()=>window.scrollTo(0,0));const N=+(E.N??75);
 await A.film(+(E.BEFORE??75),null,2);
 const row=p.locator("[data-home-league] [role=button]").first();const b=await row.boundingBox();console.log("row",JSON.stringify(b));if(b)await p.mouse.click(b.x+b.width/2,b.y+b.height/2);
 await A.film(N,null,2);};
