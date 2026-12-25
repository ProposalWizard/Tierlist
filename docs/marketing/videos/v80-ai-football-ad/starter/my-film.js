/* THE FILM. This is the example that comes with the starter: 8 seconds, four plain shots, to show how the parts are written. Replace all of it. README.md explains every part. */
window.FILM = {
  title: "Starter test", file: "starter-test",
  look: "rain",
  boards: { colour: "#14161c", ink: "#f4f4ee", words: ["TEST FILM"] },
  cast: {
    nine: { head: "h6", build: "strong", skin: "#8d5524", hair: "#15100c", number: 9, kit: { shirt: "#d8f04a", trim: "#14161c", shorts: "#14161c", socks: "#d8f04a" }, boots: { upper: "#ff5a36", sole: "#14161c", studs: "#e8eaee", laces: "#f4f4f4" } },
    four: { head: "h2", build: "tall", skin: "#e0ac69", hair: "#3a2416", number: 4, kit: { shirt: "#e9ecf2", trim: "#2b3a67", shorts: "#2b3a67", socks: "#e9ecf2" } },
  },
  shots: [
    // two men running, on the training pitch at dawn
    { seconds: 2.2, place: "training", look: "dawn",
      players: { nine: { path: [[0, -6, 38], [2.2, -4.6, 26]], clips: [[0, "dribble_run"]], mood: "determined", breath: 1.2 }, four: { path: [[0, -3.6, 40.6], [2.2, -2.3, 28.6]], clips: [[0, "sprint"]] } },
      ball: [[0, "nine"]], camera: { follow: "nine", from: [2.6, 0.7, -5.5], to: [1.6, 0.9, -4.2], look: [0, 1.05, 0], lens: 35, shake: 0.6 } },
    // a close-up in slow motion. The camera stays where his boots were, and the kick goes through the picture
    { seconds: 1.8, speed: 0.4, begin: 0.06,
      players: { nine: { at: [-2, 17], turn: 180, clips: [[0, "shot_r"]], mood: "effort" } },
      ball: [[0, { meet: ["nine", "shot_r"] }], [0.42, { meet: ["nine", "shot_r"] }, "straight"], [0.95, { net: [1.9, 1.5] }]], spray: [[0.42, "ball", { to: 170 }]],
      camera: { close: "boots", hold: 0, angle: 62, away: 2.3, height: 0.2, aim: [0, 0.12, -0.45], lens: 30 } },
    // the same ball hits the net
    { seconds: 1.5, speed: 0.5, begin: 0.7,
      ball: [[0, [-2, 0.11, 16]], [0.42, [-2, 0.11, 16], "straight"], [0.95, { net: [1.9, 1.5] }], [1.9, [1.7, 0.11, -1.4], "fly"]], camera: { from: [3.3, 1.5, 0.6], look: [1.8, 1.4, -1.6], lens: 30 } },
    { seconds: 2.5, look: "night",
      players: { nine: { path: [[0, -2, 15], [2, -7, 9], [3.5, -7, 9]], clips: [[0, "celebrate_airplane"]], look: "camera", mood: "joy" }, four: { at: [1.6, 13], turn: 200, clips: [[0, "frustrated"]] } },
      camera: { from: [-9.5, 1.1, 4], to: [-9, 1.4, 5], look: "nine", lens: 35 },
      overlay: (g, t, w, h) => { g.globalAlpha = Math.min(1, Math.max(0, t - 1) * 3); g.fillStyle = "#d8f04a"; g.font = `900 ${h * 0.12}px Arial`; g.textAlign = "center"; g.fillText("IT WORKS", w / 2, h * 0.86); } },
  ],
  sounds: [[0, "music-drift-150", { for: 8, gain: 0.45, fadeOut: 0.8 }], [2.2, "sound-rain-loop", { for: 3.3, gain: 0.5 }], [3.1, "sound-kick-hard"], [4.5, "sound-net"], [4.55, "sound-crowd-roar", { gain: 0.8 }]],
};
