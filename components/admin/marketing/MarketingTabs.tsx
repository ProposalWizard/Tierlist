/**
 * The Marketing tab's own switch (Harry, 21 Oct 2026; docs/plans/
 * 2026-10-21-marketing-production.md piece 1): Board | Client | Studio | Uploads
 * (slice 2, 22 Oct), Publish (Mikey, 11 Nov 2026), Library and Results (Mikey, 28 Nov 2026), Post (29 Nov 2026); Publish is now labelled Accounts (its login and queue page); YouTube = the channel's own numbers (Harry, 25 Dec 2026); Calendar and Scripts arrive in later slices and are shown as "Soon".
 */
import Link from "next/link";
import "./marketing.css";

export type MarketingView = "board" | "client" | "studio" | "uploads" | "library" | "post" | "publish" | "results" | "youtube";
/** Two labelled groups (Mikey, 29 Nov 2026): Make = the production side, Post = getting videos out and seeing how they do. */
const GROUPS: { label: string; views: { key: MarketingView; label: string; href: string }[] }[] = [
  { label: "Make", views: [
    { key: "board", label: "Board", href: "/admin/marketing" },
    { key: "client", label: "Client", href: "/admin/marketing/client" },
    { key: "studio", label: "Studio", href: "/admin/marketing/studio" },
    { key: "uploads", label: "Uploads", href: "/admin/marketing/uploads" },
  ] },
  { label: "Post", views: [
    { key: "library", label: "Library", href: "/admin/marketing/library" },
    { key: "post", label: "Post", href: "/admin/marketing/post" },
    { key: "results", label: "Results", href: "/admin/marketing/results" },
    { key: "youtube", label: "YouTube", href: "/admin/marketing/youtube" },
    { key: "publish", label: "Accounts", href: "/admin/marketing/publish" },
  ] },
];
const SOON = ["Calendar", "Scripts"];

export default function MarketingTabs({ view }: { view: MarketingView }) {
  return (
    <nav className="mk-tabs" aria-label="Marketing">
      {GROUPS.map((g) => (
        <div key={g.label} className="mk-tabgroup" role="group" aria-label={g.label}>
          <span className="mk-tabgroup-label">{g.label}</span>
          {g.views.map((v) => <Link key={v.key} href={v.href} className="mk-tab" aria-current={v.key === view ? "page" : undefined}>{v.label}</Link>)}
        </div>
      ))}
      <span className="mk-soon" title="Coming in later slices of the plan">Soon: {SOON.join(" · ")}</span>
    </nav>
  );
}
