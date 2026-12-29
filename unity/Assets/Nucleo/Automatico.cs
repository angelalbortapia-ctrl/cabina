using System;

namespace Landorisco
{
    /// <summary>
    /// Mueve las superficies para llegar al cabeceo y alabeo que se le piden. Lo usan la mano de quien vuela (suelta la palanca y el avión se
    /// queda como va) y el piloto automático.
    /// </summary>
    public class Estable
    {
        public readonly Avion737 Av; public double Cabeceo, Alabeo; /// <summary>Deja llegar a la pérdida; solo para practicarla.</summary>
        public bool Libre; double iE, iA, iT, rp, rq, vt = -1, ve; bool sx, sy;
        public Estable(Avion737 av) { Av = av; Reinicia(); }
        public void Reinicia() { var o = Av.O; iE = o.Tierra ? 0 : M.Cl(Av.Ctl.Comp, -.9, .9); iA = iT = rp = rq = ve = 0; vt = -1; Cabeceo = o.Cabeceo; Alabeo = o.Alabeo; }

        /// <summary>px y py: la palanca, de -1 a 1; py positivo es jalar. pie: los pedales.</summary>
        public void Mano(double dt, double px, double py, double pie)
        {
            var o = Av.O; var c = Av.Ctl; var w = Av.W;
            if (o.Tierra) { Suelo(dt, px, py, Math.Abs(pie) > .02 ? pie : px); return; }
            double fr = M.Cl((o.Ias - 18) / 28, .35, 1), qy = Math.Abs(py) > .03 ? py * (py > 0 ? .060 : .070) * fr * M.Cl(1.25 * Avion737.VA / Math.Max(20, o.Ias), .45, 1) : 0;
            rq += (qy - rq) * Math.Min(1, dt / .42); double rx = 0, ry = rq; if (Math.Abs(ry) > .002) Cabeceo = M.Cl(Cabeceo + ry * dt, -.42, .42);
            Cabeceo += M.Cl(o.Cabeceo - ve - Cabeceo, -.12, .12) * Math.Min(1, dt * (Math.Abs(py) > .03 ? 1.4 : .12));
            bool ax = Math.Abs(px) > .03, ay = Math.Abs(py) > .03; if (sx && !ax) Alabeo = o.Alabeo + w[0] * .16; if (sy && !ay) Cabeceo = o.Cabeceo - ve + w[1] * .22; sx = ax; sy = ay;
            if (ax) { rx = px * .26 * fr; if (Alabeo * px > 0) rx *= M.Cl((1.05 - Math.Abs(Alabeo)) / .3, 0, 1); rp += (rx - rp) * Math.Min(1, dt / .42); rx = rp; Alabeo = M.Cl(Alabeo + rx * dt, -1.05, 1.05); }
            else if (Math.Abs(rp) > .01) { rp *= Math.Exp(-dt / .42 * 1.4); rx = rp; } else if (Math.Abs(Alabeo) < .07) Alabeo *= Math.Exp(-dt * 1.5);
            if (!Libre && (o.Aviso > .4 || o.Perdida > .1)) Cabeceo = Math.Min(Cabeceo, o.Cabeceo - .05); if (!ay) Cabeceo += (M.Cl(Cabeceo, -.055, .17) - Cabeceo) * Math.Min(1, dt * .5);
            // suelto, la nariz sigue a la velocidad como en un avión compensado
            double v = 0; if (ay || vt < 0 || o.Agl < 40) vt = o.Ias; else v = M.Cl((o.Ias - vt) * .0050, -.10, .08); ve += (v - ve) * Math.Min(1, dt * 1.1);
            ry += M.G / Math.Max(Avion737.VMin, o.Tas) * Math.Sin(o.Alabeo) * Math.Tan(M.Cl(o.Alabeo, -1.1, 1.1)); Superficies(dt, Cabeceo + ve, rx, ry, pie);
        }

