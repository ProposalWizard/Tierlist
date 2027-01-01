// Leo's football game: movement, dribbling and shooting, rebuilt as plain JavaScript.
//
// Leo's folder holds the finished game, not his source files, so this is NOT his original text.
// It was worked out from the compiled game, keeps his own names (Body, Follow, Gesture, Flick...),
// and was checked tick by tick against the real game (see README.md, "How sure are we").
//
// Units: metres, seconds, radians. x = right, y = up, z = distance out from the goal line.
// Forward is (sin yaw, -cos yaw), so yaw 0 looks straight at the goal.
// Left out: opponents, keeper, team matches, tiredness, and the "Full Manual" dribbling setting.

export const DT = 1 / 120;            // the game always runs 120 steps a second
const R = 0.11, RI = 1 / 0.11;        // ball radius
const PI2 = Math.PI * 2;
const { sin, cos, tan, atan2, exp, pow, abs, min, max, sqrt, hypot } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const sgn = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);
const wrap = (a) => atan2(sin(a), cos(a)); // shortest way round

export const defaults = {
  drib: 0,      // 0 Two Feet, 1 One Stick
  shoot: 0,     // 0 Aim and Bend, 1 Swing, 2 Contact Point
  aim: 0,       // 0 Goal Frame, 1 Free Aim, 2 Run and Aim, 3 Classic
  curve: 1,     // allow for the bend: 0 None, 1 Half, 2 All of it
  spinEnd: true, assist: false, err: false, face: false, watch: true,
  turn: 2,      // body swings round after a touch: 0 off, 1 half, 2 full
  help: 2,      // help getting to the ball
  tight: 1,     // 0 Glued, 1 Close, 2 Loose
  bend: 1, foot: 1, sens: 1, invert: false,
};
const CURVE = [0, 0.55, 1];

export const blankInput = () => ({
  L: [0, 0], R: [0, 0], L2: 0, R2: 0, L1: false, R1: false,
  eL1: false,                                  // L1 was pressed on this step
  mx: 0, my: 0, kb: false,                     // mouse look, and "using keyboard"
  hasAim: false, hasCurl: false, aim: [0, 0], curl: [0, 0],
});

// Raw stick -> game stick: round dead zone of 0.12, then stretched back out to 1.
export function deadZone(x, y) {
  const m = hypot(x, y);
  if (m < 0.12) return [0, 0];
  const k = min(1, (m - 0.12) * 1.1904761904761905) / m;
  return [x * k, y * k];
}

// ---------------------------------------------------------------- ball physics

export const newBall = (o = {}) => ({ x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, inGoal: false, ...o });

// Flight: gravity, air drag and the curl from spin.
export function Air(b, dt, bend) {
  const v = hypot(b.vx, b.vy, b.vz), w = hypot(b.wx, b.wy, b.wz);
  let ax = 0, ay = -9.81, az = 0;
  if (v > 0.05) {
    const S = (w * R) / v;
    const cd = 0.2 + 0.27 / (1 + exp((v - 11) / 1.3)) + 0.25 * min(0.6, S);
    const K = 0.05348378842000949;             // half * air 1.21 * ball area / 0.43 kg
    ax = -K * cd * v * b.vx; ay -= K * cd * v * b.vy; az = -K * cd * v * b.vz;
    if (w > 0.1) {
      const cl = 0.25 * K * (1 - exp(-S / 0.12));
      const cx = b.wy * b.vz - b.wz * b.vy, cy = b.wz * b.vx - b.wx * b.vz, cz = b.wx * b.vy - b.wy * b.vx;
      const c = hypot(cx, cy, cz);
      if (c > 1e-6) { const f = (cl * v * v * bend) / c; ax += f * cx; ay += f * cy; az += f * cz; }
    }
  }
  b.vx += ax * dt; b.vy += ay * dt; b.vz += az * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  const d = exp(-0.35 * dt); b.wx *= d; b.wy *= d; b.wz *= d;
}

// Friction where the ball touches something: turns sliding into rolling.
function Rub(b, nx, ny, nz, maxJ) {
  const rx = -R * nx, ry = -R * ny, rz = -R * nz;
  let sx = b.vx + b.wy * rz - b.wz * ry, sy = b.vy + b.wz * rx - b.wx * rz, sz = b.vz + b.wx * ry - b.wy * rx;
  const d = sx * nx + sy * ny + sz * nz; sx -= d * nx; sy -= d * ny; sz -= d * nz;
  const s = hypot(sx, sy, sz); if (s < 1e-5) return;
  const j = min(maxJ, 0.4 * s) / s, dx = -j * sx, dy = -j * sy, dz = -j * sz, I = 123.96694214876034;
  b.vx += dx; b.vy += dy; b.vz += dz;
  b.wx += (ry * dz - rz * dy) * I; b.wy += (rz * dx - rx * dz) * I; b.wz += (rx * dy - ry * dx) * I;
}

// Ball against a round bar (posts and crossbar). e = bounce, mu = grip.
function HitCapsule(b, ax, ay, az, bx, by, bz, r, e, mu) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz;
  const u = L ? clamp(((b.x - ax) * dx + (b.y - ay) * dy + (b.z - az) * dz) / L, 0, 1) : 0;
  let nx = b.x - ax - u * dx, ny = b.y - ay - u * dy, nz = b.z - az - u * dz;
  const d = hypot(nx, ny, nz); if (d >= r + R || d < 1e-6) return 0;
  nx /= d; ny /= d; nz /= d; const p = r + R - d; b.x += nx * p; b.y += ny * p; b.z += nz * p;
  const vn = b.vx * nx + b.vy * ny + b.vz * nz; if (vn >= 0) return 0.001;
  const j = -(1 + e) * vn; b.vx += j * nx; b.vy += j * ny; b.vz += j * nz;
  Rub(b, nx, ny, nz, mu * j); return -vn;
}

