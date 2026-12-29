using System; using System.IO; using System.Globalization; using System.Collections.Generic; using Landorisco;
static partial class Programa
{
    static int mal;
    public static void Di(string que, bool ok, string x = "") { if (!ok) mal++; Console.WriteLine((ok ? "ok   " : "MAL  ") + que + (x == "" ? "" : "  " + x)); }
    static int Main(string[] a) { var pd = Environment.GetEnvironmentVariable("PANT"); if (pd != null) { Pinta.Todo(pd); return 0; } if (a.Length == 1 && a[0] == "afina") { foreach (double h in new[] { 10.0, 13, 16, 20 }) foreach (double u in new[] { .04, .055, .07, .085 }) foreach (double q in new[] { .6, 1.0 }) { Partida.ALTO = h; Partida.SUBE = u; Partida.POT = q; Console.WriteLine($"{h} {u} {q}: {Partidas.Final(0)} | {Partidas.Final(.5)}"); } return 0; } if (a.Length == 2 && a[0] == "frases") { Frases(a[1]); return 0; } if (a.Length == 3 && a[0] == "ve") { Uno.Ve(a[1], int.Parse(a[2])); return 0; } if (a.Length == 1 && a[0] == "retos") { PruebaRetos.Todo((q, b, x) => Di(q, b, x)); return mal; } if (a.Length == 0) { Partidas.Todo((q, b, x) => Di(q, b, x)); return mal; } Iguales(a[0]); Mas(); Partidas.Todo((q, b, x) => Di(q, b, x)); Console.WriteLine(mal == 0 ? "todo bien" : mal + " fallas"); return mal == 0 ? 0 : 1; }
    static partial void Mas();
    static void Iguales(string ruta)
    {
        var L = new Dictionary<string, List<double[]>>(); foreach (var l in File.ReadLines(ruta)) { var p = l.Split(' '); if (!L.TryGetValue(p[0], out var q)) L[p[0]] = q = new List<double[]>(); q.Add(Array.ConvertAll(p[1..], s => double.Parse(s, CultureInfo.InvariantCulture))); }
        Corre(L, "sale", av => av.Ctl.Park = false, (c, t) => { c.Gas = 1; c.Flaps = .45; c.Comp = .06; c.Cabeceo = t > 32 && t < 45 ? .35 : 0; c.Timon = 0; c.Tren = t > 50 ? 0 : 1; }, new V3(3, -2, 0), a => a.Pon(0, 0));
        Corre(L, "aire", null, (c, t) => { c.Alabeo = t > 5 && t < 8 ? .4 : t > 20 && t < 23 ? -.4 : 0; c.Gas = t > 30 ? .1 : .5; c.Cabeceo = t > 40 ? .2 : 0; c.Timon = t > 50 ? .1 : 0; c.Aerofrenos = t > 35 ? .5 : 0; }, new V3(0, 8, 0), a => a.Pon(0, 0, 5000, 1, 180, .03, .5));
        Corre(L, "cae", null, (c, t) => { c.Cabeceo = .7; c.Flaps = 1; }, default, a => a.Pon(0, 0, 6000, 0, 130, .10, 0));
        Corre(L, "frena", null, (c, t) => { c.Park = false; c.Freno = t > 3 ? .7 : 0; c.Gas = 0; c.Flaps = 1; c.Timon = t > 5 && t < 7 ? .2 : 0; }, default, a => a.Pon(0, 0, null, 0, 70));
    }
    static void Corre(Dictionary<string, List<double[]>> L, string nom, Action<Avion737> ya, Action<Mandos, double> m, V3 vi, Action<Avion737> pon)
    {
        var av = new Avion737(new Entorno { Suelo = (n, e) => 2230, Aire = h => Atmosfera.En(h, 2230, 20), Viento = (p, d) => vi }); pon(av); ya?.Invoke(av); double peor = 0; string donde = "";
        for (int i = 0; i < 7200; i++) { m(av.Ctl, i / 120.0); av.Paso(1 / 120.0); if (i % 120 == 119) { var r = L[nom][i / 120]; double[] x = { (i + 1) / 120, av.Pos[0], av.Pos[1], av.Pos[2], av.V[0], av.V[1], av.V[2], av.Q[0], av.Q[1], av.Q[2], av.Q[3], av.O.Ias, av.Motores[0].N1, av.Flap, av.Aerofrenos }; for (int j = 1; j < x.Length; j++) { double d = Math.Abs(x[j] - r[j]); if (d > peor) { peor = d; donde = $"segundo {i / 120 + 1}, dato {j}"; } } } }
        Di("vuela igual que el de la web: " + nom, peor < 1e-3, $"diferencia máxima {peor:E1} {donde}");
    }
}
