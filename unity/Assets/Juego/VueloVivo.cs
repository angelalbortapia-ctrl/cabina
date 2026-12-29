using System.Collections.Generic;
using UnityEngine;

namespace Landorisco.Juego
{
    /// <summary>Une el núcleo con la escena: corre la física a 120 por segundo, mueve el avión y enseña la radio con sus respuestas.</summary>
    public class VueloVivo : MonoBehaviour
    {
        public Transform avion, mundo; public TableroVivo tablero; public Pantallas Pantallas { get; private set; } public Avion737 Av { get; private set; } public Torre Torre { get; private set; } public Copiloto Copiloto { get; private set; } public Automatico Auto { get; private set; }
        bool aire; float pinta; readonly Situacion situacion = new Situacion(); Estable estable; Plan plan; double resto, oye; Mensaje actual; string voz = ""; readonly List<int> orden = new List<int>();

        void Awake() { Prende(); }
        void Prende()
        {
            plan = Plan.MexicoCancun(); Av = new Avion737(new Entorno { Suelo = (n, e) => e < 60000 ? plan.Sale.Elev : plan.Llega.Elev, Aire = h => Atmosfera.En(h, 0, 25) }); var p = plan.Sale;
            Av.Pon(p.N0 + p.Un * 22, p.E0 + p.Ue * 22, null, p.Rumbo); Av.Ctl.Park = true; estable = new Estable(Av); Auto = new Automatico(Av, estable) { Plan = plan, Lateral = ModoLateral.Ruta }; Torre = new Torre(plan, Av, System.Environment.TickCount); Copiloto = new Copiloto(Av, Torre); Pantallas = new Pantallas(Av, plan, Auto);
        }

        void Update()
        {
            const double DT = 1 / 120.0; resto += Mathf.Min(Time.deltaTime, .1f);
            while (resto >= DT) { resto -= DT; if (Auto.Puesto) Vuela(DT); else estable.Mano(DT, 0, 0, 0); Av.Paso(DT); if (!aire) { Torre.Paso(DT, situacion); Copiloto.Paso(DT); } }
            Pantallas.Paso(Time.deltaTime); if ((pinta -= Time.deltaTime) < 0 && tablero != null && tablero.isActiveAndEnabled) { pinta = .05f; tablero.Pinta(Pantallas); }
            if (!aire && (oye -= Time.deltaTime) < 0) { var m = Torre.Siguiente(); if (m != null) { actual = m; oye = Mathf.Min(9, 1.2f + m.Texto.Length * .055f); orden.Clear(); if (m.Opciones != null) for (int i = 0; i < m.Opciones.Length; i++) orden.Insert(Random.Range(0, orden.Count + 1), i); } else if (Copiloto.Voces.Count > 0) { voz = Copiloto.Voces.Dequeue(); oye = 1.6; } }
            Coloca();
        }

        void Vuela(double dt)
        {
            var (pies, nudos, flaps, tren) = Auto.Perfil(); Auto.Altitud = pies; Auto.Nudos = nudos; Av.Ctl.Flaps = flaps; Av.Ctl.Tren = tren ? 1 : 0; Auto.Paso(dt);
        }
        /// <summary>Para ver las pantallas trabajando: pone el avión subiendo después del despegue, con el automático.</summary>
        void AlAire()
        {
            var p = plan.Sale; aire = true; Av.Pon(p.N0 + p.Un * 9000, p.E0 + p.Ue * 9000, p.Elev + 900, p.Rumbo, 118, .1, .9); Av.Ctl.Tren = Av.Tren = 0; estable.Reinicia(); Auto.Punto = 0; Auto.Vertical = ModoVertical.Senda; Auto.Nudos = 212; Auto.Altitud = 13000; Auto.Prende();
        }

        /// <summary>Dónde queda el mundo con el avión en el cero, y su rumbo en grados. También los usa el armador de la escena.</summary>
        public Vector3 Lugar() { if (Av == null) Prende(); return new Vector3((float)-Av.Pos[1], (float)(plan.Sale.Elev + Av.Pos[2]), (float)-Av.Pos[0]); }
        public float Rumbo() { if (Av == null) Prende(); return (float)(Av.O.Rumbo / M.D2R); }

        /// <summary>El origen viaja con el avión: así no tiembla a mil kilómetros de donde salió. Unity usa x al este, y arriba, z al norte.</summary>
        void Coloca()
        {
            if (avion == null) return; var r = Av.O.R; var adelante = new Vector3((float)r[3], (float)-r[6], (float)r[0]); var arriba = new Vector3((float)-r[5], (float)r[8], (float)-r[2]);
            avion.localPosition = Vector3.zero; if (adelante.sqrMagnitude > .1f) avion.localRotation = Quaternion.LookRotation(adelante, arriba); if (mundo != null) mundo.position = Lugar();
        }

        // pantalla de trabajo, solo para probar la radio; la definitiva va aparte
        void OnGUI()
        {
            float e = Screen.height / 390f; GUI.matrix = Matrix4x4.Scale(new Vector3(e, e, 1)); float w = Screen.width / e; GUILayout.BeginArea(new Rect(w - 372, 8, 364, 374), GUI.skin.box);
            if (aire) { GUILayout.Label($"Prueba en el aire   {Av.O.Ias / M.KT:F0} kt   {Av.O.Alt / M.FT:F0} pies"); GUILayout.EndArea(); return; }
            if (GUILayout.Button("Probar en el aire")) AlAire(); GUILayout.Label($"{Torre.Frecuencia}   {Torre.Fase}   {Av.O.Ias / M.KT:F0} kt   {Av.O.Alt / M.FT:F0} pies"); if (actual != null) { GUILayout.Label($"{actual.De}: {actual.Texto}"); if (actual.Opciones != null && Torre.Esperando == actual) foreach (int i in orden) if (GUILayout.Button(actual.Opciones[i])) { var m = actual; actual = null; m.Contesta(i); break; } } if (voz != "") GUILayout.Label("Copiloto: " + voz);
            if (Copiloto.Activa != null) foreach (var q in Copiloto.Activa.Renglones) GUILayout.Label((q.Hecho ? "✓ " : "•  ") + q.Pide);
            GUILayout.FlexibleSpace(); GUILayout.BeginHorizontal(); Copiloto.Puertas = GUILayout.Toggle(Copiloto.Puertas, "Puertas"); Copiloto.CintasPuestas = GUILayout.Toggle(Copiloto.CintasPuestas, "Cinturones"); Copiloto.Transpondedor = GUILayout.Toggle(Copiloto.Transpondedor, "Transpondedor"); GUILayout.EndHorizontal(); GUILayout.BeginHorizontal(); foreach (var (id, t) in new[] { ("autorizacion", "Autorización"), ("remolque", "Remolque"), ("rodaje", "Rodaje"), ("listo", "Listo") }) if (GUILayout.Button(t)) Torre.Llama(id); GUILayout.EndHorizontal(); GUILayout.EndArea();
        }
    }
}
