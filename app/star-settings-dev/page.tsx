"use client";

/**
 * SETTINGS CHOICES: the test page (card C4; Harry, 29 Dec 2026: "saves should have it's own setting section with account
 * settings (settings needs a complete overhaul anyway)"). One new Settings in three looks. A made-up career and account;
 * the switches (sound, camera …) are this device's real ones. Signing in, out and deleting do nothing here.
 *   ?bare=1&look=ground|pictures|colours&as=in|out|app|new|match&who=legend|premier|championship|nonleague[&team=1][&page=account|match|graphics|you|help|delete|team]
 */
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import PageGuide from "@/components/admin/PageGuide";
import { BroadcastPage, Btn, Label, Note, Pill } from "@/components/admin/broadcast/BroadcastPage";
import SettingsHome, { type AccountView } from "@/components/star/settings/SettingsHome";
import { TeamTools } from "@/components/star/SettingsScreen";
import MoveSavesPanel from "@/components/star/MoveSavesPanel";
import { SETTINGS_LOOKS, SETTINGS_TRY_KEY, settingsLook, type SettingsLook } from "@/lib/star/settings/look";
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
  const [inGame, setInGame] = useState<SettingsLook | null>(null);
  const [here, setHere] = useState(false); // the switches are this device's own: drawn here, never on the server
  useEffect(() => { setInGame(settingsLook()); setHere(true); }, []);
  const tryIt = (l: SettingsLook | null) => { try { if (l) localStorage.setItem(SETTINGS_TRY_KEY, l); else localStorage.removeItem(SETTINGS_TRY_KEY); } catch { /* not kept */ } setInGame(settingsLook()); };
  if (q.get("bare") === "1") return here && <Bare who={(q.get("who") ?? "legend") as SampleMenuCareer} look={(q.get("look") ?? "ground") as SettingsLook} as={(q.get("as") ?? "in") as As} team={q.get("team") === "1"} page={q.get("page") as PageId | null} />;
  const url = (look: SettingsLook) => `/star-settings-dev?${new URLSearchParams({ bare: "1", look, as, who, ...(team && { team: "1" }) })}`;
  return (
    <>
      <BroadcastPage title="Settings choices" sub="One new Settings, three looks. The game keeps the Settings it has until one is picked." width={1400}>
        <Label>Who is looking</Label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "6px 0 18px" }}>
          {AS.map((s) => <Pill key={s.id} on={as === s.id} onClick={() => setAs(s.id)}>{s.label}</Pill>)}
          <span style={{ width: 14 }} />
          {WHO.map((w) => <Pill key={w.id} on={who === w.id} onClick={() => setWho(w.id)}>{w.label}</Pill>)}
          <span style={{ width: 14 }} />
          <Pill on={team} onClick={() => setTeam(!team)}>As the team</Pill>
        </div>
        <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
          {SETTINGS_LOOKS.map((l) => (
            <div key={l.id}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}><b style={{ fontSize: 18 }}>{l.label}</b><Btn onClick={() => window.open(url(l.id), "_self")} title="This look full screen, on this device">Full screen</Btn><Pill on={inGame === l.id} onClick={() => tryIt(inGame === l.id ? null : l.id)}>In my game</Pill></div>
              <div style={{ width: 312, height: 675, overflow: "hidden", borderRadius: 26, background: "#000" }}>
                <iframe key={url(l.id)} src={url(l.id)} title={l.label} style={{ width: 390, height: 844, border: 0, transform: "scale(.8)", transformOrigin: "0 0" }} />
              </div>
            </div>
          ))}
        </div>
        <Note>A made-up career and account. The switches are real and change this device. &quot;In my game&quot; shows that look in the real game, with your own career, on this device only. Tap it again to go back.</Note>
      </BroadcastPage>
      <PageGuide page="/star-settings-dev" corner="bottom-left" />
    </>
  );
}

const SAVED: StateLine = { state: "saved", words: "Saved", fix: null };
const onlyHere = (): StateLine => ({ state: "phone", words: `Only on this ${typeof window !== "undefined" && window.innerWidth >= 900 ? "computer" : "phone"}`, fix: null });

function Bare({ who, look, as, team, page }: { who: SampleMenuCareer; look: SettingsLook; as: As; team: boolean; page: PageId | null }) {
  const [career, setCareer] = useState<CareerState | null>(() => (as === "new" ? null : sampleMenuCareer(who)));
  const [out, setOut] = useState(false), [full, setFull] = useState(false);
  const account: AccountView = as === "app" ? { kind: "phone" } : as === "out" || as === "new" || out ? { kind: "out" } : { kind: "in", email: `${career?.player.firstName.toLowerCase() ?? "you"}@example.com` };
  const go = () => window.open("/star-settings-dev", "_self");
  const put = (part: Partial<CareerState>) => setCareer((c) => (c ? { ...c, ...part } : c));
  return (
    <SettingsHome key={as} look={look} place={as === "match" ? "match" : as === "new" ? "title" : "career"} career={career} account={account} startAt={page ?? undefined}
      line={career ? (account.kind === "in" ? SAVED : onlyHere()) : null} fullscreen={as === "match" ? undefined : { support: as === "app" ? "standalone" : "native", on: full, onToggle: () => setFull(!full) }}
      onBack={go} onSignIn={as === "app" ? undefined : () => setOut(false)} onSignOut={async () => { setOut(true); return null; }} onCareers={() => window.open("/star-careers-dev?bare=1&look=grounds", "_self")}
      onMainMenu={as === "new" ? undefined : go} onExit={as === "new" || as === "app" ? undefined : go} onReport={async () => true} tryDelete
      you={career ? { onLook: (l) => put({ player: { ...career.player, look3d: l } } as Partial<CareerState>), onBarber: go, onPenaltyRunup: (penaltyRunup) => put({ penaltyRunup } as Partial<CareerState>), onFreeKickRunup: (freeKickRunup) => put({ freeKickRunup } as Partial<CareerState>) } : undefined}
      words={as === "app" ? { packed: true, guests: false } : undefined}
      slots={{ team: team ? <TeamTools /> : undefined, code: as === "app" || as === "out" ? <MoveSavesPanel scope="test-page" onImported={() => {}} glow="#a46d17" /> : undefined }} />
  );
}
