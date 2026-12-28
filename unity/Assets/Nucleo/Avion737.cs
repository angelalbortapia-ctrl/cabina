using System;
using System.Collections.Generic;

namespace Landorisco
{
    /// <summary>Lo que rodea al avión: terreno, aire y piso. El juego lo cambia por el de cada vuelo.</summary>
    public class Entorno
    {
        /// <summary>Altura del terreno en metros sobre el mar, por norte y este.</summary>
        public Func<double, double, double> Suelo = (n, e) => 0;
        public Func<double, Atmosfera> Aire = h => Atmosfera.En(h);
        /// <summary>Viento en el punto donde vas: norte, este y abajo, en m/s.</summary>
        public Func<V3, double, V3> Viento = (p, dt) => default;
        /// <summary>Roce de más, agarre de la llanta y alto del bache.</summary>
        public Func<double, double, V3> Piso = (n, e) => new V3(0, 1, 0);
    }

    public class Mandos
    {
        /// <summary>De -1 a 1. Cabeceo positivo es jalar; alabeo y timón positivos, a la derecha.</summary>
        public double Cabeceo, Alabeo, Timon, Comp;
        /// <summary>De 0 a 1.</summary>
        public double Gas, Flaps, Freno;
        public double Tren = 1, Aerofrenos;
        public bool Park;
    }

    public class Turbofan
    {
        public bool On = true, Combustible = true, Arranque;
        /// <summary>Compresor (0.62 es ralentí), N1 en por ciento, temperatura, empuje en newtons, galones por hora, presión de aceite.</summary>
        public double N2 = .62, N1 = 21, Egt = 470, Empuje, Gph, Aceite = 45;
        public bool Reversa;
    }

    public class Lectura
    {
        public double Ias, Tas, Alt, Agl, Vs, Rumbo, Cabeceo, Alabeo, Gs, Ruta, Alfa, Beta, G = 1, Bola, Giro, Perdida, Aviso, Rueda, Oat, Empuje;
        public bool Tierra = true;
        public double[] R = new double[9];
    }

    public struct Toque { public double Fpm, Aire, N, E, Ias, Cabeceo, Alabeo; }

    /// <summary>
    /// Modelo de vuelo del 737 MAX 8: cuerpo rígido con seis grados de libertad, el ala en dieciséis pedazos, dos LEAP y tren con resorte.
    /// Son las mismas cuentas de vuela/js/vuelo.js, y Pruebas/ revisa que den lo mismo. Pesos de la hoja de datos EASA IM.A.120; los
    /// coeficientes son de libro para un ala así, ajustados a sus velocidades de final y despegue.
    /// </summary>
    public class Avion737
    {
        public const double S = 127, B = 35.92, Cuerda = 3.96, Ix = 1.24e6, Iy = 3.42e6, Iz = 4.5e6, Vacio = 45070, Maximo = 82645, YM = 4.83, F0 = 130400;
        public const double Alto = 3.20, VA = 82, Mcr = .70, VMin = 60, Vmo = 340;
        public static readonly double[] Flaps = { 0, .45, .7, 1 };
        public static readonly string[] FlapsNombre = { "0", "5", "15", "30" };
        public static readonly double[] FlapsVel = { 250, 200, 175 };
        public const double TrenBaja = 270, TrenSube = 235;

