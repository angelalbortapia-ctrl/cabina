#ifndef CIELO_INCLUDED
#define CIELO_INCLUDED
float fb(float2 p) { return ru(p) * .5 + ru(p * 2.03 + 7) * .27 + ru(p * 4.1 + 3) * .15 + ru(p * 8.3) * .08; }
/// el cielo con sus cirros y el disco del sol (ambiente.js)
float3 cieloF(float3 d)
{
    float3 v = normalize(d), c = cielo(v); if (v.y > .015) { float2 q = v.xz * float2(1, -1) / (v.y + .08) * 1.15 + float2(_PAire.w * .0012, 0); float w = fb(q * float2(1, 2.6) + fb(q * .7) * 1.8), ci = smoothstep(.50, .86, w) * smoothstep(.02, .16, v.y) * .55, s = pow(max(dot(v, _PSol.xyz), 0), 6); c = lerp(c, _PCAmb.rgb * .72 + _PCSol.rgb * (.085 + .20 * s), ci); }
    float s2 = dot(v, _PSol.xyz); return c + _PCSol.rgb * (smoothstep(.99994, .99998, s2) * 14 + pow(max(s2, 0), 1800) * 1.6) * step(-.012, v.y);
}
// Nubes: cada una es un cúmulo calculado de antemano con luz desde seis lados
TEXTURE2D(_NubeA); SAMPLER(sampler_NubeA); TEXTURE2D(_NubeB); SAMPLER(sampler_NubeB); TEXTURE2D(_NubeO); SAMPLER(sampler_NubeO);
struct VNube { float4 pos : SV_POSITION; float2 u : TEXCOORD0; float3 v : TEXCOORD1; float3 s : TEXCOORD2; float2 o : TEXCOORD3; };
/// a: lugar (Unity, desde la cámara) y medio ancho; b: dibujo, espejo y opacidad
void nubeV(uint vi, float4 a, float4 b, out float3 mundo, out VNube o)
{
    uint k = vi % 6; float2 p = k == 0 || k == 3 ? float2(-1, -1) : k == 1 ? float2(-1, 1) : k == 5 ? float2(1, -1) : float2(1, 1); float3 c = float3(a.x, a.y + a.w * .5, a.z), f = -normalize(c), r = normalize(cross(f, float3(0, 1, 0)) + float3(1e-4, 0, 0)), up = cross(r, f); r = -r; up = abs(up.y) > 0 ? up * sign(up.y) : up; float es = b.y > .5 ? -1 : 1;
    o.v = c + (r * p.x * 1.25 + up * p.y) * a.w; mundo = _PCam.xyz + o.v; float2 q = float2(p.x * es, p.y) * .5 + .5; o.u = (float2(fmod(b.x, 4), 1 - floor(b.x / 4)) + q * .992 + .004) / float2(4, 2); o.s = float3(dot(_PSol.xyz, r) * es, dot(_PSol.xyz, up), dot(_PSol.xyz, f)); o.o = float2(b.z, length(c) - a.w * .35); o.pos = 0;
}
float4 nubeF(VNube i)
{
    float a = SAMPLE_TEXTURE2D(_NubeO, sampler_NubeO, i.u).r; float3 p = SAMPLE_TEXTURE2D(_NubeA, sampler_NubeA, i.u).rgb, q = SAMPLE_TEXTURE2D(_NubeB, sampler_NubeB, i.u).rgb; a = smoothstep(.02, .96, a) * i.o.x * smoothstep(60, 1100, i.o.y); float3 w = i.s * i.s; float dist = length(i.v); float3 dir = i.v / dist;
    float l = w.x * (i.s.x > 0 ? p.r : q.r) + w.y * (i.s.y > 0 ? p.g : q.g) + w.z * (i.s.z > 0 ? p.b : q.b), ha = max(dot(dir, _PSol.xyz), 0), plata = (.55 * pow(ha, 6) + 1.6 * pow(ha, 40)) * (1 - smoothstep(.25, .95, a)); float3 c = _PCSol.rgb * (l * l * .42 + l * .16 + plata * .45) + _PCAmb.rgb * (.34 + .50 * p.g + .16 * q.g) + _PHor.rgb * .10; c = bruma(c, dir, dist * .8, _PCam.w + i.v.y); return float4(c, a * exp(-dist / 190000));
}
#endif