// One ball step. The game calls this twice per tick, with half the time each.
export function Step(b, dt, bend) {
  const z0 = b.z; Air(b, dt, bend);
  if (b.y < R) {
    const vy = b.vy; b.y = R;
    if (vy < -0.55) { b.vy = -0.58 * vy; Rub(b, 0, 1, 0, -0.711 * vy); }       // bounce
    else {
      b.vy = 0; Rub(b, 0, 1, 0, 0.45 * 9.81 * dt);                              // slide -> roll
      const v = hypot(b.vx, b.vz);
      if (v > 0) { const k = max(0, 1 - ((0.75 + 0.012 * v * v) * dt) / v); b.vx *= k; b.vz *= k; b.wx *= k; b.wz *= k; }
    }
    if (!(vy < -0.55)) b.wy *= 1 - 2 * dt;
  }
  for (const s of [-1, 1]) HitCapsule(b, s * 3.72, 0, 0, s * 3.72, 2.5, 0, 0.06, 0.72, 0.25);
  HitCapsule(b, -3.72, 2.5, 0, 3.72, 2.5, 0, 0.06, 0.72, 0.25);
  if (z0 > 0 && b.z <= 0 && abs(b.x) < 3.72 && b.y < 2.5) b.inGoal = true;
  if (b.z > 0.05) b.inGoal = false;
  if (b.inGoal) {                                                              // the net is a soft spring
    const push = (ax, s, pen) => {
      const k = ['vx', 'vy', 'vz'], v = b[k[ax]] * s;
      b[k[ax]] -= (v > 0 ? 13 * v + 170 * pen : 5 * v + 26 * pen) * s * dt;
      k.forEach((n, i) => { if (i !== ax) b[n] *= 1 - 5 * dt; });
      b.wx *= 1 - 5 * dt; b.wy *= 1 - 5 * dt; b.wz *= 1 - 5 * dt;
    };
    if (b.z < -1.89) push(2, -1, -1.89 - b.z);
    if (abs(b.x) > 3.61) push(0, sgn(b.x), abs(b.x) - 3.61);
    if (b.y > 2.39) push(1, 1, b.y - 2.39);
  } else if (b.z < 0 && b.z > -2.11 && abs(b.x) < 3.83 && b.y < 2.61) {        // hitting the net from outside
    const pen = [3.83 - abs(b.x), 2.61 - b.y, b.z + 2.11], dir = [sgn(b.x), 1, -1];
    let a = pen[0] > pen[1] ? 1 : 0; if (pen[2] < pen[a]) a = 2;
    if (pen[a] < 0.6) {
      const P = ['x', 'y', 'z'][a], V = 'v' + P; b[P] += pen[a] * dir[a];
      if (b[V] * dir[a] < 0) { b[V] *= -0.15; }
      b.vx *= 0.6; b.vz *= 0.6;
    }
  }
}

// Where the ball will be when it reaches distance z.
export function Predict(b, z, maxT, scale, bend) {
  const q = { ...b, wx: b.wx * scale, wy: b.wy * scale, wz: b.wz * scale };
  for (let t = 0; t < maxT;) {
    Air(q, DT, bend); t += DT;
    if (q.y < R) { q.y = R; q.vy = abs(q.vy) * 0.55; }
    if (q.z <= z) return { ok: true, x: q.x, y: q.y, t, v: hypot(q.vx, q.vy, q.vz) };
  }
  return { ok: false, x: 0, y: 0, t: 0, v: 0 };
}

export function Launch(b, speed, yaw, el, side, back) {
  b.vx = sin(yaw) * cos(el) * speed; b.vy = sin(el) * speed; b.vz = -cos(yaw) * cos(el) * speed;
  b.wx = cos(yaw) * back * PI2; b.wy = side * PI2; b.wz = sin(yaw) * back * PI2; b.inGoal = false;
}

// Find the kick height (and, with assist, the direction) by test-flying the shot 14 times.
function SolveHeight(b, speed, yaw, side, h, z, assist, assistX, back, bend) {
  let el = 0.12;
  for (let n = 0; n < 14; n++) {
    const q = { ...b }; Launch(q, speed, yaw, el, side, back);
    const p = Predict(q, z, 2.2, 1, bend);
    if (!p.ok) { el += 0.05; continue; }
    const k = 0.8 / max(4, b.z - z);
    el += clamp((h - p.y) * k, -0.12, 0.12);
    if (assist) yaw += (assistX - p.x) * k;
    el = clamp(el, -0.05, 0.8);
  }
  return { el, yaw };
}

// ---------------------------------------------------------------- the player

const PH = { Idle: 0, Push: 1, Held: 2, Plant: 3, Roll: 4 };
const SEQ = ['Ronaldo chop', 'La croqueta', 'Elastico', 'Rainbow flick'];
const DIRS = ['forward', 'drag back', 'forward right', 'back right', 'right', 'forward left', 'back left', 'left'];

export class Game {
  constructor(settings = {}) {
    this.set = { ...defaults, ...settings };
    this.t = 0; this.phase = 0; this.own = true; this.freeT = 0; this.rb = -9; this.tk = 0; this.bf = -1;
    this.sprint = false; this.last = ''; this.strikeT = -1; this.events = [];
    this.ball = newBall({ x: -4.5, z: 25.6 });
    this.pl = { x: -4.6, z: 26.2, vx: 0, vz: 0, yaw: 0.18, pitch: -0.36, phase: 0, oa: 0.18, acL: 0 };
    this.feet = [-1, 1].map((s) => ({ x: this.pl.x + s * 0.12, y: 0.04, z: this.pl.z, yaw: 0, job: { on: false, t: 0, T: 0.17, dx: 0, dz: 0 } }));
    this.g = [0, 1].map(() => ({ ph: 0, a: 0, a0: 0, last: 0, sweep: 0, t: 0, t0: 0, rise: 0, up: false, done: false }));
    this.ch = { on: false, t: 0 };                                             // running after your own touch
    this.tc = { on: false, i: 0, back: false, t: 0, T: 0, dx: 0, dz: 0, v: 0 }; // foot is pushing the ball now
    this.seq = { on: false, n: 0, i: 0, dir: 0, t: 0, f: [0, 0], r: [0, 0], sp: 0, d0: 0 }; // skill move
    this.lf = { on: false, i: 0, x: 0, y: 0, t: 0 };                           // last flick, for combos
    this.tn = { on: false, yaw: 0, end: 0 };                                   // body swinging round
    this.sh = { on: false, pulled: false, lock: false, fin: false, p: 0, over: 0, lx: 0, ly: 0, cx: 0, cy: 0, sx: 0, minT: 0, yaw0: 0,
      q: [], sw: { on: false }, wait: false, waitT: 0, waitO: null, hx: 0, hy: 0, h0x: 0, h0y: 0, moved: false };
    this.card = {};
  }
  Move(n) { this.last = n; this.events.push(['move', n]); }
  Emit(n, v) { this.events.push([n, v]); }

