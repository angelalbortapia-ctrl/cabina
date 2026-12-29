#ifndef SUELO_INCLUDED
#define SUELO_INCLUDED
// El suelo visto de cerca y de lejos: foto, grano, calles, plataformas, pistas con su goma y pintura, agua y sombra de las nubes (mundo.js)
TEXTURE2D(_Calles); SAMPLER(sampler_Calles); TEXTURE2D(_Aero); SAMPLER(sampler_Aero); TEXTURE2D(_Normal); SAMPLER(sampler_Normal); TEXTURE2D(_Num); SAMPLER(sampler_Num); TEXTURE2D(_SombraNubes); SAMPLER(sampler_SombraNubes);
#define EN1(A, B, X, Q) (smoothstep((A) - (Q) * .5, (A) + (Q) * .5, X) * (1 - smoothstep((B) - (Q) * .5, (B) + (Q) * .5, X)))

/// una pista: a = umbral y dirección; b = largo, ancho y renglón de sus números
void pista(float2 en, float2 dx, float2 dy, float px, float pm, float cerca, float4 a, float4 b, inout float3 pav, inout float asf, inout float campo)
{
    float2 q = en - a.xy, la = float2(a.w, -a.z); float s = dot(q, a.zw), t = dot(q, la), L = b.x, W = b.y * .5, kk = b.z; if (L < 1 || abs(t) > W + 40 || s < -80 || s > L + 80) return;
    float s2 = min(s, L - s), at = abs(t); campo = max(campo, .8); float cuerpo = linea(t, W + 7.5, px) * smoothstep(-px - 60, -58, s2); if (cuerpo <= 0) return;
    float lt = max(abs(dot(dx, la)) + abs(dot(dy, la)), .01), ls = max(abs(dot(dx, a.zw)) + abs(dot(dy, a.zw)), .01), carril = floor(t / 7.5);
    float gr = .84 + .16 * ru(en * .05) + .20 * (ru(float2(floor(s / 141 + carril * .37) * 5.3, carril * 3.7 + kk * 9)) - .5) + .14 * (ru(float2(s * .012, t * .9)) - .5); float3 c = float3(.080, .080, .084) * gr * (.90 + .20 * lerp(.5, ru(en * 5), cerca));
    c = lerp(c, float3(.150, .147, .140) * gr, smoothstep(W - .2, W + .4, at)); c *= 1 - .26 * (1 - smoothstep(.05, max(.2, lt), abs(frac(t / 7.5 + .5) - .5) * 7.5)) * min(1, .25 / lt) * step(at, W);
    { float g = s + 2.6 * ru(float2(t * .35, floor(s / 37) * 3.1)); c *= 1 - .42 * (1 - smoothstep(.05, max(.16, ls), abs(frac(g / 37) - .5) * 37)) * min(1, .2 / ls) * step(at, W) * step(.35, ru(float2(floor(g / 37) * 1.7, carril * 2.3))); }
    float h1 = (at - 3.3) / 2.7, h3 = t / 9.5, ras = lerp(.62, .62 * ru(float2(t * 2.6, s * .0065 + kk * 5)) + .55 * lerp(.5, ru(float2(t * 8.3, s * .021)), 1 - smoothstep(.15, .7, lt)), 1 - smoothstep(.3, 1.6, lt)), zona = smoothstep(95, 360, s2) * (1 - smoothstep(560, 1250, s2));
    float hu = clamp(zona * (.95 * exp(-h1 * h1) + .50 * exp(-h3 * h3)) * ras * 1.25, 0, .94); c *= 1 - .13 * exp(-h1 * h1); c = lerp(c, float3(.0155, .0155, .0165), hu);
    float bl = linea(at - (W - 1.2), .45, lt) * step(-1, s2);
    { float d = frac(s / 60) * 60, da = lerp(smoothstep(0, max(ls, .05), d) * (1 - smoothstep(36, 36 + max(ls, .05), d)), .6, smoothstep(14, 40, ls)); bl = max(bl, linea(t, .45, lt) * da * smoothstep(112, 114, s2)); }
    bl = max(bl, EN1(6, 51, s2, ls) * step(1.5, at) * step(at, W - 3) * lerp(1 - smoothstep(.5 - lt * .28, .5 + lt * .28, abs(frac((at - 1.6) / 3.15) * 2 - .5)), .5, smoothstep(1.6, 3.4, lt))); bl = max(bl, EN1(300, 345, s2, ls) * EN1(9, 18, at, lt));
    [unroll] for (int z = 0; z < 5; z++) { float zs = z == 0 ? 150 : z == 1 ? 450 : z == 2 ? 600 : z == 3 ? 750 : 900, zn = z == 0 ? 3 : z > 2 ? 1 : 2; bl = max(bl, EN1(zs, zs + 22.5, s2, ls) * step(9, at) * step(at, 9 + zn * 3.3) * lerp(step(frac((at - 9) / 3.3), .55), .55, smoothstep(1.2, 3, lt))); }
    float lado = s < L * .5 ? 1 : -1; float2 nu = float2(t * lado / 22 + .5, (s2 - 57) / 44); float fila = kk * 2 + (lado > 0 ? 0 : 1); bl = max(bl, SAMPLE_TEXTURE2D_GRAD(_Num, sampler_Num, float2(saturate(nu.x), (fila + 1 - saturate(nu.y)) / 8), float2(lt / 22, 0), float2(0, ls / 352)).r * step(0, nu.x) * step(nu.x, 1) * step(0, nu.y) * step(nu.y, 1));
    float gas = smoothstep(.25, .6, .5 * ru(en * .9) + .5 * ru(en * float2(3.1, 3.7))); c = lerp(c, float3(.70, .70, .68) * (.87 + .16 * ru(en * 1.3)), saturate(bl) * lerp(.78, .98, gas) * (1 - .72 * hu));
    c = lerp(c, float3(.55, .37, .03), step(s2, -2) * (1 - smoothstep(.45, .45 + px, abs(frac((-s2 - at * .8) / 15) - .5) * 15)) * step(at, W) * .85); pav = lerp(pav, c, cuerpo); asf = max(asf, cuerpo);
}

