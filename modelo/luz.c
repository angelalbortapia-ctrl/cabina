// Luz de cabina: cuánta luz de afuera llega a cada punto, con rebotes y separada por dirección (armónicos de grado 1).
// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC luz.c -o luz.so
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float lo[3], hi[3]; int a, n; } Nodo; // n>0: hoja; si no, hijos a y a+1
typedef struct { float v[3], e1[3], e2[3], n[3], al; } Tri;
static Tri *T; static Nodo *B; static int nb; static int *id; static float (*ce)[3], (*bl)[3], (*bh)[3];
static void arma(int k, int a, int n) {
  Nodo *q = &B[k]; for (int j = 0; j < 3; j++) { q->lo[j] = 1e9; q->hi[j] = -1e9; } float cl[3] = {1e9,1e9,1e9}, ch[3] = {-1e9,-1e9,-1e9};
  for (int i = a; i < a + n; i++) for (int j = 0; j < 3; j++) { int t = id[i]; if (bl[t][j] < q->lo[j]) q->lo[j] = bl[t][j]; if (bh[t][j] > q->hi[j]) q->hi[j] = bh[t][j]; if (ce[t][j] < cl[j]) cl[j] = ce[t][j]; if (ce[t][j] > ch[j]) ch[j] = ce[t][j]; }
  int ax = 0; for (int j = 1; j < 3; j++) if (ch[j] - cl[j] > ch[ax] - cl[ax]) ax = j; if (n <= 4 || ch[ax] - cl[ax] < 1e-7) { q->a = a; q->n = n; return; }
  enum { K = 16 }; int c[K] = {0}; float L[K][6], s = K * .9999f / (ch[ax] - cl[ax]); for (int b = 0; b < K; b++) for (int j = 0; j < 3; j++) { L[b][j] = 1e9; L[b][j + 3] = -1e9; }
  for (int i = a; i < a + n; i++) { int t = id[i], b = (ce[t][ax] - cl[ax]) * s; c[b]++; for (int j = 0; j < 3; j++) { if (bl[t][j] < L[b][j]) L[b][j] = bl[t][j]; if (bh[t][j] > L[b][j + 3]) L[b][j + 3] = bh[t][j]; } }
  float mj = 1e30; int mb = 0; for (int m = 1; m < K; m++) { float A[6] = {1e9,1e9,1e9,-1e9,-1e9,-1e9}, C[6] = {1e9,1e9,1e9,-1e9,-1e9,-1e9}; int na = 0, nc = 0; for (int b = 0; b < K; b++) { float *q2 = b < m ? A : C; if (b < m) na += c[b]; else nc += c[b]; for (int j = 0; j < 3; j++) { if (L[b][j] < q2[j]) q2[j] = L[b][j]; if (L[b][j + 3] > q2[j + 3]) q2[j + 3] = L[b][j + 3]; } } if (!na || !nc) continue;
    #define SUP(q) ((q[3]-q[0])*(q[4]-q[1])+(q[4]-q[1])*(q[5]-q[2])+(q[5]-q[2])*(q[3]-q[0]))
    float v = SUP(A) * na + SUP(C) * nc; if (v < mj) { mj = v; mb = m; } }
  int i = a, z = a + n - 1; while (i <= z) { int t = id[i]; if ((int)((ce[t][ax] - cl[ax]) * s) < mb) i++; else { id[i] = id[z]; id[z--] = t; } } int m = i - a; if (!m || m == n) m = n / 2;
  int h = nb; nb += 2; q->a = h; q->n = 0; arma(h, a, m); arma(h + 1, a + m, n - m); }
void escena(const float *P, const float *al, int n) { free(T); free(B); free(id); T = malloc(n * sizeof(Tri)); B = malloc((2 * n + 2) * sizeof(Nodo)); id = malloc(n * 4); ce = malloc(n * 12); bl = malloc(n * 12); bh = malloc(n * 12); Tri *S = malloc(n * sizeof(Tri));
  for (int i = 0; i < n; i++) { const float *p = P + 9 * i; Tri *t = &S[i]; id[i] = i; for (int j = 0; j < 3; j++) { t->v[j] = p[j]; t->e1[j] = p[3 + j] - p[j]; t->e2[j] = p[6 + j] - p[j]; bl[i][j] = fminf(p[j], fminf(p[3 + j], p[6 + j])) - 1e-6f; bh[i][j] = fmaxf(p[j], fmaxf(p[3 + j], p[6 + j])) + 1e-6f; ce[i][j] = (bl[i][j] + bh[i][j]) / 2; } float *a = t->e1, *b = t->e2; t->n[0] = a[1] * b[2] - a[2] * b[1]; t->n[1] = a[2] * b[0] - a[0] * b[2]; t->n[2] = a[0] * b[1] - a[1] * b[0]; float l = 1 / sqrtf(t->n[0] * t->n[0] + t->n[1] * t->n[1] + t->n[2] * t->n[2] + 1e-30f); for (int j = 0; j < 3; j++) t->n[j] *= l; t->al = al[i]; }
  nb = 1; arma(0, 0, n); for (int i = 0; i < n; i++) T[i] = S[id[i]]; free(S); free(ce); free(bl); free(bh); }
