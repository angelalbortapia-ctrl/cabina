#ifndef CASAS_INCLUDED
#define CASAS_INCLUDED
// Cada casa es una caja con su tamaño y giro reales; la fachada, las ventanas y la azotea se pintan aquí (ciudad.js)
struct Casa { float2 en; float l, w, h, an, g, id; };
/// esquina de una caja de 1 x 1 x 1 sin piso: cinco caras de seis puntos
void caja(uint v, out float3 p, out float3 n)
{
    uint c = v / 6, k = v % 6; float2 q = k == 0 ? float2(-.5, 0) : (k == 1 || k == 3) ? float2(-.5, 1) : (k == 2 || k == 4) ? float2(.5, 1) : float2(.5, 0); if (k == 3) q = float2(-.5, 0); if (k == 4) q = float2(.5, 1); if (k == 1) q = float2(-.5, 1);
    if (c == 0) { n = float3(0, 0, -1); p = float3(q.x, q.y, -.5); } else if (c == 1) { n = float3(0, 0, 1); p = float3(-q.x, q.y, .5); } else if (c == 2) { n = float3(1, 0, 0); p = float3(.5, q.y, q.x); } else if (c == 3) { n = float3(-1, 0, 0); p = float3(-.5, q.y, -q.x); } else { n = float3(0, 1, 0); p = float3(q.x, 1, q.y - .5); }
}
struct VCasa { float4 pos : SV_POSITION; float3 n : TEXCOORD0; float3 v : TEXCOORD1; float3 c : TEXCOORD2; float3 t : TEXCOORD3; float4 w : TEXCOORD4; nointerpolation float4 m : TEXCOORD5; };
/// raiz: dónde está en Unity el cero del mapa; sombra: la aplasta contra el suelo siguiendo al sol
void casaV(uint v, Casa a, float3 raiz, bool sombra, out float3 mundo, out VCasa o)
{
    float3 p, n; caja(v, p, n); float s = h2(a.en * .37); float2 u = float2(cos(a.an), sin(a.an)), k = float2(-u.y, u.x), P = a.en + u * p.x * a.l + k * p.z * a.w; float alto = p.y * a.h, y = a.g - 1.2 + p.y * (a.h + 1.2); o = (VCasa)0;
    if (sombra) { P -= _PSol.xz / max(_PSol.y, .16) * alto; y = a.g + .25; } mundo = raiz + float3(P.x, y, P.y); if (sombra) mundo.y += .0004 * length(mundo - _PCam.xyz); o.v = mundo - _PCam.xyz; float2 nn = u * n.x + k * n.z; o.n = float3(nn.x, n.y, nn.y); o.w = float4(n.y > .5 ? p.xz : float2(abs(n.x) > .5 ? p.z * a.w : p.x * a.l, alto), y, 0); o.m = float4(a.l, a.w, a.h, floor(s * 1024 + .5) / 1024);
    if (sombra) return; float3 f = lerp(fotoL(a.en, .6), fotoL(a.en + u * a.l * .22, .3), .4); 
#if defined(_COSTA)
    f = float3(.70, .68, .64) * (.86 + .30 * s);
#endif
    f *= f * .76; o.t = f * 1.18; float g = dot(f, float3(.34, .5, .16)); float3 pa = lerp((g * .9 + .08).xxx, f, .45); float q = frac(s * 7.31);
    pa = lerp(pa, float3(.42, .40, .37), step(q, .34) * .7); pa = lerp(pa, float3(.36, .20, .13), step(.34, q) * step(q, .44) * .7); pa = lerp(pa, float3(.42, .31, .15), step(.44, q) * step(q, .53) * .65); pa = lerp(pa, float3(.30, .34, .38), step(.53, q) * step(q, .6) * .5); pa = lerp(pa, lerp(float3(.10, .14, .18), float3(.30, .31, .31), step(.45, frac(s * 17))), smoothstep(28, 55, a.h) * .85); o.c = pa * (.78 + .4 * frac(s * 13.7));
}
float3 casaF(VCasa i, float alt0)
{
    float sF = i.m.w; float3 n = normalize(i.n); float dist = length(i.v); float3 dir = i.v / dist, c; float ao = 1; float2 vW = i.w.xy; float px0 = fwidth(vW.x); float2 dW = fwidth(vW);
    if (n.y > .5)
    {
        float2 m = (.5 - abs(vW)) * i.m.xy; float b = min(m.x, m.y), px = max(px0 * i.m.x, .02), cer = 1 - smoothstep(.4, 1.6, px); c = i.t * (.92 + .16 * h2(floor(vW * i.m.xy / 3) + sF * 50)); c *= 1 - .35 * cer * (1 - smoothstep(.25, .75 + px, b)) * step(.18, b); c = lerp(c, i.c * 1.15, cer * step(b, .22));
        float2 q = vW * i.m.xy - float2(frac(sF * 31) - .5, frac(sF * 47) - .5) * (i.m.xy - 3); c = lerp(c, .018, step(length(q), .62) * step(i.m.z, 17) * step(3, min(i.m.x, i.m.y)) * cer); q -= float2(1.9, .4); c = lerp(c, .22, step(max(abs(q.x), abs(q.y)), .8) * cer * step(.4, frac(sF * 77)) * step(i.m.z, 17));
    }
    else
    {
        c = i.c; float alto = smoothstep(26, 48, i.m.z), pl = lerp(2.9, 3.6, alto), an = lerp(lerp(3.1, 4.8, frac(sF * 5)), 1.6, alto); float2 g = float2(vW.x / an + sF * 9, vW.y / pl), f = frac(g), px = dW / float2(an, pl) + 1e-4; float ok = 1 - smoothstep(.35, .95, max(px.x, px.y));
        float2 x0 = lerp(float2(.24, .34), float2(.05, .22), alto), x1 = lerp(float2(.72, .78), float2(.95, .94), alto), r = smoothstep(x0 - px * .5, x0 + px * .5, f) - smoothstep(x1 - px * .5, x1 + px * .5, f); float v = lerp(lerp(.2, .62, alto), r.x * r.y, ok) * step(vW.y, i.m.z - .5); v *= lerp(step(.38, h2(floor(g) + sF * 31)), 1, max(alto, 1 - ok));
        float3 rf = reflect(dir, n), vid = float3(.035, .05, .065) + cielo(normalize(float3(rf.x, abs(rf.y) * .9 + .02, rf.z))) * (.16 + .5 * pow(saturate(1 - abs(dot(dir, n))), 4)) * lerp(.55, 1, alto) + _PCSol.rgb * pow(max(dot(rf, _PSol.xyz), 0), 90) * .8 * alto * step(0, dot(n, _PSol.xyz)); c = lerp(c, vid, v * .9); ao = lerp(.62, 1, smoothstep(0, 7, vW.y));
    }
    float3 am = lerp(_PCAmb.rgb, dot(_PCAmb.rgb, .33) * float3(1.08, 1, .92), .55), o = c * (_PCSol.rgb * max(dot(n, _PSol.xyz), 0) * sombraAvion(i.v + _PCam.xyz) + am * (.62 + .36 * n.y) * ao + _PCSol.rgb * _PSol.y * .10 * (1 - n.y)); return bruma(o, dir, dist, i.w.z + alt0);
}
#endif
