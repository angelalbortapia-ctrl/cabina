#ifndef VERDE_INCLUDED
#define VERDE_INCLUDED
// Árboles donde la foto es verde, en una rejilla que te sigue (ciudad.js). Cada uno son 35 puntos y 56 triángulos.
TEXTURE2D(_Altura); SAMPLER(sampler_Altura); TEXTURE2D(_Aero); SAMPLER(sampler_Aero);
struct VArbol { float4 pos : SV_POSITION; float3 n : TEXCOORD0; float3 v : TEXCOORD1; float3 c : TEXCOORD2; float4 w : TEXCOORD3; };
float alturaEn(float2 en) { float2 u = (en - _AlturaC.xy) / (_AlturaC.zw - _AlturaC.xy); if (_AlturaP.y < .5) return _AlturaP.x; return (SAMPLE_TEXTURE2D_LOD(_Altura, sampler_Altura, u * (1024.0 / 1025) + .5 / 1025, 0).r * 65535 - 8192) / 8; }
float enPista(float2 en, float4 a, float4 b) { float2 q = en - a.xy; float s = dot(q, a.zw), t = abs(dot(q, float2(a.w, -a.z))); return (b.x > 1 && s > -500 && s < b.x + 500 && t < 130) ? 0 : 1; }
/// I: casilla dentro de la rejilla; centro y radio en _Rejilla
void arbolV(uint vi, float2 I, float3 raiz, out float3 mundo, out VArbol o)
{
    o = (VArbol)0; float2 id = _Rejilla.xy + I, r = float2(h2(id + 2), h2(id + 11)), en = (id + r - .5) * 17; float3 cf = fotoL(en, .4); float s = h2(id * 1.7 + 5);
#if defined(_COSTA)
    float vive = step(s, .85 * smoothstep(.02, .07, cf.g - cf.b) * smoothstep(-.02, .02, cf.g - cf.r) * smoothstep(0, .03, cf.r - cf.b)); { float2 q = en - _PA0.xy; float x = dot(q, _PA0.zw), y = dot(q, float2(_PA0.w, -_PA0.z)) * sign(_Plat.z); if (x > -350 && x < _PA1.x + 350 && y > -40 && y < max(abs(_Plat.z), abs(_Plat.w)) + 160) vive = 0; }
#else
    float nd = SAMPLE_TEXTURE2D_LOD(_Capas, sampler_Capas, uvEn(en, _ValleC), 0).g * .9, verde = smoothstep(.012, .055, cf.g - max(cf.r, cf.b)) * (1 - smoothstep(.40, .50, dot(cf, .33))), vive = step(s, verde * (.30 + .75 * smoothstep(.3, .62, nd))); float2 a = uvEn(en, _AeroC); if (a.x > 0 && a.y > 0 && a.x < 1 && a.y < 1) vive *= step(SAMPLE_TEXTURE2D_LOD(_Aero, sampler_Aero, a, 1).b, .2);
#endif
    vive *= enPista(en, _PA0, _PA1) * enPista(en, _PB0, _PB1); float2 cam = _PCam.xz - raiz.xz; float dd = length(en - cam) / _Rejilla.z; vive *= 1 - smoothstep(.70, .98, dd); float h = vive > .01 ? alturaEn(en) : 0, pino = step(2520, h + _AlturaP.z + 500 * (r.x - .5));
    float pi = vi % 7, k = vi / 7, an = (pi + (k == 1 || k == 3 ? .5 : 0)) / 7 * 6.28318 + s * 6; int q = (int)k; float rp = q == 0 ? lerp(.45, 1, pino) : q == 1 ? lerp(.95, .74, pino) : q == 2 ? lerp(1, .50, pino) : q == 3 ? lerp(.66, .25, pino) : 0, yp = q == 0 ? lerp(.16, .10, pino) : q == 1 ? lerp(.34, .32, pino) : q == 2 ? lerp(.62, .55, pino) : q == 3 ? lerp(.88, .80, pino) : 1, bu = .78 + .44 * h2(float2(pi + k * 7, s * 90)), al = lerp(5.5, 15, pino) * (.65 + .8 * r.y) * vive, ac = al * lerp(.52, .21, pino) * bu;
#if defined(_COSTA)
    ac *= 1.9; al *= 1.15;
#endif
   
    float3 p = float3(cos(an) * rp * ac, yp * al - .3, sin(an) * rp * ac); mundo = raiz + float3(en.x, h, en.y) + p; o.v = mundo - _PCam.xyz; o.n = normalize(float3(cos(an), lerp(k * .6 - .7, .45, pino), sin(an))); o.w = float4(k / 4, bu, h + _AlturaP.z, vive);
    float3 co = cf * cf * .72; o.c = lerp(lerp(float3(.075, .10, .034), float3(.036, .058, .028), pino), co, _AlturaP.w) * (.75 + .7 * h2(id + 7)); o.c = lerp(o.c, float3(.085, .080, .032), step(.86, h2(id + 29)) * (1 - pino) * .35);
}
float3 arbolF(VArbol i) { float3 n = normalize(i.n); float d = length(i.v), l = max(dot(n, _PSol.xyz) * .45 + .42, 0); float3 o = i.c * (_PCSol.rgb * l * (.45 + .55 * i.w.x) * i.w.y + _PCAmb.rgb * (.42 + .58 * i.w.x)); return bruma(o, i.v / d, d, i.w.z); }
#endif
