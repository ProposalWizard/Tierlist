/* A tiny software drawer for the skill move sheets: the game's own match man (skinned in body.py), a football and
 * mown grass, lit simply. No browser, no graphics card, about 10 ms a picture. Compiled by draw.py with gcc.
 * Everything is in metres in the move's own frame (x = his left, y = up, z = forward). */
#include <math.h>
#include <stdlib.h>
#include <string.h>

typedef struct { float ex, ey, ez; float r[3], u[3], f[3]; float foc, cx, cy; } Cam;

static void cam_of(const float *c, Cam *k) {
  k->ex = c[0]; k->ey = c[1]; k->ez = c[2];
  for (int i = 0; i < 3; i++) { k->r[i] = c[3 + i]; k->u[i] = c[6 + i]; k->f[i] = c[9 + i]; }
  k->foc = c[12]; k->cx = c[13]; k->cy = c[14];
}
static void to_screen(const Cam *k, const float *p, float *o) {
  float d[3] = { p[0] - k->ex, p[1] - k->ey, p[2] - k->ez };
  float x = d[0] * k->r[0] + d[1] * k->r[1] + d[2] * k->r[2];
  float y = d[0] * k->u[0] + d[1] * k->u[1] + d[2] * k->u[2];
  float z = d[0] * k->f[0] + d[1] * k->f[1] + d[2] * k->f[2];
  if (z < 0.05f) z = 0.05f;
  o[0] = k->cx + k->foc * x / z; o[1] = k->cy - k->foc * y / z; o[2] = z;
}
static float clampf(float v, float a, float b) { return v < a ? a : v > b ? b : v; }

/* grass: mowing stripes across his run, a thin line every half metre when `grid` is on */
void draw_ground(const float *cam, int W, int H, float *zb, float *rgb, int grid) {
  Cam k; cam_of(cam, &k);
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) {
    float sx = (i + 0.5f - k.cx) / k.foc, sy = -(j + 0.5f - k.cy) / k.foc;
    float d[3]; for (int a = 0; a < 3; a++) d[a] = k.f[a] + sx * k.r[a] + sy * k.u[a];
    float *o = rgb + 3 * (j * W + i);
    if (d[1] > -1e-4f) { float t = clampf(d[1] * 2.2f, 0, 1); o[0] = 0.80f - 0.16f * t; o[1] = 0.86f - 0.12f * t; o[2] = 0.92f - 0.04f * t; continue; }
    float t = -k.ey / d[1], x = k.ex + t * d[0], z = k.ez + t * d[2];
    int s = ((int)floorf(z / 1.5f)) & 1;
    float g = s ? 0.50f : 0.445f;
    /* a little grain, so the grass is not a flat card */
    unsigned h = (unsigned)((int)floorf(x * 60)) * 73856093u ^ (unsigned)((int)floorf(z * 60)) * 19349663u; h ^= h >> 13; h *= 0x5bd1e995u; h ^= h >> 15;
    g *= 0.975f + 0.05f * ((h & 255) / 255.0f);
    float fog = clampf((t - 7.0f) / 26.0f, 0, 1);
    o[0] = g * 0.62f; o[1] = g * 1.12f; o[2] = g * 0.42f;
    if (grid) {
      float w = 0.006f + 0.0016f * t;
      float gx = fabsf(x * 2 - roundf(x * 2)) / 2, gz = fabsf(z * 2 - roundf(z * 2)) / 2;
      if (gx < w || gz < w) { o[0] += 0.10f; o[1] += 0.10f; o[2] += 0.08f; }
      if (fabsf(x) < w) { o[0] += 0.12f; o[1] += 0.12f; o[2] += 0.10f; }
    }
    o[0] += (0.78f - o[0]) * fog * 0.7f; o[1] += (0.85f - o[1]) * fog * 0.7f; o[2] += (0.86f - o[2]) * fog * 0.7f;
    zb[j * W + i] = 1e9f;
  }
}

/* the body's shadow: every triangle dropped onto the grass along the light, painted once (sh = a mask) */
void draw_shadow(const float *P, const int *tri, int nt, const float *cam, const float *light, int W, int H, float *sh) {
  Cam k; cam_of(cam, &k);
  for (int q = 0; q < nt; q++) {
    float s[3][3];
    for (int v = 0; v < 3; v++) {
      const float *p = P + 3 * tri[3 * q + v];
      float t = p[1] / light[1];
      float g[3] = { p[0] - light[0] * t, 0.0f, p[2] - light[2] * t };
      to_screen(&k, g, s[v]);
    }
    float x0 = fminf(s[0][0], fminf(s[1][0], s[2][0])), x1 = fmaxf(s[0][0], fmaxf(s[1][0], s[2][0]));
    float y0 = fminf(s[0][1], fminf(s[1][1], s[2][1])), y1 = fmaxf(s[0][1], fmaxf(s[1][1], s[2][1]));
    int ix0 = (int)fmaxf(0, floorf(x0)), ix1 = (int)fminf(W - 1, ceilf(x1)), iy0 = (int)fmaxf(0, floorf(y0)), iy1 = (int)fminf(H - 1, ceilf(y1));
    float a = (s[1][0] - s[0][0]) * (s[2][1] - s[0][1]) - (s[2][0] - s[0][0]) * (s[1][1] - s[0][1]);
    if (fabsf(a) < 1e-6f) continue;
    for (int j = iy0; j <= iy1; j++) for (int i = ix0; i <= ix1; i++) {
      float px = i + 0.5f, py = j + 0.5f;
      float w1 = ((px - s[0][0]) * (s[2][1] - s[0][1]) - (s[2][0] - s[0][0]) * (py - s[0][1])) / a;
      float w2 = ((s[1][0] - s[0][0]) * (py - s[0][1]) - (px - s[0][0]) * (s[1][1] - s[0][1])) / a;
      if (w1 < -0.001f || w2 < -0.001f || w1 + w2 > 1.001f) continue;
      sh[j * W + i] = 1.0f;
    }
  }
}

