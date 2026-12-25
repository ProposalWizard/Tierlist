/** If one screen breaks, the rest of the site carries on. */
import { Component, type ReactNode } from "react";
import { Button } from "./controls";
import { Empty } from "./show";
/** After an update the old pieces of the site are gone: load the page again, once. */
const stale = (e: unknown) => /dynamically imported module|module script failed|Unable to preload|Loading chunk/i.test(String((e as Error)?.message ?? e));
export class Boundary extends Component<{ children: ReactNode; /** A new value starts again. */ of: string }, { why: unknown }> {
  state = { why: null as unknown };
  static getDerivedStateFromError(why: unknown) { return { why }; }
  componentDidCatch(e: unknown) {
    console.error(e); if (!stale(e)) return;
    try { const last = Number(sessionStorage.getItem("hub-reloaded") ?? 0); if (Date.now() - last > 60_000) { sessionStorage.setItem("hub-reloaded", String(Date.now())); location.reload(); } } catch { /* private window */ }
  }
  componentDidUpdate(was: { of: string }) { if (was.of !== this.props.of && this.state.why) this.setState({ why: null }); }
  render() { return this.state.why ? <Empty title="This page stopped working" action={<Button go onClick={() => location.reload()}>Load it again</Button>}>Nothing you saved is lost.</Empty> : this.props.children; }
}
