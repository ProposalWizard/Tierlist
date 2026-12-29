"use client";

/** The rows of the new Settings that are not a plain switch, choice or slider. One piece each, named in lib/star/settings/pages.ts. */
import type { ReactNode } from "react";
import { DISCORD_INVITE } from "@/lib/discord";
import { XP_AWARDS } from "@/lib/xp";
import { SIGN_IN_CANS } from "@/lib/guest/bringIn";
import { track } from "@/lib/guest/start";
import { KIB_CANS } from "@/lib/star/shopData";
import { DELETE_ACCOUNT_READY } from "@/lib/star/settings/look";
import { DEVICE, cameraMoved, resetCamera, testSwitchesBack, testSwitchesMoved } from "@/lib/star/settings/device";
import { ON_PAGE, type OwnRow, type PageId, type RowId } from "@/lib/star/settings/pages";
import { OPENINGS, openingToPlay, useOpenings } from "@/lib/star/loading/openings";
import { TEXTURE_PACK_NAMES, TEXTURE_PACK_PREVIEW } from "@/lib/star/style3d/texturePack";
import { careerFreeKickRunup, careerPenaltyRunup, ownedFreeKickRunups, ownedPenaltyRunups } from "@/lib/star/runupStyles";
import { moveSavesWords } from "@/lib/star/moveSavesShown";
import { careerPlace, placeLine } from "@/lib/star/myCareers/cards";
import KibCanIcon from "../KibCanIcon";
import YourLookPanel from "../YourLookPanel";
import { GoogleMark } from "../menu/SignInMarks";
import { GroundPicture } from "../careers/pictures";
import { State } from "../careers/parts";
import { DeviceRow, GoRow, Icon, SwitchRow, Tick, Chevron, saidChanged, useDevice } from "./kit";
import type { SettingsProps } from "./SettingsHome";

export interface RowCtx extends SettingsProps { open: (p: PageId) => void; ask: (what: "signOut" | "problem" | "how") => void }

const OWN: Record<OwnRow, (c: RowCtx) => ReactNode> = {
  // ── account and saves ──
  who: (c) => (c.account.kind === "in" ? (
    <div className="kst-who" data-set="who"><GoogleMark /><span className="kst-words"><b>{c.account.email ?? "Signed in"}</b><small>Signed in with Google</small></span><i className="kst-ok"><Tick /></i></div>
  ) : c.account.kind === "phone" ? (
    <div className="kst-who" data-set="who"><i className="kst-disc"><Icon id="phone" /></i><span className="kst-words"><b>Saved on this phone</b><small>No signal needed</small></span><i className="kst-ok"><Tick /></i></div>
  ) : null),
  signIn: (c) => (c.slots?.appAccount ? <div className="kst-old mm-saves">{c.slots.appAccount}</div> : c.account.kind !== "out" || !c.onSignIn ? null : (
    <div className="kst-sign" data-set="signIn">
      <h2 className="mm-display">Save your careers</h2>
      <ul>
        <li><i className="kst-disc"><Icon id="devices" /></i>Play on any phone or computer</li>
        <li><i className="kst-can"><KibCanIcon can={KIB_CANS[0]} className="h-9 w-6" /></i>{SIGN_IN_CANS} energy cans to start</li>
        <li><i className="kst-xp" aria-hidden>XP</i>{XP_AWARDS.daily_login} Knowitball XP every day</li>
      </ul>
      <button type="button" className="kst-gold" onClick={c.onSignIn}><span><GoogleMark />Sign in with Google</span></button>
    </div>
  )),
  careers: (c) => {
    if (!c.onCareers && !c.slots?.careers) return null;
    const p = c.career ? careerPlace(0, c.career) : null;
    return (
      <div className="kst-mine" data-set="careers">
        {p && <GroundPicture p={p} wide />}
        <button type="button" className="kst-tap" aria-label="Your careers" onClick={() => (c.onCareers ? c.onCareers() : c.open("careers"))} />
        <div className="kst-mine-w"><b className="mm-display">Your careers</b>{p && <span>{p.name}</span>}{p && <small>{placeLine(p)}</small>}{c.line && c.account.kind !== "phone" && <State s={c.account.kind === "out" ? { ...c.line, fix: null } : c.line} onFix={() => c.onFix?.()} />}</div>
        <Chevron />
      </div>
    );
  },
  code: (c) => (c.slots?.code ? <GoRow id="code" label={moveSavesWords(c.words).title} onClick={() => c.open("code")} /> : null),
  testerSave: (c) => (c.career?.usedGodMode ? <p className="kst-note" data-set="testerSave" data-tester-save>Tester save: team tools have been used on this career.</p> : null),
  signOut: (c) => (c.account.kind === "in" && c.onSignOut ? <button type="button" className="kst-quiet" data-set="signOut" onClick={() => c.ask("signOut")}>Sign out</button> : null),
  deleteAccount: (c) => (c.account.kind === "in" && (DELETE_ACCOUNT_READY || c.tryDelete) ? <button type="button" className="kst-quiet kst-quiet-bad" data-set="deleteAccount" onClick={() => c.open("delete")}>Delete my account</button> : null),

  // ── graphics ──
  fullScreen: (c) => (c.fullscreen?.support === "native" ? <SwitchRow id="fullScreen" label="Full screen" on={c.fullscreen.on} onFlip={c.fullscreen.onToggle} /> : null),
  homeScreen: (c) => (c.fullscreen?.support === "ios" ? (
    <div className="kst-row" data-set="homeScreen"><span className="kst-words"><b>Full screen</b><small>In Safari tap Share, then Add to Home Screen. Open the game from its icon and sign in there: your careers come too.</small></span></div>
  ) : null),
  packs: (c) => <PacksRow onOpen={() => c.open("packs")} />,
  openings: (c) => <OpeningRow onOpen={() => c.open("openings")} />,

  // ── match ──
  cameraReset: () => <CameraReset />,
  testBack: (c) => <TestBack team={!!c.slots?.team} />,

  // ── your player ──
  yourLook: (c) => (c.career && c.you ? <div className="kst-old mm-saves" data-set="yourLook"><YourLookPanel career={c.career} onChange={c.you.onLook} onBarber={c.you.onBarber} /></div> : null),
  penaltyRunup: (c) => (c.career && c.you?.onPenaltyRunup ? <Runups id="penaltyRunup" title="Penalty run-up" styles={ownedPenaltyRunups(c.career.ownedAnimations)} current={careerPenaltyRunup(c.career)} onPick={c.you.onPenaltyRunup} /> : null),
  freeKickRunup: (c) => (c.career && c.you?.onFreeKickRunup ? <Runups id="freeKickRunup" title="Free-kick run-up" styles={ownedFreeKickRunups(c.career.ownedAnimations)} current={careerFreeKickRunup(c.career)} onPick={c.you.onFreeKickRunup} /> : null),

  // ── help ──
  howToPlay: (c) => <GoRow id="howToPlay" label="How to play" onClick={() => c.ask("how")} />,
  problem: (c) => <GoRow id="problem" label="Send us a problem" onClick={() => c.ask("problem")} />,
  discord: () => (DISCORD_INVITE ? <GoRow id="discord" label="Join our Discord" note="Talk to us, see updates first" href={DISCORD_INVITE} onClick={() => track("discord_click", { from: "game-settings" })} /> : null),
  credits: (c) => <GoRow id="credits" label="Thank you" note="Whose data, music and models we use" onClick={() => c.open("credits")} />,

  // ── the foot of the first page ──
  mainMenu: (c) => (c.onMainMenu ? <button type="button" data-set="mainMenu" onClick={c.onMainMenu}>Main menu</button> : null),
  exit: (c) => (c.onExit ? <button type="button" data-set="exit" data-exit-career onClick={c.onExit}>Leave the game</button> : null),
  teamTools: (c) => (c.slots?.team ? <button type="button" data-set="teamTools" onClick={() => c.open("team")}><Icon id="team" size={16} />Team tools</button> : null),
};

