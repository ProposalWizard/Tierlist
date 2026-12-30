"use client";

/**
 * THE NEW SETTINGS (card C4; Harry, 29 Dec 2026: "saves should have it's own setting section with account settings
 * (settings needs a complete overhaul anyway)"). One first page that fits a phone, a few big groups, each its own page,
 * Back returns to where you were. The same in all three looks (lib/star/settings/look.ts); a look only changes the
 * picture and how the groups are drawn.
 *
 * It knows nothing about saves or accounts itself: SettingsInGame.tsx hands it the real ones, /star-settings-dev made-up
 * ones. What is on which page: lib/star/settings/pages.ts.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { CareerState } from "@/lib/star/types";
import type { SettingsLook } from "@/lib/star/settings/look";
import { IN_MATCH, ON_PAGE, PAGE_TITLE, type PageId } from "@/lib/star/settings/pages";
import type { YourLook } from "../YourLookPanel";
import type { FullscreenSupport } from "../ImmersiveToggle";
import type { FreeKickRunupId, PenaltyRunupId } from "@/lib/star/runupStyles";
import { careerPlace, placeLine, type StateLine } from "@/lib/star/myCareers/cards";
import { TEAM_EMAIL } from "@/lib/star/tellUs";
import { useMediaWide } from "@/lib/star/settings/wide";
import { kitDesign } from "@/lib/star/menu/career/look";
import { pitchFont } from "../ui/pitchFont";
import { lazyScreen } from "@/lib/star/lazyScreen";
import { GroundPicture } from "../careers/pictures";
import YouPicture from "../YouPicture";
import { ColoursPicture, PegPicture } from "./lookPictures";
import { ProblemCard } from "../careers/parts";
import SaveMessage from "../careers/SaveMessage";
import OpeningPicker from "../OpeningPicker";
import DataCredits from "../DataCredits";
import { TEXTURE_PACKS, TEXTURE_PACK_NAMES, TEXTURE_PACK_PREVIEW } from "@/lib/star/style3d/texturePack";
import { DEVICE } from "@/lib/star/settings/device";
import { BackArrow, Chevron, Icon, Panel, Switch, Tick, useDevice, type IconId } from "./kit";
import { Rows, quickHere, youHere, type RowCtx } from "./rows";
import DeleteAccount from "./DeleteAccount";
import { LightModeLine } from "../ThreeDNotice";
import "../menu/mainMenu.css";
import "../menu/signIn.css";
import "../careers/careers.css";
import "./settings.css";

const HowToPlay = lazyScreen(() => import("../menu/HowToPlay"));

export type AccountView = { kind: "in"; email: string | null } | { kind: "out" } | { kind: "phone" } | { kind: "asking" };

export interface SettingsProps {
  look: SettingsLook;
  /** `match`: over a held match, one page with only what matters mid-game. */
  place: "title" | "career" | "match";
  career: CareerState | null;
  account: AccountView;
  /** Saved, Saving, or Only on this phone (lib/star/myCareers/cards.ts). */
  line?: StateLine | null;
  onFix?: () => void;
  fullscreen?: { support: FullscreenSupport; on: boolean; onToggle: () => void };
  onBack: () => void;
  onSignIn?: () => void;
  /** Resolves with words when it could not (then nothing happened). */
  onSignOut?: (evenSo: boolean) => Promise<string | null>;
  /** Choose your career (card D1): the one place saves live. */
  onCareers?: () => void;
  onMainMenu?: () => void;
  onExit?: () => void;
  onReport?: (words: string) => Promise<boolean>;
  you?: { onLook: (l: YourLook) => void; onBarber?: () => void; onPenaltyRunup?: (id: PenaltyRunupId) => void; onFreeKickRunup?: (id: FreeKickRunupId) => void };
  /** Pieces the game already has, put on a page of their own. */
  slots?: { code?: ReactNode; team?: ReactNode; appAccount?: ReactNode };
  words?: { packed: boolean; guests: boolean };
  /** The test page only: the whole Delete my account flow, with nothing behind it. */
  tryDelete?: boolean;
  startAt?: PageId;
  /** Told which page is open, so coming back from the barber lands on it. */
  onPage?: (p: PageId) => void;
}