static void sample(const unsigned char *t, int w, int h, float u, float v, float *o) {
  u -= floorf(u); v -= floorf(v);
  float x = u * w - 0.5f, y = v * h - 0.5f; int x0 = (int)floorf(x), y0 = (int)floorf(y); float fx = x - x0, fy = y - y0;
  for (int c = 0; c < 3; c++) o[c] = 0;
  for (int b = 0; b < 2; b++) for (int a = 0; a < 2; a++) {
    int xx = ((x0 + a) % w + w) % w, yy = ((y0 + b) % h + h) % h; float ww = (a ? fx : 1 - fx) * (b ? fy : 1 - fy);
    const unsigned char *p = t + 3 * (yy * w + xx);
    for (int c = 0; c < 3; c++) o[c] += ww * p[c] / 255.0f;
  }
}

/* kit: 5 colours × rgb (shirt, shorts, left sock, right sock, boots); lines: hem, shorts' leg, sock top, boot top; flat: 0 = painted, 1 = tint by `tag` */
void draw_body(const float *P, const float *N, const float *UV, const float *R, const float *tag, const int *tri, int nt, const float *cam, const float *light,
               int W, int H, float *zb, float *rgb, const unsigned char *tex, int tw, int th, const unsigned char *mask, int mw, int mh, const float *kit, const float *lines) {
  Cam k; cam_of(cam, &k);
  for (int q = 0; q < nt; q++) {
    float s[3][3]; const int *t = tri + 3 * q;
    for (int v = 0; v < 3; v++) to_screen(&k, P + 3 * t[v], s[v]);
    float a = (s[1][0] - s[0][0]) * (s[2][1] - s[0][1]) - (s[2][0] - s[0][0]) * (s[1][1] - s[0][1]);
    if (fabsf(a) < 1e-9f) continue;
    float x0 = fminf(s[0][0], fminf(s[1][0], s[2][0])), x1 = fmaxf(s[0][0], fmaxf(s[1][0], s[2][0]));
    float y0 = fminf(s[0][1], fminf(s[1][1], s[2][1])), y1 = fmaxf(s[0][1], fmaxf(s[1][1], s[2][1]));
    int ix0 = (int)fmaxf(0, floorf(x0)), ix1 = (int)fminf(W - 1, ceilf(x1)), iy0 = (int)fmaxf(0, floorf(y0)), iy1 = (int)fminf(H - 1, ceilf(y1));
    for (int j = iy0; j <= iy1; j++) for (int i = ix0; i <= ix1; i++) {
      float px = i + 0.5f, py = j + 0.5f;
      float w1 = ((px - s[0][0]) * (s[2][1] - s[0][1]) - (s[2][0] - s[0][0]) * (py - s[0][1])) / a;
      float w2 = ((s[1][0] - s[0][0]) * (py - s[0][1]) - (px - s[0][0]) * (s[1][1] - s[0][1])) / a;
      float w0 = 1 - w1 - w2;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      float iz = w0 / s[0][2] + w1 / s[1][2] + w2 / s[2][2], z = 1 / iz;
      float *zz = zb + j * W + i; if (z >= *zz) continue;
      float b0 = w0 / s[0][2] * z, b1 = w1 / s[1][2] * z, b2 = w2 / s[2][2] * z;
      float n[3], r[3], uv[2];
      for (int c = 0; c < 3; c++) { n[c] = b0 * N[3 * t[0] + c] + b1 * N[3 * t[1] + c] + b2 * N[3 * t[2] + c]; r[c] = b0 * R[3 * t[0] + c] + b1 * R[3 * t[1] + c] + b2 * R[3 * t[2] + c]; }
      for (int c = 0; c < 2; c++) uv[c] = b0 * UV[2 * t[0] + c] + b1 * UV[2 * t[1] + c] + b2 * UV[2 * t[2] + c];
      float ln = sqrtf(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) + 1e-9f; for (int c = 0; c < 3; c++) n[c] /= ln;
      float base[3], mk[3]; sample(tex, tw, th, uv[0], uv[1], base); sample(mask, mw, mh, uv[0], uv[1], mk);
      float lum = 0.3f * base[0] + 0.59f * base[1] + 0.11f * base[2];
      float leg = b0 * tag[t[0]] + b1 * tag[t[1]] + b2 * tag[t[2]]; /* +1 left leg, -1 right leg, 0 elsewhere */
      const float *kc = r[1] > lines[0] || fabsf(leg) < 0.01f ? kit : r[1] > lines[1] ? kit + 3 : r[1] > lines[3] ? (leg > 0 ? kit + 6 : kit + 9) : kit + 12;
      if (r[1] <= lines[0] && fabsf(leg) < 0.01f && r[1] > lines[1]) kc = kit + 3;
      float col[3]; float kk = clampf(mk[0], 0, 1);
      if (r[1] < lines[3]) kk = 1;
      float shade = clampf(lum / 0.72f, 0.35f, 1.12f);
      for (int c = 0; c < 3; c++) col[c] = base[c] * base[c] * (1 - kk) + kc[c] * kc[c] * shade * kk;
      float dl = n[0] * light[0] + n[1] * light[1] + n[2] * light[2];
      float vx = k.ex - (b0 * P[3 * t[0]] + b1 * P[3 * t[1]] + b2 * P[3 * t[2]]), vy = k.ey - (b0 * P[3 * t[0] + 1] + b1 * P[3 * t[1] + 1] + b2 * P[3 * t[2] + 1]), vz = k.ez - (b0 * P[3 * t[0] + 2] + b1 * P[3 * t[1] + 2] + b2 * P[3 * t[2] + 2]);
      float lv = sqrtf(vx * vx + vy * vy + vz * vz); float nv = fabsf((n[0] * vx + n[1] * vy + n[2] * vz) / lv);
      float key = dl > 0 ? dl : 0, sky = 0.5f + 0.5f * n[1], rim = powf(1 - nv, 3.0f);
      float L = 0.30f + 0.34f * sky + 0.78f * key;
      for (int c = 0; c < 3; c++) rgb[3 * (j * W + i) + c] = sqrtf(clampf(col[c] * L * (c == 0 ? 1.03f : c == 2 ? 0.98f : 1.0f) + 0.10f * rim, 0, 1));
      *zz = z;
    }
  }
}