export function Row({ id, c }: { id: RowId; c: RowCtx }) {
  return id in DEVICE ? <DeviceRow id={id as keyof typeof DEVICE} /> : <>{OWN[id as OwnRow](c)}</>;
}
export const Rows = ({ ids, c }: { ids: readonly RowId[]; c: RowCtx }) => <>{ids.map((id) => <Row key={id} id={id} c={c} />)}</>;

/** Does this row show anything here? (Your player is no page at all without a career.) */
export const youHere = (c: SettingsProps) => !!c.career && !!c.you;
export const quickHere = (c: SettingsProps) => ON_PAGE.quick.filter((id) => id !== "fullScreen" || c.fullscreen?.support === "native");

function PacksRow({ onOpen }: { onOpen: () => void }) {
  const [p] = useDevice("texture");
  // eslint-disable-next-line @next/next/no-img-element
  return <GoRow id="packs" label="Texture pack" note={TEXTURE_PACK_NAMES[p]} art={<img className="kst-thumb" src={TEXTURE_PACK_PREVIEW[p]} alt="" />} onClick={onOpen} />;
}
function OpeningRow({ onOpen }: { onOpen: () => void }) {
  const on = openingToPlay(useOpenings()), o = OPENINGS.find((x) => x.id === on)!;
  // eslint-disable-next-line @next/next/no-img-element
  return <GoRow id="openings" label="Opening" note={o.name} art={<img className="kst-thumb" src={o.still} alt="" />} onClick={onOpen} />;
}
function CameraReset() {
  useDevice("camDistance"); useDevice("camHeight");
  return cameraMoved() ? <button type="button" className="kst-quiet" data-set="cameraReset" onClick={() => { resetCamera(); saidChanged(); }}>Reset camera</button> : null;
}
function TestBack({ team }: { team: boolean }) {
  useDevice("match3d");
  return !team && testSwitchesMoved() ? <button type="button" className="kst-quiet" data-set="testBack" onClick={() => { testSwitchesBack(); saidChanged(); }}>Turn off old test switches</button> : null;
}
function Runups<Id extends string>({ id, title, styles, current, onPick }: { id: string; title: string; styles: { id: Id; name: string }[]; current: Id; onPick: (id: Id) => void }) {
  return (
    <div className="kst-row" data-set={id} data-tall="">
      <span className="kst-words"><b>{title}</b></span>
      <span className="kst-chips" role="radiogroup" aria-label={title}>{styles.map((s) => <button key={s.id} type="button" role="radio" aria-checked={s.id === current} data-pick={s.id} onClick={() => onPick(s.id)}>{s.name}</button>)}</span>
    </div>
  );
}
