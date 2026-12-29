using System;
using System.Collections.Generic;

namespace Landorisco
{
    /// <summary>
    /// Un papel donde se dibuja con triángulos: los junta en listas y quien pinta (Unity o la prueba) solo los pasa a la imagen.
    /// La x va a la derecha y la y hacia abajo, en puntos. Lo que se sale del recorte se corta aquí.
    /// </summary>
    public class Lienzo
    {
        public struct Punta { public float X, Y, U, V; public uint C; }
        public readonly List<Punta> P = new List<Punta>(16000); public readonly List<int> T = new List<int>(24000); public readonly int W, H; uint col = 0xffffffff; double x0, y0, x1, y1;
        static readonly Dictionary<char, float[]> letra = new Dictionary<char, float[]>(); readonly List<Punta> a = new List<Punta>(12), b = new List<Punta>(12); const float BU = 5f / Letras.Ancho, BV = 5f / Letras.Alto;
        static Lienzo() { var d = Letras.Datos; for (int i = 0; i < d.Length; i += 8) { var q = new float[7]; Array.Copy(d, i + 1, q, 0, 7); letra[(char)d[i]] = q; } }
        public Lienzo(int w, int h) { W = w; H = h; Limpia(); }
        public void Limpia() { P.Clear(); T.Clear(); Libre(); }
        public void Libre() { x0 = y0 = 0; x1 = W; y1 = H; }
        public void Recorta(double x, double y, double w, double h) { x0 = x; y0 = y; x1 = x + w; y1 = y + h; }
        /// <summary>Color 0xRRGGBB y qué tanto tapa.</summary>
        public void Color(uint rgb, double alfa = 1) => col = rgb | (uint)(alfa * 255 + .5) << 24;

        void Mete()
        {
            for (int k = 0; k < 4 && a.Count > 2; k++)
            {
                b.Clear();
                for (int i = 0; i < a.Count; i++)
                {
                    var p = a[i]; var q = a[(i + 1) % a.Count]; double dp = Dentro(k, p), dq = Dentro(k, q); if (dp >= 0) b.Add(p);
                    if (dp >= 0 != dq >= 0) { float t = (float)(dp / (dp - dq)); b.Add(new Punta { X = p.X + (q.X - p.X) * t, Y = p.Y + (q.Y - p.Y) * t, U = p.U + (q.U - p.U) * t, V = p.V + (q.V - p.V) * t, C = p.C }); }
                }
                a.Clear(); a.AddRange(b);
            }
            if (a.Count < 3) return; int n = P.Count; P.AddRange(a); for (int i = 2; i < a.Count; i++) { T.Add(n); T.Add(n + i - 1); T.Add(n + i); }
        }
        double Dentro(int k, Punta p) => k == 0 ? p.X - x0 : k == 1 ? x1 - p.X : k == 2 ? p.Y - y0 : y1 - p.Y;
        void Va(double x, double y) => a.Add(new Punta { X = (float)x, Y = (float)y, U = BU, V = BV, C = col });