interface Group { id: PageId; icon: IconId; sub: string }
const GROUPS: Group[] = [
  { id: "match", icon: "match", sub: "3D, camera, names" }, { id: "graphics", icon: "graphics", sub: "Quality, backgrounds" },
  { id: "you", icon: "you", sub: "Hair, build, run-ups" }, { id: "help", icon: "help", sub: "How to play, contact us" },
];

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export default function SettingsHome(q: SettingsProps) {
  const { look, career } = q;
  const wide = useMediaWide();
  const [stack, setStack] = useState<PageId[]>(q.startAt && q.startAt !== "first" ? [q.startAt] : []);
  const [card, setCard] = useState<null | "signOut" | "problem" | "how">(null);
  const page = stack[stack.length - 1] ?? "first";
  const { onPage } = q;
  useEffect(() => { onPage?.(page); }, [page, onPage]);
  // each page keeps its place: Back puts you where you were
  const at = useRef<Partial<Record<PageId, number>>>({}), body = useRef<HTMLDivElement>(null);
  useIso(() => { if (body.current) body.current.scrollTop = at.current[page] ?? 0; }, [page]);
  const open = useCallback((p: PageId) => { at.current[p] = 0; setStack((s) => [...s, p]); }, []);
  const back = () => { if (stack.length) setStack(stack.slice(0, -1)); else q.onBack(); };
  /** On a computer the groups stay on the left, so a tap there swaps the page instead of going deeper. */
  const group = (p: PageId) => { at.current[p] = 0; setStack([p]); };

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key !== "Escape") return; e.stopPropagation(); if (card) setCard(null); else back(); };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  });

  // the phone app keeps careers on the phone: that is saved, not a warning
  const line = q.account.kind === "phone" && q.line?.state === "phone" && !q.line.fix ? { state: "saved" as const, words: "Saved on this phone", fix: null } : q.line;
  const c: RowCtx = { ...q, line, open, ask: setCard };
  const kit = career?.player.club ? kitDesign(career.player.club, career.clubKits) : null;
  const vars = { "--a": kit?.a ?? "#8a6414", "--b": kit?.b ?? "#ffd24a" } as React.CSSProperties;
  const root = { className: `mm-root kst-root ${pitchFont.variable}`, "data-look": look, "data-page": page, "data-place": q.place, "data-wide": wide ? "" : undefined, "data-settings-home": "", "data-tour": "screen", style: vars };

  if (q.place === "match") {
    return (
      <div {...root}>
        <header className="kst-bar"><h1 className="mm-display">Settings<small>The match is paused</small></h1><button type="button" className="kst-gold kst-gold-s" data-set="back" onClick={q.onBack}><span>Play on</span></button></header>
        <div className="kst-body" ref={body}><div className="kst-in">
          {page === "packs" ? <><button type="button" className="kst-quiet" onClick={back}>Back</button><Packs /></> : <><Quick c={c} /><Panel><Rows ids={IN_MATCH} c={c} /></Panel></>}
        </div></div>
      </div>
    );
  }

  // the picture look fills a computer's screen with its tiles; the other two keep the groups on the left
  const two = wide && look !== "pictures", first = page === "first";
  return (
    <div {...root}>
      {look !== "pictures" && <Backdrop look={look} career={career} wide={wide} />}
      {/* it stays behind an open page on a phone, so Back shows it on the same frame with its pictures painted */}
        <div className="kst-home" hidden={!first && !two}>
          <Bar title="Settings" onBack={q.onBack} />
          <div className="kst-first">
            <AccountCard c={c} on={stack[0] === "account"} onOpen={() => group("account")} />
            <Quick c={c} />
            <nav className="kst-groups" aria-label="Settings">
              {GROUPS.filter((g) => g.id !== "you" || youHere(q)).map((g) => (
                <button key={g.id} type="button" className="kst-group" data-group={g.id} data-on={stack[0] === g.id ? "" : undefined} onClick={() => group(g.id)}>
                  <GroupPicture g={g.id} look={look} career={career} />
                  <i className="kst-disc"><Icon id={g.icon} /></i>
                  <span className="kst-words"><b className="mm-display">{PAGE_TITLE[g.id]}</b><small>{g.sub}</small></span><Chevron />
                </button>
              ))}
            </nav>
            <footer className="kst-foot"><Rows ids={ON_PAGE.foot} c={c} /></footer>
          </div>
        </div>
      {!first && (
        <div className="kst-page" data-kst-page={page}>
          <Bar title={PAGE_TITLE[page]} onBack={back} />
          <div className="kst-body" ref={body}>
            {look === "pictures" && stack.length === 1 && page !== "team" && <div className="kst-banner"><GroupPicture g={page} look={look} career={career} tall={wide} /></div>}
            <div className="kst-in">{page === "graphics" && <LightModeLine />}<Page page={page} c={c} onBack={back} /></div>
          </div>
        </div>
      )}
      {card === "how" && <HowToPlay onClose={() => setCard(null)} />}
      {card === "problem" && <ProblemCard name={career ? careerPlace(0, career).name : "the game"} email={TEAM_EMAIL} onSend={q.onReport ?? (async () => false)} onClose={() => setCard(null)} />}
      {card === "signOut" && q.onSignOut && <SignOut onSignOut={q.onSignOut} onClose={() => setCard(null)} />}
    </div>
  );
}

