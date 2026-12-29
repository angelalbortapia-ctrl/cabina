using System; using System.IO; using Landorisco;
/// <summary>Una persona de mentiras juega cada modo con la palanca, haciendo lo que dice la guía.</summary>
static class Partidas
{
    static void Corre0(Partida j, double seg, Action<Partida> mano) { for (int i = 0; i < seg * 120 && j.Fin == null; i++) { if (i % 6 == 0) { mano(j); j.Copiloto.Voces.Clear(); } j.Paso(1 / 120.0); } }
    static Partida Vuela(double torpe, Modo mo = Modo.Aterrizaje)
    {
        var b = new Partida(mo, File.ReadAllBytes("../Assets/Arte/Mundo/alturas.bytes")); var rn = new Random(4); double ru = 0; Corre0(b, 420, j => { var o = j.Av.O; var p = j.Meta; var (s, t) = p.En(j.Av.Pos[0], j.Av.Pos[1]); double k = o.Ias / M.KT, h = o.Agl - 3.2; ru += (rn.NextDouble() - .5) * torpe - ru * .1; if (o.Tierra) { j.Gas(0); j.Freno = 1; j.Px = M.Cl(-t * .05 - M.Dif(o.Rumbo, p.Rumbo) * 6, -1, 1); j.Py = 0; return; }
                j.Gas(h < 7 ? 0 : M.Cl(j.Av.Ctl.Gas + (145 - k) * .0016 - (k - 145 > 0 ? .002 : 0), .1, 1)); double al = M.Cl(-t * .0022 - M.Dif(o.Ruta, p.Rumbo) * 1.6, -.35, .35); j.Px = M.Cl((al - o.Alabeo) * 3 + ru, -1, 1); double vs = h < 16 ? -.8 - h * .18 : M.Cl((p.Senda(s) - o.Alt) * .10 - o.Gs * .0524, -7, 2); j.Py = h < 14 ? ru * .5 : M.Cl((vs - o.Vs) * .22 + ru, -1, 1); });
        return b;
    }
    public static string Final(double t) { var b = Vuela(t); return b.Fin == null ? "?" : $"{b.Puntos} {b.Av.Toques.Count} {(b.Av.Toques.Count > 0 ? b.Av.Toques[0].Fpm : 0):F0}fpm {(b.Av.Toques.Count > 0 ? b.Plan.Sale.En(b.Av.Toques[0].N, b.Av.Toques[0].E).s : 0):F0}m"; }
    public static void Todo(Action<string, bool, string> di)
    {
        var re = File.ReadAllBytes("../Assets/Arte/Mundo/alturas.bytes"); var ca = File.ReadAllBytes("../Assets/Arte/Mundo/alturas2.bytes"); string g0 = ""; bool VR = Environment.GetEnvironmentVariable("VR") != null;
        void Corre(Partida j, double seg, Action<Partida> mano) { for (int i = 0; i < seg * 120 && j.Fin == null; i++) { if (i % 6 == 0) { mano(j); var m = j.Torre.Siguiente(); m?.Contesta?.Invoke(0); if (VR && m != null) Console.WriteLine($"  {i / 120} {m.De}: {m.Texto}"); while (j.Copiloto.Voces.Count > 0) { var v = j.Copiloto.Voces.Dequeue(); if (VR) Console.WriteLine($"  {i / 120} copiloto: {v}"); } if (VR && j.Guia != g0) Console.WriteLine($"  {i / 120} > {g0 = j.Guia}   ({j.Av.O.Ias / M.KT:F0} kt, {(j.Av.O.Agl - 3.2) / M.FT:F0} pies)"); } j.Paso(1 / 120.0); } }
        var a = new Partida(Modo.Despegue, re); double gas = 0; Corre(a, 170, j => { var o = j.Av.O; if (j.Torre.DespegueOk) gas = Math.Min(1, gas + .02); j.Gas(gas); var (s, t) = j.Plan.Sale.En(j.Av.Pos[0], j.Av.Pos[1]); j.Px = o.Tierra ? M.Cl(-t * .05 - M.Dif(o.Rumbo, j.Plan.Sale.Rumbo) * 6, -1, 1) : 0; j.Py = j.Guia.StartsWith("Jala") || !o.Tierra && o.Cabeceo < .2 && o.Agl < 200 ? .5 : j.Guia.StartsWith("Baja un poco") ? -.4 : 0; if (j.Guia == "Sube el tren.") j.Tren(); if (j.Guia == "Sube los flaps.") j.Flaps(-1); });
        di("se puede despegar siguiendo la guía", a.Fin == null && !a.Av.O.Tierra && a.Av.O.Agl > 600 && a.Av.Tren < .1 && a.Av.Flap < .1, $"{a.Av.O.Agl / M.FT:F0} pies, {a.Av.O.Ias / M.KT:F0} nudos, {a.Fin}"); di("y prender el piloto", a.Piloto(), ""); a.Px = a.Py = 0; Corre(a, 120, j => { }); di("el piloto sigue la ruta", a.Fin == null && a.Auto.Puesto, $"{a.Av.O.Alt / M.FT:F0} pies, va a {a.Guia}");
        foreach (double torpe in new[] { 0, .5 }) { var b = Vuela(torpe);
            di("se puede aterrizar en el AICM" + (torpe > 0 ? " con mano nerviosa" : ""), b.Fin != null && !b.Choque && b.Puntos > 30, $"{b.Fin} {b.Puntos} puntos. {string.Join(" ", b.Notas)}"); }
        { var d = new Partida(Modo.Aire, re, 1, ca); double min = 1e9; for (int i = 0; i < 2.6 * 3600 * 120 && d.Fin == null; i++) { d.Paso(1 / 120.0); if (i % 60 == 0) { d.Torre.Siguiente()?.Contesta?.Invoke(0); d.Copiloto.Voces.Clear(); if (d.Auto.Punto < 6) min = Math.Min(min, d.Av.O.Agl); } } di("el piloto te lleva a Cancún y aterriza", d.Fin != null && !d.Choque && min > 700, $"{d.Fin} {d.Puntos}. {string.Join(" ", d.Notas)} lo más bajo {min:F0} m, {d.Torre.Fase}, {d.Guia}"); }
        { var b = Vuela(0, Modo.Cancun); di("se puede aterrizar en Cancún", b.Fin != null && !b.Choque && b.Puntos > 60, $"{b.Fin} {b.Puntos}. {string.Join(" ", b.Notas)}"); }
        var c = new Partida(Modo.Aire, re); Corre(c, 200, j => { }); di("en el aire arranca con piloto", c.Fin == null && c.Auto.Puesto, $"{c.Av.O.Alt / M.FT:F0} pies"); c.Auto.Quita(); Corre(c, 240, j => { j.Py = -1; j.Gas(1); }); di("si te estrellas, se acaba", c.Choque, c.Fin + " " + string.Join(" ", c.Notas));
    }
}