  Update(dt, I) {
    this.events.length = 0; this.t += dt;
    this.Body(dt, I);
    Step(this.ball, dt / 2, this.set.bend); Step(this.ball, dt / 2, this.set.bend);
  }

  Body(dt, I) {
    const { set, pl, ball, sh, tn } = this;
    const f = [sin(pl.yaw), -cos(pl.yaw)], r = [cos(pl.yaw), sin(pl.yaw)];
    const bd = hypot(ball.x - pl.x, ball.z - pl.z);

    // --- which mode are the sticks in?
    if (I.R2 < 0.2) sh.lock = false;
    if (sh.on && I.eL1 && !sh.sw.on) { sh.on = false; sh.lock = true; this.Move('Fake shot'); }
    const shooting = ((I.R2 > 0.25 && !sh.lock) || sh.wait) && this.phase === 0;
    const feetMode = !shooting && (I.L2 > 0.35 || (set.drib === 1 && hypot(...I.R) > 0.3));

    // --- looking and turning
    let rm = 0;
    if (!shooting && (set.drib === 0 ? !feetMode : I.L1)) {
      pl.yaw += sgn(I.R[0]) * pow(abs(I.R[0]), 1.7) * 2.9 * set.sens * dt;
      pl.pitch += sgn(I.R[1]) * pow(abs(I.R[1]), 1.7) * 2 * set.sens * (set.invert ? -1 : 1) * dt;
      rm = hypot(...I.R);
    }
    pl.yaw += I.mx; pl.pitch += I.my;
    if (rm > 0.3 || abs(I.mx) > 0.004) tn.on = false;
    if (this.phase === 0) {
      if (tn.on) {                                                             // body follows the touch
        const e = wrap(tn.yaw - pl.yaw);
        pl.yaw += clamp(e * (set.turn === 2 ? 10 : 5) * dt, -6.5 * dt, 6.5 * dt);
        if (abs(e) < 0.03 || tn.end < this.t) tn.on = false;
      } else if (set.turn && !shooting && !feetMode && rm < 0.2 && !I.kb && I.L[1] > -0.6) {
        pl.yaw += (set.turn === 2 ? 1.7 : 0.8) * I.L[0] * dt;                  // running sideways turns you
      }
      if (shooting && set.face) pl.yaw += wrap(atan2(-pl.x, pl.z) - pl.yaw) * min(1, 7 * dt);
      if (!I.kb && !shooting && rm < 0.25) {
        const want = ball.y > 1 ? 0.1 : feetMode ? -0.58 : -0.38;
        pl.pitch += (want - pl.pitch) * min(1, (feetMode ? 5 : 2) * dt);
      }
    } else if (this.phase === 1 && !I.kb && set.watch) {                       // watch your shot
      pl.yaw += wrap(atan2(ball.x - pl.x, pl.z - ball.z) - pl.yaw) * min(1, 4 * dt);
      pl.pitch += (atan2(ball.y - 1.7, max(1, bd)) - 0.1 - pl.pitch) * min(1, 5 * dt);
    }
    pl.pitch = clamp(pl.pitch, -1.35, 0.7);

    // --- speed
    const [lx, ly] = I.L, mL = feetMode || shooting ? 0 : min(1, hypot(lx, ly));
    const top = I.R1 && !shooting ? (this.own ? 7 : 8) : 5.5;
    const n = 1 / max(1, hypot(lx, ly)), ux = (lx * r[0] + ly * f[0]) * n, uz = (lx * r[1] + ly * f[1]) * n;
    let wx = 0, wz = 0, acc = 17;
    const v0 = hypot(pl.vx, pl.vz);
    if (this.phase !== 0) acc = 6;
    else if (this.ch.on && !this.own && (set.help || shooting)) [wx, wz, acc] = this.Follow(ux, uz, mL, I, shooting, dt);
    else if (shooting) {
      const k = max(0, 1 - 0.35 * dt) * (v0 > 5.8 ? 5.8 / v0 : 1); wx = pl.vx * k; wz = pl.vz * k;
      if (set.aim === 2 && !I.kb && set.shoot === 0 && hypot(lx, ly) > 0.2) { wx = ux * 5.4; wz = uz * 5.4; acc = 11; }
      if (!this.own && bd < 3) {                                               // step up to a loose ball
        const d = this.ShotDir(I);
        wx = (ball.x - d[0] * 0.68 + d[1] * 0.16 * set.foot - pl.x) * 8 + ball.vx;
        wz = (ball.z - d[1] * 0.68 - d[0] * 0.16 * set.foot - pl.z) * 8 + ball.vz;
        const m = hypot(wx, wz); if (m > 7) { wx *= 7 / m; wz *= 7 / m; } acc = 30;
      }
    } else if (feetMode) {                                                     // glide: no running while using your feet
      let go = max(0, pl.vx * f[0] + pl.vz * f[1]);
      go = go > 4 ? go - 6 * dt : go * (1 - 0.25 * dt);
      wx = go * f[0]; wz = go * f[1]; acc = 22;
    } else {
      wx = ux * top; wz = uz * top;
      if (hypot(wx, wz) > v0 + 1e-6 && v0 * v0 > 16) acc = 9;                  // the last bit of speed comes slower
    }
    const dx = wx - pl.vx, dz = wz - pl.vz, dv = hypot(dx, dz), k = dv > 0 ? min(1, (acc * dt) / dv) : 0;
    pl.vx += dx * k; pl.vz += dz * k; pl.x += pl.vx * dt; pl.z += pl.vz * dt;
    pl.acL += ((dx * k * r[0] + dz * k * r[1]) / dt - pl.acL) * min(1, 9 * dt); // sideways lean for the camera
    if (pl.z < 1.2) { pl.z = 1.2; pl.vz = 0; }
    const sp = hypot(pl.vx, pl.vz);
    pl.phase += ((sp * dt) / (0.55 + 0.115 * sp)) * 1.9477874452256718;        // run cycle: longer strides when faster

    // --- which stick is which foot
    const st = [I.L, I.R].map((v) => [...v]);
    if (set.drib === 1) {
      if (hypot(...I.R) < 0.3) this.bf = -1;
      else if (this.bf < 0) {
        const d = (i) => hypot(this.feet[i].x - ball.x, this.feet[i].z - ball.z);
        this.bf = I.R[0] > 0.35 ? 0 : I.R[0] < -0.35 ? 1 : d(1) <= d(0) ? 1 : 0;
      }
      for (const i of [0, 1]) st[i] = this.bf === i ? [...I.R] : [0, 0];
    }
    const ph0 = pl.phase - ((sp * dt) / (0.55 + 0.115 * sp)) * 1.9477874452256718;

    // --- read the flicks
    const low = ball.y < 0.46;
    if (this.phase === 0 && feetMode && !this.seq.on) {
      if (st[0][1] < -0.55 && st[1][1] < -0.55) { this.rb = this.t; for (const g of this.g) { g.ph = PH.Held; g.a0 = -Math.PI / 2; } }
      if (st[0][1] > 0.5 && st[1][1] > 0.5 && this.t - this.rb < 0.5 && bd < 1.2 && low) {
        this.rb = -9; this.Start(3, 1, 0, f, r);
        for (const g of this.g) { g.ph = PH.Held; g.a0 = Math.PI / 2; }
      } else for (const i of [0, 1]) this.Gesture(i, st, f, r, bd, low, dt);
    } else if (!feetMode) for (const g of this.g) g.ph = PH.Idle;

    this.Carry(dt);
    this.Feet(dt, sp, f, r, bd, st, feetMode, shooting, I);

    // --- is the ball yours?
    const d1 = hypot(ball.x - pl.x, ball.z - pl.z);
    if (this.phase === 0 && !this.tc.on && !this.seq.on && !sh.sw.on) {
      if (!this.own && this.freeT < this.t && d1 < 1.05 && ball.y < 0.75 && hypot(ball.vx - pl.vx, ball.vz - pl.vz) < 9) {
        if (this.tk && this.t - this.tk < 1.3 && set.turn && !shooting && rm < 0.2 && !I.kb) {
          const tg = atan2(-ball.x, ball.z), e = wrap(pl.yaw - tg);            // swing back towards goal
          if (abs(e) < 1.6) { tn.on = true; tn.yaw = tg + e * 0.25; tn.end = this.t + 0.7; }
        }
        this.tk = 0; this.own = true; this.ch.on = false;
        pl.oa = atan2(ball.x - pl.x, pl.z - ball.z);
        if (ball.y > 0.2) ball.vy *= 0.2;
        this.Emit('touch', 2);
      }
      if (this.own && d1 > 1.9) this.own = false;
      if (this.own) this.Control(dt, I, sp, ph0, feetMode, shooting);
      else if (!this.ch.on && d1 < 7 && this.freeT < this.t) this.ch = { on: true, t: 0 };
    }
    if (d1 < 0.3 && ball.y < 0.5 && !this.seq.on && this.phase === 0) {        // never inside your legs
      const q = (0.3 - d1) / (d1 || 1); ball.x += (ball.x - pl.x) * q; ball.z += (ball.z - pl.z) * q;
    }
    this.Shooting(dt, I, shooting, d1);
  }

