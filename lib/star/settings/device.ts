/**
 * EVERY SETTING THAT IS A SWITCH, A CHOICE OR A SLIDER, in one list: its words, and the game's own function that reads it
 * and the one that writes it. Nothing here stores anything itself, so a value saved before the new Settings is the value
 * you see in it (tests/star/settingsHome.mts writes every one the old way and reads it here, and the other way round).
 */
import { setSfxOn, sfx, sfxOn } from "../sfx";
import { gameMusicOn, musicInGame, setGameMusicOn } from "../gameMusic";
import { setVibrationOn, vibrationOn } from "../tapFeel";
import { matchView3d, setMatchView3d } from "../matchView3d";
import { loadFaceStyle, saveFaceStyle } from "../faceStyle";
import { getSkipLineup, setSkipLineup } from "../lineupPrefs";
import { afterPassMode, setAfterPassMode, type AfterPassMode } from "../afterPass";
import { HEIGHT_TEST_MAX, HEIGHT_TEST_MIN, ZOOM_HOME, ZOOM_MAX, ZOOM_MIN, camHeightTest, camZoom, setCamHeightTest, setCamZoom } from "../style3d/camZoom";
import { setSimpleMode, simpleModeOn } from "../life/simpleMode";
import { livingWorldHere } from "../life/flag";
import { quality3dSetting, setQuality3dSetting, type Quality3dSetting } from "../three3d/quality";
import { setTexturePack, texturePack, type TexturePack } from "../style3d/texturePack";
import { LOOK_ROWS, LOOK_ROW_IDS, setLookRow, type LookRowId } from "../lookRows";

export interface SwitchSetting { kind: "switch"; label: string; get: () => boolean; set: (on: boolean) => void }
export interface PickSetting { kind: "pick"; label: string; options: readonly (readonly [string, string])[]; get: () => string; set: (v: string) => void }
export interface SliderSetting { kind: "slider"; label: string; min: number; max: number; step: number; ends: readonly [string, string]; get: () => number; set: (v: number) => void }
export type DeviceSetting = (SwitchSetting | PickSetting | SliderSetting) & { note?: string; when?: () => boolean };

export const DEVICE = {
  sound: { kind: "switch", label: "Sound", get: sfxOn, set: (on) => { setSfxOn(on); if (on) sfx("ui-confirm"); } },
  music: { kind: "switch", label: "Music", get: gameMusicOn, set: setGameMusicOn, when: musicInGame },
  vibration: { kind: "switch", label: "Vibration", get: vibrationOn, set: setVibrationOn },

  match3d: { kind: "switch", label: "Matches in 3D", get: () => matchView3d() === "on", set: (on) => setMatchView3d(on ? "on" : "off") },
  names: { kind: "switch", label: "Player names", get: () => loadFaceStyle().namesEnabled, set: (on) => saveFaceStyle({ ...loadFaceStyle(), namesEnabled: on }) },
  skipLineup: { kind: "switch", label: "Skip the line-up", get: getSkipLineup, set: setSkipLineup },
  afterPass: { kind: "pick", label: "After you pass", options: [["auto", "Auto run"], ["stick", "You steer"]], get: afterPassMode, set: (v) => setAfterPassMode(v as AfterPassMode) },
  camDistance: { kind: "slider", label: "Camera distance", min: ZOOM_MIN, max: ZOOM_MAX, step: 0.05, ends: ["Close", "Far"], get: camZoom, set: setCamZoom },
  camHeight: { kind: "slider", label: "Camera height", min: HEIGHT_TEST_MIN, max: HEIGHT_TEST_MAX, step: 1, ends: ["Low", "High"], get: camHeightTest, set: setCamHeightTest },
  // Harry, 24 Dec 2026: only in a career that has stories and random events, so it is never a dead switch
  simple: { kind: "switch", label: "Just the football", note: "No stories or visitors between matches", get: simpleModeOn, set: setSimpleMode, when: livingWorldHere },

  quality3d: { kind: "pick", label: "3D quality", note: "Low runs smoother on an older phone", options: [["auto", "Auto"], ["low", "Low"], ["medium", "Medium"], ["high", "High"]], get: quality3dSetting, set: (v) => setQuality3dSetting(v as Quality3dSetting) },
  skin: { kind: "pick", label: "Menu background", options: [["glass", "Stadium"], ["pitch", "Pitch"]], get: () => LOOK_ROWS.skin.get(), set: (v) => setLookRow("skin", v) },
  texture: { kind: "pick", label: "Texture pack", options: [], get: texturePack, set: (v) => setTexturePack(v as TexturePack) },
} as const satisfies Record<string, DeviceSetting>;
export type DeviceId = keyof typeof DEVICE;

export const cameraMoved = () => Math.abs(camZoom() - ZOOM_HOME) > 0.01 || camHeightTest() !== 0;
export function resetCamera(): void { setCamZoom(ZOOM_HOME); setCamHeightTest(0); }

/** The New | Old switches we test with: on Team tools, never on a player's page. */
export const TEST_ROWS: LookRowId[] = LOOK_ROW_IDS.filter((id) => id !== "skin");
/** A player who once turned one on in the old Updates tab is not left with it: Match then has one button that puts them back. */
export const testSwitchesMoved = (): boolean => TEST_ROWS.some((id) => id !== "ui" && LOOK_ROWS[id].get() !== LOOK_ROWS[id].standard);
export function testSwitchesBack(): void { for (const id of TEST_ROWS) if (id !== "ui") setLookRow(id, LOOK_ROWS[id].standard); }
