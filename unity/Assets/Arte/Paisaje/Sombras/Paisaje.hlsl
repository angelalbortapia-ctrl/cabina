#ifndef PAISAJE_INCLUDED
#define PAISAJE_INCLUDED
// Lo que comparten suelo, casas, árboles, piezas, cielo y nubes. Viene de vuela/js (mundo.js, ciudad.js, ambiente.js), con x al este, y arriba y z al norte.
// Luz del día; la pone Paisaje.cs. _PCam: xyz de la cámara en Unity, w su altura sobre el mar. _PAire: visibilidad, base de la bruma, exposición, segundos.
float4 _PSol, _PCSol, _PCAmb, _PCen, _PHor, _PTibio, _PCam, _PAire;
TEXTURE3D(_PTabla); SAMPLER(sampler_PTabla);

float h2(float2 p) { p = frac(p * float2(.1031, .1030)); p += dot(p, p.yx + 33.33); return frac((p.x + p.y) * p.x); }
float ru(float2 p) { float2 i = floor(p), f = frac(p); f = f * f * (3 - 2 * f); return lerp(lerp(h2(i), h2(i + float2(1, 0)), f.x), lerp(h2(i + float2(0, 1)), h2(i + float2(1, 1)), f.x), f.y); }
float linea(float x, float w, float px) { return (1 - smoothstep(w, w + px, abs(x))) * min(1, 2.2 * w / (px + .001)); }

float3 cielo(float3 d)
{
    float h = saturate(d.y), s = max(dot(d, _PSol.xyz), 0), bajo = pow(1 - h, 5); float3 c = lerp(_PCen.rgb, _PHor.rgb, pow(1 - h, 3.2));
    c = lerp(c, _PTibio.rgb, clamp(bajo * (.25 + .75 * pow(max(dot(normalize(float3(d.x, .02, d.z)), normalize(float3(_PSol.x, .02, _PSol.z))), 0), 3)) * .85, 0, 1)); return c + _PTibio.rgb * (pow(s, 24) * .30 + pow(s, 180) * .55);
}
float capa(float a, float b, float d, float base, float H) { float ha = max(a - base, 0) / H, hb = max(b - base, 0) / H, x = hb - ha; return d * exp(-ha) * (abs(x) < 1e-3 ? 1 : (1 - exp(-x)) / (abs(x) < 1e-3 ? 1 : x)); }
float3 bruma(float3 c, float3 d, float dist, float alt)
{
    float t = dist / _PAire.x + capa(_PCam.w, alt, dist, _PAire.y, 420) / (_PAire.x * .42); float3 ext = exp(-t * float3(.80, .95, 1.22)); return c * ext + cielo(normalize(float3(d.x, .04, d.z))) * (1 - ext) * float3(.98, .97, .98);
}
/// El revelado de la app web (ACES) y, encima, la tabla que deshace el de Unity: en la pantalla queda el mismo color que en la web.
float3 aces(float3 c)
{
    c *= _PAire.z / .6; c = float3(dot(c, float3(.59719, .35458, .04823)), dot(c, float3(.07600, .90834, .01566)), dot(c, float3(.02840, .13383, .83777))); float3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .4329510) + .238081; c = a / b;
    return saturate(float3(dot(c, float3(1.60475, -.53108, -.07367)), dot(c, float3(-.10208, 1.10813, -.00605)), dot(c, float3(-.00327, -.07276, 1.07602))));
}
float3 pantalla(float3 c) { c = aces(max(c, 0)); return c <= .0031308 ? c * 12.92 : 1.055 * pow(max(c, 1e-5), 1 / 2.4) - .055; }
float4 revela(float3 c, float a) { return float4(SAMPLE_TEXTURE3D_LOD(_PTabla, sampler_PTabla, pantalla(c) * (32.0 / 33) + .5 / 33, 0).rgb, a); }

/// La sombra de tu avión en cualquier cosa: el avión siempre va en el cero, así que basta seguir el rayo hacia el sol hasta su altura. De lejos se hace suave, como la de verdad.
/// _PAvion: seno y coseno del rumbo, tamaño de la silueta y qué tan oscura.
TEXTURE2D(_PSilueta); SAMPLER(sampler_PSilueta); float4 _PAvion;
float sombraAvion(float3 w)
{
    if (_PAvion.w < .01 || w.y > 0) return 1; float2 q = w.xz - _PSol.xz * (w.y / max(_PSol.y, .15)); q = float2(q.x * _PAvion.y - q.y * _PAvion.x, q.x * _PAvion.x + q.y * _PAvion.y) / _PAvion.z; q.y += .033;
    if (max(abs(q.x), abs(q.y)) > .5) return 1; return 1 - _PAvion.w * SAMPLE_TEXTURE2D_LOD(_PSilueta, sampler_PSilueta, q + .5, log2(max(1, -w.y * .13))).r;
}
/// lo que se queda de luz en una sombra, para multiplicar
float3 sombraF(float3 v) { float d = length(v); float3 a = _PCAmb.rgb * .85, k = a / (a + _PCSol.rgb * max(_PSol.y, .05)); float f = exp(-d / _PAire.x * 2.2) * (1 - smoothstep(5000, 9000, d)); return pow(lerp(1, lerp(dot(k, .33).xxx, k, .35) * .62 + .38, f), 1.9); }

// ---------- la foto del suelo: de 10 m por punto donde la hay y de 73 en el resto
TEXTURE2D(_Foto); SAMPLER(sampler_Foto); TEXTURE2D(_Valle); SAMPLER(sampler_Valle); TEXTURE2D(_Capas); SAMPLER(sampler_Capas);
float4 _FotoC, _ValleC;      // este del borde, norte del borde, ancho y alto
float2 uvEn(float2 en, float4 c) { return float2(en.x - c.x, c.y - en.y) / c.zw; }
float dentro(float2 uv, float o) { float2 a = smoothstep(0, o, uv) * (1 - smoothstep(1 - o, 1, uv)); return a.x * a.y; }
float3 fotoL(float2 en, float lod) { float2 u = uvEn(en, _FotoC); float3 b = SAMPLE_TEXTURE2D_LOD(_Valle, sampler_Valle, uvEn(en, _ValleC), max(lod - 2.8, 0)).rgb; float w = dentro(u, .01); return w > 0 ? lerp(b, SAMPLE_TEXTURE2D_LOD(_Foto, sampler_Foto, u, lod).rgb, w) : b; }
#endif