  // Close control: the ball is pulled towards a spot in front of you that moves in and out with your stride.
  Control(dt, I, sp, ph0, feetMode, shooting) {
    const { set, pl, ball } = this, run = sp > 0.7 && !feetMode;
    let want = pl.yaw;
    if (shooting) { const d = this.ShotDir(I); want = atan2(d[0], -d[1]); } else if (run) want = atan2(pl.vx, -pl.vz);
    const e = wrap(want - pl.oa);
    pl.oa += clamp(e * 14 * dt, -11 * dt, 11 * dt);                            // ball swings round you
    const loose = 0.6 + 0.4 * set.tight;
    const A = !run ? 0 : loose * (I.R1 ? 0.5 + 0.12 * set.tight : 0.05 + 0.022 * sp);
    let D = shooting ? 0.7 : [0.55, 0.62, 0.75][set.tight] + A * sin((((pl.phase % PI2) + PI2) % PI2) / 2);
    D *= 1 - 0.3 * min(1, abs(e) / 2);                                         // tucked in when turning
    const s = set.foot * (shooting ? 0.15 : run ? 0.1 : 0.07), ox = sin(pl.oa), oz = -cos(pl.oa);
    let gx = (pl.x + ox * D - oz * s - ball.x) * 15, gz = (pl.z + oz * D + ox * s - ball.z) * 15;
    const m = hypot(gx, gz); if (m > 6.5) { gx *= 6.5 / m; gz *= 6.5 / m; }
    const k = min(1, 28 * dt);
    ball.vx += (pl.vx + gx - ball.vx) * k; ball.vz += (pl.vz + gz - ball.vz) * k;
    ball.wx = ball.vz * RI; ball.wz = -ball.vx * RI; ball.wy *= 0.95;
    if (run && Math.floor(ph0 / PI2) !== Math.floor(pl.phase / PI2)) {         // one touch each full stride
      this.feet[set.foot > 0 ? 1 : 0].job = { on: true, t: 0, T: 0.17, dx: ox, dz: oz };
      this.Emit('touch', 1 + 0.25 * sp);
    }
  }

  // Running after a ball you have knocked ahead.
  Follow(ux, uz, mL, I, shootIn, dt) {
    const { pl, ball, ch, set } = this; ch.t += dt;
    const cap = I.R1 ? 7.5 : 6.2; let tx, tz, q = 0.05;
    do { const k = (1 - 0.09 * q) * q; tx = ball.x + k * ball.vx; tz = ball.z + k * ball.vz;
      if (hypot(tx - pl.x, tz - pl.z) - 0.6 <= q * cap) break; q += 0.08; } while (q < 1.8);
    const g = hypot(tx, tz) || 1, d = shootIn ? this.ShotDir(I) : [-tx / g, -tz / g];
    let dx = tx - d[0] * 0.5 - pl.x, dz = tz - d[1] * 0.5 - pl.z; const L = hypot(dx, dz) || 1; dx /= L; dz /= L;
    const stick = hypot(ux, uz) > 0.2, ok = stick ? dx * ux + dz * uz : 0;
    if (stick && ok < -0.35 && !shootIn) return [ux * 5.5, uz * 5.5, 17];      // you steered away: you are in charge
    let v = shootIn ? 7.2 : stick ? (clamp(1.25 * ok + 0.125, 0, 1) * (cap - 5.2) + 5.2) * max(0.6, mL)
      : I.L2 > 0.35 ? 6.2 : set.help === 2 ? 5.2 : 2.6;
    if (stick) {
      if (set.help !== 2) { dx = (dx + ux) / 2; dz = (dz + uz) / 2; }
      else if (ok > 0.2) { dx = dx * 0.85 + ux * 0.15; dz = dz * 0.85 + uz * 0.15; }
    }
    if (L < 0.7) { const k = L / 0.7; return [ball.vx + (v * dx - ball.vx) * k, ball.vz + (v * dz - ball.vz) * k, 30]; }
    return [v * dx, v * dz, ch.t < 0.5 ? 27 : 20];
  }

