import { makeYouBack} from "../../../lib/star/menu/career/you3d";
import { YOU_BOX } from "../../../lib/star/menu/career/box";
import { youLook } from "../../../lib/star/youPicture/look";
import { sampleMenuCareer } from "../../../lib/star/menu/sampleCareers";
import { STAGES } from "../../../lib/star/menu/career/look";
(window as any).run = async (q: any) => {
  let c: any = sampleMenuCareer(q.who ?? "premier");
  if (q.over) c = { ...c, ...q.over, player: { ...c.player, ...(q.over.player ?? {}) } };
  const look = youLook(c, q.stage)!; (window as any).look = look;
  const W = q.w ?? 720, H = Math.round(W * 16 / 9), b = YOU_BOX[look.ground];
  document.body.innerHTML = ""; const d = document.createElement("div"); d.style.cssText = `position:relative;width:${W}px;height:${H}px;background:url(${q.bg ?? `/bg/${look.ground}.webp`}) 0 0/100% 100%`; document.body.append(d);
  const t0 = performance.now();
  const y = await makeYouBack(look); (window as any).y = y; y.size((b[2]-b[0])*W, (b[3]-b[1])*H); await y.ready();
  y.canvas.style.cssText = `position:absolute;left:${b[0]*W}px;top:${b[1]*H}px;width:${(b[2]-b[0])*W}px;height:${(b[3]-b[1])*H}px`; d.append(y.canvas);
  const t1 = performance.now(); y.draw(q.t ?? 0); const t2 = performance.now();
  return [Math.round(t1-t0), Math.round(t2-t1)];
};
import { menuYou } from "../../../lib/star/menu/career/youStill";
(window as any).first = async (w: number) => { const y = await makeYouBack(menuYou(null, "new")); y.size(w, w * 1.6); await y.ready(); y.draw(0); return y.canvas.toDataURL("image/webp", 0.86); };
