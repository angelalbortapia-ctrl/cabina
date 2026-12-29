using System;
using System.Collections.Generic;

namespace Landorisco
{
    public enum Modo { Despegue, Aterrizaje, Aire, Cancun }

    /// <summary>La altura del terreno en rejillas que escriben Arte/mundo.py (el Valle, contada desde la pista) y Arte/ruta.py (hasta Cancún, desde el mar).</summary>
    public class Relieve
    {
        class Malla { public short[] H; public int W, A; public double X0, Z0, X1, Z1, Base; } readonly System.Collections.Generic.List<Malla> L = new System.Collections.Generic.List<Malla>(); readonly Plan p;
        public Relieve(byte[] valle, byte[] camino, Plan plan) { p = plan; Mete(valle, plan.Sale.Elev); Mete(camino, 0); }
        void Mete(byte[] b, double ba) { if (b == null || b.Length < 24) return; var m = new Malla { W = BitConverter.ToInt32(b, 0), A = BitConverter.ToInt32(b, 4), X0 = BitConverter.ToSingle(b, 8), Z0 = BitConverter.ToSingle(b, 12), X1 = BitConverter.ToSingle(b, 16), Z1 = BitConverter.ToSingle(b, 20), Base = ba }; m.H = new short[m.W * m.A]; Buffer.BlockCopy(b, 24, m.H, 0, m.H.Length * 2); L.Add(m); }
        public double En(double n, double e)
        {
            if (M.Hip(n - p.Llega.N0, e - p.Llega.E0) < 4200) return p.Llega.Elev;
            foreach (var m in L) { double u = (e - m.X0) / (m.X1 - m.X0) * (m.W - 1), v = (n - m.Z0) / (m.Z1 - m.Z0) * (m.A - 1); if (u < 0 || v < 0 || u >= m.W - 1 || v >= m.A - 1) continue; int i = (int)u, j = (int)v; u -= i; v -= j; int k = j * m.W + i; var h = m.H; return m.Base + ((h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + m.W] * (1 - u) + h[k + m.W + 1] * u) * v) / 5.0; }
            return L.Count == 0 && e < 60000 ? p.Sale.Elev : 0;
        }
    }

    /// <summary>Un vuelo de principio a fin: quién mueve el avión, qué hay que hacer ahora y cómo te fue. No sabe nada de pantallas ni teclas.</summary>
    public class Partida
    {
        public readonly Modo Modo; public readonly Plan Plan; public readonly Avion737 Av; public readonly Estable Est; public readonly Automatico Auto; public readonly Torre Torre; public readonly Copiloto Copiloto; public readonly Pantallas Pantallas; readonly Situacion sit = new Situacion { EnPuerta = false, Motores = true };
        /// <summary>La palanca y los pedales, de -1 a 1; jalar es positivo. Freno de 0 a 1.</summary>
        /// <summary>La pista a la que vas a mano; null si todavía vas en ruta.</summary>
        public Pista Meta;
        public double Px, Py, Pie, Freno; /// <summary>Ayuda en el último tramo: si no jalas a tiempo, levanta un poco la nariz.</summary>
        public bool Ayuda = true; public string Guia = "", Fin; public readonly List<string> Notas = new List<string>(); public int Puntos; public bool Choque; double t, quieto, cabA; public static double ALTO = 20, SUBE = .078, POT = .7; Toque? toco;

        public Partida(Modo m, byte[] relieve, int semilla = 1, byte[] camino = null)
        {
            Modo = m; Plan = Plan.MexicoCancun(); var re = new Relieve(relieve, camino, Plan); var p = Plan.Sale; Av = new Avion737(new Entorno { Suelo = re.En, Aire = h => Atmosfera.En(h, 0, 25) });
            Est = new Estable(Av); Auto = new Automatico(Av, Est) { Plan = Plan, Lateral = ModoLateral.Ruta, Vertical = ModoVertical.Senda }; Torre = new Torre(Plan, Av, semilla); Copiloto = new Copiloto(Av, Torre) { Puertas = true, CintasPuestas = true, Transpondedor = true, Luces = true, Compensado = true, Apu = false }; Pantallas = new Pantallas(Av, Plan, Auto) { Hora = new DateTime(2026, 12, 28, 16, 32, 10) };
            if (m == Modo.Despegue) { Av.Pon(p.N0 + p.Un * 22, p.E0 + p.Ue * 22, null, p.Rumbo); Av.Ctl.Park = true; Av.Ctl.Flaps = Av.Flap = .45; Torre.EnCabecera(); }
            else if (m == Modo.Aterrizaje || m == Modo.Cancun) { if (m == Modo.Cancun) { p = Plan.Llega; Auto.Punto = Plan.Ruta.Count; } const double s = -11500; Av.Pon(p.N0 + p.Un * s, p.E0 + p.Ue * s, p.Senda(s), p.Rumbo, 86, .035, .42); Av.Ctl.Tren = Av.Tren = 1; Av.Ctl.Flaps = Av.Flap = 1; Auto.Ils = Meta = p; if (m == Modo.Aterrizaje) Auto.Punto = 0; Copiloto.Pista = p; Torre.EnFinal(m == Modo.Cancun); }
            else { Av.Pon(p.N0 + p.Un * 9000, p.E0 + p.Ue * 9000, p.Elev + 1100, p.Rumbo, 118, .1, .9); Av.Ctl.Tren = Av.Tren = 0; Auto.Nudos = 212; Auto.Altitud = 13000; Torre.EnElAire(); }
            Av.Paso(1 / 120.0); Est.Reinicia(); if (m == Modo.Aire) Auto.Prende();
        }

        public bool Piloto() { if (Auto.Puesto) { Auto.Quita(); return false; } if (Meta != null) return false; Auto.Lateral = ModoLateral.Ruta; Auto.Vertical = ModoVertical.Senda; return Auto.Prende(); }
        /// <summary>Un paso de flaps para abajo (1) o para arriba (-1).</summary>
        public bool Flaps(int d) { int i = 0; for (int k = 1; k < 4; k++) if (Av.Ctl.Flaps > Avion737.Flaps[k] - .05) i = k; return Copiloto.PideFlaps(i + d); }
        public bool Tren() => Copiloto.PideTren(Av.Ctl.Tren < .5);
        public void Gas(double g) { Av.Ctl.Gas = M.Cl(g, 0, 1); if (g > .3 && Av.O.Tierra) Av.Ctl.Park = false; }

        public void Paso(double dt)
        {
            if (Fin != null) return; t += dt; var o = Av.O; Av.Ctl.Freno = o.Tierra ? Freno : 0;
            if (Auto.Puesto) { if (Math.Abs(Px) > .25 || Math.Abs(Py) > .25) Auto.Quita(); else { var (pies, nudos, flaps, tren) = Auto.Perfil(); Auto.Altitud = pies; Auto.Nudos = nudos; if (Auto.Ils == null && Plan.Falta(Av.Pos[0], Av.Pos[1], Auto.Punto) / M.MN < 25) Auto.Ils = Plan.Llega; Auto.BuscaSenda(); if (!o.Tierra) { int i = Array.FindIndex(Avion737.Flaps, x => x >= flaps - .001); while (i > 0 && o.Ias / M.KT > Avion737.FlapsVel[i - 1] - 3) i--; if (Math.Abs(Av.Ctl.Flaps - Avion737.Flaps[i]) > .01) Copiloto.PideFlaps(i); if (tren && Av.Ctl.Tren < .5) Copiloto.PideTren(true); } Auto.Paso(dt); } }
            if (!Auto.Puesto) { double py = Py, hm = o.Agl - Avion737.Alto; if (Ayuda && !o.Tierra && hm < ALTO && Av.Ctl.Tren > .5 && Av.Ctl.Gas < .75 && Py > -.4) { double meta = Math.Max(cabA, .012) + SUBE * Math.Pow(1 - Math.Max(0, hm) / ALTO, POT); py = M.Cl((meta - Est.Cabeceo) * 14, -.6, 1) + Py * .3; } else cabA = o.Cabeceo; Est.Mano(dt, Px, py, Pie); if (Modo == Modo.Despegue && Auto.Punto < Plan.Ruta.Count && !o.Tierra) { var q = Plan.Ruta[Auto.Punto]; if (M.Hip(q.N - Av.Pos[0], q.E - Av.Pos[1]) < 2500) Auto.Punto++; } }
            Av.Paso(dt); Pantallas.Paso(dt); if (Modo != Modo.Aterrizaje && Modo != Modo.Cancun) { sit.LibreDePista = false; sit.DentroDePista = o.Tierra ? 30 : 0; Torre.Paso(dt, sit); } Copiloto.Paso(dt); if (Av.Toques.Count > 0 && toco == null && o.Tierra && Modo != Modo.Despegue) toco = Av.Toques[0]; if (Modo == Modo.Despegue && Av.Toques.Count > 0 && t > 60) toco = Av.Toques[Av.Toques.Count - 1];
            if (Av.Roto != null) { Choque = true; Puntos = 0; Notas.Add(Av.Roto + "."); Fin = "Se acabó el vuelo"; return; }
            quieto = o.Tierra && o.Gs < 1 && toco != null ? quieto + dt : 0; if (quieto > 1.2) Califica(); Guia = Dime();
        }

        string Dime()
        {
            var o = Av.O; double k = o.Ias / M.KT, h = Math.Max(0, (o.Agl - Avion737.Alto) / M.FT), m = Av.Masa;
            if (!Auto.Puesto && Meta == null && Auto.Ils == Plan.Llega && Auto.Punto >= Plan.Ruta.Count) Meta = Plan.Llega; if (Meta != null || toco != null)
            {
                if (o.Tierra) return toco == null ? "" : Av.Ctl.Gas > .1 ? "Gas hasta abajo." : o.Gs > 3 ? "Frena y mantén el centro." : "";
                var p = Meta ?? Plan.Llega; var (s, d) = p.En(Av.Pos[0], Av.Pos[1]); double v = Velocidades.Vref(m) + 5, alto = (o.Alt - p.Senda(s)) / M.FT; if (o.Perdida > .1 || o.Aviso > .5) return "¡Muy lento! Baja la nariz y mete gas."; if (s > p.Largo) return "Te pasaste. Gas a fondo, tren arriba y da la vuelta.";
                if (h < 22) return "Corta el gas."; if (h < 60) return "Jala poquito."; if (k < v - 9) return $"Vas lento. Mete gas hasta {v:F0} nudos."; if (k > v + 14) return $"Vas rápido. Quita gas hasta {v:F0} nudos."; double ancho = Math.Max(18, -s * .02); if (d > ancho) return "Estás a la derecha de la pista. Vira tantito a la izquierda."; if (d < -ancho) return "Estás a la izquierda de la pista. Vira tantito a la derecha.";
                if (alto > Math.Max(40, -s / M.FT * .009)) return "Vas alto. Baja un poco la nariz."; if (alto < -Math.Max(40, -s / M.FT * .009)) return "Vas bajo. Sube un poco la nariz."; return h < 200 ? "Bien. No la muevas de más." : "Vas bien. Pista al frente.";
            }
            if (Auto.Puesto) return Auto.Punto < Plan.Ruta.Count ? $"Piloto automático a {Plan.Ruta[Auto.Punto].Nom}. Mueve la palanca para volar tú." : "El piloto automático va a aterrizar en Cancún.";
            if (o.Tierra) { if (Torre.Esperando != null && k < 30) return "Contesta a la torre."; if (Av.Ctl.Gas < .8 && k < 80) return "Sube el gas a tope."; return k < Velocidades.VR(m) - 3 ? $"Mantén el centro. A {Velocidades.VR(m):F0} nudos jalas." : "Jala suave la palanca."; }
            if (o.Aviso > .5) return "¡Muy lento! Baja la nariz."; if (Av.Ctl.Tren > .5 && k < Avion737.TrenSube) return h > 40 ? "Sube el tren." : "Mantén la nariz ahí."; if (Av.Ctl.Flaps > .1) return k > Velocidades.Limpio(m) - 12 ? "Sube los flaps." : o.Cabeceo > .14 && h > 700 ? "Baja un poco la nariz para que acelere." : $"Deja que acelere a {Velocidades.Limpio(m) - 10:F0} nudos."; if (k > Avion737.Vmo - 8) return "Vas muy rápido. Quita gas o sube la nariz.";
            if (h > 800) { var q = Plan.Ruta[Math.Min(Auto.Punto, Plan.Ruta.Count - 1)]; double g = M.Dif(Math.Atan2(q.E - Av.Pos[1], q.N - Av.Pos[0]), o.Ruta) / M.D2R; return Math.Abs(g) > 8 ? $"{q.Nom} queda a tu {(g > 0 ? "derecha" : "izquierda")}. O prende el piloto automático." : $"Vas directo a {q.Nom}. Puedes prender el piloto automático."; } return "Sigue subiendo.";
        }

        void Califica()
        {
            var g = toco.Value; var a = Plan.Sale.En(g.N, g.E); var b = Plan.Llega.En(g.N, g.E); bool mex = Math.Abs(a.t) < 400 && a.s > -3000 && a.s < 7000; var pi = mex ? Plan.Sale : Plan.Llega; var (s, d) = mex ? a : b; double pu = 100; if (Math.Abs(d) > pi.Largo * .01 + 6 || s < 0 || s > pi.Largo) { if (Math.Abs(d) > 24 || s < 0 || s > pi.Largo) { pu -= 45; Notas.Add("Tocaste fuera de la pista."); } }
            double f = Math.Abs(g.Fpm); pu -= Math.Max(0, f - 180) * .11; Notas.Add($"Bajabas a {f:F0} pies por minuto. " + (f < 120 ? "Suavecito." : f < 260 ? "Buen toque." : f < 450 ? "Firme." : "Duro.")); if (s >= 0 && s <= pi.Largo) { pu -= Math.Min(20, Math.Abs(s - 450) / 60); Notas.Add($"Tocaste a {s:F0} metros del inicio; lo ideal es entre 300 y 600."); } pu -= Math.Min(25, Math.Abs(d) * 1.6); Notas.Add($"A {Math.Abs(d):F0} metros del centro."); if (Av.Toques.Count > 1) { pu -= 8 * (Av.Toques.Count - 1); Notas.Add("Rebotaste."); }
            Puntos = (int)Math.Max(0, Math.Round(pu)); Fin = Puntos >= 85 ? "¡Qué aterrizaje!" : Puntos >= 60 ? "Bien aterrizado" : "Aterrizaste";
        }
    }
}
