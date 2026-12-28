using System; using Landorisco;
static partial class Programa
{
    static partial void Mas() { Rutas(); Despega(); VuelaCompleto(); SinPermiso(); bool ver = Environment.GetEnvironmentVariable("VR") != null; VueloHablado(1, 1, ver); VueloHablado(2, 1, false); VueloHablado(3, .6, false); }
    static void Rutas()
    {
        var p = Plan.MexicoCancun(); Di("pista 05R del AICM: largo y rumbo", Math.Abs(p.Sale.Largo - 3985) < 120 && Math.Abs(p.Sale.Rumbo / M.D2R - 59) < 2, $"{p.Sale.Largo:F0} m, {p.Sale.Rumbo / M.D2R:F0}°"); double d = p.Falta(0, 0, 0) / M.MN; Di("México a Cancún", d > 690 && d < 800, $"{d:F0} millas");
        Di("radio: números", Voz.Pista("05R") == "cero cinco derecha" && Voz.Frecuencia("120.50") == "uno dos cero punto cinco" && Voz.Pies(13000) == "uno tres mil pies" && Voz.Pies(3500) == "tres mil quinientos pies" && Voz.Pies(35000) == "nivel tres cinco cero", Voz.Pies(13000) + " / " + Voz.Pies(3500) + " / " + Voz.Pies(35000));
    }
    static void Despega()
    {
        var p = Plan.MexicoCancun(); var av = new Avion737(new Entorno { Suelo = (n, e) => p.Sale.Elev, Aire = h => Atmosfera.En(h, p.Sale.Elev, 18) }); av.Pon(p.Sale.N0 + p.Sale.Un * 60, p.Sale.E0 + p.Sale.Ue * 60, null, p.Sale.Rumbo); var es = new Estable(av); double vr = Velocidades.VR(av.Masa); av.Ctl.Park = false; av.Ctl.Flaps = .45; av.Ctl.Gas = .97; double corre = 0;
        for (int i = 0; i < 120 * 80 && av.O.Agl < 300; i++) { double t = p.Sale.En(av.Pos[0], av.Pos[1]).t; es.Mano(1 / 120.0, 0, av.O.Ias / M.KT > vr ? av.O.Cabeceo < 12 * M.D2R ? .8 : 0 : 0, av.O.Tierra ? M.Cl(M.Dif(p.Sale.Rumbo - t * .002, av.O.Rumbo) * 3, -1, 1) : 0); av.Paso(1 / 120.0); if (corre == 0 && !av.O.Tierra) corre = p.Sale.En(av.Pos[0], av.Pos[1]).s; }
        Di("despega a mano del AICM", av.Roto == null && corre > 1200 && corre < 3200 && av.O.Agl >= 300, $"se despega a {corre:F0} m, a {vr} nudos {av.Roto}");
    }
    static void VuelaCompleto()
    {
        foreach (var (vn, ve) in new[] { (0.0, 0.0), (4.0, -6.0) })
        {
            var p = Plan.MexicoCancun(); double el(double n, double e) => e < 60000 ? p.Sale.Elev : p.Llega.Elev; var av = new Avion737(new Entorno { Suelo = el, Aire = h => Atmosfera.En(h, 0, 25), Viento = (q, d) => new V3(vn, ve, 0) }); av.Pon(p.Sale.N0 + p.Sale.Un * 5000, p.Sale.E0 + p.Sale.Ue * 5000, p.Sale.Elev + 400, p.Sale.Rumbo, 105, .1, .9); av.Ctl.Tren = av.Tren = 0; av.Ctl.Flaps = av.Flap = .45;
            av.Paso(1 / 120.0); var es = new Estable(av); var au = new Automatico(av, es) { Plan = p, Lateral = ModoLateral.Ruta, Altitud = 13000, Nudos = 180 }; bool ya = au.Prende(); double t = 0, minAgl = 1e9, maxPies = 0, dt = 1 / 120.0; double pasa = -99;
            for (; t < 3 * 3600 && av.Roto == null; t += dt)
            {
                var o = av.O; double k = o.Ias / M.KT, pies = o.Alt / M.FT, falta = p.Falta(av.Pos[0], av.Pos[1], au.Punto) / M.MN;
                var (al, nu, fl, tr) = au.Perfil(); au.Altitud = al; au.Nudos = nu; if (falta < 25) au.Ils = p.Llega; au.BuscaSenda();
                if (!o.Tierra) { int i = Array.FindIndex(Avion737.Flaps, x => x >= fl - .001); while (i > 0 && k > Avion737.FlapsVel[i - 1] - 3) i--; av.Ctl.Flaps = Avion737.Flaps[i]; av.Ctl.Tren = tr && k < 265 ? 1 : av.Ctl.Tren; pasa = Math.Max(pasa, av.Flap > .72 ? k - 175 : av.Flap > .47 ? k - 200 : av.Flap > .02 ? k - 250 : k - 340); }
                au.Paso(dt); av.Paso(dt); maxPies = Math.Max(maxPies, pies); if (au.Punto > 0 && au.Punto < 5) minAgl = Math.Min(minAgl, o.Agl); if (o.Tierra && o.Gs < 1) break; if (Environment.GetEnvironmentVariable("VE") != null && (int)(t / 60) != (int)((t + dt) / 60)) Console.WriteLine($"   {t / 60:F0} min  p{au.Punto} {pies:F0} ft {k:F0} kt vs {o.Vs / M.FT * 60:F0} gas {av.Ctl.Gas:F2} faltan {falta:F0} {au.Vertical} {au.Lateral} N1 {av.Motores[0].N1:F0} cab {o.Cabeceo / M.D2R:F1}");
            }
            var g = av.Golpe; var (s, x) = p.Llega.En(av.Pos[0], av.Pos[1]); Di($"vuela solo México a Cancún y para en la pista (viento {vn},{ve})", ya && av.Roto == null && g != null && Math.Abs(x) < 12 && s > 600 && s < 3300 && g.Value.Fpm < 400 && maxPies > 34500 && pasa < 8, $"{t / 60:F0} min, toca a {g?.Fpm:F0} pies/min, para a {s:F0} m del umbral y {x:F1} m del eje, techo {maxPies:F0} {av.Roto} pasado de flaps {pasa:F0}");
        }
    }
}