  // ---------------------------------------------------------------- flicks and skill moves

  // Turns stick movement for one foot into a push, a hold, a roll, a planted foot or a stepover.
  Gesture(i, st, f, r, bd, low, dt) {
    const g = this.g[i], [x, y] = st[i], m = hypot(x, y), a = atan2(y, x), top = a > 1 && a < 2.14;
    const flick = (ang, rise) => this.Flick(i, ang, rise, st, f, r, bd, low);
    g.t += dt;
    if (g.ph === PH.Idle) {
      if (m <= 0.25) { g.t0 = 0; return; }
      if (!g.t0) g.t0 = this.t;
      if (m > 0.6) Object.assign(g, { ph: PH.Push, sweep: 0, t: 0, last: a, a, a0: a, rise: this.t - g.t0, up: top, done: false });
      return;
    }
    const d = m > 0.38 ? wrap(a - g.last) : 0;
    if (g.ph === PH.Push) {
      if (abs(d) > 1.6) { flick(g.a0, g.rise); Object.assign(g, { last: a, t: 0, sweep: 0, rise: 0, a, a0: a }); return; }
      if (m > 0.38) { g.last = a; g.a = a; g.sweep += d; }
      if (abs(g.sweep) > 0.5 && m > 0.5) { g.ph = PH.Roll; g.t = 0; return; }
      if (m < 0.38) { g.ph = PH.Idle; g.t0 = 0; flick(g.a0, g.rise); return; } // let go: kick it
      if (sin(g.a0) > 0.78) { if (g.t > 0.15) g.ph = PH.Plant; return; }       // held up: foot past the ball, no kick
      const wait = sin(g.a0) < -0.78 ? 0.13 : cos(g.a0) * (i ? -1 : 1) > 0.5 ? 0.09 : 0.06;
      if (g.t > wait) { g.ph = PH.Held; flick(g.a0, g.rise); }
    } else if (g.ph === PH.Held) {
      const w = wrap(a - g.a0);
      if (this.tc.on && this.tc.i === i && m > 0.5 && abs(w) > 0.4 && abs(w) < 1.5 && abs(d) < 1.2) {
        this.tc.on = false; this.own = true; this.lf.on = false;               // it was a roll after all: take it back
        Object.assign(g, { ph: PH.Roll, t: 0.1, done: false, sweep: w, a, last: a, up: top }); return;
      }
      g.last = a;
      if (m < 0.35) { g.ph = PH.Idle; g.t0 = 0; } else if (m > 0.55 && abs(w) > 1.7) { g.a0 = a; flick(a, g.rise); }
    } else if (g.ph === PH.Plant) {
      if (m < 0.4) { g.ph = PH.Idle; g.t0 = 0; } else {
        const w = wrap(a - g.a0); if (abs(w) > 0.6) Object.assign(g, { last: a, t: 0, sweep: w, ph: PH.Roll });
      }
    } else if (g.ph === PH.Roll) {
      if (m < 0.35 || abs(d) > 1.6) {
        g.ph = PH.Idle; g.t0 = 0; if (!g.done && abs(g.sweep) < 1.25) flick(g.a0 + g.sweep / 2, g.rise); return; // half way round
      }
      g.last = a; g.a = a; g.sweep += d; if (top) g.up = true;
      if (!g.done && abs(g.sweep) > 1.9 && g.up) { g.done = true; this.Move((i ? 'Right' : 'Left') + ' foot stepover'); }
      if (abs(g.sweep) > 5.6) { g.sweep = 0; g.up = false; g.done = false; g.t = 0; }
    }
  }

  Flick(i, a, rise, st, f, r, bd, low) {
    const x = cos(a), y = sin(a), L = { ...this.lf }, o = st[1 - i], inward = i ? -1 : 1;
    this.lf = { on: true, i, x, y, t: this.t };
    if (this.seq.on || bd > 1.3 || !low) return;
    if (y > 0.4 && this.t - this.rb < 0.5) return;                             // part of a rainbow
    if (x * inward > 0.55 && o[1] > 0.55 && abs(o[0]) < 0.65 && this.set.drib === 0) {
      this.Start(0, i, sgn(x), f, r); this.g[1 - i].ph = PH.Held; this.g[1 - i].a0 = Math.PI / 2; return;
    }
    if (L.on && L.i === i && this.t - L.t < 0.32 && x * L.x < -0.3) {
      this.Start(2, i, sgn(x), f, r, L.x * inward < 0 ? 'Elastico' : 'Reverse elastico'); return;
    }
    if (L.on && L.i !== i && this.t - L.t < 0.36 && L.x * (L.i ? -1 : 1) > 0.55 && y > -0.5) { this.Start(1, i, sgn(L.x), f, r); return; }
    const back = y < -0.6, v = back ? 2.2 : clamp(4.9 - 26 * rise, 1.8, 4.6);  // quicker push = harder touch
    const w = y > 0.8 ? 0 : y < -0.8 ? 1 : x > 0 ? (y > 0.35 ? 2 : y >= -0.35 ? 4 : 3) : y > 0.35 ? 5 : y >= -0.35 ? 7 : 6;
    this.own = false;
    this.tc = { on: true, i, back, t: 0, T: back ? 0.1 : abs(x) > 0.5 ? 0.13 : 0.05,
      dx: y * f[0] + x * r[0], dz: y * f[1] + x * r[1], v: v * (this.sprint ? 1.3 : 1) };
    this.Move((i ? 'Right' : 'Left') + ' foot ' + DIRS[w]);
  }

  Start(n, i, dir, f, r, name) {
    const { pl, ball } = this; this.tc.on = false; this.own = false;
    this.seq = { on: true, n, i, dir, t: 0, f: [...f], r: [...r], sp: max(0, pl.vx * f[0] + pl.vz * f[1]), d0: hypot(ball.x - pl.x, ball.z - pl.z) };
    this.Move(name || SEQ[n]);
  }

