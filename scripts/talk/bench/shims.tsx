/** What the page asks Next for, done plainly (the talk bench runs without Next). */
import { lazy, Suspense, type ComponentType, type ReactNode } from "react";

type Mod = { default?: ComponentType<Record<string, unknown>> } | ComponentType<Record<string, unknown>>;
/** next/dynamic */
export default function dynamic(load: () => Promise<Mod>, o?: { loading?: () => ReactNode }) {
  const L = lazy(async () => { const m = await load(); return { default: (typeof m === "function" ? m : m.default) as ComponentType<Record<string, unknown>> }; });
  return function Dynamic(p: Record<string, unknown>) { return <Suspense fallback={o?.loading ? o.loading() : null}><L {...p} /></Suspense>; };
}
/** next/font: the page's own fonts are the machine's; Anton is only for headings */
export const Anton = () => ({ variable: "", className: "", style: {} });
export const Inter = Anton, Oswald = Anton;
/** next/navigation */
export const useRouter = () => ({ push() {}, replace() {}, back() {}, refresh() {}, prefetch() {} });
export const usePathname = () => location.pathname;
export const useSearchParams = () => new URLSearchParams(location.search);
export const useParams = () => ({});
/** next/link */
export function Link({ href, children, prefetch, ...p }: { href: string; children?: ReactNode; prefetch?: boolean }) { void prefetch; return <a href={String(href)} {...p}>{children}</a>; }
/** next/image */
export function Image({ src, alt, fill, priority, ...p }: { src: string | { src: string }; alt?: string; fill?: boolean; priority?: boolean }) {
  void priority;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={typeof src === "string" ? src : src.src} alt={alt ?? ""} {...p} style={fill ? { position: "absolute", inset: 0, width: "100%", height: "100%" } : undefined} />;
}
