#ifndef PIEZA_INCLUDED
#define PIEZA_INCLUDED
// Terminales, pasarelas, aviones parados, letreros y monumentos. El alfa del color dice de qué es cada cosa.
TEXTURE2D(_Mur); SAMPLER(sampler_Mur); TEXTURE2D(_Vid); SAMPLER(sampler_Vid); TEXTURE2D(_Lam); SAMPLER(sampler_Lam); TEXTURE2D(_Letreros); SAMPLER(sampler_Letreros);
float3 aLineal(float3 c) { return c * c * (c * .305306 + .682171) + c * .012523; }
float3 piezaF(float3 n0, float3 v, float4 col, float2 uv, float alt)
{
    float3 n = normalize(n0); float d = length(v); float3 dir = v / d; int q = (int)(col.a * 255 / 32 + .5); float3 c = col.rgb * col.rgb; float2 dx = ddx(uv), dy = ddy(uv); float brillo = .12, dur = 24, espejo = 0;
    if (q == 1) c *= aLineal(SAMPLE_TEXTURE2D_GRAD(_Mur, sampler_Mur, uv, dx, dy).rgb); else if (q == 2) { c *= aLineal(SAMPLE_TEXTURE2D_GRAD(_Vid, sampler_Vid, uv, dx, dy).rgb); brillo = 1.4; dur = 120; espejo = .55; } else if (q == 3) { c *= aLineal(SAMPLE_TEXTURE2D_GRAD(_Lam, sampler_Lam, uv, dx, dy).rgb); brillo = .3; espejo = .06; } else if (q == 4) c = aLineal(SAMPLE_TEXTURE2D_GRAD(_Letreros, sampler_Letreros, uv, dx, dy).rgb); else if (q == 5) { brillo = .7; dur = 60; espejo = .16; } else if (q == 6) brillo = 0;
    float nl = max(dot(n, _PSol.xyz), 0); float3 am = lerp(_PCAmb.rgb, dot(_PCAmb.rgb, .33) * float3(1.08, 1, .92), .55), r = reflect(dir, n), o = c * (_PCSol.rgb * nl + am * (.62 + .36 * n.y) + _PCSol.rgb * _PSol.y * .10 * (1 - n.y)); float fr = pow(saturate(1 - abs(dot(dir, n))), 4);
    if (espejo > 0) o = lerp(o, r.y > 0 ? cielo(r) : _PHor.rgb * .35, saturate(espejo * (.35 + 1.3 * fr))); o += _PCSol.rgb * pow(max(dot(r, _PSol.xyz), 0), dur) * brillo * step(0, dot(n, _PSol.xyz)); return bruma(o, dir, d, alt);
}
#endif