  // While the foot is on the ball. Ends in Knock, which lets the ball go.
  Carry(dt) {
    const { pl, ball, tc } = this;
    const roll = (x, z) => { ball.vx = x; ball.vz = z; ball.wz = -x * RI; ball.wx = z * RI; };
    if (tc.on) {
      tc.t += dt; const v = min(2.3, tc.v); roll(0.96 * pl.vx + v * tc.dx, 0.96 * pl.vz + v * tc.dz);
      if (tc.t >= tc.T) {
        const k = tc.back ? 0.55 : 0.94;
        this.Knock(k * pl.vx + tc.v * tc.dx, k * pl.vz + tc.v * tc.dz, { turn: tc.back ? 0 : 0.34, free: 0, up: 0 });
      }
    }
    const s = this.seq; if (!s.on) return;
    s.t += dt; const [f0, f1] = s.f, rx = s.r[0] * s.dir, rz = s.r[1] * s.dir;
    const go = (fw, sd, o) => { s.on = false; this.Knock(f0 * fw + rx * sd, f1 * fw + rz * sd, o); };
    if (s.n === 0) {                                                           // Ronaldo chop
      roll(0.96 * pl.vx + 3.3 * rx - 2.4 * f0, 0.96 * pl.vz + 3.3 * rz - 2.4 * f1);
      if (s.t > 0.17) go(max(1.4, 0.36 * s.sp), 4.7, { turn: 0.45, free: 0.24, up: 0 });
    } else if (s.n === 1) {                                                    // la croqueta
      if (s.t < 0.1) roll(0.96 * pl.vx + 4.6 * rx, 0.96 * pl.vz + 4.6 * rz);
      else go(max(2.4, s.sp) + 2.4, 1.3, { turn: 0.3, free: 0.16, up: 0 });
    } else if (s.n === 2) go(max(1.6, 0.9 * s.sp) + 1, 4.3, { turn: 0.34, free: 0, up: 0 }); // elastico
    else {                                                                     // rainbow flick
      const u = s.t / 0.3, m = s.d0 - min(1, 1.5 * u) * (s.d0 + 0.24);
      ball.vx = (pl.x + m * f0 - ball.x) * 30; ball.vz = (pl.z + m * f1 - ball.z) * 30;
      ball.vy = u > 0.66 ? (R + (u - 0.66) * 1.2352941176470587 - ball.y) * 30 : 0;
      if (u >= 1) { go(max(1.5, s.sp) + 2.5, 0, { turn: 0.2, free: 0.7, up: 6.7 }); ball.wx = -14; }
    }
  }

  Knock(x, z, o) {
    const { ball, pl, set } = this;
    ball.vx = x; ball.vz = z; if (o.up) ball.vy = o.up;
    ball.wy = 0; ball.wz = -x * RI; ball.wx = z * RI;
    this.own = false; this.tc.on = false;
    const v = hypot(x - pl.vx, z - pl.vz);
    this.freeT = this.t + (o.free || (v > 2.6 ? 0.2 : 0.1)); this.ch = { on: true, t: 0 };
    this.Emit('touch', v + 1.5);
    if (!set.turn || hypot(x, z) < 1.2) return;
    const dir = atan2(x, -z); if (abs(wrap(dir - pl.yaw)) > 2) return;
    const fx = ball.x + 0.55 * x, fz = ball.z + 0.55 * z, goal = atan2(-fx, fz); // where it will be in 0.55 s
    this.tk = this.t; this.tn = { on: true, yaw: goal + wrap(dir - goal) * o.turn, end: this.t + 0.75 };
  }

  // ---------------------------------------------------------------- feet (what you see)

  Feet(dt, sp, f, r, bd, st, feetMode, shooting, I) {
    const { pl, ball, sh, seq, tc } = this, kick = this.set.foot > 0 ? 1 : 0;
    const mv = sp > 0.4 ? [pl.vx / sp, pl.vz / sp] : f;
    for (const i of [0, 1]) {
      const F = this.feet[i], g = this.g[i], s = i ? 1 : -1, ph = pl.phase + Math.PI * i;
      const swing = cos(ph) * min(0.5, 0.05 + 0.075 * sp);
      let x = pl.x + r[0] * 0.12 * s + mv[0] * swing + f[0] * 0.1, z = pl.z + r[1] * 0.12 * s + mv[1] * swing + f[1] * 0.1;
      let y = 0.04 + (sp > 0.4 ? max(0, -sin(ph)) * min(0.3, 0.04 + 0.05 * sp) : 0), rate = 16;
      if (this.phase === 0 && feetMode) {
        if (g.ph === PH.Roll && bd < 1.4) {                                    // foot circles the ball with the stick
          x = ball.x + (cos(g.a) * r[0] + sin(g.a) * f[0]) * 0.31; z = ball.z + (cos(g.a) * r[1] + sin(g.a) * f[1]) * 0.31;
          const d = hypot(x - pl.x, z - pl.z); if (d > 1.15) { x = pl.x + ((x - pl.x) * 1.15) / d; z = pl.z + ((z - pl.z) * 1.15) / d; }
          y = 0.1 * (1 + max(0, sin(g.a))); rate = 22;
        } else if (g.ph === PH.Plant) { x = pl.x + f[0] * 0.62 + r[0] * 0.13 * s; z = pl.z + f[1] * 0.62 + r[1] * 0.13 * s; y = 0.04; rate = 20; }
      }
      if (tc.on && tc.i === i) { x = ball.x - tc.dx * 0.17; z = ball.z - tc.dz * 0.17; y = 0.07; rate = 45; }
      if (seq.on) {
        const rx = r[0] * seq.dir, rz = r[1] * seq.dir;
        if (seq.n === 0) {
          if (seq.i === i) { x = ball.x - rx * 0.17; z = ball.z - rz * 0.17; y = 0.09; rate = 45; }
          else { x = pl.x + f[0] * 0.62 + rx * 0.2; z = pl.z + f[1] * 0.62 + rz * 0.2; y = 0.05 + max(0, 0.1 - seq.t); rate = 30; }
        } else if (seq.n === 1 && seq.i === i) { x = ball.x - f[0] * 0.15 - rx * 0.08; z = ball.z - f[1] * 0.15 - rz * 0.08; y = 0.07; rate = 45; }
        else if (seq.n === 3) {
          const late = seq.t >= 0.17, m = i && !late ? 0.13 : -0.13;
          x = ball.x + f[0] * m; z = ball.z + f[1] * m; y = i ? max(0.05, ball.y - 0.08) : late ? 0.35 : 0.05; rate = 40;
        }
      }
      const J = F.job;
      if (J.on) {                                                              // the running touch
        J.t += dt; const u = J.t / J.T;
        if (u >= 1) J.on = false;
        else { const k = min(1, 1.6 * u) * 0.26 + (u > 0.62 ? (u - 0.62) * 0.5 : 0) - 0.39; x = ball.x + k * J.dx; z = ball.z + k * J.dz; y = 0.08; rate = 30; }
      }
      const sw = sh.sw;
      if (i === kick && (sw.on || (shooting && this.phase === 0))) {
        const d = sw.on ? [sw.dx, sw.dz] : this.ShotDir(I);
        if (sw.on) {                                                           // swing through the ball
          const u = sw.t / 0.07, v = u - 1, a = u < 1 ? u * 0.67 - 0.55 : min(0.75, v * 0.35) + 0.12, e = max(0, v) * 0.06 * sw.side;
          x = sw.bx + a * sw.dx + e * d[1]; z = sw.bz + a * sw.dz - e * d[0];
          y = u < 1 ? 0.45 - 0.35 * u : 0.1 + min(0.75, v * 0.24); rate = 60;
        } else {                                                               // leg goes back with the power
          const p = this.set.shoot === 0 ? min(1, sh.p) : sh.pulled ? 1 : 0.35, b = 0.15 + 0.5 * p;
          x = pl.x - d[1] * 0.2 * s - d[0] * b; z = pl.z + d[0] * 0.2 * s - d[1] * b; y = 0.12 + 0.42 * p;
        }
      }
      const dx = x - F.x, dy = y - F.y, dz = z - F.z, d = hypot(dx, dy, dz) || 1, k = min((rate + sp) * dt, d) / d;
      F.x += dx * k; F.y += dy * k; F.z += dz * k;
      F.yaw = pl.yaw + s * (g.ph === PH.Roll ? 0.3 : tc.on && tc.i === i ? 0.7 : 0);
    }
  }

