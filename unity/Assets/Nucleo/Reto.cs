using System;
using System.Collections.Generic;

namespace Landorisco
{
    public class Aro { public double N, E, H, Rumbo, R; public bool Ok, Pasado; internal double s0 = double.NaN; public string Dice; }

    /// <summary>Un renglón de la lista de emergencia: se palomea solo, se toca o se escoge entre dos.</summary>
    public class Tarea { public string T; public Func<bool> Listo; public Action Hace; public string[] Op; public Func<int, bool> Elige; public bool Hecha; }

    public class ListaEmergencia
    {
        public string Titulo; public readonly List<Tarea> L = new List<Tarea>(); public int Mal; public double T; public int Va => L.FindIndex(q => !q.Hecha); public bool Completa => Va < 0;
        public void Paso(double dt) { int i = Va; if (i < 0) return; T += dt; var q = L[i]; if (q.Listo != null && q.Listo()) q.Hecha = true; }
        /// <summary>Tocar un renglón, u opción de ese renglón. Fuera de orden cuenta en contra.</summary>
        public void Toca(int i, int op = -1) { int v = Va; if (v < 0 || i < 0 || i >= L.Count || L[i].Hecha) return; if (i != v) { Mal++; return; } var q = L[i]; if (q.Op != null) { if (op < 0) return; if (q.Elige(op)) q.Hecha = true; else Mal++; } else if (q.Hace != null) { q.Hace(); q.Hecha = true; } }
    }

    /// <summary>El instructor va a un lado: habla, y si se pone feo toma los mandos. Las reglas son las de vuela/js/instructor.js con números de 737.</summary>
    public class Instructor
    {
        readonly Partida j; public bool Lleva; public int Veces, Fuera; public string Ultima = ""; double t, gracia = 4; public Instructor(Partida p) { j = p; }
        string Peligro()
        {
            var o = j.Av.O; double al = Math.Abs(o.Alabeo) / M.D2R, h = o.Agl - Avion737.Alto; if (o.Tierra || gracia > 0 || j.Av.TAire < 3) return null; double s = 0, d = 0; if (j.Meta != null) (s, d) = j.Meta.En(j.Av.Pos[0], j.Av.Pos[1]); bool pista = j.Meta != null && s > -1500 && s < j.Meta.Largo && Math.Abs(d) < 160;
            if (al > (h < 300 ? 36 : 48)) return "Demasiado alabeo. En este avión treinta grados es el tope."; if (h > 14 && (o.Perdida > .3 || o.Aviso > .9)) return "Íbamos muy lentos y ya no quería volar. Bajé la nariz y metí gas.";
            if (o.Vs < -2 && h > 8 && h / -o.Vs < (pista ? 0 : 6)) return "Bajábamos muy rápido y el suelo ya estaba cerca."; if (pista && h < 45 && o.Vs < -7.5) return "En final bajábamos muy rápido. El gas se mete antes, no al último."; if (pista && h < 12 && s > -60 && Math.Abs(d) > 40) return "Íbamos a tocar fuera de la pista. Si no estás alineado, te vas al aire."; return null;
        }
        /// <summary>Verdadero mientras él lleva los mandos.</summary>
        public bool Paso(double dt)
        {
            gracia -= dt; var o = j.Av.O;
            if (!Lleva) { var m = Peligro(); if (m == null) return false; Lleva = true; t = 0; Veces++; Ultima = m; j.Di("INSTRUCTOR", "La tengo yo. " + m); }
            t += dt; j.Av.Ctl.Gas = 1; j.Est.Sigue(dt, o.Aviso > .3 ? Math.Min(o.Cabeceo - .03, .05) : M.Cl(o.Cabeceo + .05, 0, .13), 0);
            if (t > 4 && Math.Abs(o.Alabeo) < .1 && o.Vs > 2 && o.Ias > 145 * M.KT && o.Agl > 120 || t > 40) { Lleva = false; gracia = 5; if (j.Meta != null && Fuera++ < 2) { j.EnFinal(j.Meta, 4); j.Di("INSTRUCTOR", "Nos fuimos al aire. Te la pongo otra vez en final."); } else { j.Est.Reinicia(); j.Av.Ctl.Gas = .7; j.Di("INSTRUCTOR", "Es tuyo."); } } return true;
        }
    }