/* the ball, exact (a ray against a sphere); rot = its turn (3x3, ball to world) so you can see it roll */
void draw_ball(const float *c, float rad, const float *rot, const float *cam, const float *light, int W, int H, float *zb, float *rgb) {
  Cam k; cam_of(cam, &k);
  static const float g = 1.6180339887f;
  float s[3]; to_screen(&k, c, s);
  float pr = k.foc * rad / s[2] * 1.15f + 2;
  int ix0 = (int)fmaxf(0, s[0] - pr), ix1 = (int)fminf(W - 1, s[0] + pr), iy0 = (int)fmaxf(0, s[1] - pr), iy1 = (int)fminf(H - 1, s[1] + pr);
  float ico[12][3]; int n = 0;
  for (int a = -1; a <= 1; a += 2) for (int b = -1; b <= 1; b += 2) { float v[3][3] = { {0, (float)a, b * g}, {(float)a, b * g, 0}, {b * g, 0, (float)a} }; for (int m = 0; m < 3; m++) { float l = sqrtf(1 + g * g); for (int q = 0; q < 3; q++) ico[n][q] = v[m][q] / l; n++; } }
  for (int j = iy0; j <= iy1; j++) for (int i = ix0; i <= ix1; i++) {
    float sx = (i + 0.5f - k.cx) / k.foc, sy = -(j + 0.5f - k.cy) / k.foc, d[3], o[3] = { k.ex - c[0], k.ey - c[1], k.ez - c[2] };
    for (int a = 0; a < 3; a++) d[a] = k.f[a] + sx * k.r[a] + sy * k.u[a];
    float A = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], B = o[0] * d[0] + o[1] * d[1] + o[2] * d[2], C = o[0] * o[0] + o[1] * o[1] + o[2] * o[2] - rad * rad;
    float D = B * B - A * C; if (D < 0) continue;
    float t = (-B - sqrtf(D)) / A; if (t <= 0 || t >= zb[j * W + i]) continue;
    float nn[3], m[3]; for (int a = 0; a < 3; a++) nn[a] = (o[a] + t * d[a]) / rad;
    for (int a = 0; a < 3; a++) m[a] = rot[a] * nn[0] + rot[3 + a] * nn[1] + rot[6 + a] * nn[2];
    float best = -1; for (int a = 0; a < 12; a++) { float dd = m[0] * ico[a][0] + m[1] * ico[a][1] + m[2] * ico[a][2]; if (dd > best) best = dd; }
    float w = best > 0.915f ? 0.06f : 0.90f;
    float key = nn[0] * light[0] + nn[1] * light[1] + nn[2] * light[2]; if (key < 0) key = 0;
    float L = 0.34f + 0.30f * (0.5f + 0.5f * nn[1]) + 0.62f * key;
    float v = sqrtf(clampf(w * L, 0, 1));
    float *q = rgb + 3 * (j * W + i); q[0] = v; q[1] = v; q[2] = clampf(v * 1.01f, 0, 1);
    zb[j * W + i] = t;
  }
}
