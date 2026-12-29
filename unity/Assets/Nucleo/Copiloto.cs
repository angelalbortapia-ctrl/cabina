using System;
using System.Collections.Generic;

namespace Landorisco
{
    public class Renglon { public string Pide, Respuesta; public Func<bool> Listo; public bool Hecho; }
    public class Lista { public string Nombre; public List<Renglon> Renglones = new List<Renglon>(); public bool Completa => Renglones.TrueForAll(r => r.Hecho); }

    /// <summary>Tu primer oficial: lee las listas, canta velocidades y alturas, te avisa si algo va mal y mueve flaps y tren cuando se lo pides.</summary>
    public class Copiloto
    {
        public readonly Queue<string> Voces = new Queue<string>(); public Lista Activa; public readonly List<string> Avisos = new List<string>(); public bool CintasPuestas, Puertas, Luces, Compensado, Transpondedor, Apu = true;
        readonly Avion737 av; readonly Torre torre; readonly HashSet<string> ya = new HashSet<string>(); readonly Dictionary<Fase, Func<Lista>> listas; double t, tAviso, agl0 = 1e9, toque = -1; bool subio;
        /// <summary>La pista a la que van; si no se dice, la de llegada del plan.</summary>
        public Pista Pista;
        public Copiloto(Avion737 a, Torre r)
        {
            av = a; torre = r; var c = a; listas = new Dictionary<Fase, Func<Lista>>
            {
                [Fase.EnPuerta] = () => L("Antes de encender", R("Puertas", "Cerradas", () => Puertas), R("Cinturones", "Encendidos", () => CintasPuestas), R("Freno de estacionamiento", "Puesto", () => av.Ctl.Park), R("Transpondedor", "Puesto", () => Transpondedor)),
                [Fase.Encendido] = () => L("Antes de rodar", R("Motores", "Los dos, estables", () => av.Motores[0].On && av.Motores[1].On && av.Motores[0].N1 > 18 && av.Motores[1].N1 > 18), R("Flaps", "Cinco, luz verde", () => av.Flap > .43 && av.Flap < .47), R("Compensador", "En banda verde", () => Compensado)),
                [Fase.Espera] = () => L("Antes de despegar", R("Flaps", "Cinco", () => Math.Abs(av.Ctl.Flaps - .45) < .01), R("Luces", "Encendidas", () => Luces), R("Autorización", "Recibida", () => torre.DespegueOk || torre.CruceOk)),
                [Fase.Subida] = () => L("Después de despegar", R("Tren", "Arriba, sin luces", () => av.Tren < .01), R("Flaps", "Arriba", () => av.Flap < .01)),
                [Fase.Descenso] = () => L("Descenso", R("Cinturones", "Encendidos", () => CintasPuestas), R("Velocidad de final", "Lista", () => true)),
                [Fase.Final] = () => L("Antes de aterrizar", R("Tren", "Abajo, tres verdes", () => av.Tren > .99), R("Flaps", "Treinta, luz verde", () => av.Flap > .98), R("Autorización", "Recibida", () => torre.AterrizajeOk)),
                [Fase.EnPuertaLlegada] = () => L("Apagado", R("Freno de estacionamiento", "Puesto", () => av.Ctl.Park), R("Motores", "Cortados", () => !av.Motores[0].On && !av.Motores[1].On)),
            };
        }
        static Renglon R(string p, string r, Func<bool> f) => new Renglon { Pide = p, Respuesta = r, Listo = f }; static Lista L(string n, params Renglon[] r) { var l = new Lista { Nombre = n }; l.Renglones.AddRange(r); return l; }
        /// <summary>El avión se puso otra vez en final: vuelve a cantar todo.</summary>
        public void Olvida() { ya.Clear(); Activa = null; agl0 = 1e9; toque = -1; tAviso = 0; subio = true; Voces.Clear(); }
        void Canta(string id, string txt) { if (ya.Add(id)) Voces.Enqueue(txt); }
        void Avisa(string id, string txt) { if (tAviso > 0 && ya.Contains("a-" + id)) return; ya.Add("a-" + id); tAviso = 9; Avisos.Add(id); Voces.Enqueue(txt); }

        /// <summary>Le pides flaps; si vas muy rápido se niega y te dice por qué.</summary>
        static readonly string[] Num = { "arriba", "cinco", "quince", "treinta" };
        public bool PideFlaps(int i)
        {
            double k = av.O.Ias / M.KT; if (i < 0 || i >= Avion737.Flaps.Length) return false; if (i > 0 && !av.O.Tierra && k > Avion737.FlapsVel[i - 1]) { Voces.Enqueue($"Vamos muy rápido para flaps {Num[i]}."); return false; }
            double vs = Velocidades.Limpio(av.Masa) - 12; if (i == 0 && !av.O.Tierra && k < vs - 15) { Voces.Enqueue("Todavía vamos lentos."); return false; } av.Ctl.Flaps = Avion737.Flaps[i]; Voces.Enqueue(i == 0 ? "Flaps arriba." : $"Flaps {Num[i]}."); return true;
        }
        public bool PideTren(bool abajo)
        {
            double k = av.O.Ias / M.KT; if (av.O.Tierra) return false; if (abajo && k > Avion737.TrenBaja || !abajo && k > Avion737.TrenSube) { Voces.Enqueue("Vamos muy rápido para el tren."); return false; } av.Ctl.Tren = abajo ? 1 : 0; Voces.Enqueue(abajo ? "Tren abajo." : "Tren arriba."); return true;
        }