  // ---------------------------------------------------------------- shooting

  Aim(lx, ly) {
    const { set, pl, ball } = this, dGoal = hypot(ball.x, ball.z), base = 0.3 + 0.45 * clamp((dGoal - 6) / 14, 0, 1);
    if (set.aim === 3 || set.shoot === 2 || set.face) {                        // Classic
      const y = pl.yaw + (set.shoot === 2 ? 0 : 0.44 * lx), h = 0.9 + (ly > 0 ? 2.4 : 0.75) * ly, c = cos(y);
      if (set.face) return { x: clamp(7.6 * lx, -9.5, 9.5), z: 0, h };
      if (c > 0.25 && pl.z / c < 48) return { x: pl.x + tan(y) * pl.z, z: 0, h };
      return { x: pl.x + 24 * sin(y), z: pl.z - 24 * c, h };
    }
    const down = (v) => v + (0.12 - v) * min(1, -ly / 0.7);
    if (set.aim !== 1 && ball.z > 0.8 && ball.z < 48 && abs(wrap(pl.yaw - atan2(-ball.x, ball.z))) < 1.25) { // Goal Frame
      const straight = cos(pl.yaw) > 0.15 ? clamp(pl.x + tan(pl.yaw) * pl.z, -3, 3) : 0;
      const x = straight + (4.6 * lx - straight) * min(1, hypot(lx, ly) / 0.55);
      return { x, z: 0, h: ly > 0 ? base + (2.02 - base) * pow(ly * 1.4144271570014144, 1.3) : down(base) };
    }
    const y = pl.yaw + 0.75 * lx, c = cos(y); let x, z = 0;                     // Free Aim
    if (c > 0.2 && pl.z / c < 48) x = pl.x + tan(y) * pl.z; else { x = pl.x + 24 * sin(y); z = pl.z - 24 * c; }
    return { x, z, h: ly > 0 ? base + tan(0.42 * pow(ly, 1.4)) * min(30, hypot(x - ball.x, z - ball.z)) : down(base) };
  }

  ShotDir() {
    const { sh, pl, ball } = this;
    if (!sh.on && !sh.wait) return [sin(pl.yaw), -cos(pl.yaw)];
    const A = sh.wait ? sh.waitO.A : this.Aim(sh.lx, sh.ly);
    if (!A) return [sin(pl.yaw), -cos(pl.yaw)];
    const dx = A.x - ball.x, dz = A.z - ball.z, m = hypot(dx, dz) || 1; return [dx / m, dz / m];
  }

  Shooting(dt, I, held, bd) {
    const { sh, set, ball, pl } = this, sw = sh.sw;
    if (sw.on) {
      sw.t += dt;
      if (!sw.hit && sw.t >= 0.07) { sw.hit = true; this.Contact(sw.o); }
      if (sw.t >= 0.34) sw.on = false;
      return;
    }
    if (this.phase !== 0) { sh.wait = false; sh.on = false; return; }
    if (sh.wait) {
      sh.waitT += dt;
      if (bd < 1.12 && ball.y < 0.9) { sh.wait = false; this.DoSwing(sh.waitO); }
      else if (sh.waitT > 1.5) { sh.wait = false; this.Move('Too far from the ball'); }
      return;
    }
    if (held && !sh.on) {
      if (this.seq.on || this.tc.on) return;
      Object.assign(sh, { on: true, lx: 0, ly: 0, cx: 0, cy: 0, over: 0, p: 0, q: [], pulled: false, yaw0: pl.yaw, fin: false, moved: false,
        h0x: I.L[0], hx: I.L[0], h0y: I.L[1], hy: I.L[1] });
    }
    if (!sh.on) return;
    const curl = I.hasCurl ? I.curl : I.R;
    if (held) {
      let A = I.hasAim ? I.aim : I.L;
      if (set.aim === 2 && !I.hasAim && set.shoot === 0) A = I.R;
      else if (set.aim !== 3 && !I.hasAim) {                                   // ignore the way you were already running
        const m = hypot(sh.hx, sh.hy);
        if (m >= 0.02) {
          const nx = sh.hx / m, ny = sh.hy / m, along = nx * I.L[0] + ny * I.L[1];
          if (hypot(I.L[0] - sh.h0x, I.L[1] - sh.h0y) > 0.22) sh.moved = true;
          const k = min(m, max(0, along)) * (sh.moved ? exp(-6 * dt) : 1);
          sh.hx = nx * k; sh.hy = ny * k; A = [I.L[0] - sh.hx, I.L[1] - sh.hy];
        }
      }
      const k = min(1, 16 * dt);
      sh.lx += (A[0] - sh.lx) * k; sh.ly += (A[1] - sh.ly) * k; sh.cx += (curl[0] - sh.cx) * k; sh.cy += (curl[1] - sh.cy) * k;
      sh.fin = I.R1; sh.q.push([sh.lx, sh.ly, sh.cx, sh.cy]); if (sh.q.length > 8) sh.q.shift();
    }
    if (set.shoot === 0) {
      if (held) { sh.p += dt / 0.85; if (sh.p > 1) sh.over = clamp((sh.p - 1) * 1.6, 0, 1); }
      else this.Fire(this.MakeOrder(), bd);
      return;
    }
    const [x, y] = curl;                                                       // Swing / Contact Point: pull back, push through
    if (!sh.pulled) { if (y < -0.55) { sh.sx = x; sh.pulled = true; sh.minT = this.t; } }
    else if (y < -0.5) { sh.sx += (x - sh.sx) * 0.2; sh.minT = this.t; }
    else if (y > 0.5) {
      sh.pulled = false; const dx = x - sh.sx, s = clamp(1.12 - 4.2 * max(0.008, this.t - sh.minT), 0.08, 1);
      if (set.shoot === 1) this.Fire({ kind: 1, speed: 13 + 20 * s, side: clamp(-9 * dx, -15, 15), back: 0, over: 0, A: this.Aim(sh.lx, sh.ly) }, bd);
      else this.Fire({ kind: 2, V: 9 + 17 * s, ox: clamp(sh.lx, -1, 1) * 0.72, oy: clamp(sh.ly, -1, 1) * 0.72, yaw: sh.yaw0 + 0.3 * dx, side: 0, back: 0, over: 0, A: null }, bd);
    }
    if (!held) sh.on = false;
  }

