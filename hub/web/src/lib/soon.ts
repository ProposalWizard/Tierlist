/** A piece of the site in a file of its own, that can be fetched ahead. Once it is here it is drawn in the same moment. */
import { lazy, type ComponentType } from "react";

/**
 * React's own `lazy` always shows the waiting lines first and keeps them for at least 0.3 seconds, even when the file came long ago.
 * It asks for a promise; something that answers on the spot is as good, and then there is nothing to wait for.
 */
export function soon<C extends ComponentType<any>>(load: () => Promise<{ default: C }>) {
  let here: { default: C } | undefined;
  const get = () => load().then((m) => (here = m));
  return Object.assign(lazy<C>(() => (here ? ({ then: (f: (m: { default: C }) => void) => f(here!) } as unknown as ReturnType<typeof load>) : get())), { /** Fetches it now. */ get });
}