        /// <summary>Figura llena; debe ser convexa.</summary>
        public void Llena(params double[] q) { a.Clear(); for (int i = 0; i < q.Length; i += 2) Va(q[i], q[i + 1]); Mete(); }
        public void Caja(double x, double y, double w, double h) => Llena(x, y, x + w, y, x + w, y + h, x, y + h);
        public void Marco(double x, double y, double w, double h, double g) { Linea(g, x, y, x + w, y, x + w, y + h, x, y + h, x, y, x + 1, y); }
        public void Linea(double g, params double[] q)
        {
            for (int i = 0; i + 3 < q.Length; i += 2)
            {
                double dx = q[i + 2] - q[i], dy = q[i + 3] - q[i + 1], l = Math.Sqrt(dx * dx + dy * dy); if (l < 1e-6) continue; dx *= g / 2 / l; dy *= g / 2 / l; double ex = i > 0 ? dx : 0, ey = i > 0 ? dy : 0;
                a.Clear(); Va(q[i] - dy - ex, q[i + 1] + dx - ey); Va(q[i] + dy - ex, q[i + 1] - dx - ey); Va(q[i + 2] + dy, q[i + 3] - dx); Va(q[i + 2] - dy, q[i + 3] + dx); Mete();
            }
        }
        /// <summary>Arco en grados, con cero a la derecha y creciendo como reloj.</summary>
        public void Arco(double g, double cx, double cy, double r, double d0, double d1)
        {
            int n = Math.Max(2, (int)(Math.Abs(d1 - d0) / 4)); for (int i = 0; i < n; i++)
            { double p = (d0 + (d1 - d0) * i / n) * M.D2R, q = (d0 + (d1 - d0) * (i + 1) / n) * M.D2R, ri = r - g / 2, re = r + g / 2; a.Clear(); Va(cx + Math.Cos(p) * ri, cy + Math.Sin(p) * ri); Va(cx + Math.Cos(p) * re, cy + Math.Sin(p) * re); Va(cx + Math.Cos(q) * re, cy + Math.Sin(q) * re); Va(cx + Math.Cos(q) * ri, cy + Math.Sin(q) * ri); Mete(); }
        }
        public void Rebanada(double cx, double cy, double r, double d0, double d1) { int n = Math.Max(1, (int)(Math.Abs(d1 - d0) / 4)); for (int i = 0; i < n; i++) { double p = (d0 + (d1 - d0) * i / n) * M.D2R, q = (d0 + (d1 - d0) * (i + 1) / n) * M.D2R; Llena(cx, cy, cx + Math.Cos(p) * r, cy + Math.Sin(p) * r, cx + Math.Cos(q) * r, cy + Math.Sin(q) * r); } }
        public static double Mide(string s, double z) { double w = 0; foreach (char c in s) w += letra.TryGetValue(c, out var q) ? q[6] : Letras.Espacio; return w * z / Letras.Tamano; }
        /// <summary>Texto centrado en y; lado 0 centra, 1 empieza en x, -1 termina en x. Se puede girar, en radianes, alrededor de (gx, gy).</summary>
        public void Texto(string s, double x, double y, double z = 26, int lado = 0, double giro = 0, double gx = 0, double gy = 0)
        {
            double k = z / Letras.Tamano, px = x - (lado == 0 ? Mide(s, z) / 2 : lado < 0 ? Mide(s, z) : 0), base_ = y + z * .355, c = Math.Cos(giro), n = Math.Sin(giro);
            foreach (char h in s)
            {
                if (!letra.TryGetValue(h, out var q)) { px += Letras.Espacio * k; continue; } a.Clear();
                for (int i = 0; i < 4; i++) { float ix = i == 1 || i == 2 ? 1 : 0, iy = i > 1 ? 1 : 0; double vx = px + (q[4] + ix * q[2]) * k, vy = base_ + (q[5] + iy * q[3]) * k; if (giro != 0) { double dx = vx - gx, dy = vy - gy; vx = gx + dx * c - dy * n; vy = gy + dx * n + dy * c; } a.Add(new Punta { X = (float)vx, Y = (float)vy, U = (q[0] + ix * q[2]) / Letras.Ancho, V = (q[1] + iy * q[3]) / Letras.Alto, C = col }); }
                Mete(); px += q[6] * k;
            }
        }
    }

    /// <summary>Dibuja las pantallas del 737 con lo que de verdad está haciendo el avión.</summary>
    public class Pantallas
    {
        const uint BL = 0xf2f4f2, VE = 0x2cf25a, MA = 0xff55dd, CI = 0x33d6f2, AM = 0xffb020, RO = 0xff3a30, GR = 0x4a5260, NE = 0x050607;
        readonly Avion737 av; readonly Plan plan; readonly Automatico auto; double vAntes, vCambia; public double Quemado; public DateTime Hora = DateTime.UtcNow; public double Corrido;
        public Pantallas(Avion737 a, Plan p, Automatico u) { av = a; plan = p; auto = u; vAntes = a.O.Ias; }
        /// <summary>Lleva la tendencia de velocidad, la hora y lo que se ha gastado de combustible.</summary>
        public void Paso(double dt) { if (dt <= 0) return; double v = av.O.Ias; vCambia += ((v - vAntes) / dt - vCambia) * Math.Min(1, dt * 1.2); vAntes = v; Hora = Hora.AddSeconds(dt); Corrido += dt; foreach (var q in av.Motores) Quemado += q.Gph * 3.785 * .80 / 3600 * dt; }
        static string Num(double v, int n = 0) => v.ToString(n == 0 ? "0" : n == 1 ? "0.0" : "0.00", System.Globalization.CultureInfo.InvariantCulture);
        /// <summary>Declinación entre la salida y la llegada, según dónde vaya.</summary>
        double Decl { get { double t = M.Cl((av.Pos[1] - plan.Sale.E0) / (plan.Llega.E0 - plan.Sale.E0), 0, 1); return (plan.DecSale + (plan.DecLlega - plan.DecSale) * t) * M.D2R; } }
        /// <summary>Rumbo de la brújula, en grados.</summary>
        public double Magnetico => Math.Round(M.Vuelta(av.O.Rumbo - Decl) / M.D2R) % 360;
        static string Tres(double rad) { int g = (int)Math.Round(M.Vuelta(rad) / M.D2R) % 360; return g.ToString("000"); }

