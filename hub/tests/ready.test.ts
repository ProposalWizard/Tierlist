/** The ready-made cards (worker/core/cards.ts) must never say anything else than a card made on the spot. Whatever changes, by whichever rule. */
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { allCards, cardsOff, facts, show, videoCards } from "../worker/core/cards";
import { migrate } from "../worker/core/areas";
import { pack, unpack } from "../worker/core/copies";
import type { Db, Row, Val } from "../worker/core/db";
import type { Ctx } from "../worker/core/kit";
import { MIGRATIONS } from "../worker/core/schema";
import { claude, harry, helper, mikey, world, type World } from "./world";

/** Two videos with everything on them that a card shows, and one with nothing. */
function full() {
  const w = world(), g = w.as(harry, "group.save", { name: "Main" }), yt = w.as(harry, "account.add", { groupId: g.id, platform: "youtube", name: "Channel" }), ig = w.as(harry, "account.add", { groupId: g.id, platform: "instagram", name: "Page" });
  const made = ["The slip", "Four kits"].map((title, i) => {
    const v = w.as(harry, "video.create", { title, kind: "short", planDate: `2026-12-${29 + i}`, planTime: "18:00", hook: "One boot", note: "Soon" }), first = w.upload(mikey, v.id), r = w.upload(helper, v.id);
    for (const to of ["poster", "sheet"] as const) { const f = w.as(harry, "file.start", { name: `${to}.png`, type: "image/png", bytes: 900, what: { to, versionId: r.id } }); w.hub("file.ready", { id: f.id, bytes: 900, width: 9, height: 16 }); }
    const c = w.as(harry, "file.start", { name: "cover.png", type: "image/png", bytes: 900, what: { to: "cover", videoId: v.id } }); w.hub("file.ready", { id: c.id, bytes: 900, width: 9, height: 16 });
    w.as(harry, "version.approve", { id: r.id }); const n = w.as(helper, "note.add", { videoId: v.id, versionId: r.id, text: "Too loud", atS: 3 }); w.as(harry, "note.add", { videoId: v.id, parentId: n.id, text: "On it" }); w.as(harry, "note.add", { videoId: v.id, text: "Nice" });
    w.as(harry, "doc.save", { videoId: v.id, kind: "script", body: "He slipped." }); w.as(harry, "doc.save", { videoId: v.id, kind: "page", title: "Facts", body: "Leg 41 cm" }); const s = w.as(harry, "swipe.save", { url: `https://www.tiktok.com/@someone/video/741234567890123456${i}`, title: "Ball view" }); w.as(harry, "video.example", { id: v.id, swipeId: s.id, on: true });
    w.as(harry, "words.save", { videoId: v.id, accounts: [{ accountId: ig.id, words: { caption: `Only here ${i}` } }] }); const p = w.as(harry, "post.prepare", { videoId: v.id, day: `2026-12-${29 + i}`, time: "18:00", accounts: [{ accountId: yt.id }] }); w.as(harry, "post.log", { accountId: ig.id, title: "By hand", videoId: v.id, link: `https://www.instagram.com/reel/ABCDEFGHIJ${i}/` }); w.db.run("UPDATE published SET views=?, thumb='x' WHERE videoId=?", 1000 + i, v.id); w.as(claude, "video.working", { id: v.id, text: "making the images", stay: true }); return { v, first, r, p, s };
  });
  w.as(harry, "video.create", { title: "An idea", kind: "static" }); w.as(harry, "doc.save", { title: "Rules", kind: "page", body: "Say one thing." }); return { w, made, yt, ig };
}
/** Every card the way the site gets it, and all that is kept of it, next to every card made on the spot. (What somebody said they are doing stays on a kept card, and is shown for a day.) */
const kept = (w: World) => w.in((c) => videoCards(c, c.db.all<{ id: string }>("SELECT id FROM videos ORDER BY id")));
const forADay = (c: Ctx) => (v: ReturnType<typeof facts>[number]) => ({ ...v, said: show(c, v).working });
const known = (w: World) => w.in((c) => [...allCards(c).all].sort((x, y) => (x.id < y.id ? -1 : 1)).map(forADay(c)));
const fresh = (w: World) => w.in((c) => { const l = facts(c, c.t.videos.where("1=1 ORDER BY id")); return { cards: l.map((v) => show(c, v)), known: l.map(forADay(c)) }; });
const same = (w: World, what: string) => expect({ cards: kept(w), known: known(w) }, what).toEqual(fresh(w));
/** Does something, looks, and takes it back. */
const tried = (db: Db, fn: () => void) => { const back = new Error("back"); try { db.tx(() => { fn(); throw back; }); } catch (e) { if (e !== back) throw e; } };
const tablesOf = (db: Db) => db.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('cards','cardsDue','meta') ORDER BY name").map((t) => t.name);

