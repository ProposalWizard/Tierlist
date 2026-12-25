import type * as T from "../../../shared/types";
import type { Adapter } from "../platform";
import { practice } from "./practice";
import { service } from "./service";
import { facebook, instagram } from "./meta";
import { youtube } from "./youtube";
/** Which file does the work for an account. */
export function adapterFor(a: Pick<T.Account, "platform" | "how">): Adapter | null {
  if (a.how === "practice") return practice; if (a.how === "hand") return null; if (a.how === "service") return service;
  return a.platform === "youtube" ? youtube : a.platform === "instagram" ? instagram : a.platform === "facebook_page" ? facebook : null;
}