        void Horizonte(Lienzo l, double cx, double cy, double a, double b, double e)
        {
            var o = av.O; double al = -o.Alabeo, c = Math.Cos(al), s = Math.Sin(al), cab = M.Cl(o.Cabeceo / M.D2R, -60, 60); l.Recorta(cx - a, cy - b, 2 * a, 2 * b); double[] G(params double[] q) { for (int i = 0; i < q.Length; i += 2) { double x = q[i], y = q[i + 1] + cab * e; q[i] = cx + x * c - y * s; q[i + 1] = cy + x * s + y * c; } return q; } const double L = 2600;
            l.Color(0x1262c8); l.Caja(cx - a, cy - b, 2 * a, 2 * b); l.Color(0x6e3f14); l.Llena(G(-L, 0, L, 0, L, L, -L, L)); l.Color(BL); l.Linea(3, G(-L, 0, L, 0));
            for (int g = -60; g <= 60; g += 1) { if (g == 0 || g % 5 != 0 && (Math.Abs(g - cab) > 22 || true)) continue; if (Math.Abs(g - cab) * e > b + 30) continue; double m = a * (g % 10 == 0 ? .30 : .15); l.Linea(2.6, G(-m, -g * e, m, -g * e)); if (g % 10 == 0) foreach (int k in new[] { -1, 1 }) { var q = G(k * (m + e * 2.1), -g * e); l.Texto(Math.Abs(g).ToString(), q[0], q[1], e * 2.4, 0, al, q[0], q[1]); } }
            // escala de alabeo y su índice
            double r = b * .90; foreach (int g in new[] { -60, -45, -30, -20, -10, 10, 20, 30, 45, 60 }) { double p = (g - 90) * M.D2R, r2 = r + (g % 30 == 0 ? 20 : 11); l.Linea(3, cx + Math.Cos(p) * r, cy + Math.Sin(p) * r, cx + Math.Cos(p) * r2, cy + Math.Sin(p) * r2); }
            l.Llena(cx, cy - r, cx - 11, cy - r - 18, cx + 11, cy - r - 18); double ax = al - Math.PI / 2, ux = Math.Cos(ax), uy = Math.Sin(ax); l.Color(Math.Abs(o.Alabeo) > 35 * M.D2R ? AM : BL); l.Linea(3, cx + ux * r, cy + uy * r, cx + ux * (r - 20) - uy * 11, cy + uy * (r - 20) + ux * 11, cx + ux * (r - 20) + uy * 11, cy + uy * (r - 20) - ux * 11, cx + ux * r, cy + uy * r);
            double bo = M.Cl(o.Bola, -1, 1) * 16; double bx = cx + ux * (r - 26) - uy * bo, by = cy + uy * (r - 26) + ux * bo; l.Linea(5, bx + uy * 11, by - ux * 11, bx - uy * 11, by + ux * 11); l.Libre();
            foreach (int k in new[] { -1, 1 }) { double x = cx + k * a * .62, y = cx + k * a * .25; l.Color(BL); l.Linea(11, x, cy, y, cy, y, cy + 17); l.Color(NE); l.Linea(7, x - k * 2, cy, y, cy, y, cy + 15); } l.Color(NE); l.Caja(cx - 7, cy - 7, 14, 14); l.Color(BL); l.Marco(cx - 7, cy - 7, 14, 14, 2.5);
        }

        /// <summary>Cinta con números que corren: velocidad (los números a la izquierda) o altitud.</summary>
        static void Cinta(Lienzo l, double x, double cy, double ancho, double alto, double v, int paso, int cada, double px, int lado, double desde)
        {
            l.Color(GR, .85); l.Caja(x - ancho / 2, cy - alto / 2, ancho, alto); l.Recorta(x - ancho / 2, cy - alto / 2, ancho, alto); l.Color(BL); int n = (int)(alto / 2 / px / paso) + 2, g0 = (int)Math.Floor(v / paso);
            for (int g = g0 - n; g <= g0 + n; g++) { double w = g * (double)paso; if (w < desde) continue; double y = cy - (w - v) * px; l.Linea(2.6, x + lado * ancho / 2, y, x + lado * (ancho / 2 - 13), y); if ((g % cada + cada) % cada == 0) l.Texto(Num(w), x - lado * 6, y, 25); }
            l.Libre();
        }
        static void Cuadro(Lienzo l, double x, double cy, double w, double h, int pico, string s, double z, uint k = BL) { l.Color(NE); l.Caja(x - w / 2, cy - h / 2, w, h); double px = x + pico * w / 2; l.Llena(px, cy - 11, px + pico * 14, cy, px, cy + 11); l.Color(BL); l.Linea(2.6, px, cy - 11, px, cy - h / 2, x - pico * w / 2, cy - h / 2, x - pico * w / 2, cy + h / 2, px, cy + h / 2, px, cy + 11, px + pico * 14, cy, px, cy - 11); l.Color(k); l.Texto(s, x, cy, z); }

