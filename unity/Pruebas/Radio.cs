using System; using System.Collections.Generic; using System.Linq; using Landorisco;
static partial class Programa
{
    /// <summary>Un vuelo entero con torre y copiloto, contestando bien (o mal) y con el automático volando.</summary>
    static void VueloHablado(int semilla, double tino, bool ver)
    {
        var p = Plan.MexicoCancun(); double el(double n, double e) => e < 60000 ? p.Sale.Elev : p.Llega.Elev; var av = new Avion737(new Entorno { Suelo = el, Aire = h => Atmosfera.En(h, 0, 25) }); var pi = p.Sale;
        av.Pon(pi.N0 - pi.Ue * 200, pi.E0 + pi.Un * 200, null, pi.Rumbo + 1.57); var es = new Estable(av); var au = new Automatico(av, es) { Plan = p, Lateral = ModoLateral.Ruta }; var to = new Torre(p, av, semilla); var co = new Copiloto(av, to); var s = new Situacion(); var az = new Random(semilla * 7); double dt = 1 / 60.0, t = 0, oye = 0, tf = 0; int lin = 0; Fase fa = to.Fase; var voces = new List<string>(); co.Puertas = co.CintasPuestas = co.Transpondedor = co.Compensado = co.Luces = true;
        for (; t < 3 * 3600 && av.Roto == null && to.Fase != Fase.EnPuertaLlegada; t += dt)
        {
            if (to.Fase != fa) { fa = to.Fase; tf = 0; } tf += dt; var o = av.O;
            if ((oye -= dt) < 0) { var m = to.Siguiente(); if (m != null) { lin++; oye = Math.Min(9, 1.2 + m.Texto.Length * .055); if (ver) Console.WriteLine($"   {t / 60,5:F1}  {m.Frecuencia}  {m.De}: {m.Texto}"); if (m.Opciones != null) { m.Espera = 40; int k = az.NextDouble() < tino ? 0 : az.Next(1, 4); if (k < 3) m.Contesta(k); else { m.Contesta(-1); } } } }
            while (co.Voces.Count > 0) { var v = co.Voces.Dequeue(); voces.Add(v); if (ver) Console.WriteLine($"   {t / 60,5:F1}  ·  {v}"); }
            switch (to.Fase)
            {
                case Fase.EnPuerta: if (to.Cola.Count == 0) { if (!to.Autorizado) to.Llama("autorizacion"); else if (!to.RemolqueOk) to.Llama("remolque"); else s.EnPuerta = false; } break;
                case Fase.Remolque: s.Motores = tf > 5; break; case Fase.Encendido: av.Ctl.Flaps = .45; if (tf > 12 && !to.RodajeOk && to.Cola.Count == 0) to.Llama("rodaje"); break;
                case Fase.Rodaje: s.AlPuntoEspera = Math.Max(10, 900 - tf * 10); break; case Fase.Espera: if (to.Cola.Count == 0 && !to.DespegueOk && !to.CruceOk) to.Llama("listo"); if ((to.DespegueOk || to.CruceOk) && co.Activa == null) { s.DentroDePista = 30; av.Pon(pi.N0 + pi.Un * 60, pi.E0 + pi.Ue * 60, null, pi.Rumbo); av.Ctl.Flaps = av.Flap = .45; } break;
                case Fase.EnPista: case Fase.Carrera: case Fase.Subida:
                    if (!au.Puesto && to.DespegueOk) { av.Ctl.Park = false; av.Ctl.Gas = .97; double x = pi.En(av.Pos[0], av.Pos[1]).t; es.Mano(dt, 0, o.Ias / M.KT > Velocidades.VR(av.Masa) && o.Cabeceo < 12 * M.D2R ? .8 : 0, o.Tierra ? M.Cl(M.Dif(pi.Rumbo - x * .002, o.Rumbo) * 3, -1, 1) : 0); if (o.Vs > 3 && o.Agl > 20 && av.Ctl.Tren > .5) co.PideTren(false); if (o.Agl > 200) { au.Nudos = 163; au.Altitud = 13000; au.Prende(); } } break;
                case Fase.Aterrizado: s.LibreDePista = o.Gs < 8; break; case Fase.RodajeLlegada: s.EnPuerta = tf > 60; if (tf > 40) av.Ctl.Park = true; break;
            }
            if (au.Puesto) { var (al, nu, fl, tr) = au.Perfil(); au.Altitud = to.Fase == Fase.Subida && !to.Pasos.Contains("contacto") ? Math.Min(13000, al) : al; au.Nudos = nu; if (to.Fase >= Fase.Aproximacion && to.Fase <= Fase.Aterrizado) au.Ils = p.Llega; au.BuscaSenda(); if (!o.Tierra) { int i = Array.FindIndex(Avion737.Flaps, x => x >= fl - .001); while (i > 0 && o.Ias / M.KT > Avion737.FlapsVel[i - 1] - 3) i--; if (av.Ctl.Flaps != Avion737.Flaps[i]) co.PideFlaps(i); if (tr && av.Ctl.Tren < .5) co.PideTren(true); } au.Paso(dt); }
            for (int i = 0; i < 2; i++) av.Paso(dt / 2); to.Paso(dt, s); co.Paso(dt);
        }
        string[] orden = { "autorizacion", "remolque", "rodaje", "torre", "despegue", "salidas", "contacto", "centro", "merida", "descenso", "llegadas", "vector", "ils", "aterrizaje", "terrestre", "puerta", "fin" }; var h = to.Pasos.Split('>'); int k0 = -1; string malo = ""; foreach (var q in orden) { int i = Array.IndexOf(h, q); if (i <= k0) { malo = q; break; } k0 = i; }
        Di($"vuelo hablado {semilla}, tino {tino}", av.Roto == null && malo == "" && to.Faltas.Count == 0 && (tino < 1 || to.Calificacion == 100 && co.Avisos.Count == 0) && voces.Contains("V uno.") && voces.Contains("Rotar.") && voces.Contains("Quinientos. Estable."), $"{lin} líneas de radio, {voces.Count} del copiloto, {to.Bien} bien y {to.Mal} mal, {t / 60:F0} min {av.Roto} {(malo != "" ? "falta " + malo + " en " + to.Fase : "")} {string.Join("; ", to.Faltas)} {string.Join(",", co.Avisos)}");
    }
    static void SinPermiso() { var p = Plan.MexicoCancun(); var av = new Avion737(new Entorno { Suelo = (n, e) => p.Sale.Elev }); av.Pon(0, 0); var to = new Torre(p, av); var s = new Situacion { EnPuerta = false }; to.Paso(.1, s); s.Motores = true; to.Paso(.1, s); av.O.Gs = 8; to.Paso(.1, s); Di("si sales y ruedas sin permiso, te lo dicen", to.Faltas.Count == 2, string.Join("; ", to.Faltas)); }
}
