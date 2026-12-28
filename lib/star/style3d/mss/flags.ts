/**
 * MSS EFFECTS: THE SWITCHES (Mikey, 3 Dec 2026).
 *
 * Mini Soccer Star's look, tried one piece at a time on /star-mss-dev. Since
 * 25 Dec 2026 the pieces that helped, judged by eye in the match's own camera
 * (../gameCam.ts), are simply how the 3D match looks: MSS_GAME below. No
 * Settings row (RUL-UI-001); the test page still turns each one on and off to
 * compare, and leaving it puts the game's set back (RUL-UI-002). Kept free of
 * three.js so the page and the 3D view can both read it.
 */
export interface MssFlags {
  /** A soft white ribbon behind a fast ball, so a swerve can be read (./ribbon.ts). */
  trail: boolean;
  /** On a goal: glowing posts and confetti. */
  goal: boolean;
  /** ...and a big word on the net, by the kind of shot, with a picture of it to keep (the test page: the match has its own scoreboard pop-up, FACT-UI-017). */
  goalWord: boolean;
  /** After your goal: the camera comes in on you for your celebration. */
  celebCam: boolean;
  /** The kick screen ("where do you strike it") shows the 3D pitch from the ball, looking down your aim, instead of a sky picture. */
  kickScreen: boolean;
  /** After the strike a shot's flight plays a little slower, so the curl can be seen. */
  flightSlow: boolean;
  /** A shot arcs higher and bends further than the engine's ball (drawn only; results unchanged). */
  flightShape: boolean;
  /** The keeper's dive is snappier and throws him off the ground, flat out. */
  keeperFx: boolean;
  /** On the kick screen the man closing you down keeps coming, in slow motion (this one changes the match). */
  pressSlow: boolean;
  /** Power as a number and a dotted fan at the aim. */
  aimHud: boolean;
  /** A boot hitting a ball: a small shake and a visible spin. */
  impactFx: boolean;
  /** ...and a thump and a short freeze (the test page: the match has both already, lib/star/matchFeel.ts). */
  thump: boolean;
  /** After a goal: a cut to the crowd as the celebration ends, and Man of the Match at the end. */
  celebFinish: boolean;
  /** Rain or snow in the 3D pitch. */
  weather: "clear" | "rain" | "snow";
}

export const MSS_OFF: MssFlags = { trail: false, goal: false, goalWord: false, celebCam: false, kickScreen: false, flightSlow: false, flightShape: false, keeperFx: false, pressSlow: false, aimHud: false, impactFx: false, thump: false, celebFinish: false, weather: "clear" };

/** The 3D match as it is played. Looks only: every one of these leaves the ball, the keeper and the result alone. */
export const MSS_GAME: MssFlags = { ...MSS_OFF, trail: true, goal: true, celebCam: true, kickScreen: true, flightSlow: true, keeperFx: true, impactFx: true };

let flags: MssFlags = MSS_GAME;

/** The switches in force. */
export const mssFlags = (): MssFlags => flags;

/** A test page sets its own switches (null: the game's set again, as when it is left). */
export function setMssFlags(f: Partial<MssFlags> | null): void {
  flags = f ? { ...MSS_OFF, ...f } : MSS_GAME;
}

/** Is a test page choosing the effects? Its overlay is told where the match is; the game is spared that. */
export const mssTestPage = (): boolean => flags !== MSS_GAME;

/** Does any switch need the effects drawn in the scene (./fx.ts)? Nothing is built while this is false. */
export const mssDraws = (): boolean => flags.trail || flags.goal || flags.weather !== "clear";

/**
 * The kick screen's ball is a real 3D model (set by ContactBall while it hides its own picture).
 * A shared flag, not an observer field, because only the screen knows whether its ball is the still one.
 */
export const mssKickBall = {
  /** He has picked his spot: where on the ball (-1..1), when (performance.now()), and how long until the strike screen hands the kick to the match (s). Set by the screen, read by your swing (engineView.ts). */
  tap: null as { cx: number; cy: number; at: number; leaveS: number } | null,
  ball3d: false, /** The screen's own ball (the box a tap is measured on): the 3D ball is drawn exactly there. */ el: null as HTMLElement | null };