        struct Pata { public double X, Y, Z, K, C; public bool Gira, Frena; }
        static readonly Pata[] Patas =
        {
            new Pata { X = 14.35, Y = 0, Z = 3.34, K = 4.4e5, C = 5e4, Gira = true },
            new Pata { X = -1.25, Y = -2.86, Z = 3.35, K = 1.9e6, C = 2.4e5, Frena = true },
            new Pata { X = -1.25, Y = 2.86, Z = 3.35, K = 1.9e6, C = 2.4e5, Frena = true },
        };
        static readonly (string que, V3 r)[] Golpes =
        {
            ("el motor derecho", new V3(3.2, 4.83, 2.62)), ("el motor izquierdo", new V3(3.2, -4.83, 2.62)), ("la cola", new V3(-15.8, 0, .55)),
            ("el ala izquierda", new V3(-4.8, -17.7, .2)), ("el ala derecha", new V3(-4.8, 17.7, .2)), ("la panza", new V3(0, 0, 1.75)), ("la nariz", new V3(17.6, 0, .9)),
        };
        /// <summary>Pedazos del ala: a qué distancia del centro, cuánta ala es y cuánto está torcida.</summary>
        static readonly double[,] Tiras = ArmaTiras();
        static double[,] ArmaTiras()
        {
            double[] y = { 1.0, 2.8, 4.8, 7.0, 9.4, 11.8, 14.0, 16.4 }, a = { .95, 1.25, 1.12, 1.0, .86, .72, .58, .44 };
            double s = 0; foreach (double x in a) s += 2 * x;
            var t = new double[16, 3];
            for (int i = 0; i < 8; i++) for (int l = 0; l < 2; l++) { int j = i * 2 + l; t[j, 0] = l == 0 ? -y[i] : y[i]; t[j, 1] = a[i] / s; t[j, 2] = (1.2 - i * .40) * M.D2R; }
            return t;
        }

        // aerodinámica, por radián
        const double CLa = 5.3, Kd = .0385, CLq = 6, CLde = .38, CDt = .018, CDb = .3, CDa = .042;
        static readonly double[] CD = { .0190, .018, .032 }, CY = { -.80, .22 }, Cla = { -.12, -.46, .11, .17, .125, .012 }, Cm = { .030, -1.45, -42, 2.1, -.020, -.24 }, Cn = { .155, -.03, -.24, -.008, .105 };

        public Entorno Aire;
        public Mandos Ctl = new Mandos();
        public Lectura O = new Lectura();
        public Turbofan[] Motores = { new Turbofan(), new Turbofan() };
        public double Masa = 62000;
        /// <summary>Norte, este y abajo, en metros.</summary>
        public double[] Pos = new double[3], V = new double[3], W = new double[3], Q = { 1, 0, 0, 0 };
        public double Flap, Tren = 1, Aerofrenos, T, TAire;
        public string Roto;
        public Toque? Golpe;
        public readonly List<Toque> Toques = new List<Toque>();
        readonly double[] sep = new double[16];
        readonly double[] R = new double[9];

        public Avion737(Entorno aire = null) { Aire = aire ?? new Entorno(); Pon(0, 0); }

        /// <summary>Pone el avión en tierra (alt null) o en el aire, con su velocidad verdadera en m/s.</summary>
        public void Pon(double n, double e, double? alt = null, double rumbo = 0, double vel = 0, double cab = 0, double gas = 0)
        {
            bool tierra = alt == null;
            Pos[0] = n; Pos[1] = e; Pos[2] = -(tierra ? Aire.Suelo(n, e) + Alto : alt.Value);
            Ctl = new Mandos { Gas = gas, Park = tierra, Tren = !tierra && vel > 115 ? 0 : 1 };
            Tren = Ctl.Tren; Flap = 0; Aerofrenos = 0;
            foreach (var q in Motores) { q.On = q.Combustible = true; q.Arranque = q.Reversa = false; double x = Math.Pow(gas, .62); q.N2 = .62 + .40 * x; q.N1 = 21 + 77 * Math.Pow(gas, .53); q.Egt = 470 + 430 * Math.Pow(gas, 1.08); q.Aceite = 45; }
            double a = tierra ? .004 : cab; Gira(rumbo, a);
            V[0] = vel * Math.Cos(rumbo); V[1] = vel * Math.Sin(rumbo); V[2] = 0;
            Array.Clear(W, 0, 3); Array.Clear(sep, 0, 16);
            Roto = null; Golpe = null; T = 0; TAire = 0; O.Tierra = tierra; Toques.Clear();
        }

        void Gira(double ru, double th)
        {
            double cy = Math.Cos(ru / 2), sy = Math.Sin(ru / 2), cp = Math.Cos(th / 2), sp = Math.Sin(th / 2);
            Q[0] = cy * cp; Q[1] = -sy * sp; Q[2] = cy * sp; Q[3] = sy * cp;
        }

