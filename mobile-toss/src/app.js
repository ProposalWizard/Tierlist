// Mind the Window as a phone app: the same game as the website, with the phone's own buzz, save and till put under it.
// The website never loads this file. Everything the game may ask the phone for is in components/toss/shell.ts.
import { createRoot } from "react-dom/client";
import { createElement } from "react";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { Preferences } from "@capacitor/preferences";
import { NativePurchases, PURCHASE_TYPE } from "@capgo/native-purchases";
import MindTheWindow from "../../components/toss/MindTheWindow";
import { till } from "./till.js";

const SAVE = "mind-the-window:v1", quiet = () => undefined;
const shop = till(NativePurchases, { android: Capacitor.getPlatform() === "android", inapp: PURCHASE_TYPE.INAPP, store: Preferences });
globalThis.__MTW_SHELL = {
  buzz: (kind) => void (kind === "win" ? Haptics.notification({ type: NotificationType.Success }) : Haptics.impact({ style: ImpactStyle.Medium })).catch(quiet),
  keep: (save) => void Preferences.set({ key: SAVE, value: save }).catch(quiet),
  shop,
  privacy: "https://knowitball.co.uk/legal/mind-the-window",
};

// Android's back button does what the Back on the screen does; on the first screen it puts the app away.
App.addListener("backButton", () => {
  const at = document.querySelector(".mw-over")?.dataset.at, b = document.querySelector(at === "won" ? ".mw-won .mw-go" : ".mw-over .mw-name");
  if (b && at !== "title") b.click(); else void App.minimizeApp();
}).catch(quiet);

(async () => {
  // iPhones may clear a web page's storage when space runs low: the phone's own copy puts it back.
  const [save] = await Promise.all([Preferences.get({ key: SAVE }).catch(() => ({ value: null })), shop.remember()]);
  try { if (save.value && !localStorage.getItem(SAVE)) localStorage.setItem(SAVE, save.value); } catch { /* no storage: this visit only */ }
  createRoot(document.getElementById("root")).render(createElement(MindTheWindow));
  void shop.open();
})();
