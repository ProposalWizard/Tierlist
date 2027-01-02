/**
 * Getting the game's files. A file that stalls is asked for again, and one that never comes says so by name:
 * a loading ring must always end, in the game or in words (Harry, 31 Dec 2026: "never loading for me").
 */
import type { GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { asset } from "../asset";

const WAIT = [15000, 20000, 30000];
/** One file, tried three times. */
export async function file(url: string): Promise<Blob> {
  let why = "";
  for (let n = 0; n < WAIT.length; n++) {
    const stop = new AbortController(), clock = setTimeout(() => stop.abort(), WAIT[n]);
    try { const r = await fetch(asset(url), { signal: stop.signal, cache: n ? "reload" : "default" }); if (!r.ok) throw new Error(String(r.status)); const b = await r.blob(); if (!b.size) throw new Error("empty"); return b; }
    catch (e) { why = stop.signal.aborted ? "too slow" : e instanceof Error ? e.message : String(e); await new Promise((f) => setTimeout(f, 300 * (n + 1))); }
    finally { clearTimeout(clock); }
  }
  throw new Error(`${url.split("/").slice(-2).join("/")}: ${why}`);
}
export const shape = async (loader: GLTFLoader, url: string): Promise<GLTF> => loader.parseAsync(await bytes(url), "");
/** On a page that treats 3D files as downloads they travel as plain text beside it (tools/toss/page.mjs --folder sets __TOSS_TEXT). */
async function bytes(url: string): Promise<ArrayBuffer> {
  if (!(globalThis as { __TOSS_TEXT?: unknown }).__TOSS_TEXT) return new Response(await file(url)).arrayBuffer();
  const s = atob((await new Response(await file(`${url}.txt`)).text()).trim()), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer;
}
/** Wait for this, but not for ever. True if it came. */
export const atMost = (p: Promise<unknown> | undefined, ms: number): Promise<boolean> => (p ? Promise.race([p.then(() => true, () => false), new Promise<boolean>((f) => setTimeout(() => f(false), ms))]) : Promise.resolve(true));

// If the last visit never got as far as the title (the phone ran out of room and shut the page), this one opens lighter.
const KEY = "mind-the-window:opening";
const get = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } }, put = (n: number) => { try { if (n) localStorage.setItem(KEY, String(n)); else localStorage.removeItem(KEY); } catch { /* private window */ } };
/** Call as loading starts. True = open the light way. */
export function opening(): boolean { const n = get(); put(n + 1); return n >= 1; }
/** It is up: the next visit starts with the full picture again. */
export const opened = () => put(0);