describe("the ready-made cards", () => {
  it("are right after any change to any column of any table, and after any row that goes or comes", () => {
    const { w } = full(); same(w, "to begin with"); const db = w.db; let changes = 0; const moved = new Set<string>(), before = JSON.stringify(known(w));
    for (const t of tablesOf(db)) {
      const cols = db.all<{ name: string; type: string; pk: number }>(`SELECT name,type,pk FROM pragma_table_info('${t}')`), key = cols.filter((c) => c.pk).map((c) => c.name), rows = db.all<Row>(`SELECT * FROM ${t} ORDER BY 1 DESC LIMIT 9`), at = key.map((k) => `${k}=?`).join(" AND ");
      for (const r of rows) {
        const id = key.map((k) => r[k]!);
        for (const c of cols) if (c.name !== "id") {
          // Empty, another plain value, what it was with something added, and what every other row has there: another video's id, another state.
          const was = r[c.name]!, tries: Val[] = [null, "", 0, 1, typeof was === "number" ? was + 1 : typeof was === "string" ? `${was}x` : "x", ...new Set(rows.map((x) => x[c.name]!))];
          for (const to of tries) if (to !== was) tried(db, () => { try { db.run(`UPDATE ${t} SET ${c.name}=? WHERE ${at}`, to, ...id); } catch { return; } let now: string; try { fresh(w); now = JSON.stringify(known(w)); } catch (e) { if (e instanceof SyntaxError) return; throw e; } changes++; if (now !== before) moved.add(`${t}.${c.name}`); same(w, `${t}.${c.name}: ${was} -> ${to}`); });
        }
        tried(db, () => { db.run(`DELETE FROM ${t} WHERE ${at}`, ...id); same(w, `${t}: a row gone`); const ks = Object.keys(r); db.run(`INSERT INTO ${t} (${ks.join(",")}) VALUES (${ks.map(() => "?").join(",")})`, ...ks.map((k) => r[k]!)); same(w, `${t}: a row that came`); });
      }
    }
    // It did change what the cards say, in every table they are made from.
    expect(changes).toBeGreaterThan(2000); for (const x of ["videos.title", "videos.coverId", "versions.seconds", "notes.doneAt", "docs.body", "videoSwipes.videoId", "videoWords.words", "videoWords.videoId", "posts.state", "posts.at", "published.views", "published.thumb", "published.goneAt", "files.state", "files.key", "events.data", "events.kind"]) expect([...moved]).toContain(x);
  }, 120_000);

  it("what somebody is doing on a video ends by itself, whatever is kept", () => {
    const { w, made, ig } = full(), id = made[0]!.v.id, now = () => kept(w).find((v) => v.id === id)!.working?.text ?? null, say = (text: string) => w.as(claude, "video.working", { id, text, stay: true });
    expect(now()).toBe("making the images"); w.clock.now += 86_399_000; expect(now()).toBe("making the images"); w.clock.now += 1000; expect(now()).toBe(null); same(w, "a day later"); say("cutting it"); expect(now()).toBe("cutting it"); w.as(harry, "note.add", { videoId: id, text: "Nice" }); expect(now()).toBe("cutting it");
    w.upload(mikey, id); expect(now()).toBe(null); say("one more fix"); expect(w.as(harry, "videos.doing", {}).map((v) => v.id)).toEqual([id]); w.as(harry, "post.prepare", { videoId: id, day: "2027-01-02", time: "18:00", repeatOk: true, accounts: [{ accountId: ig.id }] }); expect(now()).toBe(null); expect(w.as(harry, "videos.doing", {})).toEqual([]); same(w, "after a post of it was made");
  });
  it("a change that is taken back takes its card back too", () => {
    const { w, made } = full(), before = JSON.stringify(kept(w)), id = made[0]!.v.id;
    expect(() => w.in((c) => { c.db.run("UPDATE videos SET title='Nobody sees this' WHERE id=?", id); expect(videoCards(c, [{ id }])[0]!.title).toBe("Nobody sees this"); throw new Error("no"); })).toThrow("no");
    expect(JSON.stringify(kept(w))).toBe(before); same(w, "after a change that was taken back");
  });
  it("aren't in the nightly copy, and are right as soon as one is back", () => {
    const { w, made } = full(); kept(w); const gz = pack(w.db); expect(gunzipSync(gz).toString("utf8")).not.toMatch(/"table":"cards/);
    w.as(harry, "video.update", { id: made[0]!.v.id, title: "Another name" }); w.as(harry, "video.create", { title: "Made since", kind: "short" }); kept(w); unpack(w.db, gz); same(w, "over the same profile"); expect(kept(w).map((v) => v.title).sort()).toEqual(["An idea", "Four kits", "The slip"]);
    const to = world(); to.as(harry, "video.create", { title: "Another profile's", kind: "short" }); kept(to); unpack(to.db, gz); same(to, "in another profile"); expect(kept(to)).toHaveLength(3); migrate(to.db); same(to, "after it started again"); to.as(harry, "video.update", { id: made[1]!.v.id, title: "Five kits" }); same(to, "a change after that");
  });
  it("a profile from before the cards and full of content gets them by itself, also when a card shows something new", () => {
    // The step that came with the cards runs last here, wherever it stands in the list.
    const was = [...MIGRATIONS], step = MIGRATIONS.splice(MIGRATIONS.findIndex((s) => s.includes("DROP INDEX videos_look")), 1), f = full(), { w, made } = f, has = (name: string) => w.db.all("SELECT 1 FROM sqlite_master WHERE name=?", name).length;
    cardsOff(w.db); expect([has("cards"), has("videos_look"), has("notes_open")]).toEqual([0, 1, 0]); MIGRATIONS.push(...step); try { migrate(w.db); } finally { MIGRATIONS.splice(0, MIGRATIONS.length, ...was); } expect([has("cards"), has("videos_look"), has("notes_open")]).toEqual([1, 0, 1]); same(w, "after the step");
    w.as(helper, "note.add", { videoId: made[0]!.v.id, text: "One more" }); same(w, "a change after that"); const wrote: string[] = [], run = w.db.run; w.db.run = (q, ...a) => { wrote.push(q); run(q, ...a); }; migrate(w.db); w.db.run = run; expect(wrote.filter((q) => !/IF NOT EXISTS/.test(q))).toEqual([]);
    // The hub puts something else on a card than before: the ones from before don't count any more.
    w.db.run("UPDATE cards SET data='{}'"); w.db.run("UPDATE meta SET value='what a card said before' WHERE key='cards'"); migrate(w.db); same(w, "after a card says something new");
    MIGRATIONS.push("ALTER TABLE videos ADD COLUMN later TEXT"); try { migrate(w.db); expect(kept(w).every((v) => "later" in v)).toBe(true); same(w, "after a new column"); } finally { MIGRATIONS.pop(); }
  });
  it("are right on a day when nothing more may be written, and are kept again after it", () => {
    const { w, made } = full(), run = w.db.run; kept(w); w.db.run("UPDATE videos SET title='The slip, part 2' WHERE id=?", made[0]!.v.id);
    w.db.run = (q, ...a) => { if (/ cards(Due)? /.test(q)) throw new Error("Exceeded allowed rows written in Durable Objects free tier."); run(q, ...a); }; same(w, "nothing may be written"); expect(kept(w).map((v) => v.title)).toContain("The slip, part 2"); w.db.run = run; expect(w.db.all("SELECT * FROM cardsDue")).toHaveLength(1); same(w, "the day after"); expect(w.db.all("SELECT * FROM cardsDue")).toHaveLength(0);
  });
  it("after a change only that one card is made again: with all of them, one Plan left open cost twice what is free in a day", () => {
    const { w, made } = full(); w.db.tx(() => { for (let i = 0; i < 90; i++) w.as(harry, "video.create", { title: `Short ${i}`, kind: "short" }); }); w.as(harry, "videos.list", {});
    const all = w.db.all; let rows = 0, asked: string[] = []; w.db.all = (q, ...a) => { const r = all(q, ...a); rows += r.length; asked.push(q); return r as never; }; const cost = (fn: () => unknown) => { rows = 0; asked = []; fn(); return rows; };
    expect(cost(() => w.as(harry, "videos.list", {}))).toBeLessThan(30); expect(asked.filter((q) => /FROM (videos|versions|notes|docs|posts|published|files)\b/.test(q))).toEqual([]);
    w.as(helper, "note.add", { videoId: made[0]!.v.id, text: "One more" }); expect(cost(() => expect(w.as(harry, "videos.list", {}).find((v) => v.id === made[0]!.v.id)!.openNotes).toBe(3))).toBeLessThan(50); expect(cost(() => w.as(harry, "videos.list", {}))).toBeLessThan(30);
    // A script that saves itself while somebody writes doesn't make any: only an empty one that gets its first words, or loses its last, says something new.
    const d = w.as(harry, "video.get", { id: made[0]!.v.id }).docs.find((x) => x.kind === "script")!; w.as(harry, "doc.save", { id: d.id, body: "He slipped twice." }); expect(all("SELECT * FROM cardsDue")).toEqual([]); w.as(harry, "doc.save", { id: d.id, body: "" }); expect(all("SELECT * FROM cardsDue")).toHaveLength(1); same(w, "an empty script");
    // Asking for one card leaves the others that changed on the list.
    w.db.run("UPDATE videos SET title=title || ' again'"); expect(w.in((c) => videoCards(c, [made[0]!.v]))[0]!.title).toMatch(/ again$/); expect(all("SELECT * FROM cardsDue")).toHaveLength(92); same(w, "all of them changed, one was asked for");
  });
});
