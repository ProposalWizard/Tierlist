/** If one screen breaks, the rest of the site carries on. */
import { Component, type ReactNode } from "react";
import { Button } from "./controls";
import { Empty } from "./show";
import { toast } from "./toast";
/** After an update the old pieces of the site are gone: load the page again, once. */
const stale = (e: unknown) => /dynamically imported module|module script failed|Unable to preload|Loading chunk/i.test(String((e as Error)?.message ?? e));
/** Does the site answer? Loading the page again without a connection would leave only a white page. */
const there = () => fetch("/manifest.webmanifest", { cache: "no-store" }).then((r) => r.ok, () => false);
export class Boundary extends Component<{ children: ReactNode; /** A new value starts again. */ of: string }, { why: unknown; off: boolean }> {
  state = { why: null as unknown, off: false };
  static getDerivedStateFromError(why: unknown) { return { why }; }
  componentDidCatch(e: unknown) {
    console.error(e); if (!stale(e)) return;
    void there().then((yes) => {
      if (!yes) { this.setState({ off: true }); return; }
      try { const last = Number(sessionStorage.getItem("hub-reloaded") ?? 0); if (Date.now() - last > 60_000) { sessionStorage.setItem("hub-reloaded", String(Date.now())); location.reload(); } } catch { /* private window */ }
    });
  }
  private back = () => { if (this.state.off) void there().then((yes) => { if (yes) location.reload(); else toast.bad("Still no connection."); }); };
  componentDidMount() { addEventListener("online", this.back); }
  componentWillUnmount() { removeEventListener("online", this.back); }
  componentDidUpdate(was: { of: string }) { if (was.of !== this.props.of && this.state.why) this.setState({ why: null, off: false }); }
  render() { return this.state.off ? <Empty title="You're offline" action={<Button go onClick={this.back}>Try again</Button>}>This page opens by itself when you're back.</Empty> : this.state.why ? <Empty title="This page stopped working" action={<Button go onClick={() => location.reload()}>Load it again</Button>}>Nothing you saved is lost.</Empty> : this.props.children; }
}