        double Empuja(double dt, double u, double rho, double sig, double vel, out double ty)
        {
            double m = vel / 340 / Math.Sqrt(Math.Max(.6, 1 - .0000226 * O.Alt)), total = 0; ty = 0;
            for (int i = 0; i < 2; i++)
            {
                var q = Motores[i]; bool vivo = q.On && Roto == null; q.Reversa = vivo && O.Tierra && Ctl.Gas < .02 && Ctl.Freno > .15 && u > 26;
                double pide = vivo ? q.Reversa ? .55 : Ctl.Gas : 0, n = vivo ? .62 + .40 * Math.Pow(pide, .62) : Math.Max(M.Cl(u / 700, 0, .16), q.Arranque ? .26 : 0);
                q.N2 += M.Cl((n - q.N2) * 1.5, -.085, q.N2 < .70 ? .045 : .11) * dt * (vivo ? 1 : 1.2);
                double po = M.Cl((q.N2 - .62) / .40, 0, 1), e = Math.Pow(po, 1.75);
                q.N1 += ((vivo ? 21 + 77 * Math.Pow(po, .85) : q.N2 * 30) - q.N1) * Math.Min(1, dt * 3);
                double f = F0 * Math.Pow(sig, .82) * Math.Max(.3, 1 - 1.0 * m + .5 * m * m);
                q.Empuje = vivo ? f * (.045 * (1 - 1.6 * m) + .955 * e) : -.5 * rho * u * u * .16; if (q.Reversa) q.Empuje = -f * .30 * po;
                q.Egt += ((vivo ? 470 + (q.N2 < .55 ? 260 : 0) + 430 * e + (1 - sig) * 90 : 40) - q.Egt) * Math.Min(1, dt * (vivo ? .8 : .1));
                q.Gph = vivo ? 95 + Math.Max(0, q.Empuje) / 4.448 * (.33 + .30 * m) / 6.7 : 0;
                q.Aceite += ((vivo ? 24 + 34 * q.N2 : 0) - q.Aceite) * Math.Min(1, dt * .5);
                total += q.Empuje; ty += (i == 0 ? 1 : -1) * q.Empuje * YM;
            }
            return total;
        }