        /// <summary>La de vuelo: horizonte, velocidad, altitud, subida, rumbo y los modos del automático. Va en 1024 x 928.</summary>
        public void Vuelo(Lienzo l)
        {
            l.Limpia(); l.Color(NE); l.Caja(0, 0, l.W, l.H); var o = av.O; double w = l.W, h = l.H, cx = w * .60, cy = h * .37; Horizonte(l, cx, cy, 200, 232, 11);
            double ias = o.Ias / M.KT, pies = o.Alt / M.FT, xv = w * .322, xa = w * .868, vis = Math.Max(45, ias), px = 4.4, me = h * .275, masa = av.Masa;
            // velocidad
            Cinta(l, xv, cy, 104, me * 2, vis, 10, 2, px, 1, 30); double Y(double kt) => cy - (kt - vis) * px; l.Recorta(xv - 60, cy - me, 150, me * 2); double bo = xv + 52; double maxi = Math.Min(Avion737.Vmo, av.Tren > .02 ? Avion737.TrenBaja : 999); for (int i = 1; i < 4; i++) if (av.Flap > Avion737.Flaps[i] - .24) maxi = Math.Min(maxi, Avion737.FlapsVel[i - 1]);
            for (double k = maxi; k < vis + 80; k += 6) { l.Color(RO); l.Caja(bo + 2, Y(k + 3), 9, 3 * px); l.Color(NE); l.Caja(bo + 2, Y(k + 6), 9, 3 * px); }
            if (!o.Tierra) { double lento = Velocidades.Vref(masa) * (1.30 - .30 * M.Cl(av.Flap, 0, 1)) * .80; l.Color(RO); l.Caja(bo + 2, Y(lento), 9, 900); l.Color(AM); l.Linea(3, bo + 9, Y(lento), bo + 9, Y(lento + 14), bo + 1, Y(lento + 14)); }
            if (av.Flap > .02 && auto.Punto == 0 && ias > 20) foreach (var (n, v) in new[] { ("V1", Velocidades.V1(masa)), ("VR", Velocidades.VR(masa)), ("V2", Velocidades.V2(masa) + 5) }) { l.Color(VE); l.Linea(3, bo - 4, Y(v), bo + 12, Y(v)); l.Texto(n, bo + 16, Y(v), 20, 1); }
            double pide = auto.Puesto ? auto.Nudos : 0; if (pide > 0) { l.Color(MA); double y = M.Cl(Y(pide), cy - me + 4, cy + me - 4); l.Linea(3, bo + 26, y - 13, bo + 12, y - 13, bo + 2, y, bo + 12, y + 13, bo + 26, y + 13, bo + 26, y - 13); }
            double ten = M.Cl(vCambia / M.KT * 10, -55, 55); if (Math.Abs(ten) > 3) { l.Color(VE); double y = cy - ten * px; int s = Math.Sign(ten); l.Linea(3.5, bo - 9, cy, bo - 9, y + s * 10); l.Llena(bo - 9, y, bo - 16, y + s * 13, bo - 2, y + s * 13); }
            l.Libre(); Cuadro(l, xv - 3, cy, 98, 54, 1, Num(vis), 38); if (pide > 0) { l.Color(MA); l.Texto(Num(pide), xv, h * .068, 32); } if (o.Tas / 340 > .40) { l.Color(BL); l.Texto(Num(o.Tas / Math.Sqrt(1.4 * 287 * (273.15 + o.Oat)), 2).Substring(1), xv, h * .682, 28); } else { l.Color(BL); l.Texto("GS " + Num(o.Gs / M.KT), xv, h * .682, 26); }
            // altitud, suelo y altitud pedida
            Cinta(l, xa, cy, 112, me * 2, pies, 100, 2, .42, -1, -2000); l.Recorta(xa - 60, cy - me, 116, me * 2); double ys = cy + o.Agl / M.FT * .42; if (o.Agl / M.FT < 1400) { l.Color(AM); l.Linea(4, xa - 56, ys, xa + 56, ys); for (int i = 0; i < 9; i++) l.Linea(2.4, xa - 56 + i * 14, ys + 26, xa - 36 + i * 14, ys + 2); }
            if (auto.Puesto && auto.Altitud > 0) { double y = M.Cl(cy - (auto.Altitud - pies) * .42, cy - me + 6, cy + me - 6); l.Color(MA); l.Linea(3, xa - 54, y - 24, xa - 40, y - 24, xa - 40, y - 9, xa - 52, y, xa - 40, y + 9, xa - 40, y + 24, xa - 54, y + 24); } l.Libre();
            double cien = Math.Round(pies / 20) * 20; Cuadro(l, xa + 6, cy, 112, 56, -1, Num(cien), 36); if (auto.Puesto && auto.Altitud > 0) { l.Color(MA); l.Texto(Num(Math.Round(auto.Altitud / 100) * 100), xa, h * .068, 32); } l.Color(VE); l.Texto(pies > 18500 ? "STD" : "30.24 IN", xa, h * .682, 26);
            // subida, en pies por minuto
            double xs = w * .955, fpm = o.Vs / M.FT * 60; double F(double f) { double q = Math.Abs(f) / 1000; return cy - Math.Sign(f) * (q < 1 ? q * 72 : q < 2 ? 72 + (q - 1) * 52 : 124 + Math.Min(q - 2, 4) * 17); } l.Color(GR, .85); l.Llena(xs - 14, cy - 205, xs + 16, cy - 205, xs + 40, cy - 90, xs + 40, cy + 90, xs + 16, cy + 205, xs - 14, cy + 205); l.Color(BL); foreach (int f in new[] { 500, 1000, 1500, 2000, 6000 }) foreach (int k in new[] { -1, 1 }) { double y = F(f * k); l.Linea(2.4, xs - 2, y, xs + 7, y); if (f % 1000 == 0) l.Texto((f / 1000).ToString(), xs - 9, y, 19); } l.Linea(2.4, xs - 6, cy, xs + 7, cy);
            l.Recorta(xs - 14, cy - 206, 56, 412); l.Linea(4.5, xs + 62, cy, xs + 8, F(M.Cl(fpm, -6200, 6200))); l.Libre(); if (Math.Abs(fpm) > 400) l.Texto(Num(Math.Round(Math.Abs(fpm) / 50) * 50), xs + 10, cy + (fpm > 0 ? -226 : 226), 25);
            // modos del automático
            string g_ = auto.GasPuesto ? "SPEED" : "MANUAL", la = !auto.Puesto ? "" : auto.Lateral == ModoLateral.Ruta ? "LNAV" : auto.Lateral == ModoLateral.Localizador ? "VOR/LOC" : "HDG SEL", ve = !auto.Puesto ? "" : auto.Vertical == ModoVertical.Planeo ? "G/S" : auto.Vertical == ModoVertical.Senda ? "VNAV" : "ALT"; l.Color(GR, .55); l.Caja(cx - 225, h * .018, 450, 44); l.Color(NE); l.Linea(3, cx - 75, h * .018, cx - 75, h * .018 + 44); l.Linea(3, cx + 75, h * .018, cx + 75, h * .018 + 44); l.Color(VE); l.Texto(g_, cx - 150, h * .042, 27); l.Texto(la, cx, h * .042, 27); l.Texto(ve, cx + 150, h * .042, 27); if (auto.Puesto) l.Texto("CMD", cx, h * .092, 30);
            if (o.Agl / M.FT < 2500 && !o.Tierra) { l.Color(BL); double ag = o.Agl / M.FT; l.Texto(Num(ag > 500 ? Math.Round(ag / 20) * 20 : ag > 100 ? Math.Round(ag / 10) * 10 : Math.Round(ag / 2) * 2), cx, cy + 205, 38); }
            // rombos del aterrizaje
            var ils = auto.Ils; if (ils != null && !o.Tierra) { var (s, t) = ils.En(av.Pos[0], av.Pos[1]); if (s < 0 && s > -40000) { double lo = Math.Atan2(t, -s + ils.Largo) / M.D2R / 1.25, gs = (o.Alt - ils.Senda(s)) / Math.Max(300, 300 - s) / M.D2R / .35; l.Color(BL); for (int i = -2; i <= 2; i++) if (i != 0) { l.Arco(2.5, cx + i * 45, cy + 250, 6, 0, 360); l.Arco(2.5, cx + 209, cy + i * 45, 5, 0, 360); } l.Linea(3, cx, cy + 238, cx, cy + 262); l.Linea(3, cx + 200, cy, cx + 218, cy); l.Color(MA); double x = cx - M.Cl(lo, -2.3, 2.3) * 45, y = cy + M.Cl(gs, -2.3, 2.3) * 45; l.Llena(x - 13, cy + 250, x, cy + 241, x + 13, cy + 250, x, cy + 259); l.Llena(cx + 209, y - 13, cx + 218, y, cx + 209, y + 13, cx + 200, y); } }
            // rumbo magnético
            double r = 300, yc = h * .795 + r, ru = M.Vuelta(o.Rumbo - Decl), gr = ru / M.D2R; l.Recorta(cx - 262, h * .75, 524, h * .25); l.Color(GR, .85); l.Rebanada(cx, yc, r, -160, -20); l.Color(BL);
            for (int g = (int)Math.Ceiling((gr - 62) / 5) * 5; g <= gr + 62; g += 5) { double p = (g - gr - 90) * M.D2R, ca = Math.Cos(p), sa = Math.Sin(p), m = g % 10 == 0 ? 20 : 11; l.Linea(2.6, cx + ca * r, yc + sa * r, cx + ca * (r - m), yc + sa * (r - m)); if (g % 10 == 0) { double tx = cx + ca * (r - 41), ty = yc + sa * (r - 41); l.Texto((((g / 10) % 36 + 36) % 36).ToString(), tx, ty, g % 30 == 0 ? 30 : 23, 0, (g - gr) * M.D2R, tx, ty); } }
            double tr = o.Gs > 15 ? M.Dif(o.Ruta, o.Rumbo) : 0; l.Linea(2.4, cx, yc, cx + Math.Sin(tr) * r, yc - Math.Cos(tr) * r); l.Libre(); l.Color(BL); l.Linea(3, cx, h * .795, cx - 13, h * .767, cx + 13, h * .767, cx, h * .795); l.Color(MA); double me_ = auto.Puesto && auto.Lateral == ModoLateral.Rumbo ? auto.Rumbo - Decl : ru; l.Texto(Tres(me_) + "H", cx - 315, h * .965, 25); l.Color(VE); l.Texto("MAG", cx + 310, h * .965, 25);
            int i_ = 0; foreach (var (a, b_, k) in new[] { ("FLT", plan.Vuelo, BL), ("XPDR", plan.Transpondedor, BL), ("SELCAL", "LD-RS", BL), ("UTC", Hora.ToString("HH:mm:ss"), BL), ("DATE", Hora.ToString("dd") + " " + "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".Split(' ')[Hora.Month - 1], BL), ("ELAPSED", TimeSpan.FromSeconds(Corrido).ToString(@"hh\:mm"), CI) }) { l.Color(k); l.Texto(a, 18, h * (.10 + .072 * i_), 21, 1); l.Texto(b_, 118, h * (.10 + .072 * i_), 24, 1); i_++; }
            string avisa = av.O.Perdida > .5 ? "STALL" : ""; if (avisa != "") { l.Color(RO); l.Texto(avisa, cx, cy - 120, 44); }
        }

