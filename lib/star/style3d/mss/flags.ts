/**
 * MSS EFFECTS: THE SWITCHES (Mikey, 3 Dec 2026).
 *
 * Mini Soccer Star's look, tried one piece at a time on /star-mss-dev, never
 * in the live game. Every switch is OFF until a test page turns it on
 * (RUL-UI-001: no Settings row; RUL-UI-002: unfinished work lives on a test
 * page). Kept free of three.js so the page and the 3D view can both read it.
 */
export interface MssFlags {
  /** A faint white line behind a fast ball in the air, so a swerve can be read. */
  trail: boolean;
  /** On a goal: glowing posts, a word on the net (by the kind of shot) and confetti. */
  goal: boolean;
  /** On a strike at goal: a close-up cut, a camera that chases the ball, then a low camera behind the goal. */
  shotCam: boolean;
  /** After your goal: the camera comes in on you for your celebration. */
  celebCam: boolean;
  /** The kick screen ("where do you strike it") shows the 3D pitch from the ball, looking down your aim, instead of a sky picture. */
  kickScreen: boolean;
  /** After the strike the ball's flight plays slower, so the curl can be seen. */
  flightSlow: boolean;
  /** A shot arcs higher and bends further than the engine's ball (drawn only; results unchanged). */
  flightShape: boolean;
  /** The keeper's dive is snappier and throws him off the ground, flat out. */
  keeperFx: boolean;
  /** On the kick screen the man closing you down keeps coming, in slow motion. */
  pressSlow: boolean;
  /** The aim camera turns left and right only, never up and down (as in Mini Soccer Star). */
  yawOnly: boolean;
  /** Power as a number and a dotted fan at the aim. */
  aimHud: boolean;
  /** A boot hitting a ball: a thump, a short freeze, a shake and a visible spin. */
  impactFx: boolean;
  /** The camera leans into a curl, and breathes a little while you aim. */
  camLean: boolean;
  /** After a goal: a cut to the crowd as the celebration ends, and Man of the Match at the end. */
  celebFinish: boolean;
  /** Rain or snow in the 3D pitch. */
  weather: "clear" | "rain" | "snow";
}

export const MSS_OFF: MssFlags = { trail: false, goal: false, shotCam: false, celebCam: false, kickScreen: false, flightSlow: false, flightShape: false, keeperFx: false, pressSlow: false, yawOnly: false, aimHud: false, impactFx: false, camLean: false, celebFinish: false, weather: "clear" };

let flags: MssFlags = { ...MSS_OFF };

/** The switches in force. */
export const mssFlags = (): MssFlags => flags;

/** A test page sets its switches (null: all off again, as when it is left). */
export function setMssFlags(f: Partial<MssFlags> | null): void {
  flags = f ? { ...MSS_OFF, ...f } : { ...MSS_OFF };
}

/** Is any switch on? The 3D view builds nothing while this is false. */
export const mssAny = (): boolean => flags.trail || flags.goal || flags.shotCam || flags.celebCam || flags.kickScreen || flags.flightSlow || flags.flightShape || flags.keeperFx || flags.pressSlow || flags.yawOnly || flags.aimHud || flags.impactFx || flags.camLean || flags.celebFinish || flags.weather !== "clear";

/**
 * The kick screen's ball is a real 3D model (set by ContactBall while it hides its own picture).
 * A shared flag, not an observer field, because only the screen knows whether its ball is the still one.
 */
export const mssKickBall = { ball3d: false };