        /// <summary>El automático dice a qué cabeceo y alabeo quiere ir.</summary>
        public void Sigue(double dt, double cabeceo, double alabeo)
        {
            var o = Av.O; Cabeceo = cabeceo; double rx = M.Cl((alabeo - Alabeo) * 1.2, -.07, .07); Alabeo += rx * dt;
            Superficies(dt, Cabeceo, rx, M.G / Math.Max(Avion737.VMin, o.Tas) * Math.Sin(o.Alabeo) * Math.Tan(M.Cl(o.Alabeo, -1.1, 1.1)), 0);
        }

        public void Suelo(double dt, double px, double py, double timon)
        {
            var o = Av.O; var c = Av.Ctl; var w = Av.W; c.Alabeo = M.Cl(px * .2 - 2.5 * o.Alabeo - .6 * w[0], -1, 1); double lib = Math.Max(0, o.Cabeceo - .085) * 14 + Math.Max(0, w[1]) * 7;
            c.Cabeceo = M.Cl(Math.Max(py, c.Freno * .6) - lib, -1, 1); c.Comp += (.06 - c.Comp) * Math.Min(1, dt); c.Timon = M.Cl(timon * .95, -1, 1); Reinicia();
        }

        void Superficies(double dt, double cab, double rx, double ry, double pie)
        {
            var o = Av.O; var c = Av.Ctl; var w = Av.W; double ep = cab - o.Cabeceo; iE = M.Cl(iE + 1.0 * ep * dt, -.9, .9); c.Comp = iE; c.Cabeceo = M.Cl(4.6 * ep - 5.2 * (w[1] - ry), -1, 1);
            double ea = Alabeo - o.Alabeo; iA = M.Cl(iA + .35 * ea * dt, -.3, .3); c.Alabeo = M.Cl(4.2 * ea - 2.2 * (w[0] - rx) + rx * .55 + iA, -1, 1);
            double wz = M.G / Math.Max(Avion737.VMin, o.Tas) * Math.Sin(o.Alabeo) * Math.Cos(o.Cabeceo); iT = M.Cl(iT + .7 * o.Beta * dt, -.9, .9); c.Timon = M.Cl(pie + .42 * c.Alabeo + 1.6 * o.Beta + iT - 3.2 * (w[2] - wz), -1, 1);
            double pe = Libre ? 0 : M.Suave(.12, .4, o.Perdida); if (pe > 0) { c.Alabeo *= 1 - .95 * pe; c.Timon = M.Cl(c.Timon * (1 - pe) - pe * 2.6 * w[2], -1, 1); iA *= 1 - pe * dt * 4; iT *= 1 - pe * dt * 4; c.Comp = iE * (1 - pe); c.Cabeceo = Math.Min(c.Cabeceo, .1 - .5 * pe); Cabeceo = Math.Min(Cabeceo, o.Cabeceo); }
        }
    }

    public enum ModoLateral { Rumbo, Ruta, Localizador }
    public enum ModoVertical { Altitud, Senda, Planeo }

    /// <summary>Piloto automático con gas solo: rumbo o ruta, altitud, velocidad y aproximación por instrumentos hasta parar.</summary>
    public class Automatico
    {
        readonly Avion737 av; readonly Estable est; public bool Puesto, GasPuesto; public ModoLateral Lateral; public ModoVertical Vertical;
        public double Rumbo, Altitud, Nudos, MaxSube = 2600, MaxBaja = 2400; public Plan Plan; public int Punto; public Pista Ils;
        double cab, ga, ea, vsF, da; bool nuevo;
        public Automatico(Avion737 a, Estable e) { av = a; est = e; }

        public bool Prende() { if (av.O.Tierra || av.O.Agl < 120) return false; Puesto = GasPuesto = true; nuevo = true; est.Reinicia(); cab = av.O.Cabeceo; ga = av.Ctl.Gas; vsF = av.O.Vs; ea = Nudos - av.O.Ias / M.KT; if (Rumbo == 0) Rumbo = av.O.Rumbo; return true; }
        public void Quita() { if (!Puesto) return; Puesto = GasPuesto = false; est.Reinicia(); }

