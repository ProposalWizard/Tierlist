/** The site's own live line, for the pages under app/. A game's component never imports this: it takes `makeWire` as a prop, so the same game also builds as a page of its own with no internet. */
import { wireFor } from "@/lib/gaffers/net/wire";
import type { MakeWire } from "./party";
export const siteLine: MakeWire = (code, game) => wireFor(code, game);