/// en: metros del juego; alt: metros sobre el mar; v: de la cámara al punto; avion: 0 donde cae la sombra de tu avión
float3 suelo(float2 en, float alt, float3 v, float avion)
{
    float dist = length(v); float3 dir = v / dist; float2 dx = ddx(en), dy = ddy(en), uv = uvEn(en, _ValleC); float px = max(length(abs(dx) + abs(dy)) * .7, .012), pm = max(sqrt(abs(dx.x * dy.y - dx.y * dy.x)), .012), cerca = 1 - smoothstep(1.2, 8, pm);
    float2 e2 = en + (float2(ru(en * .16), ru(en * .16 + 40)) - .5) * 9 * cerca, fl = float2(1, -1), uf = uvEn(e2, _FotoC); float mar = 0; float3 cf = SAMPLE_TEXTURE2D(_Valle, sampler_Valle, uv).rgb;
    float3 cap = 0; float2 nx = 0; float3 col;
#if defined(_VALLE)
    float wF = dentro(uf, .01); float3 f1 = SAMPLE_TEXTURE2D_GRAD(_Foto, sampler_Foto, uf, dx * fl / _FotoC.zw, dy * fl / _FotoC.zw).rgb; cf = lerp(cf, f1, wF); cap = SAMPLE_TEXTURE2D(_Capas, sampler_Capas, uv).rgb; nx = SAMPLE_TEXTURE2D(_Normal, sampler_Normal, uv).rg * 2 - 1;
#elif defined(_COSTA)
    cf = SAMPLE_TEXTURE2D_GRAD(_Foto, sampler_Foto, uf, dx * fl / _FotoC.zw, dy * fl / _FotoC.zw).rgb; mar = smoothstep(.02, .10, cf.b - cf.r) * smoothstep(.0, .05, cf.g - cf.r); cap.g = .55 * (1 - mar);
#else
    { mar = smoothstep(.03, .10, cf.b - cf.r) * smoothstep(-.02, .03, cf.g - cf.r); float me = 1 - smoothstep(60, 260, pm), g1 = ru(en * .0045), g2 = ru(en * .013 + 9), g3 = ru(en * .041 + 4), g4 = ru(en * .11 + 2), gr = (g1 - .5) * .55 + (g2 - .5) * .55 + (g3 - .5) * .45 * (1 - smoothstep(10, 40, pm)) + (g4 - .5) * .5 * (1 - smoothstep(3, 14, pm)); cf *= 1 + gr * me * .4 * (1 - mar); }
#endif
    float urb = cap.r, ndvi = cap.g * .9, verde = smoothstep(.012, .075, cf.g - max(cf.r, cf.b)) * (1 - mar); col = cf * cf * .76; float3 n = normalize(float3(nx.x * .85, sqrt(max(1 - dot(nx, nx), .05)), nx.y * .85));
    if (cerca > 0)      // copas, pasto, tierra y azoteas, para que de cerca no se vea la foto estirada
    {
        float g1 = ru(en * .23), g2 = ru(en * .71 + 9), g3 = ru(en * 2.3 + 3), g4 = ru(en * 7), copa = smoothstep(.35, .75, g1 * .6 + g2 * .5), suelto = .45 * g1 + .3 * g2 + .17 * g3 + .08 * g4, bosq = verde * smoothstep(.35, .6, ndvi);
        col *= lerp(1, lerp(.55 + .9 * suelto, .45 + .95 * copa, bosq), cerca * .85 * (1 - mar)); col = lerp(col, dot(col, .33) * float3(1.02, 1, .96) * (.75 + .4 * g2), urb * (1 - verde) * cerca * .55); n = normalize(n + float3(g1 - .5, 0, g2 - .5) * bosq * cerca * .9);
    }
#if defined(_VALLE)
    if (pm < 14) { float2 uc = uvEn(en, _CallesC); float ca = SAMPLE_TEXTURE2D_GRAD(_Calles, sampler_Calles, uc, dx * fl / _CallesC.zw, dy * fl / _CallesC.zw).r * dentro(uc, .01), mc = 1 - smoothstep(4, 13, pm); col = lerp(col, float3(.23, .22, .205) * (.8 + .4 * lerp(.5, ru(en * .5), cerca)), smoothstep(.05, .14, ca) * mc * .5 * (.35 + .65 * urb)); col = lerp(col, float3(.105, .104, .102) * (.85 + .3 * lerp(.5, ru(en * .9), cerca)), smoothstep(.10, .26, ca) * mc * .78); }
#endif
    // plataformas y calles de rodaje como son de verdad; la hoja trae la distancia a la orilla
    float asf = 0, campo = 0; float3 pav = 0;
#if defined(_VALLE)
    { float2 a = uvEn(en, _AeroC); if (a.x > 0 && a.y > 0 && a.x < 1 && a.y < 1) { float3 t = SAMPLE_TEXTURE2D_GRAD(_Aero, sampler_Aero, a, dx * fl / _AeroC.zw, dy * fl / _AeroC.zw).rgb; float sd = (t.r * 255 - 128) / 8; campo = t.b; asf = smoothstep(-px * .7 - .2, px * .7 + .2, sd);
        float3 cc = lerp(float3(.155, .153, .148), float3(.265, .258, .243), smoothstep(12.5, 15, sd)) * (.86 + .28 * ru(en * .07)); float jt = smoothstep(12.5, 15, sd) * (1 - smoothstep(.12, .35, pm)); float2 jq = abs(frac(en / 6) - .5) * 6; cc *= 1 - .28 * jt * smoothstep(2.90, 2.96, max(jq.x, jq.y)); cc *= .93 + .14 * lerp(.5, ru(en * 3.1), cerca); cc = lerp(cc, cc * .7, .5 * (1 - smoothstep(1.5, 4.5, t.g * 21.25))); pav = lerp(cc, float3(.60, .40, .03), (1 - smoothstep(.16, .16 + px * .6, t.g * 21.25)) * min(1, .5 / pm) * .9); } }
#endif
    if (_Plat.y > _Plat.x)      // aeropuerto sin plano: calle paralela, salidas y plataforma según la pista
    {
        float4 a = _PA0; float L = _PA1.x; float2 q = en - a.xy; float s = dot(q, a.zw), t = dot(q, float2(a.w, -a.z)), sg = sign(_Plat.z), ta = t * sg, t0 = min(abs(_Plat.z), abs(_Plat.w)), t1 = max(abs(_Plat.z), abs(_Plat.w)), tr = t0 - 70;
        if (ta > -40 && ta < t1 + 60 && s > -120 && s < L + 120)
        {
            float paso = L / 5, cs = paso * .5 - abs(frac(s / paso) - .5) * paso, ro = max(linea(ta - tr, 11.5, px) * smoothstep(-px, px, s) * smoothstep(-px, px, L - s), 0); ro = max(ro, (1 - smoothstep(-px, px, min(cs, min(abs(s), abs(L - s))) - 10)) * step(0, ta) * step(ta, tr) * step(-10, s) * step(s, L + 10));
            float e3 = smoothstep(_Plat.x - px, _Plat.x + px, s) * (1 - smoothstep(_Plat.y - px, _Plat.y + px, s)), pl = e3 * smoothstep(t0 - px, t0 + px, ta) * (1 - smoothstep(t1 - px, t1 + px, ta)); ro = max(ro, e3 * step(abs(frac((s - _Plat.x) / 400) - .5) * 400, 11) * step(tr, ta) * step(ta, t0));
            float2 jq = abs(frac(float2(s, t) / 7.5) - .5) * 7.5; float jt = (1 - smoothstep(.12, .35, pm)) * smoothstep(3.64, 3.70, max(jq.x, jq.y)); float3 cc = lerp(float3(.150, .148, .143), float3(.285, .278, .262) * (1 - .28 * jt), pl) * (.86 + .28 * ru(en * .07)) * (.93 + .14 * lerp(.5, ru(en * 3.1), cerca)); cc = lerp(cc, float3(.60, .40, .03), (1 - pl) * linea(ta - tr, .15, px) * min(1, .5 / pm) * .9); float w = max(ro, pl); pav = lerp(pav, cc, w); asf = max(asf, w); campo = max(campo, .6 * step(-20, s) * step(s, L + 20) * step(ta, t0));
        }
    }
    pista(en, dx, dy, px, pm, cerca, _PA0, _PA1, pav, asf, campo); pista(en, dx, dy, px, pm, cerca, _PB0, _PB1, pav, asf, campo);
    if (campo > .01) { float3 pasto = lerp(float3(.135, .120, .058), float3(.085, .105, .036), ru(en * .013)) * (.72 + .55 * lerp(.5, ru(en * 1.7), cerca)); col = lerp(col, pasto, campo * (1 - asf) * (.25 + .55 * cerca) * (1 - smoothstep(.35, .7, dot(cf, .33)))); }
    float ag = max(smoothstep(.42, .62, cap.b), mar) * (1 - asf); col = lerp(col, pav, asf); n = normalize(lerp(n, float3(0, 1, 0), max(asf, ag)));
    float som = 1;
#if defined(_VALLE)
    { float2 cs = en + _PSol.xz * max(4100 - alt, 0) / max(_PSol.y, .1); som = 1 - .72 * SAMPLE_TEXTURE2D(_SombraNubes, sampler_SombraNubes, cs / 200000 + .5).r; }
#endif
    float3 c = col * (_PCSol.rgb * max(dot(n, _PSol.xyz), 0) * som * avion + _PCAmb.rgb * (.55 + .45 * n.y) * (.8 + .2 * som));
    if (ag > .01)
    {
        float2 o1 = en * .045 + _PAire.w * float2(.35, .2), o2 = en * .13 - _PAire.w * float2(.5, -.3); float am = 1 / (1 + pm * .05); float3 na = normalize(float3((ru(o1) - .5) * .10 + (ru(o2) - .5) * .09 * am, 1, (ru(o1 + 31) - .5) * .10 + (ru(o2 + 17) - .5) * .09 * am)), rf = reflect(dir, na); rf.y = abs(rf.y); float fr = .03 + .97 * pow(1 - max(dot(-dir, na), 0), 5);
        c = lerp(c, lerp(c, cielo(rf) * (.75 + .25 * som), fr * .9) + _PCSol.rgb * som * pow(max(dot(rf, _PSol.xyz), 0), 300) * 4, ag);
    }
    float hum = asf * (1 - ag) * pow(1 - max(-dir.y, 0), 7); c = lerp(c, cielo(float3(dir.x, abs(dir.y) + .05, dir.z)) * .55, hum * .30 * som); return bruma(c, dir, dist, alt);
}
#endif
