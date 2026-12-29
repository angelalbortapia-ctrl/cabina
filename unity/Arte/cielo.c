// gcc -O3 -march=native -fopenmp cielo.c -o cielo -lm ; ./cielo ancho alto azimut_sol elevacion > cielo.raw (float rgb) : cielo con cúmulos de volumen, en panorama
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
typedef struct { float x, y, z; } V;
#define N 128
static float T[N][N][N];
static float sua(float a, float b, float x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
static float ru(float x, float y, float z) { int i = floorf(x), j = floorf(y), k = floorf(z); float u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); 
#define A(a, b, c) T[(i + a) & 127][(j + b) & 127][(k + c) & 127]
 return (1 - w) * ((1 - v) * ((1 - u) * A(0, 0, 0) + u * A(1, 0, 0)) + v * ((1 - u) * A(0, 1, 0) + u * A(1, 1, 0))) + w * ((1 - v) * ((1 - u) * A(0, 0, 1) + u * A(1, 0, 1)) + v * ((1 - u) * A(0, 1, 1) + u * A(1, 1, 1))); }
static float fbm(float x, float y, float z, int o) { float s = 0, a = .5; for (; o--;) { s += a * ru(x, y, z); x = x * 2.03f + 17.1f; y = y * 2.03f + 5.3f; z = z * 2.03f + 9.7f; a *= .5; } return s; }
#define B0 1500.f
#define B1 3900.f
static float dens(V p, int fino) { float h = (p.y - B0) / (B1 - B0); if (h <= 0 || h >= 1) return 0; float c = fbm(p.x / 3600 + 3.1f, 1.7f, p.z / 3600 + 8.2f, 4); float cob = sua(.50f, .70f, c); if (cob < .01f) return 0; float alto = .25f + .75f * cob; float per = sua(0, .07f, h) * (1 - sua(alto * .55f, alto, h));
 // coliflor: ruido doblado, de bolas grandes a chicas
 float q = 0, am = .5f, k = 1 / 620.f, su = 0; int o = fino ? 6 : 3; for (; o--;) { float v = ru(p.x * k + 3.7f * o, p.y * k * 1.1f, p.z * k + 1.9f * o); v = 1 - fabsf(2 * v - 1); q += am * v; su += am; am *= .56f; k *= 2.07f; } q /= su;
 float d = cob * per * 1.05f - q * (.42f + .50f * h) * (1.15f - .35f * cob); return d > 0 ? (d * 4.5f > 1 ? 1 : d * 4.5f) : 0; }
int main(int n, char **a) {
  int W = atoi(a[1]), H = atoi(a[2]); float az = atof(a[3]) * .0174533f, el = atof(a[4]) * .0174533f; V S = {sinf(az) * cosf(el), sinf(el), cosf(az) * cosf(el)}; srand(11); for (int i = 0; i < N; i++) for (int j = 0; j < N; j++) for (int k = 0; k < N; k++) T[i][j][k] = rand() / (float)RAND_MAX; float *o = malloc(W * H * 12);
#pragma omp parallel for schedule(dynamic, 4)
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    float f = (.5f - (y + .5f) / H) * 3.14159265f, g = ((x + .5f) / W - .5f) * 6.2831853f; V d = {sinf(g) * cosf(f), sinf(f), cosf(g) * cosf(f)}; float mu = d.x * S.x + d.y * S.y + d.z * S.z, e = d.y < 0 ? 0 : d.y;
    // azul por altura, blanco en el horizonte, y halo del sol
    float hz = expf(-e * 5.2f), al = powf(e, .55f); float r = .46f - .36f * al, gg = .64f - .36f * al, b = .92f - .22f * al; r += (.86f - r) * hz * .85f; gg += (.90f - gg) * hz * .82f; b += (.94f - b) * hz * .75f; float ha = powf(mu > 0 ? mu : 0, 6) * .16f + powf(mu > 0 ? mu : 0, 60) * .35f + powf(mu > 0 ? mu : 0, 900) * 1.6f; r += ha; gg += ha * .95f; b += ha * .85f; if (mu > .99995f) r = gg = b = 12;
    // cirros
    if (d.y > .02f) { float t = 9000 / (d.y + .03f); float c = fbm(d.x * t / 9000 * .8f + d.z * t / 30000, 3.3f, d.z * t / 5200, 5); c = sua(.50f, .74f, c) * .38f * sua(.03f, .25f, d.y); r += (1.02f - r) * c; gg += (1.03f - gg) * c; b += (1.05f - b) * c; }
    if (d.y > .018f) { float t0 = B0 / d.y, t1 = B1 / d.y; if (t1 > 90000) t1 = 90000; if (t0 < t1) { int P = 170; float dt = (t1 - t0) / P, tr = 1, cr = 0, cg = 0, cb = 0, dist = 0; float jit = rand() / (float)RAND_MAX; if (dt > 240) dt = 240;
      for (int i = 0; i < P && tr > .02f; i++) { float t = t0 + (i + jit) * dt; V p = {d.x * t, d.y * t, d.z * t}; float q = dens(p, 1); if (q <= 0) continue; float so = 0, l = 60; for (int k = 0; k < 6; k++) { V s = {p.x + S.x * l, p.y + S.y * l, p.z + S.z * l}; so += dens(s, k < 2) * l * .62f; l *= 1.75f; }
        float ext = q * .0105f, bt = expf(-so * .0050f), pol = 1 - expf(-so * .012f - .25f), fa = .75f + .9f * powf(mu > 0 ? mu : 0, 8); float su = (bt * .75f + .25f * expf(-so * .0011f)) * fa * (.55f + .6f * pol); float h = (p.y - B0) / (B1 - B0); float am = .30f + .42f * h; float R = su * 1.28f + am * .74f, G = su * 1.20f + am * .84f, B = su * 1.08f + am * 1.02f; float ab = 1 - expf(-ext * dt); if (dist == 0) dist = t; cr += tr * ab * R; cg += tr * ab * G; cb += tr * ab * B; tr *= 1 - ab; }
      float ai = 1 - expf(-dist / 42000); float op = 1 - tr; cr += (r * op - cr) * ai; cg += (gg * op - cg) * ai; cb += (b * op - cb) * ai; r = r * tr + cr; gg = gg * tr + cg; b = b * tr + cb; } }
    if (d.y < 0) { float k = sua(0, -.05f, d.y); r += (.42f - r) * k; gg += (.40f - gg) * k; b += (.38f - b) * k; }
    float *q = o + (y * W + x) * 3; q[0] = r; q[1] = gg; q[2] = b; }
  fwrite(o, 12, W * H, stdout); return 0; }