        /// <summary>Mapa con la ruta de verdad y, a la derecha, los motores. Va en 1024 x 928.</summary>
        public void Mapa(Lienzo l)
        {
            l.Limpia(); l.Color(NE); l.Caja(0, 0, l.W, l.H); var o = av.O; double w = l.W, h = l.H, cx = w * .335, cy = h * .86, r = h * .68, tope = w * .672; bool anda = o.Gs > 15; double arriba = anda ? o.Ruta : o.Rumbo, mag = arriba - Decl, gr = M.Vuelta(mag) / M.D2R; int i0 = Math.Min(auto.Punto, plan.Ruta.Count - 1); var sig = plan.Ruta[i0]; double falta = M.Hip(sig.N - av.Pos[0], sig.E - av.Pos[1]) / M.MN, esc = 10; foreach (double q in new[] { 10, 20, 40, 80, 160, 320 }) { esc = q; if (q >= Math.Min(falta * 1.15, 300) && q * 1100 > o.Agl / M.FT) break; }
            l.Recorta(0, 0, tope, h); l.Color(BL); for (int g = (int)Math.Ceiling((gr - 64) / 5) * 5; g <= gr + 64; g += 5) { double p = (g - gr - 90) * M.D2R, ca = Math.Cos(p), sa = Math.Sin(p), m = g % 10 == 0 ? 24 : 13; l.Linea(2.6, cx + ca * r, cy + sa * r, cx + ca * (r - m), cy + sa * (r - m)); if (g % 30 == 0) { double tx = cx + ca * (r - 46), ty = cy + sa * (r - 46); l.Texto((((g / 10) % 36 + 36) % 36).ToString(), tx, ty, 30, 0, (g - gr) * M.D2R, tx, ty); } }
            l.Arco(3, cx, cy, r, -152, -28); l.Color(0x9aa4ae, .55); l.Arco(2, cx, cy, r / 2, -150, -30); l.Color(BL); l.Texto(Num(esc / 2), cx + 24, cy - r / 2 + 22, 24, 1);
            double c = Math.Cos(-arriba), s = Math.Sin(-arriba); (double x, double y) V(double n, double e) { double dn = (n - av.Pos[0]) / M.MN / esc * r, de = (e - av.Pos[1]) / M.MN / esc * r; return (cx + de * c + dn * s, cy - dn * c + de * s); }
            // pistas
            foreach (var p in new[] { plan.Sale, plan.Llega }) { var a = V(p.N0, p.E0); var b = V(p.N0 + p.Un * p.Largo, p.E0 + p.Ue * p.Largo); if (M.Hip(a.x - cx, a.y - cy) > 3000) continue; double dx = p.Un, dy = p.Ue; l.Color(BL); foreach (int k in new[] { -1, 1 }) { var a2 = V(p.N0 - dy * k * 200 * esc / 20, p.E0 + dx * k * 200 * esc / 20); var b2 = V(p.N0 + p.Un * p.Largo - dy * k * 200 * esc / 20, p.E0 + p.Ue * p.Largo + dx * k * 200 * esc / 20); l.Linea(3, a2.x, a2.y, b2.x, b2.y); } l.Texto((p == plan.Sale ? plan.De.Icao : plan.A.Icao) + p.Id, b.x + 18, b.y + 18, 22, 1); }
            // ruta: tramo activo y los que siguen, en magenta
            var L = new List<(double x, double y, string n, bool ya)>(); (double, double) an = auto.Punto == 0 ? V(plan.Sale.N0, plan.Sale.E0) : V(plan.Ruta[auto.Punto - 1].N, plan.Ruta[auto.Punto - 1].E); l.Color(MA); for (int i = auto.Punto; i <= plan.Ruta.Count; i++) { var q = i < plan.Ruta.Count ? V(plan.Ruta[i].N, plan.Ruta[i].E) : V(plan.Llega.N0, plan.Llega.E0); l.Linea(4, an.Item1, an.Item2, q.x, q.y); an = q; if (i < plan.Ruta.Count) L.Add((q.x, q.y, plan.Ruta[i].Nom, i == auto.Punto)); }
            foreach (var q in L) { if (q.y < -40 || q.x < -60 || q.x > tope + 60 || q.y > h + 40) continue; l.Color(q.ya ? MA : BL); double z = 15, k = 4.5; for (int j = 0; j < 4; j++) { double d = j * 90 * M.D2R, e = d + 45 * M.D2R, f = d + 90 * M.D2R; l.Linea(2.6, q.x + Math.Cos(d) * z, q.y + Math.Sin(d) * z, q.x + Math.Cos(e) * k, q.y + Math.Sin(e) * k, q.x + Math.Cos(f) * z, q.y + Math.Sin(f) * z); } l.Texto(q.n, q.x + 20, q.y + 16, 25, 1); }
            // viraje que llevas, avión y rumbo de la nariz
            l.Color(BL); if (anda && Math.Abs(o.Giro) > .003) { double px = cx, py = cy - 24, a = 0, d = o.Gs * 3 / M.MN / esc * r; for (int i = 0; i < 30; i++) { a += o.Giro * 3; double nx = px + Math.Sin(a) * d, ny = py - Math.Cos(a) * d; if (i % 10 < 8) l.Linea(2.6, px, py, nx, ny); px = nx; py = ny; } }
            l.Linea(2.4, cx, cy - 24, cx, cy - r); l.Linea(3.4, cx, cy - 24, cx + 17, cy + 20, cx - 17, cy + 20, cx, cy - 24); double nz = M.Dif(o.Rumbo, arriba) - Math.PI / 2, nx_ = cx + Math.Cos(nz) * r, ny_ = cy + Math.Sin(nz) * r; l.Llena(nx_, ny_, nx_ + Math.Cos(nz - .32) * 24, ny_ + Math.Sin(nz - .32) * 24, nx_ + Math.Cos(nz + .32) * 24, ny_ + Math.Sin(nz + .32) * 24); l.Libre();
            l.Color(NE); l.Caja(cx - 46, h * .012, 92, 44); l.Color(BL); l.Linea(2.6, cx - 46, h * .012, cx - 46, h * .012 + 44, cx + 46, h * .012 + 44, cx + 46, h * .012); l.Texto(Tres(mag), cx, h * .036, 36); l.Color(VE); l.Texto(anda ? "TRK" : "HDG", cx - 56, h * .038, 24, -1); l.Texto("MAG", cx + 56, h * .038, 24, 1); l.Color(BL); l.Texto("GS " + Num(o.Gs / M.KT) + "   TAS " + (o.Tas / M.KT > 60 ? Num(o.Tas / M.KT) : "---"), 16, 74, 25, 1); l.Color(MA); l.Texto(sig.Nom, tope - 14, 74, 27, -1); l.Color(BL); l.Texto(anda && o.Gs > 40 ? Hora.AddSeconds(falta * M.MN / o.Gs).ToString("HHmm.f") + "z" : "----.-z", tope - 14, 106, 25, -1); l.Texto(Num(falta, falta < 100 ? 1 : 0) + " NM", tope - 14, 138, 25, -1);
            Motores(l, tope); }

