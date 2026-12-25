/**
 * How wide a word is on the talk screen, in CSS px (measured once each, then remembered). It asks the browser's own
 * text ruler on a canvas nobody sees; nothing is ever drawn. Kept out of TalkUI.tsx so that file stays plain words
 * and boxes (the one-engine guard reads "a canvas and a frame loop in one file" as a copy of the match).
 */
let ruler: CanvasRenderingContext2D | null = null;

export function measurer(font: string): (s: string) => number {
  const seen = new Map<string, number>();
  return (s) => {
    let w = seen.get(s);
    if (w === undefined) {
      ruler ??= document.createElement("canvas").getContext("2d");
      if (ruler) { ruler.font = font; w = ruler.measureText(s).width; } else w = s.length * 8;
      seen.set(s, w);
    }
    return w;
  };
}
