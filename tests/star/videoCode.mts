// The Knowitball video code (lib/publish/code.ts, lists in lib/publish/codeLists.ts).
//   npx tsx tests/star/videoCode.mts
import assert from "node:assert/strict";
import { checkCode, cleanSubject, codeKey, dateStamp, describeCode, fileCode, formatCode, nextNumber, parseCode, type VideoCode } from "../../lib/publish/code.ts";
import { CODE_LISTS } from "../../lib/publish/codeLists.ts";

let n = 0; const ok = (name: string, f: () => void) => { f(); n++; console.log("ok", name); };
const salah: VideoCode = { group: "KIB", n: 1, date: "261210", f: "SH", a: "CAS", t: "TW", h: "NUM", s: "SALAH", v: "AI" };

ok("formatCode and fileCode", () => {
  assert.equal(formatCode(salah), "KIB-001 | 261210 | f:SH | a:CAS | t:TW | h:NUM | s:SALAH | v:AI");
  assert.equal(fileCode(salah), "KIB-001_261210_f-SH_a-CAS_t-TW_h-NUM_s-SALAH_v-AI");
  assert.equal(formatCode({ ...salah, n: 1234, s: undefined, v: undefined, x: "b" }), "KIB-1234 | 261210 | f:SH | a:CAS | t:TW | h:NUM | x:B");
  assert.equal(codeKey(salah), "KIB-001");
});
ok("parseCode reads both forms back exactly", () => {
  for (const text of [formatCode(salah), fileCode(salah), `${fileCode(salah)}.mp4`]) {
    const c = parseCode(text)!; assert.deepEqual({ ...c }, { ...salah }, text);
  }
});
ok("parseCode is forgiving: case, order, separators, junk around it", () => {
  const c = parseCode("kib-007 261210 h-qst t:ex a:nerd f:lf FINAL v2")!;
  assert.equal(c.group, "KIB"); assert.equal(c.n, 7); assert.equal(c.f, "LF"); assert.equal(c.a, "NERD"); assert.equal(c.t, "EX"); assert.equal(c.h, "QST");
  assert.deepEqual(checkCode(c), []);
  const inCaption = parseCode("Who is Salah's twin? 👀\n\nKIB-001 | 261210 | f:SH | a:CAS | t:TW | h:NUM");
  assert.equal(inCaption?.n, 1); assert.equal(inCaption?.h, "NUM");
});
ok("a free note after // is never read", () => {
  const c = parseCode("KIB-002 | 261210 | f:SH | a:CAS | t:TW | h:NUM // h:QST try this next")!;
  assert.equal(c.h, "NUM");
});
ok("no number, no code", () => { assert.equal(parseCode("salah twin final.mp4"), null); assert.deepEqual(checkCode(null), ["No code: it needs a number like KIB-001."]); });
ok("checkCode names every problem in plain words", () => {
  assert.deepEqual(checkCode(salah), []);
  const bad = checkCode({ group: "KIB", n: 3, date: "261340", f: "SH", a: "XYZ", t: "TW" });
  assert.ok(bad.some((b) => /date/.test(b))); assert.ok(bad.some((b) => /Audience "XYZ"/.test(b))); assert.ok(bad.some((b) => /Hook .* missing/.test(b)));
  assert.ok(checkCode({ ...salah, x: "BB" }).some((b) => /one letter/.test(b)));
  assert.ok(checkCode({ ...salah, s: "Mo Salah" }).some((b) => /Subject/.test(b)));
});
ok("nextNumber counts per group and ignores rubbish", () => {
  assert.equal(nextNumber([], "KIB"), 1);
  assert.equal(nextNumber(["KIB-001 | 261210", "KIB-012_261211_f-SH", "MKF-099", "nonsense", "kib-005"], "KIB"), 13);
});
ok("dateStamp is UK time", () => {
  assert.equal(dateStamp(new Date("2026-12-10T12:00:00Z")), "261210");
  assert.equal(dateStamp(new Date("2026-07-01T23:30:00Z")), "260702"); // 00:30 in London (summer time)
});
ok("cleanSubject and describeCode", () => {
  assert.equal(cleanSubject("Mo Salah!"), "MOSALAH");
  assert.equal(describeCode(salah), "KIB-001: Short, for casual fans, Statistical twin, opens on a number, about SALAH, ai voice");
});
ok("the lists: short forms are unique, 2-5 capitals or digits", () => {
  for (const [tag, list] of Object.entries(CODE_LISTS)) {
    const shorts = list.map((x) => x.short);
    assert.equal(new Set(shorts).size, shorts.length, `${tag} has a repeat`);
    for (const s of shorts) assert.match(s, /^[A-Z0-9]{2,5}$/, `${tag}:${s}`);
  }
});
console.log(`\n${n} checks passed`);
