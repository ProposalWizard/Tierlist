/* OURS, not an entry. 5.5 seconds that show what both AIs got: the players, the stadium, the boot, the weather, the moves. 1.1 seconds each, and the bottom third stays free for words.
 * Rendered with the same starter by:  node edit/take-in.mjs kit 540 */
(() => {
const F = 1 / 30, kits = [["#e8e8ee", "#20242e"], ["#f2b632", "#20242e"], ["#2f8f5b", "#f4f4ee"], ["#d8503f", "#f4f4ee"], ["#5b4bd6", "#f4f4ee"], ["#20242e", "#e8e8ee"]], heads = ["h1", "h3", "h5", "h6", "h4", "h8"], builds = ["slim", "strong", "tall", "strong", "slim", "tall"], skins = ["#8d5524", "#e0ac69", "#c68642", "#5c3a21", "#f1c9a5", "#a9714b"];
const cast = Object.fromEntries(kits.map(([a, b], i) => ["p" + i, { head: heads[i], build: builds[i], skin: skins[i], number: [9, 4, 10, 7, 11, 2][i], kit: { shirt: a, trim: b, shorts: b, socks: a } }])), moods = ["grin", "determined", "smile", "proud", "neutral", "tense"];
const row = Object.fromEntries(Object.keys(cast).map((id, i) => [id, { at: [2.75 - i * 1.1, 30], turn: 180, clips: [[0, "idle_relaxed", { from: i * 0.37 }]], look: "camera", mood: moods[i] }]));
const sky = ["dawn", "day", "golden", "night", "rain"].map((look, i) => ({ seconds: (i < 3 ? 7 : 6) * F, begin: i * 0.23, look, players: { p3: { at: [0, 30], turn: 180, clips: [[0, "idle_relaxed"]], look: "camera", mood: "determined" } }, camera: { from: [0.55, 0.95, 26.1], look: [0, 0.98, 30], lens: 30 } }));
// one move, caught as the ball meets him: the ball comes from `from` and goes to `to`
const move = (clip, t, n, who, turn, camera, from, to) => { const m = { meet: [who, clip] }, hit = KIB_HIT[clip]; return { seconds: n * F, begin: t, look: "day", players: { [who]: { at: [0, 30], turn, clips: [[0, clip]], mood: "effort" } }, ...(from ? { ball: [[hit - 0.4, from], [hit, m, "straight"], [hit + 0.35, to]] } : {}), camera }; };
const KIB_HIT = { bicycle_kick: 0.56, header_stand: 0.7, dive_left_high: 0.48, volley: 0.54 };      // when each one meets the ball, from the table in README.md
window.FILM = {
  title: "The kit", file: "kit-shots", look: "night", boards: { colour: "#14161c", ink: "#f4f4ee", words: ["SAME KIT"] }, cast,
  shots: [
    { seconds: 1.1, look: "day", players: row, camera: { from: [-1.5, 1.35, 25.4], to: [1.5, 1.35, 25.4], look: [-0.5, 0.75, 30], lookTo: [0.5, 0.75, 30], lens: 30, ease: "linear" } },
    { seconds: 1.1, look: "night", camera: { from: [-10, 2.2, 10], to: [-4, 9, 4], look: [4, 4, 70], lookTo: [2, 5, 70], lens: 20, ease: "linear" } },
    { seconds: 1.1, look: "day", boots: [{ at: [0, 0, 40], turn: 60, spin: 75, upper: "#ff4b2b", sole: "#14161c", studs: "#eef0f4", laces: "#ffffff" }], camera: { from: [0.02, 0.17, 39.35], to: [0.02, 0.15, 39.45], look: [0, 0.03, 40], lens: 45, ease: "linear" } },
    ...sky,
    move("bicycle_kick", 0.47, 7, "p1", 180, { from: [3.6, 0.6, 29.2], look: [0, 1.0, 30], lens: 28 }, [0.6, 3.2, 26], [0.2, 4.2, 33.5]),
    move("header_stand", 0.6, 7, "p2", 180, { from: [2.9, 0.8, 27.0], look: [0, 1.25, 29.8], lens: 28 }, [0.4, 3.4, 25], [-0.6, 1.2, 25]),
    move("celebrate_backflip", 0.62, 7, "p4", 90, { from: [0.6, 0.7, 25.4], look: [0, 0.95, 30], lens: 28 }),
    move("dive_left_high", 0.38, 6, "p5", 180, { from: [-0.5, 0.7, 25.2], look: [-0.7, 0.9, 30], lens: 28 }, [0.2, 1.0, 22], [-2.4, 1.6, 30.6]),
    move("volley", 0.44, 6, "p0", 180, { from: [2.9, 0.6, 27.2], look: [0, 0.85, 29.6], lens: 28 }, [0.7, 2.6, 27], [-1.4, 1.6, 20]),
  ],
  sounds: [[0, "music-tape-96", { for: 5.5, gain: 0.4 }]],
};
})();