        public void Paso(double dt)
        {
            var o = av.O; if (GasPuesto) Gas(dt); if (!Puesto) return;
            if (o.Tierra) { Rueda(dt); return; }
            double ruta = Rumbo; if (Lateral == ModoLateral.Ruta && Plan != null) ruta = PorRuta(); if (Ils != null && Lateral != ModoLateral.Rumbo) ruta = PorEje(ruta);
            double al = M.Cl(M.Dif(ruta, Lateral == ModoLateral.Rumbo ? o.Rumbo : o.Ruta) * 1.35, -25 * M.D2R, 25 * M.D2R); if (o.Agl < 60) al = M.Cl(al, -.09, .09);
            double vs = Vertical == ModoVertical.Planeo ? Baja() : M.Cl((Altitud * M.FT - o.Alt) * .09, -BajaTope(), SubeTope());
            if (Vertical != ModoVertical.Planeo) { vsF += M.Cl(vs - vsF, -.9 * dt, .9 * dt); vs = vsF; } else vsF = vs;
            double e = M.Cl((vs - o.Vs) / Math.Max(60, o.Tas), -.12, .12); double fl = Vertical == ModoVertical.Planeo && o.Agl - Avion737.Alto < 18 ? 1.9 : 1; cab = M.Cl(cab + e * .55 * fl * dt, -.12, .24); double q = cab + e * .75 * fl; if (o.Aviso > .3) { q = Math.Min(q, o.Cabeceo - .02); cab = Math.Min(cab, q); }
            est.Sigue(dt, q, al); nuevo = false;
        }
        // subiendo, primero la velocidad: si se cae, sube menos
        double SubeTope() { double e = av.O.Ias / M.KT - Nudos; return Math.Max(-1, MaxSube * M.FT / 60 * M.Cl(1 + e / 12, 0, 1)); }

        // bajando con el motor al mínimo, si se pasa de velocidad baja más despacio
        double BajaTope() { double e = av.O.Ias / M.KT - Nudos; return MaxBaja * M.FT / 60 * M.Cl(1.15 - Math.Max(0, e) / 22, .12, 1); }

        /// <summary>La computadora de vuelo: a qué altitud, a qué velocidad y con qué flaps y tren toca ir en este punto de la ruta.</summary>
        public (double pies, double nudos, double flaps, bool tren) Perfil()
        {
            var o = av.O; double pies = o.Alt / M.FT, falta = (Lateral == ModoLateral.Localizador ? Math.Max(0, -Ils.En(av.Pos[0], av.Pos[1]).s) : Plan.Falta(av.Pos[0], av.Pos[1], Punto)) / M.MN, sobre = (o.Alt - Plan.Sale.Elev) / M.FT, senda = Math.Max(2500, (falta - 11) * 285); bool sale = Punto < 4 && senda > Plan.Crucero * .9 || Punto == 0;
            double v2 = Velocidades.V2(av.Masa), limpio = Velocidades.Limpio(av.Masa), vref = Velocidades.Vref(av.Masa);
            if (sale) return (Plan.Crucero, sobre < 1500 ? v2 + 15 : sobre < 4000 && av.Flap > .02 ? limpio : pies < 16000 ? 250 : pies < 28000 ? 285 : 262, sobre < 1500 || o.Ias / M.KT < 195 && sobre < 6000 ? .45 : 0, false);
            double alt = Math.Min(Plan.Crucero, Vertical == ModoVertical.Planeo ? pies : senda);
            if (Vertical == ModoVertical.Planeo || falta < 8.5) return (alt, falta < 7 ? vref + 5 : 160, falta < 6.5 ? 1 : .7, true);
            if (falta < 14) return (alt, 175, .45, false); if (falta < 22) return (alt, 200, .45, false); return (alt, pies > 28000 ? 262 : pies > 10500 ? 280 : 235, 0, false);
        }

