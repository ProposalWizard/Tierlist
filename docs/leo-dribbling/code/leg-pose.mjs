// Bending a leg or arm so the foot or hand lands exactly where the game put it.
// Leo's game has no run or kick animation files: this runs for both legs and both arms every frame.
// Rebuilt from his `Joint` function (standard two-bone maths). Read, not tested against the real game.
// root = hip, target = foot, pole = the way the knee should point, L1/L2 = bone lengths in cm.
export function Joint(root, target, pole, L1, L2) {
  const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k) => a.map((v, i) => v + b[i] * k);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => { const m = Math.hypot(...a) || 1; return a.map((v) => v / m); };
  let d = Math.hypot(...sub(target, root)); const dir = norm(sub(target, root));
  const reach = L1 + L2 - 0.3; if (d > reach) { d = reach; target = add(root, dir, reach); } // never lock the knee straight
  const side = norm(add(pole, dir, -dot(pole, dir)));
  const along = (L1 * L1 - L2 * L2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, L1 * L1 - along * along));
  return { knee: add(add(root, dir, along), side, out), foot: target };
}
