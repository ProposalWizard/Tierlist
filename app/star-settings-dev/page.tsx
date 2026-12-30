"use client";

/**
 * SETTINGS: the test page (card C4; Harry, 30 Dec 2026: "use picture tiles but for the account and saves screen use 'your
 * ground' version"). The game's own Settings with a made-up career and account; the switches (sound, camera …) are this
 * device's real ones. Signing in, out and deleting do nothing here.
 *   ?bare=1&as=in|out|app|new|match&who=legend|premier|championship|nonleague[&team=1][&page=account|match|graphics|you|help|delete|team]
 */
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Btn, Label, Note, Pill } from "@/components/admin/broadcast/BroadcastPage";
import SettingsHome, { type AccountView } from "@/components/star/settings/SettingsHome";
import { TeamTools } from "@/components/star/SettingsScreen";
import MoveSavesPanel from "@/components/star/MoveSavesPanel";
import type { PageId } from "@/lib/star/settings/pages";
import type { StateLine } from "@/lib/star/myCareers/cards";
import { sampleMenuCareer, type SampleMenuCareer } from "@/lib/star/menu/sampleCareers";
import type { CareerState } from "@/lib/star/types";

type As = "in" | "out" | "app" | "new" | "match";
const AS: { id: As; label: string }[] = [
  { id: "in", label: "Signed in" }, { id: "out", label: "Not signed in" }, { id: "app", label: "In the phone app" }, { id: "new", label: "No career yet" }, { id: "match", label: "In a match" },
];

const WHO: { id: SampleMenuCareer; label: string }[] = [{ id: "legend", label: "Arsenal" }, { id: "premier", label: "Newcastle" }, { id: "championship", label: "Sheffield United" }, { id: "nonleague", label: "Chester" }];

export default function SettingsDevPage() {
  return <Suspense><SettingsDev /></Suspense>;
}

function SettingsDev() {
  const q = useSearchParams();
  const [as, setAs] = useState<As>("in"), [who, setWho] = useState<SampleMenuCareer>("legend"), [team, setTeam] = useState(false);
  const [here, setHere] = useState(false); // the switches are this device's own: drawn here, never on the server
  useEffect(() => { setHere(true); }, []);
  if (q.get("bare") === "1") return here && <Bare who={(q.get("who") ?? "legend") as SampleMenuCareer} as={(q.get("as") ?? "in") as As} team={q.get("team") === "1"} page={q.get("page") as PageId | null} />;
  const url = (page?: PageId) => `/star-settings-dev?${new URLSearchParams({ bare: "1", as, who, ...(team && { team: "1" }), ...(page && { page }) })}`;
  // over a match there is one page only
  const shows: { title: string; page?: PageId }[] = as === "match" ? [{ title: "Over a paused match" }] : [{ title: "Settings" }, { title: "Account and saves", page: "account" }];
  return (
    <>
      <BroadcastPage title="Settings" sub="The game's Settings: picture tiles, and your own ground behind Account and saves." width={1400}>
        <Label>Who is looking</Label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "6px 0 18px" }}>
          {AS.map((s) => <Pill key={s.id} on={as === s.id} onClick={() => setAs(s.id)}>{s.label}</Pill>)}
          <span style={{ width: 14 }} />
          {WHO.map((w) => <Pill key={w.id} on={who === w.id} onClick={() => setWho(w.id)}>{w.label}</Pill>)}
          <span style={{ width: 14 }} />
          <Pill on={team} onClick={() => setTeam(!team)}>As the team</Pill>
        </div>
        <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
          {shows.map(({ title, page }) => (
            <div key={title}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}><b style={{ fontSize: 18 }}>{title}</b><Btn onClick={() => window.open(url(page), "_self")} title="This page full screen, on this device">Full screen</Btn></div>
              <div style={{ width: 312, height: 675, overflow: "hidden", borderRadius: 26, background: "#000" }}>
                <iframe key={url(page)} src={url(page)} title={title} style={{ width: 390, height: 844, border: 0, transform: "scale(.8)", transformOrigin: "0 0" }} />
              </div>
            </div>
          ))}
        </div>
        <Note>A made-up career and account. The switches are real and change this device.</Note>
      </BroadcastPage>
      <PageGuide page="/star-settings-dev" corner="bottom-left" />
    </>
  );
}

const SAVED: StateLine = { state: "saved", words: "Saved", fix: null };
const onlyHere = (): StateLine => ({ state: "phone", words: `Only on this ${typeof window !== "undefined" && window.innerWidth >= 900 ? "computer" : "phone"}`, fix: null });

function Bare({ who, as, team, page }: { who: SampleMenuCareer; as: As; team: boolean; page: PageId | null }) {
  const [career, setCareer] = useState<CareerState | null>(() => (as === "new" ? null : sampleMenuCareer(who)));
  const [out, setOut] = useState(false), [full, setFull] = useState(false);
  const account: AccountView = as === "app" ? { kind: "phone" } : as === "out" || as === "new" || out ? { kind: "out" } : { kind: "in", email: `${career?.player.firstName.toLowerCase() ?? "you"}@example.com` };
  const go = () => window.open("/star-settings-dev", "_self");
  const put = (part: Partial<CareerState>) => setCareer((c) => (c ? { ...c, ...part } : c));
  return (
    <SettingsHome key={as} place={as === "match" ? "match" : as === "new" ? "title" : "career"} career={career} account={account} startAt={page ?? undefined}
      line={career ? (account.kind === "in" ? SAVED : onlyHere()) : null} fullscreen={as === "match" ? undefined : { support: as === "app" ? "standalone" : "native", on: full, onToggle: () => setFull(!full) }}
      onBack={go} onSignIn={as === "app" ? undefined : () => setOut(false)} onSignOut={async () => { setOut(true); return null; }} onCareers={() => window.open("/star-careers-dev?bare=1", "_self")}
      onMainMenu={as === "new" ? undefined : go} onExit={as === "new" || as === "app" ? undefined : go} onReport={async () => true} tryDelete
      you={career ? { onLook: (l) => put({ player: { ...career.player, look3d: l } } as Partial<CareerState>), onBarber: go, onPenaltyRunup: (penaltyRunup) => put({ penaltyRunup } as Partial<CareerState>), onFreeKickRunup: (freeKickRunup) => put({ freeKickRunup } as Partial<CareerState>) } : undefined}
      words={as === "app" ? { packed: true, guests: false } : undefined}
      slots={{ team: team ? <TeamTools /> : undefined, code: as === "app" || as === "out" ? <MoveSavesPanel scope="test-page" onImported={() => {}} glow="#a46d17" /> : undefined }} />
  );
}