        public void Paso(double dt)
        {
            t += dt; tAviso -= dt; var o = av.O; double k = o.Ias / M.KT, h = (o.Agl - Avion737.Alto) / M.FT; var f = torre.Fase;
            if (listas.TryGetValue(f, out var hace) && ya.Add("lista-" + f)) { Activa = hace(); Voces.Enqueue($"Lista {char.ToLower(Activa.Nombre[0]) + Activa.Nombre.Substring(1)}."); }
            if (Activa != null) foreach (var r in Activa.Renglones) if (!r.Hecho) { if (r.Listo()) { r.Hecho = true; Voces.Enqueue($"{r.Pide}. {r.Respuesta}."); if (Activa.Completa) { Voces.Enqueue($"Lista {char.ToLower(Activa.Nombre[0]) + Activa.Nombre.Substring(1)}, completa."); Activa = null; } } break; }
            if (f == Fase.Carrera || f == Fase.EnPista) { if (av.Motores[0].N1 > 88) Canta("empuje", "Empuje listo."); if (k > 80) Canta("80", "Ochenta nudos."); if (k > Velocidades.V1(av.Masa)) Canta("v1", "V uno."); if (k > Velocidades.VR(av.Masa)) Canta("vr", "Rotar."); if (k < 60 && o.Gs > 3 && av.Ctl.Gas > .5 && (Math.Abs(av.Flap - .45) > .03)) Avisa("config", "¡Flaps! No están para despegar. Cancela."); }
            if (!o.Tierra && !subio && o.Vs > 2.5 && h > 25) { subio = true; Canta("positivo", "Ascenso positivo."); }
            if (subio && h > 700 && h < 4000 && f == Fase.Subida && av.Ctl.Tren > .5) Avisa("tren", "El tren sigue abajo."); if (f == Fase.Subida && av.Ctl.Flaps > .1 && k > Velocidades.Limpio(av.Masa) + 6) Avisa("flapsS", "Ya puedes subir los flaps.");
            if (!o.Tierra && av.Flap > .02) { int i = av.Flap > .72 ? 2 : av.Flap > .47 ? 1 : 0; if (k > Avion737.FlapsVel[i] + 4) Avisa("sobre", "¡Velocidad! Se dañan los flaps."); } if (o.Aviso > .45) Avisa("perdida", "¡Pérdida! Baja la nariz."); if (Math.Abs(o.Alabeo) > 36 * M.D2R) Avisa("alabeo", "Mucho alabeo.");
            if (subio && o.Alt / M.FT > 10000 && f == Fase.Subida) Canta("diez", "Diez mil."); if (f == Fase.Crucero) Canta("nivel", "Nivelados. Ya puedes apagar los cinturones."); if (f == Fase.Descenso && o.Alt / M.FT < 10300) Canta("diezB", "Diez mil. Abajo de dos cincuenta."); if (f == Fase.Descenso && !CintasPuestas) Avisa("cint", "Faltan los cinturones.");
            if (f == Fase.Final || f == Fase.Aproximacion)
            {
                foreach (int a in new[] { 1000, 500, 200, 100, 50, 40, 30, 20, 10 }) if (agl0 > a && h <= a) Canta("h" + a, a == 1000 ? "Mil." : a == 500 ? Estable(k, o) ? "Quinientos. Estable." : "Quinientos. No vamos estables, vámonos al aire." : a == 200 ? "Mínimos. Pista a la vista." : a == 100 ? "Cien." : new Dictionary<int, string> { [50] = "Cincuenta.", [40] = "Cuarenta.", [30] = "Treinta.", [20] = "Veinte.", [10] = "Diez." }[a]);
                if (h < 1500 && h > 60) { if (av.Ctl.Tren < .5) Avisa("trenB", "¡El tren! Sigue arriba."); if (o.Vs / M.FT * 60 < -1300) Avisa("baja", "Baja muy rápido."); double vr = Velocidades.Vref(av.Masa); if (h < 1000 && k < vr - 5) Avisa("lento", "Velocidad, vamos lentos."); if (h < 1000 && k > vr + 22) Avisa("rapido", "Velocidad, vamos rápido."); var (s, d) = (Pista ?? torre.P.Llega).En(av.Pos[0], av.Pos[1]); if (h < 1000 && s < -600 && Math.Abs(d) > 60 - s * .02) Avisa("eje", d > 0 ? "Estamos a la derecha del eje." : "Estamos a la izquierda del eje."); }
            }
            agl0 = h; if (f == Fase.Aterrizado) { if (toque < 0) toque = t; if (av.Aerofrenos > .6) Canta("aero", "Aerofrenos arriba."); if (av.Motores[0].Reversa) Canta("rev", "Reversas."); if (k < 60) Canta("60", "Sesenta nudos."); }
        }
        bool Estable(double k, Lectura o) => av.Tren > .99 && av.Flap > .95 && k < Velocidades.Vref(av.Masa) + 15 && k > Velocidades.Vref(av.Masa) - 5 && o.Vs / M.FT * 60 > -1100;
    }
}