    /// <summary>Un vuelo con algo que hacer: lección, emergencia o misión. Partida lleva el avión; aquí va qué pasa, qué se dice y cómo se califica.</summary>
    public abstract class Reto
    {
        public string Id; protected Partida J; protected Avion737 Av => J.Av; protected Lectura O => J.Av.O; protected double K => J.Av.O.Ias / M.KT; protected double H => Math.Max(0, (J.Av.O.Agl - Avion737.Alto) / M.FT); protected double G => J.Av.Ctl.Gas; protected Pista P => J.Plan.Sale; protected double T => J.T;
        public readonly List<Aro> Aros = new List<Aro>(); public ListaEmergencia Lista; public string Boton; /// <summary>Motor con lumbre (0 izquierdo, 1 derecho); -1, ninguno.</summary>
        public int Fuego = -1; public virtual bool ConInstructor => false; public virtual bool Pedales => false; public virtual bool Cancun => false; public virtual bool Visor => false; public virtual (double n, double e, double h, string que)? Lugar => null;
        internal void Entra(Partida j) { J = j; Pon(); } protected abstract void Pon(); public virtual void Cada(double dt) { } /// <summary>Qué hacer ahora; null deja la guía de siempre.</summary>
        public virtual string Guia() => null; public virtual double Extra(double pu) => pu; public virtual void Toca() { } public virtual bool Toma(double x, double y, bool seVe) => false;
        protected Aro Sig { get { foreach (var a in Aros) if (!a.Pasado) return a; return null; } } protected int Hechos { get { int n = 0; foreach (var a in Aros) if (a.Ok) n++; return n; } }
        protected Aro Aro(double n, double e, double h, double rumbo, double r, string dice = null) { var a = new Aro { N = n, E = e, H = h, Rumbo = rumbo, R = r, Dice = dice }; Aros.Add(a); return a; }
        protected Aro EnPista(Pista p, double s, double t, double pies, double giro, double r, string dice = null) { var (n, e) = p.De(s, t); return Aro(n, e, p.Elev + pies * M.FT, p.Rumbo + giro * M.D2R, r, dice); }
        protected void ArosFinal(Pista p, params double[] millas) { foreach (double d in millas) { double s = -d * M.MN; var (n, e) = p.De(s, 0); Aro(n, e, p.Senda(s), p.Rumbo, 55 + d * 14); } }
        internal void PasaAros() { var a = Sig; if (a == null) return; double x = Av.Pos[0] - a.N, y = Av.Pos[1] - a.E, s = x * Math.Cos(a.Rumbo) + y * Math.Sin(a.Rumbo), l = -x * Math.Sin(a.Rumbo) + y * Math.Cos(a.Rumbo), d = M.Hip(l, O.Alt - a.H); if (s >= 0 && a.s0 < 0 && d < 3000) { a.Pasado = true; a.Ok = d < a.R * 1.15; if (a.Ok) J.Campana++; } a.s0 = s; }
        /// <summary>Puntos que se pierden: nada hasta a, todos en b.</summary>
        protected static double Pun(double v, double a, double b, double m) => m * M.Cl((v - a) / (b - a), 0, 1); protected static string Nf(double x) => Math.Round(x).ToString("#,0", System.Globalization.CultureInfo.InvariantCulture); protected static string Reloj(double s) => $"{(int)Math.Max(0, s) / 60}:{(int)Math.Max(0, s) % 60:00}";
        protected void Ins(string s) => J.Di("INSTRUCTOR", s); protected void Cop(string s) => J.Di("COPILOTO", s); protected void Nota(string s) => J.Notas.Add(s);
        protected string Hacia(double n, double e, out double dist, out double giro) { double a = n - Av.Pos[0], b = e - Av.Pos[1]; dist = M.Hip(a, b); giro = M.Dif(Math.Atan2(b, a), O.Ruta) / M.D2R; double g = Math.Abs(giro); return (dist > 1800 ? $"a {dist / M.MN:F1} millas" : $"a {Nf(dist / 10) + "0"} metros") + (g < 12 ? ", al frente" : g > 140 ? ", atrás de ti" : giro > 0 ? ", a tu derecha" : ", a tu izquierda"); }
        protected string AlAro(Aro q)
        {
            if (q == null) return ""; Hacia(q.N, q.E, out double d, out double g); double dh = (q.H - O.Alt) / M.FT, m = Math.Max(90, d / M.FT * .02); if (Math.Abs(g) > 9) return g > 0 ? "Vira a la derecha, al aro." : "Vira a la izquierda, al aro."; if (dh > m) return $"Sube {Math.Round(dh / 50) * 50:F0} pies para llegar al aro."; if (dh < -m) return $"Baja {Math.Round(-dh / 50) * 50:F0} pies para llegar al aro."; return "Bien. Derecho al aro.";
        }
        protected string Despega() { if (!O.Tierra) return null; if (G < .8 && K < 80) return "Sube el gas a tope."; return K < Velocidades.VR(Av.Masa) - 3 ? $"Mantén el centro. A {Velocidades.VR(Av.Masa):F0} nudos jalas." : "Jala suave la palanca."; }
        protected string Vuela1() => O.Aviso > .5 ? "¡Muy lento! Baja la nariz." : null;
    }
}
