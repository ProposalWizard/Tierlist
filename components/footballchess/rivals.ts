/** What the eight regulars are painted in, and how big each sits. The shapes are in public/footballchess/rivals.glb (tools/footballchess/rivals.py). */
export const WHO = ["ned", "doreen", "postman", "clive", "abara", "twins", "professor", "walter"] as const;
export const PAINT: Record<(typeof WHO)[number], { size: number; c: Record<string, string> }> = {
  ned: { size: 0.98, c: { skin: "#e9b48e", cloth: "#e8a524", hat: "#2c6fb8", hair: "#a3541f", ink: "#2a1710" } },
  doreen: { size: 1, c: { skin: "#eebf9f", cloth: "#a3567f", hair: "#c9c3d8", cup: "#f5efe0", ink: "#3a2026", pearl: "#fffaf0" } },
  postman: { size: 1, c: { skin: "#c98a5f", cloth: "#2b4fa0", hat: "#1f3a7c", gold: "#dca63c", hair: "#4a2815", ink: "#17141c", strap: "#8a5426" } },
  clive: { size: 1.02, c: { skin: "#e2a17c", cloth: "#e6e0cf", hair: "#b0551e", ink: "#24140c", gold: "#dca63c" } },
  abara: { size: 1, c: { skin: "#6b3d26", cloth: "#157a66", hat: "#e8811f", gold: "#e9b949", ink: "#170c08" } },
  twins: { size: 1, c: { skin: "#f0c6a4", cloth: "#4a8f3c", hair: "#26180f", hat: "#f0c02e", ink: "#26140e" } },
  professor: { size: 1, c: { skin: "#e5b593", cloth: "#4a2d72", hat: "#251a3a", gold: "#e0ac3c", hair: "#f1eee6", ink: "#1d1420" } },
  walter: { size: 1.02, c: { skin: "#dfa27f", cloth: "#5b4632", hat: "#74684c", hair: "#efe9dc", ink: "#20150e", scarf: "#b3261e" } },
};
