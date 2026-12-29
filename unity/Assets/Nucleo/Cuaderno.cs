using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Landorisco
{
    /// <summary>Un vuelo apuntado en la bitácora.</summary>
    public class Apunte { public long Dia; public string Id; public double Min; public int Fpm = -1, Puntos = -1; public bool Choque; }
    public class Paso { public string Id, T, D, Gana; public string[] V; public int Min; }

    /// <summary>Lo que se guarda entre un día y otro: bitácora, mejores calificaciones y carrera de piloto. Se escribe como texto; el juego decide dónde.</summary>
    public class Cuaderno
    {
        public static readonly Paso[] Pasos =
        {
            new Paso { Id = "pri", T = "Primer vuelo", V = new[] { "pri" }, Min = 60, D = "Vuela con el instructor y aterriza.", Gana = "Ya volaste tu primer avión." },
            new Paso { Id = "solo", T = "Primer circuito", V = new[] { "cir" }, Min = 70, D = "Un circuito completo sin que el instructor meta mano.", Gana = "Volaste el circuito tú solo. Eso no se olvida." },
            new Paso { Id = "examen", T = "Examen", V = new[] { "per", "cru", "aal", "uno" }, Min = 70, D = "Pérdida, viento cruzado, al aire y un motor menos. Las cuatro con 70 o más.", Gana = "Aprobaste. Ya eres primer oficial de Landorisco." },
            new Paso { Id = "ruta", T = "Primera ruta", V = new[] { "des", "air" }, Min = 65, D = "Lleva el avión de México a Cancún, hasta detenerte en la pista.", Gana = "Saliste de un aeropuerto y llegaste a otro." },
            new Paso { Id = "capitan", T = "Capitán", V = new[] { "fue", "pla", "cor" }, Min = 70, D = "Fuego, planeo y el corazón para Cancún. Con 70 o más.", Gana = "Cuatro barras en el hombro. Eres capitán." },
        };
        public static readonly string[] Rangos = { "Alumno", "Alumno con primer vuelo", "Alumno con circuito", "Primer oficial", "Primer oficial de ruta", "Capitán" };
        public readonly Dictionary<string, int> Mejor = new Dictionary<string, int>(); public readonly HashSet<string> Hechos = new HashSet<string>(); public readonly List<Apunte> Libro = new List<Apunte>(); public double Minutos; public int Vuelos, Aterrizajes, Suave = -1;

        public int Va => Array.FindIndex(Pasos, p => !Hechos.Contains(p.Id)); public Paso Sigue => Va < 0 ? null : Pasos[Va]; public string Rango => Rangos[Va < 0 ? Pasos.Length : Va]; public int De(string id) => Mejor.TryGetValue(id, out var n) ? n : 0;
        /// <summary>El vuelo que toca para avanzar en la carrera.</summary>
        public string Toca { get { var p = Sigue; if (p == null) return null; foreach (var v in p.V) if (De(v) < p.Min) return v; return p.V[0]; } }

        /// <summary>Apunta el vuelo. Devuelve el paso de carrera que se acaba de ganar, si hubo.</summary>
        public Paso Apunta(string id, double seg, int puntos, bool choque, int fpm, int ayudas, long dia)
        {
            Vuelos++; Minutos += seg / 60; if (fpm >= 0 && !choque) { Aterrizajes++; if (Suave < 0 || fpm < Suave) Suave = fpm; } Libro.Insert(0, new Apunte { Dia = dia, Id = id, Min = seg / 60, Fpm = fpm, Puntos = choque ? -1 : puntos, Choque = choque }); if (Libro.Count > 120) Libro.RemoveAt(120); if (choque) return null;
            if (id == "cir" && ayudas > 0) puntos = Math.Min(puntos, 69); if (puntos > De(id)) Mejor[id] = puntos; var p = Sigue; if (p == null) return null; bool ya = p.Id == "ruta" ? Array.Exists(p.V, v => De(v) >= p.Min) : Array.TrueForAll(p.V, v => De(v) >= p.Min); if (!ya) return null; Hechos.Add(p.Id); return p;
        }

        static readonly CultureInfo C = CultureInfo.InvariantCulture;
        public string Escribe()
        {
            var s = new StringBuilder("v1\n"); s.Append(string.Format(C, "t {0:F2} {1} {2} {3}\n", Minutos, Vuelos, Aterrizajes, Suave)); foreach (var q in Mejor) s.Append($"m {q.Key} {q.Value}\n"); foreach (var h in Hechos) s.Append($"h {h}\n"); foreach (var a in Libro) s.Append(string.Format(C, "l {0} {1} {2:F2} {3} {4} {5}\n", a.Dia, a.Id, a.Min, a.Fpm, a.Puntos, a.Choque ? 1 : 0)); return s.ToString();
        }
        /// <summary>Lee lo guardado; un renglón dañado se salta y lo demás se conserva.</summary>
        public static Cuaderno Lee(string x)
        {
            var c = new Cuaderno(); if (string.IsNullOrEmpty(x)) return c; foreach (var l in x.Split('\n')) try { var p = l.Split(' '); switch (p[0]) { case "t": c.Minutos = double.Parse(p[1], C); c.Vuelos = int.Parse(p[2], C); c.Aterrizajes = int.Parse(p[3], C); c.Suave = int.Parse(p[4], C); break; case "m": c.Mejor[p[1]] = int.Parse(p[2], C); break; case "h": c.Hechos.Add(p[1]); break; case "l": c.Libro.Add(new Apunte { Dia = long.Parse(p[1], C), Id = p[2], Min = double.Parse(p[3], C), Fpm = int.Parse(p[4], C), Puntos = int.Parse(p[5], C), Choque = p[6] == "1" }); break; } } catch (Exception e) when (e is FormatException || e is IndexOutOfRangeException || e is OverflowException) { } return c;
        }
    }

    /// <summary>Otros aviones de Landorisco: llegan uno tras otro a la pista paralela del AICM y salen de la nuestra hacia el oriente. Solo se ven; no estorban.</summary>
    public class Trafico
    {
        public class Otro { public double N, E, H, Rumbo, Cab; public bool Visible; } public readonly Otro[] L = { new Otro(), new Otro(), new Otro() }; readonly Pista p; double t; const double CADA = 125, V = 74;
        public Trafico(Plan q, double desde = 60) { p = new Pista("05L", q.Mapa, 19.427601, -99.0905, 19.4457, -99.058197, 7297); t = desde; }
        public void Paso(double dt)
        {
            t += dt; for (int i = 0; i < 3; i++)
            {
                double u = (t + i * CADA) % (CADA * 3) - 230, s, h, c; var o = L[i]; // u = 0 al tocar
                if (u < 0) { s = 350 + u * V; h = Math.Max(0, -u * V * .0524); c = h < 12 ? .07 : .045; h = h < 12 ? h * h / 24 + 0 : h - 6; } else { double q = Math.Min(u, 34); s = 350 + V * q - .95 * q * q; h = 0; c = Math.Max(0, .07 - u * .02); }
                (o.N, o.E) = p.De(s, 0); o.H = p.Elev + Avion737.Alto + h; o.Rumbo = p.Rumbo; o.Cab = c; o.Visible = u < 60;
            }
        }
    }

    /// <summary>Los últimos segundos del vuelo, para verlos desde afuera.</summary>
    public class Cinta
    {
        public struct Cuadro { public double N, E, H, Gas; public float Qw, Qx, Qy, Qz; public bool Tren; } readonly List<Cuadro> L = new List<Cuadro>(); public const double PASO = .1, LARGO = 50; double t; public int Cuantos => L.Count; public double Dura => Math.Max(0, (L.Count - 1) * PASO);
        public void Limpia() { L.Clear(); t = 0; }
        public void Graba(Avion737 a, double dt) { if ((t += dt) < PASO) return; t -= PASO; if (L.Count >= LARGO / PASO) L.RemoveAt(0); L.Add(new Cuadro { N = a.Pos[0], E = a.Pos[1], H = -a.Pos[2], Gas = a.Motores[0].N1, Qw = (float)a.Q[0], Qx = (float)a.Q[1], Qy = (float)a.Q[2], Qz = (float)a.Q[3], Tren = a.Tren > .05 }); }
        public Cuadro En(double seg)
        {
            double x = M.Cl(seg / PASO, 0, Math.Max(0, L.Count - 1.001)); int i = (int)x; double f = x - i; var a = L[i]; var b = L[Math.Min(i + 1, L.Count - 1)]; if (M.Hip(b.N - a.N, b.E - a.E) > 60) return a; double s = a.Qw * b.Qw + a.Qx * b.Qx + a.Qy * b.Qy + a.Qz * b.Qz < 0 ? -1 : 1; float Z(float p, float q) => (float)(p * (1 - f) + s * q * f); var c = new Cuadro { N = a.N + (b.N - a.N) * f, E = a.E + (b.E - a.E) * f, H = a.H + (b.H - a.H) * f, Gas = a.Gas, Tren = a.Tren, Qw = Z(a.Qw, b.Qw), Qx = Z(a.Qx, b.Qx), Qy = Z(a.Qy, b.Qy), Qz = Z(a.Qz, b.Qz) }; return c;
        }
    }
}