const Bar = ({ title, onBack }: { title: string; onBack: () => void }) => (
  <header className="kst-bar"><button type="button" className="yc-back" aria-label="Back" data-set="back" onClick={onBack}><BackArrow /></button><h1 className="mm-display">{title}</h1></header>
);

/** Who you are and whether your career is safe: always the first thing. */
function AccountCard({ c, on, onOpen }: { c: RowCtx; on: boolean; onOpen: () => void }) {
  const p = c.career ? careerPlace(0, c.career) : null, out = c.account.kind === "out";
  const state = c.line?.words ?? { in: "Signed in", out: "Not signed in", phone: "Saved on this phone", asking: "" }[c.account.kind];
  return (
    <div className="kst-lead" data-on={on ? "" : undefined} data-group="account">
      {c.look === "pictures" ? (p ? <GroundPicture p={p} wide /> : <span className="kst-park" />) : null}
      <button type="button" className="kst-tap" aria-label={PAGE_TITLE.account} onClick={onOpen} />
      <i className="kst-disc"><Icon id="account" /></i>
      <span className="kst-words">
        <b className="mm-display">{PAGE_TITLE.account}</b>
        {p && <small>{p.name}</small>}
        {p && c.look !== "ground" && <small className="kst-line">{placeLine(p)}</small>}
        {state && <small className="kst-state" data-state={c.line?.state ?? (out ? "phone" : "saved")}>{(c.line ? c.line.state === "saved" : c.account.kind !== "out") ? <Tick /> : c.line ? <Icon id="phone" size={15} /> : null}{state}</small>}
      </span>
      {out && c.onSignIn ? <button type="button" className="kst-gold kst-gold-s" data-kst-sign-in onClick={onOpen}><span>Sign in</span></button> : <Chevron />}
    </div>
  );
}

const QUICK_WORDS = { sound: "Sound", music: "Music", vibration: "Vibration", fullScreen: "Full screen" } as const;
/** The things people change most, one tap each. */
function Quick({ c }: { c: RowCtx }) {
  return (
    <div className="kst-quick" role="group" aria-label="Quick switches">
      {quickHere(c).map((id) => (id === "fullScreen"
        ? <QuickButton key={id} id={id} on={!!c.fullscreen?.on} onFlip={() => c.fullscreen?.onToggle()} />
        : <QuickSetting key={id} id={id} />))}
    </div>
  );
}
function QuickSetting({ id }: { id: "sound" | "music" | "vibration" }) {
  const [on, set] = useDevice(id) as [boolean, (v: boolean) => void];
  return <QuickButton id={id} on={on} onFlip={() => set(!on)} />;
}
const QuickButton = ({ id, on, onFlip }: { id: keyof typeof QUICK_WORDS; on: boolean; onFlip: () => void }) => (
  <button type="button" role="switch" aria-checked={on} data-set={id} onClick={onFlip}><Icon id={id} /><b>{QUICK_WORDS[id]}</b><Switch on={on} /></button>
);