        void Motores(Lienzo l, double x0)
        {
            double w = l.W, h = l.H; l.Color(0x808a94); l.Linea(2, x0, 0, x0, h); var m = av.Motores; double[] X = { w * .752, w * .912 }; double xm = w * .832;
            for (int i = 0; i < 2; i++)
            {
                var q = m[i]; int j = 0; foreach (var (v, tope, rojo, d) in new[] { (q.N1, 110.0, 104.0, 1), (q.Egt, 1100.0, 1038.0, 0) })
                {
                    double x = X[i], y = h * (.115 + .20 * j), r = 62, f = M.Cl(v / tope, 0, 1) * 210, fr = rojo / tope * 210; l.Color(v > rojo ? RO : GR); l.Rebanada(x, y, r, 0, f); l.Color(BL); l.Arco(3, x, y, r, 0, fr); l.Color(RO); l.Linea(4, x + Math.Cos(fr * M.D2R) * (r - 4), y + Math.Sin(fr * M.D2R) * (r - 4), x + Math.Cos(fr * M.D2R) * (r + 14), y + Math.Sin(fr * M.D2R) * (r + 14)); l.Color(BL); l.Linea(4, x, y, x + Math.Cos(f * M.D2R) * r, y + Math.Sin(f * M.D2R) * r); l.Marco(x + 0, y - 48, 72, 36, 2.2); l.Color(v > rojo ? RO : BL); l.Texto(Num(v, d), x + 67, y - 30, 27, -1); j++;
                }
                if (q.Reversa) { l.Color(VE); l.Texto("REV", X[i] + 20, h * .035, 24); }
                l.Color(BL); int k = 0; foreach (string t in new[] { Num(q.N2 * 97, 1), Num(q.Gph * 3.785 * .80 / 1000, 2), Num(q.Aceite), Num(20 + (q.N2 - .2) * 88), Num(.2 + Math.Max(0, q.N1 - 20) * .008, 1) }) l.Texto(t, X[i], h * (.50 + .052 * k++), 27);
            }
            l.Color(CI); l.Texto("N1", xm, h * .165, 23); l.Texto("EGT", xm, h * .365, 23); int n = 0; foreach (string t in new[] { "N2", "FF", "OIL P", "OIL T", "VIB" }) l.Texto(t, xm, h * (.50 + .052 * n++), 21);
            // flaps y tren
            double xf = w * .70, yf = h * .775; l.Color(CI); l.Texto("FLAPS", w * .745, yf, 21); int fl = 0; for (int i = 1; i < 4; i++) if (av.Flap > Avion737.Flaps[i] - .02) fl = i; bool mueve = Math.Abs(av.Flap - Avion737.Flaps[fl]) > .02; l.Color(mueve ? AM : VE); l.Texto(mueve ? "···" : fl == 0 ? "UP" : Avion737.FlapsNombre[fl], w * .745, yf + 34, 30);
            l.Color(CI); l.Texto("GEAR", w * .905, yf, 21); l.Color(av.Tren > .98 ? VE : av.Tren < .02 ? BL : AM); l.Texto(av.Tren > .98 ? "DOWN" : av.Tren < .02 ? "UP" : "···", w * .905, yf + 34, 30);
            double total = Math.Max(0, 9400 - Quemado) / 1000, ala = Math.Min(3.9, total / 2), cen = total - 2 * ala; l.Color(CI); l.Marco(xf - 16, h * .855, w - xf + 6, h * .128, 2.5); l.Texto("FUEL  KG x1000", xm, h * .872, 19); l.Color(BL); l.Texto(Num(ala, 2), w * .745, h * .912, 26); l.Texto(Num(cen, 2), xm, h * .912, 26); l.Texto(Num(ala, 2), w * .92, h * .912, 26); l.Color(CI); l.Texto("TOTAL", w * .77, h * .957, 20); l.Color(BL); l.Texto(Num(total, 2), w * .875, h * .957, 27);
        }

        /// <summary>El instrumento de respaldo, de 512 x 512.</summary>
        public void Respaldo(Lienzo l)
        {
            l.Limpia(); l.Color(NE); l.Caja(0, 0, 512, 512); Horizonte(l, 256, 246, 150, 196, 9.5); double ias = Math.Max(30, av.O.Ias / M.KT), pies = av.O.Alt / M.FT; Cinta(l, 52, 246, 92, 392, ias, 10, 2, 3.4, 1, 30); Cinta(l, 460, 246, 98, 392, pies, 100, 2, .36, -1, -2000); Cuadro(l, 50, 246, 88, 52, 1, Num(ias), 36); Cuadro(l, 464, 246, 94, 52, -1, Num(Math.Round(pies / 20) * 20), 31); l.Color(VE); l.Texto(pies > 18500 ? "STD" : "30.24 IN", 256, 484, 32); l.Color(BL); l.Texto(Tres(av.O.Rumbo - Decl) + "°", 256, 24, 32);
        }
    }
}
