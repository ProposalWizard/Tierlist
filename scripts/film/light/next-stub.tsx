/** Stand-ins for the few Next.js parts the career page uses, for scripts/film/light.mjs only (never in the game). */
import React, { Suspense, lazy } from "react";
type Any = Record<string, unknown> & { children?: React.ReactNode };
export function useRouter() { return { push: (u: string) => location.assign(u), replace: (u: string) => history.replaceState(null, "", u), back: () => history.back(), refresh() {}, prefetch() {} }; }
export const usePathname = () => location.pathname;
export const useSearchParams = () => new URLSearchParams(location.search);
export const useParams = () => ({});
export const redirect = (u: string) => location.assign(u);
export const notFound = () => { throw new Error("not found"); };
export const Link = ({ href, children, prefetch: _p, replace: _r, scroll: _s, ...rest }: Any) => <a href={String(href)} {...rest}>{children}</a>;
export const Img = ({ src, fill, priority: _a, unoptimized: _b, quality: _c, loader: _d, placeholder: _e, blurDataURL: _f, ...rest }: Any) =>
  <img src={typeof src === "object" && src ? (src as { src: string }).src : String(src)} style={fill ? { position: "absolute", inset: 0, width: "100%", height: "100%" } : undefined} {...rest} />;
export const Script = () => null;
/** next/dynamic: load the part when it is first drawn, with its own "loading" meanwhile. */
export function dynamic(load: () => Promise<unknown>, opts?: { loading?: React.ComponentType }) {
  const Part = lazy(async () => { const m = (await load()) as { default?: unknown }; return { default: (m && typeof m === "object" && "default" in m ? m.default : m) as React.ComponentType<Any> }; });
  const Wait = opts?.loading;
  return function Dynamic(p: Any) { return <Suspense fallback={Wait ? <Wait /> : null}><Part {...p} /></Suspense>; };
}
/** next/font: the family is in the page already (or the fallback shows). */
export const font = () => ({ className: "", variable: "", style: { fontFamily: "Anton, sans-serif" } });
/** The display font by its class name, as the pages use it (light.mjs puts .light-anton in the page). */
export const Anton = () => ({ ...font(), className: "light-anton" });
export const Inter = font, Cinzel = font, Oswald = font;
