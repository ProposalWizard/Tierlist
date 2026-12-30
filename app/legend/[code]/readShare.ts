import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { parseLegendCode } from "@/lib/star/legendShare";
import { careerNameRefused } from "@/lib/star/nameRules";
import { legendFacts, type LegendFacts } from "@/lib/star/share/legendFacts";

/** The facts of a shared career for its link's title and picture (X30), by the same door as /api/star/legend/[code]:
 *  a code is the only way in, and a refused name reads as no career. Null on any trouble: the page still opens. */
export const readShare = cache(async (raw: string): Promise<{ facts: LegendFacts; club: string } | null> => {
  const code = parseLegendCode(raw);
  if (!code) return null;
  try {
    const { data } = await (await createClient()).rpc("get_legend_share", { p_code: code });
    const entry = (Array.isArray(data) ? data[0] : data)?.entry;
    if (!entry || careerNameRefused(entry.career)) return null;
    const facts = legendFacts(entry.card);
    return facts && { facts, club: String(entry.card.mainClub ?? "") };
  } catch { return null; }
});