        /// <summary>Un paso de la física. Va a 120 por segundo.</summary>
        public void Paso(double dt)
        {
            var c = Ctl; var o = O; double[] w = W, pos = Pos, v = V; T += dt;
            double alt = -pos[2], sue = Aire.Suelo(pos[0], pos[1]); var atm = Aire.Aire(alt); double rho = atm.Rho, sig = rho / 1.225;
            double qw = Q[0], qx = Q[1], qy = Q[2], qz = Q[3];
            R[0] = 1 - 2 * (qy * qy + qz * qz); R[1] = 2 * (qx * qy - qw * qz); R[2] = 2 * (qx * qz + qw * qy); R[3] = 2 * (qx * qy + qw * qz); R[4] = 1 - 2 * (qx * qx + qz * qz); R[5] = 2 * (qy * qz - qw * qx); R[6] = 2 * (qx * qz - qw * qy); R[7] = 2 * (qy * qz + qw * qx); R[8] = 1 - 2 * (qx * qx + qy * qy);
            var vi = Aire.Viento(new V3(pos[0], pos[1], pos[2]), dt); double an = v[0] - vi.X, ae = v[1] - vi.Y, ad = v[2] - vi.Z;
            double u = R[0] * an + R[3] * ae + R[6] * ad, vy = R[1] * an + R[4] * ae + R[7] * ad, wz = R[2] * an + R[5] * ae + R[8] * ad;
            double vel = Math.Max(1, Math.Sqrt(u * u + vy * vy + wz * wz)), alfa = Math.Atan2(wz, Math.Max(u, .5)), beta = Math.Asin(M.Cl(vy / vel, -1, 1));
            double qS = .5 * rho * vel * vel * S, act = M.Suave(8, 32, vel);
            Flap += M.Cl(c.Flaps - Flap, -dt / 22, dt / 22); double f = Flap; Tren = M.Cl(Tren + (c.Tren - Tren > 0 ? 1 : -1) * dt / 9, 0, 1);
            double tEmp = Empuja(dt, u, rho, sig, vel, out double ty);
            { double fr = o.Tierra && o.Gs > 20 && c.Gas < .05 && T > 2 ? 1 : c.Aerofrenos; Aerofrenos += M.Cl(fr - Aerofrenos, -dt * .7, dt * .9); }

            // ala por pedazos: el que baja se topa el aire más de frente y se cae primero
            double ph = w[0] * B / (2 * vel), qh = w[1] * Cuerda / (2 * vel), rh = w[2] * B / (2 * vel);
            double hb = Math.Max(.5, alt - sue + 1.0) / B, cerca = 16 * hb * 16 * hb / (1 + 16 * hb * 16 * hb);
            double duros = M.Cl(Math.Pow(VA / Math.Max(20, vel * Math.Sqrt(sig)), 2), .22, 1), elev = c.Cabeceo * duros + c.Comp, de = elev * (elev > 0 ? 20 : 15) * M.D2R, da = c.Alabeo * duros * 20 * M.D2R, dr = c.Timon * 22 * M.D2R;
            double aS = (13.2 + 1.0 * f) * M.D2R, cl0 = .20 + .87 * f - Aerofrenos * (o.Tierra ? .62 : .16), lin = cl0 + CLa * alfa, k = Kd * cerca, se = 0, cla = lin, X = 0, Z = 0, Lx = 0, Nz = 0;
            for (int i = 0; i < 16; i++)
            {
                double y = Tiras[i, 0], ar = Tiras[i, 1], ui = Math.Max(3, u - w[2] * y), wi = wz + w[0] * y * .75, ab = Math.Atan2(wi, ui), ai = ab + Tiras[i, 2], al = Math.Abs(y) > B * .236 ? (y > 0 ? -da : da) : 0, si = aS - .22 * Math.Max(0, al);
                double va = Math.Max(M.Suave(si - 1.0 * M.D2R, si + 6 * M.D2R, ai), Math.Max(sep[i] > .5 ? M.Suave(si - 5.5 * M.D2R, si - 2.5 * M.D2R, ai) : 0, M.Suave(-14 * M.D2R, -20 * M.D2R, ai)));
                sep[i] += (va - sep[i]) * Math.Min(1, dt * (va > sep[i] ? 8 : 4)); double h = sep[i]; se += ar * h;
                double l0 = cl0 + CLa * ab + 1.55 * al, sn = Math.Sin(ai), lp = 1.9 * sn * Math.Cos(ai) + .42 * Math.Exp(-Math.Pow((ai - .33) / .2, 2)) * Math.Sign(ai), cL = l0 * (1 - h) + lp * h, cD = (.012 + k * l0 * l0) * (1 - h) + (.06 + 1.9 * sn * sn) * h;
                double q2 = Math.Min(3, (ui * ui + wi * wi) / (vel * vel)) * ar, c1 = Math.Cos(ab), s1 = Math.Sin(ab), x1 = (cL * s1 - cD * c1) * q2, z1 = (-cL * c1 - cD * s1) * q2;
                X += x1; Z += z1; Lx += y / B * z1; Nz -= 1.9 * y / B * x1;
            }
            double Bs = M.Suave(.02, .22, se); cla *= 1 - Bs;
            double CLt = (cla + CLq * qh - CLde * de) * act, mach = vel / Math.Sqrt(401.8 * atm.T);
            double CDtot = CD[0] + CDt * Tren + Aerofrenos * CDa * (o.Tierra ? 1.7 : 1) - .012 * Bs + CD[1] * f + CD[2] * f * f + k * lin * lin * (1 - Bs) + CDb * beta * beta + 20 * Math.Pow(Math.Max(0, mach - Mcr), 4);
            double CYt = CY[0] * beta + CY[1] * dr;
            double Clt = (Cla[0] * beta + Cla[1] * (1 - .93 * Bs) * ph + (Cla[2] * (1 - Bs) + Cla[3] * cla) * rh + Cla[4] * da * (1 - Bs) + Cla[5] * dr) * act;
            double Cmt = (Cm[0] + Cm[1] * alfa + Cm[2] * qh + Cm[3] * de + Cm[4] * f + Cm[5] * se) * act;
            double Cnt = (Cn[0] * beta + Cn[1] * (1 - Bs) * ph + Cn[2] * (1 - .6 * Bs) * rh + Cn[3] * da * (1 - Bs) * (.4 + cla) + Cn[4] * dr) * act;
            double ca = Math.Cos(alfa), sa = Math.Sin(alfa), L = CLt * qS, D = CDtot * qS;
            double Fx = tEmp - D * ca + L * sa, Fy = CYt * qS, Fz = -D * sa - L * ca, Mx = Clt * qS * B, My = Cmt * qS * Cuerda, Mz = Cnt * qS * B + ty;
            if (Bs > 0) { double q = qS * act * Bs; Fx += X * q; Fz += Z * q; Mx += Lx * q * B; Mz += Nz * q * B; }

            // tren
            double alto = alt - sue; bool tierra = false; double rueda = 0;
            if (alto < 6 + Alto)
            {
                double ru = Math.Atan2(R[3], R[0]), ch = Math.Cos(ru), sh = Math.Sin(ru); var pi = Aire.Piso(pos[0], pos[1]);
                if (Tren >= .97) foreach (var g in Patas)
                {
                    double x = g.X, y = g.Y, z = g.Z, pn = R[0] * x + R[1] * y + R[2] * z, pe = R[3] * x + R[4] * y + R[5] * z, pd = R[6] * x + R[7] * y + R[8] * z, gn = pos[0] + pn, ge = pos[1] + pe;
                    double hund = pos[2] + pd + Aire.Suelo(gn, ge) + (pi.Z != 0 ? pi.Z * (Math.Sin(gn * 2.1 + ge * 1.3) + .6 * Math.Sin(gn * 5.3 - ge * 3.7)) : 0);
                    if (hund <= 0) continue; tierra = true;
                    double wx = w[1] * z - w[2] * y, wy = w[2] * x - w[0] * z, wzz = w[0] * y - w[1] * x;
                    double vn = v[0] + R[0] * wx + R[1] * wy + R[2] * wzz, ve = v[1] + R[3] * wx + R[4] * wy + R[5] * wzz, vd = v[2] + R[6] * wx + R[7] * wy + R[8] * wzz, N = Math.Max(0, g.K * hund + g.C * vd);
                    double dir = g.Gira ? c.Timon * .28 * M.Cl(1.15 - o.Gs / 60, .12, 1) : 0, cd = Math.Cos(dir), sd = Math.Sin(dir), lx = (vn * ch + ve * sh) * cd + (-vn * sh + ve * ch) * sd, ly = -(vn * ch + ve * sh) * sd + (-vn * sh + ve * ch) * cd;
                    rueda = Math.Max(rueda, Math.Abs(lx));
                    double mu = .015 + pi.X + (g.Frena ? (Math.Abs(lx) < 1.5 ? .62 : .22) * pi.Y * Math.Max(c.Freno, c.Park ? 1 : 0) : 0), fx = -M.Cl(lx * 9000 * 48, -mu * N, mu * N), fy = -M.Cl(ly * 5200 * 48, -.75 * pi.Y * N, .75 * pi.Y * N);
                    double hx = fx * cd - fy * sd, hy = fx * sd + fy * cd, fn = hx * ch - hy * sh, fe = hx * sh + hy * ch, fd = -N;
                    double bx = R[0] * fn + R[3] * fe + R[6] * fd, by = R[1] * fn + R[4] * fe + R[7] * fd, bz = R[2] * fn + R[5] * fe + R[8] * fd;
                    Fx += bx; Fy += by; Fz += bz; Mx += y * bz - z * by; My += z * bx - x * bz; Mz += x * by - y * bx;
                }
                if (Roto == null) foreach (var (que, r) in Golpes)
                {
                    double pn = R[0] * r.X + R[1] * r.Y + R[2] * r.Z, pe = R[3] * r.X + R[4] * r.Y + R[5] * r.Z, pd = R[6] * r.X + R[7] * r.Y + R[8] * r.Z;
                    if (pos[2] + pd + Aire.Suelo(pos[0] + pn, pos[1] + pe) > .02) { Roto = "Pegó " + que; break; }
                }
            }
            if (tierra && !o.Tierra) { var g = new Toque { Fpm = v[2] / M.FT * 60, Aire = TAire, N = pos[0], E = pos[1], Ias = o.Ias, Cabeceo = o.Cabeceo, Alabeo = o.Alabeo }; Golpe = g; if (TAire > .15 && Toques.Count < 8) Toques.Add(g); if (v[2] > 3.8 && Roto == null) Roto = "Aterrizaje demasiado duro"; }
            TAire = tierra ? 0 : TAire + dt;
            if (Roto != null && alto < 3) { double s = Math.Exp(-dt * 1.6); v[0] *= s; v[1] *= s; if (v[2] > 0 && alto < 1) v[2] = 0; w[0] *= s; w[1] *= s; w[2] *= s; }

            // integra
            double ax = Fx / Masa, ay = Fy / Masa, az = Fz / Masa;
            v[0] += (R[0] * ax + R[1] * ay + R[2] * az) * dt; v[1] += (R[3] * ax + R[4] * ay + R[5] * az) * dt; v[2] += (R[6] * ax + R[7] * ay + R[8] * az + M.G) * dt;
            pos[0] += v[0] * dt; pos[1] += v[1] * dt; pos[2] += v[2] * dt;
            double piso = -(Aire.Suelo(pos[0], pos[1]) + .35); if (pos[2] > piso) { pos[2] = piso; if (v[2] > 0) { if (Roto == null && v[2] > 3) Roto = "Tocó el terreno"; v[2] = 0; } }
            w[0] += (Mx + (Iy - Iz) * w[1] * w[2]) / Ix * dt; w[1] += (My + (Iz - Ix) * w[0] * w[2]) / Iy * dt; w[2] += (Mz + (Ix - Iy) * w[0] * w[1]) / Iz * dt;
            for (int i = 0; i < 3; i++) w[i] = M.Cl(w[i], -4, 4);
            Q[0] += .5 * dt * (-qx * w[0] - qy * w[1] - qz * w[2]); Q[1] += .5 * dt * (qw * w[0] + qy * w[2] - qz * w[1]); Q[2] += .5 * dt * (qw * w[1] - qx * w[2] + qz * w[0]); Q[3] += .5 * dt * (qw * w[2] + qx * w[1] - qy * w[0]);
            double nq = 1 / Math.Sqrt(Q[0] * Q[0] + Q[1] * Q[1] + Q[2] * Q[2] + Q[3] * Q[3]); for (int i = 0; i < 4; i++) Q[i] *= nq;

            o.Tas = vel; o.Ias = vel * Math.Sqrt(sig) * act; o.Alt = -pos[2]; o.Agl = -pos[2] - sue; o.Vs = -v[2]; o.Gs = M.Hip(v[0], v[1]);
            o.Rumbo = M.Vuelta(Math.Atan2(R[3], R[0])); o.Cabeceo = Math.Asin(M.Cl(-R[6], -1, 1)); o.Alabeo = Math.Atan2(R[7], R[8]); o.Ruta = o.Gs > 1 ? M.Vuelta(Math.Atan2(v[1], v[0])) : o.Rumbo;
            o.Alfa = alfa; o.Beta = beta * act; o.G = -az / M.G; o.Tierra = tierra; o.Empuje = tEmp; o.Bola = M.Cl(-ay / M.G * 6, -1.2, 1.2); o.Giro = w[2] * Math.Cos(o.Alabeo) + w[1] * Math.Sin(o.Alabeo); o.Perdida = se;
            o.Aviso = tierra || o.Ias < 12 ? 0 : M.Suave(aS - 5 * M.D2R, aS - 3.2 * M.D2R, alfa); o.Rueda = rueda; o.Oat = atm.T - 273.15; Array.Copy(R, o.R, 9);
        }
    }
}