static int choca(const float *o, const float *d, float *tm) { float iv[3] = {1 / d[0], 1 / d[1], 1 / d[2]}; int pi[64], np = 0, r = -1; pi[np++] = 0; float mt = 60;
  while (np) { Nodo *q = &B[pi[--np]]; float a = 0, b = mt; for (int j = 0; j < 3; j++) { float x = (q->lo[j] - o[j]) * iv[j], y = (q->hi[j] - o[j]) * iv[j]; a = fmaxf(a, fminf(x, y)); b = fminf(b, fmaxf(x, y)); } if (a > b) continue;
    if (!q->n) { pi[np++] = q->a; pi[np++] = q->a + 1; continue; }
    for (int i = q->a; i < q->a + q->n; i++) { Tri *t = &T[i]; const float *e1 = t->e1, *e2 = t->e2; float p[3] = {d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]}, det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (fabsf(det) < 1e-14f) continue; float f = 1 / det, s[3] = {o[0] - t->v[0], o[1] - t->v[1], o[2] - t->v[2]}, u = f * (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]); if (u < 0 || u > 1) continue; float k[3] = {s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]}, v = f * (d[0] * k[0] + d[1] * k[1] + d[2] * k[2]); if (v < 0 || u + v > 1) continue; float w = f * (e2[0] * k[0] + e2[1] * k[1] + e2[2] * k[2]); if (w > 1e-5f && w < mt) { mt = w; r = i; } } }
  *tm = mt; return r; }
static float az(unsigned *s) { *s ^= *s << 13; *s ^= *s >> 17; *s ^= *s << 5; return (*s >> 8) * (1.f / 16777216.f); }
static void coseno(const float *n, float u, float v, float *d) { float s = copysignf(1, n[2]), a = -1 / (s + n[2]), b = n[0] * n[1] * a, t[3] = {1 + s * n[0] * n[0] * a, s * b, -s * n[0]}, w[3] = {b, s + n[1] * n[1] * a, -n[1]}, r = sqrtf(u), f = 6.2831853f * v, x = r * cosf(f), y = r * sinf(f), z = sqrtf(fmaxf(0, 1 - u)); for (int j = 0; j < 3; j++) d[j] = t[j] * x + w[j] * y + n[j] * z; }
// P, N: puntos y normales; S: cuatro números por punto (total y vector)
void luz(const float *P, const float *N, int n, int ray, int reb, float sube, float *S) {
  #pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < n; i++) { unsigned s = 2654435761u * (i + 1) | 1; float a[4] = {0}, g0 = az(&s), g1 = az(&s); for (int k = 0; k < 4; k++) az(&s);
    for (int r = 0; r < ray; r++) { float o[3], m[3], d[3], pe = 1; for (int j = 0; j < 3; j++) { m[j] = N[3 * i + j]; o[j] = P[3 * i + j] + m[j] * sube; } float u = fmodf((r + g0) / ray, 1), v = fmodf(r * .61803399f + g1, 1);
      for (int b = 0; b <= reb; b++) { coseno(m, u, v, d); float t; int h = choca(o, d, &t); if (h < 0) { a[0] += pe; a[1] += pe * d[0]; a[2] += pe * d[1]; a[3] += pe * d[2]; break; } Tri *q = &T[h]; pe *= q->al; if (pe < .004f) break; float c = q->n[0] * d[0] + q->n[1] * d[1] + q->n[2] * d[2] > 0 ? -1 : 1; for (int j = 0; j < 3; j++) { m[j] = q->n[j] * c; o[j] += d[j] * t + m[j] * 2e-4f; } u = az(&s); v = az(&s); } }
    for (int k = 0; k < 4; k++) S[4 * i + k] = a[k] / ray; } }
