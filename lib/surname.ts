/**
 * lib/surname.ts: THE one place a surname is cut from a full name.
 *
 * "Virgil van Dijk" and "V. van Dijk" are both "van Dijk"; "Kevin De Bruyne" is
 * "De Bruyne". Taking the last word gave "Dijk" on the farewell's team list, "Bruyne"
 * on a scoreboard, and nobody calls them that. Every screen, scorer log and caption
 * cuts names here (lib/star/realSquad.ts shortNameOf, lib/star/media/grammar.ts
 * surname, lib/draft/shortName.ts and lib/star/realGoals.ts are all this).
 *
 * No imports, so anything may use it. The spelling is kept as the data has it.
 */
const PARTICLES = new Set([
  "de", "da", "das", "do", "dos", "di", "du", "del", "della", "dal", "der", "den", "des",
  "van", "von", "zu", "le", "la", "lo", "ten", "ter", "te", "'t", "el", "al", "bin", "ben", "ould",
  "st", "st.", "mac", "mc",
]);

/** The words that also are ordinary first names, so they never START a surname: "Ben White" is "White". */
const FIRST_NAMES_TOO = new Set(["ben", "mac", "al", "van", "st", "bin"]);

export function surnameOf(full: string): string {
  const words = String(full ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return words[0] ?? "";
  // "V. van Dijk", "A. Mac Allister", "W. Ben Yedder": an initial, so all the rest is the name.
  const first = words[0].replace(/\.$/, "");
  if (first.length === 1 && first !== first.toLowerCase()) return words.slice(1).join(" ");
  let i = words.length - 1;
  while (i > 0 && PARTICLES.has(words[i - 1].toLowerCase())) i--;
  // The whole name was taken: "De Gea" is a surname on its own, "Ben White" is not.
  if (i === 0 && FIRST_NAMES_TOO.has(words[0].toLowerCase()) && !/^(mac allister|ben yedder)$/i.test(words.join(" "))) i = 1;
  return words.slice(i).join(" ");
}