  MakeOrder() {
    const { sh, set } = this, [lx, ly, cx, cy] = sh.q[0] || [sh.lx, sh.ly, sh.cx, sh.cy]; // the sticks 8 steps ago
    const p = pow(min(1, sh.p), 1.05), c = sgn(cx) * pow(abs(cx), 1.3);
    const o = { kind: 0, speed: sh.fin ? 10.32 + 18.06 * p : 12 + 21 * p, over: sh.over, A: this.Aim(lx, ly),
      side: sh.fin ? clamp((1 - abs(c)) * set.foot * 6.5 - 17 * c, -18, 18) : -14 * c, back: -(set.aim === 3 ? 8 : 5) * cy };
    if (set.aim === 2) { o.back = 0; o.side = set.foot * (sh.fin ? 11 : 4.5); }
    return o;
  }

  Fire(o, bd) {
    const { sh, ball } = this; sh.on = false;
    if (bd < 1.12 && ball.y < 0.9) { this.DoSwing(o); return; }
    sh.wait = true; sh.waitT = 0; sh.waitO = o; if (!this.ch.on) this.ch = { on: true, t: 0 };
  }

  DoSwing(o) {
    const { ball } = this, yaw = o.kind === 2 ? o.yaw : atan2(o.A.x - ball.x, ball.z - o.A.z);
    this.own = false; this.tc.on = false;
    this.sh.sw = { on: true, hit: false, t: 0, bx: ball.x + 0.07 * ball.vx, bz: ball.z + 0.07 * ball.vz, dx: sin(yaw), dz: -cos(yaw), side: sgn(o.side || o.ox || 0), o };
    this.Emit('swing', 1);
  }

  // Turn the aim into a real kick: direction, height, speed and spin.
  Solve(o, b) {
    const { set } = this;
    if (o.kind === 2) {
      const q = o.ox * o.ox + o.oy * o.oy;
      return { yaw: o.yaw - 0.45 * o.ox, speed: 1.28 * o.V * sqrt(1 - 0.75 * q), side: o.ox * o.V * 0.8680555555555556, back: -o.oy * o.V * 0.5787037037037036,
        el: max(0, clamp(0.075 - 0.36 * o.oy, -0.02, 0.6) + 0.055 * o.over) };
    }
    const v = { speed: o.speed, side: o.side, back: o.back, yaw: atan2(o.A.x - b.x, b.z - o.A.z), el: 0 };
    if (o.A.z !== 0 || b.z <= 1.5 || (set.aim !== 3 && cos(v.yaw) <= 0.2) || (set.aim === 3 && cos(v.yaw) <= 0.2)) v.el = 0.08 + 0.06 * o.A.h;
    else if (set.aim === 3) { const s = SolveHeight(b, o.speed, v.yaw, o.side, o.A.h, 0, set.assist, o.A.x, o.back, set.bend); v.yaw = s.yaw; v.el = s.el; }
    else {
      const a = SolveHeight(b, o.speed, v.yaw, 0, o.A.h, 0, true, o.A.x, 0, set.bend); v.yaw = a.yaw; v.el = a.el;
      let X = o.A.x;
      if (!set.assist && o.side !== 0) {                                       // leave in the share of the bend you asked for
        const q = { ...b }; Launch(q, o.speed, v.yaw, v.el, o.side, 0);
        const p = Predict(q, 0, 2.2, 1, set.bend);
        if (p.ok) {
          const d = (1 - CURVE[set.aim === 2 ? 2 : set.curve]) * (p.x - o.A.x);
          if (d * X < 0) X += sgn(X) * min(1, abs(X) * 0.3125) * abs(d);
          X += d;
        }
      }
      const s = SolveHeight(b, o.speed, v.yaw, o.side, o.A.h, 0, true, X, set.spinEnd && !set.assist ? 0 : o.back, set.bend);
      v.yaw = s.yaw; v.el = s.el;
    }
    v.el = max(0, v.el + 0.055 * o.over); return v;
  }

  Contact(o) {
    const { ball, pl, set } = this;
    if (hypot(ball.x - pl.x, ball.z - pl.z) > 1.6 || ball.y > 1.1) { this.Move('Missed the ball!'); this.freeT = 0; return; }
    const v = this.Solve(o, ball);
    if (set.err) {                                                             // human error, bigger on the run or over-hit
      const e = 0.004 + 0.0016 * hypot(pl.vx, pl.vz) + 0.05 * o.over, n = () => ((Math.random() + Math.random() + Math.random() - 1.5) * 2) / 3;
      v.yaw += e * n(); v.el = max(0, v.el + e * n());
    }
    Launch(ball, v.speed, v.yaw, v.el, v.side, v.back);
    this.phase = 1; this.strikeT = this.t; this.ch.on = false; this.tn.on = false;
    this.card = { kmh: v.speed * 3.6, side: v.side, back: v.back, yaw: v.yaw }; this.Emit('kick', v.speed);
  }
}
