/** The browser is asked to protect the careers once per device, after a match, and a "no" or an old browser changes nothing (card D1). */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); },
};
const { askToKeepSaves } = await import("../../lib/star/keepStorage");
let asked = 0;
const nav = (storage: unknown) => Object.defineProperty(globalThis, "navigator", { value: { storage }, configurable: true });

nav(undefined); check(await askToKeepSaves() === "cannot" && store.size === 0, "an old browser: nothing happens");
nav({ persisted: async () => false, persist: async () => { asked++; return false; } });
check(await askToKeepSaves() === "no", "the browser says no: carry on");
check(await askToKeepSaves() === "asked-before" && asked === 1, "never asked twice");
store.clear(); nav({ persisted: async () => false, persist: async () => { asked++; return true; } });
check(await askToKeepSaves() === "kept", "the browser says yes");
store.clear(); asked = 0; nav({ persisted: async () => true, persist: async () => { asked++; return true; } });
check(await askToKeepSaves() === "already" && asked === 0, "already protected: no box");
store.clear(); nav({ persisted: async () => { throw new Error("x"); }, persist: async () => true });
check(await askToKeepSaves() === "cannot", "a browser that throws never breaks the match");
if (problems.length) { console.error("FAIL"); for (const x of problems) console.error("  ✗ " + x); process.exit(1); }
console.log("PASS — asked once, after a match, and any answer is fine");