/** What fills the screen behind the groups: you at your ground, or your club's colours. */
function Backdrop({ look, career, wide }: { look: SettingsLook; career: CareerState | null; wide: boolean }) {
  const p = career ? careerPlace(0, career) : null;
  return (
    <div className="kst-back" aria-hidden>
      {!p ? <span className="kst-park" /> : look === "ground" ? <YouPicture className="yc-pic" career={career} painted={<GroundPicture p={p} wide={wide} full />} /> : <ColoursPicture p={p} />}
      <i className="kst-shade" />
    </div>
  );
}

/** The photograph on a tile and at the top of its page (the picture look only). */
function GroupPicture({ g, look, career, tall }: { g: PageId; look: SettingsLook; career: CareerState | null; tall?: boolean }) {
  if (look !== "pictures") return null;
  const p = career ? careerPlace(0, career) : null;
  if (g === "account") return p ? <GroundPicture p={p} wide={!tall} /> : <span className="kst-park" />;
  if (g === "you" && p) return <PegPicture p={p} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="kst-photo" src={`/star/settings/${g === "match" || g === "graphics" ? g : "help"}.webp`} alt="" draggable={false} />;
}

function Page({ page, c, onBack }: { page: PageId; c: RowCtx; onBack: () => void }) {
  if (page === "account") return <Rows ids={ON_PAGE.account} c={c} />;
  if (page === "match" || page === "graphics" || page === "help") return <Panel><Rows ids={ON_PAGE[page]} c={c} /></Panel>;
  if (page === "you") return <><Rows ids={["yourLook"]} c={c} /><Panel><Rows ids={["penaltyRunup", "freeKickRunup"]} c={c} /></Panel></>;
  if (page === "packs") return <Packs />;
  if (page === "openings") return <div className="kst-old mm-saves"><OpeningPicker /></div>;
  if (page === "credits") return <div className="kst-old mm-saves"><DataCredits /></div>;
  if (page === "code") return <div className="kst-old mm-saves">{c.slots?.code}</div>;
  if (page === "team") return <div className="kst-team mm-saves">{c.slots?.team}</div>;
  if (page === "delete") return <DeleteAccount careers={c.career ? careerPlace(0, c.career).name : null} onKeep={onBack} />;
  return null;
}

function Packs() {
  const [p, set] = useDevice("texture") as unknown as [string, (v: string) => void];
  return (
    <div className="kst-packs" role="radiogroup" aria-label={DEVICE.texture.label}>
      {TEXTURE_PACKS.map((id) => (
        <button key={id} type="button" role="radio" aria-checked={id === p} data-pick={id} onClick={() => set(id)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={TEXTURE_PACK_PREVIEW[id]} alt="" draggable={false} /><b>{TEXTURE_PACK_NAMES[id]}</b>{id === p && <i><Tick /></i>}
        </button>
      ))}
    </div>
  );
}

function SignOut({ onSignOut, onClose }: { onSignOut: NonNullable<SettingsProps["onSignOut"]>; onClose: () => void }) {
  const [busy, setBusy] = useState(false), [why, setWhy] = useState<string | null>(null);
  return (
    <SaveMessage m={{ id: "phone-only", icon: "shield", title: why ? "Not saved yet" : "Sign out?", safe: why ?? "Your careers stay safe in your account.", main: why ? "Try again" : "Sign out", quiet: why ? "Sign out anyway" : "Stay signed in" }}
      busy={busy ? "One moment" : null} onClose={why ? onClose : undefined}
      onQuiet={() => { if (!why) { onClose(); return; } setBusy(true); void onSignOut(true); }}
      onMain={() => { setBusy(true); void onSignOut(false).then((r) => { setBusy(false); setWhy(r); }); }} />
  );
}