        double PorRuta()
        {
            var o = av.O; if (Punto >= Plan.Ruta.Count) return Plan.Llega.Rumbo; var p = Plan.Ruta[Punto]; double dn = p.N - av.Pos[0], de = p.E - av.Pos[1], d = M.Hip(dn, de);
            double sig = Punto + 1 < Plan.Ruta.Count ? Math.Abs(M.Dif(Math.Atan2(Plan.Ruta[Punto + 1].E - p.E, Plan.Ruta[Punto + 1].N - p.N), Math.Atan2(de, dn))) : 0, antes = 600 + o.Gs * o.Gs / M.G / Math.Tan(22 * M.D2R) * Math.Tan(Math.Min(sig, 1.9) / 2);
            if (d < antes) { Punto++; return PorRuta(); } return Math.Atan2(de, dn);
        }
        double PorEje(double r) { var (s, t) = Ils.En(av.Pos[0], av.Pos[1]); if (Lateral != ModoLateral.Localizador) { double cae = Math.Abs(M.Dif(av.O.Ruta, Ils.Rumbo)); if (s < 0 && s > -32000 && cae < 1.2 && Math.Abs(t) < 350 + av.O.Gs * av.O.Gs / M.G / .45 * (1 - Math.Cos(cae))) Lateral = ModoLateral.Localizador; else return r; } return Ils.Rumbo + M.Cl(-t / Math.Max(900, av.O.Gs * 14), -.55, .55); }
        /// <summary>Se engancha a la senda cuando la cruza por abajo.</summary>
        public void BuscaSenda() { if (Ils == null || Lateral != ModoLateral.Localizador || Vertical == ModoVertical.Planeo) return; var (s, _) = Ils.En(av.Pos[0], av.Pos[1]); if (s < 0 && av.O.Alt >= Ils.Senda(s) - 12) Vertical = ModoVertical.Planeo; }
        double Baja()
        {
            var o = av.O; var (s, _) = Ils.En(av.Pos[0], av.Pos[1]); double h = o.Agl - Avion737.Alto; if (h < 18 && s > -400) return -M.Cl(.25 + h * .18, .4, 3.5);
            return -o.Gs * Math.Tan(3 * M.D2R) + M.Cl((Ils.Senda(s) - o.Alt) * .16, -3.2, 3.2);
        }

        void Gas(double dt)
        {
            var o = av.O; var c = av.Ctl; if (o.Tierra) { GasPuesto = false; return; }
            if (Vertical == ModoVertical.Planeo && o.Agl - Avion737.Alto < 12) { c.Gas = Math.Max(0, c.Gas - dt * .16); return; }
            double k = o.Ias / M.KT, e = Nudos - k, d = nuevo ? 0 : (e - ea) / dt; ea = e; da += (d - da) * Math.Min(1, dt * .8); bool sube = Vertical == ModoVertical.Altitud && Altitud * M.FT - o.Alt > 250;
            double g; if (sube) { g = .93; ga = c.Gas; } else { ga = M.Cl(ga + e * .0035 * dt, 0, 1); g = ga + e * .022 + da * .13; } c.Gas = M.Cl(c.Gas + M.Cl(g - c.Gas, -dt * .22, dt * .22), 0, .97);
        }

        void Rueda(double dt)
        {
            var o = av.O; var c = av.Ctl; var p = Ils; c.Gas = 0; c.Aerofrenos = 1; double t = p != null ? p.En(av.Pos[0], av.Pos[1]).t : 0, r = p?.Rumbo ?? o.Rumbo;
            c.Freno = o.Gs > 4 ? .34 : .2; double pie = M.Cl(M.Dif(r + M.Cl(-t * .012, -.12, .12), o.Rumbo) * 4 - av.W[2] * 5, -1, 1); est.Suelo(dt, 0, o.Cabeceo > .01 ? -.05 : -.1, pie);
        }
    }
}
