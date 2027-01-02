/** The privacy page of the Mind the Window phone app. The stores ask for its address, and the app links to it (mobile-toss/src/app.js). Outside /mind-the-window because that is team only. */
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mind the Window: privacy and help", description: "What the Mind the Window app keeps, and how to get help.", alternates: { canonical: "/legal/mind-the-window" } };

const PARTS: [string, string[]][] = [
  ["What we collect", ["Nothing. The app has no accounts, no adverts and no tracking, and it sends us no information about you or how you play."]],
  ["What stays on your phone", ["Your stars, balls, daily gifts and settings are saved on your phone. If you back up your phone, that backup may include them. Deleting the app deletes them from the phone."]],
  ["Payments", ["You can pay once to unlock the later worlds. Apple or Google takes the payment, and their privacy policies apply to it. We never see your name, your card or your address. The app only asks the store whether the worlds have been bought.", "New phone? Tap Restore purchase on the unlock page, signed in to the same store account."]],
  ["Children", ["The app collects nothing from anybody, children included. It has no chat and shows nothing made by other players."]],
  ["Refunds", ["Apple and Google handle refunds: ask through the store you bought from."]],
  ["Changes", ["If this ever changes, we will change this page and its date before the app does anything new."]],
];

export default function Page() {
  return (
    <main className="min-h-screen bg-gray-950 text-gray-100">
      <div className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="mb-2 text-3xl font-black tracking-tight text-white">Mind the Window: privacy and help</h1>
        <p className="mb-10 text-sm text-gray-300">For the phone app, made by Knowitball. Last updated: 30 December 2026</p>
        <div className="space-y-8 text-base leading-relaxed">
          {PARTS.map(([h, ps]) => <section key={h}><h2 className="mb-2 text-xl font-bold text-white">{h}</h2>{ps.map((p) => <p key={p} className="mb-2">{p}</p>)}</section>)}
          <section><h2 className="mb-2 text-xl font-bold text-white">Help</h2><p>Something broken, or a question? Write to <a className="underline" href="mailto:knowitballcontact@gmail.com">knowitballcontact@gmail.com</a>.</p></section>
        </div>
      </div>
    </main>
  );
}
