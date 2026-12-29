using System.Collections.Generic;
using UnityEngine;

namespace Landorisco.Juego
{
    /// <summary>El juego: menú, mandos, radio, guía y resultado. Las cuentas del vuelo van en Partida.</summary>
    public class VueloVivo : MonoBehaviour
    {
        public Transform avion, mundo, cancun; public TableroVivo tablero; public CamaraLibre camara; public Sonido sonido; public TextAsset relieve, camino; public AudioClip[] voces; public GameObject[] tren;
        Partida j; readonly Interfaz ui = new Interfaz(); bool menu = true, ayuda; float px, py, pie, gas, pinta, oye, tDicho; double resto; Mensaje actual; string dicho = "", quien = ""; bool rapido; readonly List<int> orden = new List<int>(); bool tierra = true;
        void Awake() { Application.targetFrameRate = 60; Screen.sleepTimeout = SleepTimeout.NeverSleep; }
        void Nueva(Modo m) { j = new Partida(m, relieve != null ? relieve.bytes : null, System.Environment.TickCount, camino != null ? camino.bytes : null); rapido = false; sonido?.Calla(); gas = (float)j.Av.Ctl.Gas; px = py = pie = 0; resto = 0; oye = .5f; actual = null; dicho = ""; tierra = j.Av.O.Tierra; }
        public Vector3 Lugar() { if (j == null) Nueva(Modo.Despegue); return new Vector3((float)-j.Av.Pos[1], (float)(j.Plan.Sale.Elev + j.Av.Pos[2]), (float)-j.Av.Pos[0]); }
        public Vector3 LugarCancun() { if (j == null) Nueva(Modo.Despegue); var (n, e) = j.Plan.Mapa.A(21.036, -86.8765); return new Vector3((float)(e - j.Av.Pos[1]), (float)j.Av.Pos[2], (float)(n - j.Av.Pos[0])); }
        public float Rumbo() { if (j == null) Nueva(Modo.Despegue); return (float)(j.Av.O.Rumbo / M.D2R); }

        void Update()
        {
            if (j == null) { Nueva(Modo.Despegue); menu = true; } ui.Lee(); float dt = Mathf.Min(Time.deltaTime, .1f); bool para = menu || j.Fin != null; if (menu) EnMenu(); else if (j.Fin != null) { if (ui.Toco("otra") || Input.GetKeyDown(KeyCode.Return)) Nueva(j.Modo); else if (ui.Toco("menu") || Input.GetKeyDown(KeyCode.Escape)) menu = true; } else Manda(dt);
            if (!para) { j.Px = px; j.Py = py; j.Pie = pie; if (!Puede() || actual?.Opciones != null) rapido = false; resto += dt * (rapido ? 12 : 1); while (resto >= 1 / 120.0) { resto -= 1 / 120.0; j.Paso(1 / 120.0); } Platica(dt); if (j.Av.O.Tierra && !tierra) sonido?.Toque((float)(System.Math.Abs(j.Av.Golpe?.Fpm ?? 200) / 500)); tierra = j.Av.O.Tierra; }
            if ((pinta -= Time.deltaTime) < 0 && tablero != null && tablero.isActiveAndEnabled) { pinta = .05f; tablero.Pinta(j.Pantallas); }
            Coloca(); if (camara != null) camara.Mueve(menu ? Vector2.zero : ui.Mira, menu ? 0 : ui.Pellizca, (float)(-j.Av.O.Agl)); if (sonido != null) sonido.Lleva(j.Av, camara != null && camara.adentro, para);
        }
        /// <summary>Adelantar solo cuando el automático ya va lejos del suelo.</summary>
        bool Puede() => j.Auto.Puesto && j.Av.O.Agl > 1500;
        void EnMenu()
        {
            for (int i = 0; i < 4; i++) if (ui.Toco("m" + i) || Input.GetKeyDown(KeyCode.Alpha1 + i)) { Nueva((Modo)i); menu = false; camara?.Ponte(true); sonido?.Clic(); } if (ui.Toco("ayuda")) ayuda = !ayuda;
        }

        void Manda(float dt)
        {
            // palanca: flechas o WASD; en pantalla, el dedo. Abajo o S jala la nariz para arriba
            float tx = (Input.GetKey(KeyCode.RightArrow) || Input.GetKey(KeyCode.D) ? 1 : 0) - (Input.GetKey(KeyCode.LeftArrow) || Input.GetKey(KeyCode.A) ? 1 : 0), ty = (Input.GetKey(KeyCode.DownArrow) || Input.GetKey(KeyCode.S) ? 1 : 0) - (Input.GetKey(KeyCode.UpArrow) || Input.GetKey(KeyCode.W) ? 1 : 0);
            if (ui.Donde("palanca", out var p)) { var c = Centro(); px = Curva((p.x - c.x) / 46); py = Curva((p.y - c.y) / 46); } else { px = Mathf.MoveTowards(px, tx * .85f, dt * (tx == 0 ? 5 : 2.4f)); py = Mathf.MoveTowards(py, ty * .85f, dt * (ty == 0 ? 5 : 2.4f)); }
            pie = Mathf.MoveTowards(pie, (Input.GetKey(KeyCode.X) ? 1 : 0) - (Input.GetKey(KeyCode.Z) ? 1 : 0), dt * 2.5f);
            float g = (Input.GetKey(KeyCode.E) ? 1 : 0) - (Input.GetKey(KeyCode.Q) ? 1 : 0); if (ui.Donde("gas", out var q)) { var r = RGas(); gas = Mathf.Clamp01((r.yMax - r.width / 2 - q.y) / (r.height - r.width)); j.Gas(gas); } else if (g != 0) { gas = Mathf.Clamp01(gas + g * dt * .55f); j.Gas(gas); } else if (j.Auto.GasPuesto) gas = (float)j.Av.Ctl.Gas;
            j.Freno = ui.Aprieta("freno") || Input.GetKey(KeyCode.Space) || Input.GetKey(KeyCode.B) ? 1 : 0; if (j.Freno > 0 && j.Av.O.Tierra && gas > 0 && j.Av.O.Gs > 20 && ui.Toco("freno")) { gas = 0; j.Gas(0); }
            if (ui.Toco("fmas") || Input.GetKeyDown(KeyCode.F)) { j.Flaps(1); sonido?.Clic(); } if (ui.Toco("fmen") || Input.GetKeyDown(KeyCode.R)) { j.Flaps(-1); sonido?.Clic(); } if ((ui.Toco("tren") || Input.GetKeyDown(KeyCode.G)) && j.Tren()) sonido?.Tren(); if (ui.Toco("auto") || Input.GetKeyDown(KeyCode.P)) { j.Piloto(); sonido?.Clic(); }
            if ((ui.Toco("rapido") || Input.GetKeyDown(KeyCode.T)) && Puede()) rapido = !rapido; if (ui.Toco("vista") || Input.GetKeyDown(KeyCode.C)) camara?.Ponte(!camara.adentro); if (ui.Toco("salir") || Input.GetKeyDown(KeyCode.Escape)) menu = true;
            if (actual != null && actual.Opciones != null) for (int i = 0; i < orden.Count; i++) if (ui.Toco("op" + i) || Input.GetKeyDown(KeyCode.Alpha1 + i)) { var m = actual; int k = orden[i]; actual = null; oye = .2f; m.Contesta(k); break; }
        }
        static float Curva(float x) { x = Mathf.Clamp(x, -1, 1); return x * (.45f + .55f * Mathf.Abs(x)); }

        void Platica(float dt)
        {
            if (actual != null && actual.Opciones != null && j.Torre.Esperando != actual) actual = null; if ((tDicho -= dt) < 0 && actual == null) dicho = ""; if ((oye -= dt) > 0) return;
            if (actual == null) { var m = j.Torre.Siguiente(); if (m != null) { quien = m.De; dicho = m.Texto; float du = Suena(m.De, m.Texto); oye = m.Opciones != null ? .1f : du > 0 ? du + .35f : Mathf.Min(7, 1 + m.Texto.Length * .045f); if (du > 0 && m.Opciones != null) m.Espera = 14 + du; tDicho = oye + 1.5f; if (m.Opciones != null) { actual = m; orden.Clear(); for (int i = 0; i < m.Opciones.Length; i++) orden.Insert(Random.Range(0, orden.Count + 1), i); } return; } }
            if (actual == null && j.Copiloto.Voces.Count > 0) { quien = "COPILOTO"; dicho = j.Copiloto.Voces.Dequeue(); float dv = Suena(quien, dicho); oye = dv > 0 ? dv + .15f : 1.3f; tDicho = oye + 1.2f; }
        }

        Dictionary<string, AudioClip> banco;
        /// <summary>Pone la grabación de la frase y dice cuánto dura; 0 si no hay.</summary>
        float Suena(string de, string texto)
        {
            if (banco == null) { banco = new Dictionary<string, AudioClip>(); if (voces != null) foreach (var c in voces) if (c != null) banco[c.name] = c; } if (sonido == null || rapido || !banco.TryGetValue(Habla.Clave(de, texto), out var v)) return 0; sonido.Habla(v, de == "COPILOTO"); return v.length;
        }

        /// <summary>El origen viaja con el avión: así no tiembla a mil kilómetros. Unity usa x al este, y arriba, z al norte.</summary>
        void Coloca()
        {
            if (avion == null) return; var r = j.Av.O.R; var adelante = new Vector3((float)r[3], (float)-r[6], (float)r[0]); var arriba = new Vector3((float)-r[5], (float)r[8], (float)-r[2]); avion.localPosition = Vector3.zero; if (adelante.sqrMagnitude > .1f) avion.localRotation = Quaternion.LookRotation(adelante, arriba);
            if (mundo != null) mundo.position = Lugar(); if (cancun != null) cancun.position = LugarCancun(); if (tren != null) { bool v = j.Av.Tren > .05; foreach (var g in tren) if (g != null && g.activeSelf != v) g.SetActive(v); }
        }

        Rect RGas() => new Rect(ui.Izq + 14, 128, 40, 236); Vector2 Centro() => new Vector2(ui.W - ui.Der - 80, 300);
        void OnGUI()
        {
            if (j == null) return; GUI.depth = 0; ui.Empieza(); if (menu) Menu(); else { Vuelo(); if (j.Fin != null) Final(); } ui.Acaba();
        }
        void Vuelo()
        {
            float w = ui.W, iz = ui.Izq + 14, de = w - ui.Der - 14; var o = j.Av.O; var a = j.Av; float cx = w / 2; ui.Tarjeta(new Rect(cx - 150, 8, 300, 36)); int i = 0; foreach (var (t, v) in new[] { ("nudos", $"{o.Ias / M.KT:F0}"), ("pies", $"{System.Math.Round(o.Alt / M.FT / 10) * 10:N0}"), ("rumbo", $"{j.Pantallas.Magnetico:000}"), ("pies/min", $"{System.Math.Round(o.Vs / M.FT * 60 / 50) * 50:N0}") }) { ui.Texto(new Rect(cx - 150 + i * 75, 9, 75, 12), t, 9, TextAnchor.MiddleCenter, false, 1); ui.Texto(new Rect(cx - 150 + i * 75, 20, 75, 22), v, 17, TextAnchor.MiddleCenter, true); i++; }
            if (j.Guia != "") { float gw = Mathf.Min(330, w - 420); ui.Tarjeta(new Rect(cx - gw / 2, 49, gw, 34)); ui.Texto(new Rect(cx - gw / 2 + 10, 49, gw - 20, 34), j.Guia, 13, TextAnchor.MiddleCenter, true); }
            ui.Boton("salir", new Rect(iz, 8, 58, 30), "Menú"); ui.Boton("vista", new Rect(iz + 64, 8, 78, 30), camara != null && camara.adentro ? "Ver afuera" : "Ver cabina", false, 11);
            ui.Regla(RGas(), gas, $"{gas * 100:F0}"); ui.Texto(new Rect(iz - 8, 110, 56, 14), "Gas", 11, TextAnchor.MiddleCenter, true, 2); int f = 0; for (int k = 1; k < 4; k++) if (a.Ctl.Flaps > Avion737.Flaps[k] - .05) f = k; float bx = iz + 54;
            ui.Tarjeta(new Rect(bx, 214, 92, 44)); ui.Boton("fmen", new Rect(bx + 3, 217, 27, 38), "−", false, 17); ui.Texto(new Rect(bx + 30, 217, 32, 14), "Flaps", 9, TextAnchor.MiddleCenter, false, 1); ui.Texto(new Rect(bx + 30, 230, 32, 24), Avion737.FlapsNombre[f], 16, TextAnchor.MiddleCenter, true); ui.Boton("fmas", new Rect(bx + 62, 217, 27, 38), "+", false, 17);
            ui.Boton("tren", new Rect(bx, 267, 92, 44), "Tren", a.Ctl.Tren > .5, 14, System.Math.Abs(a.Tren - a.Ctl.Tren) > .03 ? "Moviendo" : a.Ctl.Tren > .5 ? "Abajo" : "Arriba"); ui.Boton("freno", new Rect(bx, 320, 92, 44), "Freno", ui.Aprieta("freno") || j.Freno > 0, 14, a.Ctl.Park ? "Puesto" : "Mantén");
            var c = Centro(); ui.Palanca(new Rect(c.x - 66, c.y - 66, 132, 132), px, py); if (j.Modo != Modo.Aterrizaje) ui.Boton("auto", new Rect(c.x - 170, 320, 92, 44), "Piloto autom.", j.Auto.Puesto, 14, j.Auto.Puesto ? "Prendido" : "Apagado");
            if (Puede()) ui.Boton("rapido", new Rect(c.x - 170, 267, 92, 44), "Tiempo", rapido, 14, rapido ? "× 12" : "Normal");
            // radio
            if (dicho != "" || actual != null) { float rw = Mathf.Min(300, w * .34f), al = ui.Alto(dicho, 12, rw - 20), y = 8, x = de - rw; int n = actual?.Opciones != null ? orden.Count : 0; var hs = new float[n]; float tot = 24 + al + 8; for (int k = 0; k < n; k++) { hs[k] = ui.Alto(actual.Opciones[orden[k]], 11, rw - 34) + 12; tot += hs[k] + 5; } if (n > 0) tot += 3; ui.Tarjeta(new Rect(x, y, rw, tot)); ui.Texto(new Rect(x + 10, y + 5, rw - 20, 15), n > 0 ? quien + "  ·  contesta" : quien, 10, TextAnchor.MiddleLeft, true, 3); ui.Texto(new Rect(x + 10, y + 21, rw - 20, al + 2), dicho, 12, TextAnchor.UpperLeft); y += 27 + al; for (int k = 0; k < n; k++) { ui.Boton("op" + k, new Rect(x + 8, y, rw - 16, hs[k]), "", false); ui.Texto(new Rect(x + 17, y, rw - 34, hs[k]), actual.Opciones[orden[k]], 11, TextAnchor.MiddleLeft); y += hs[k] + 5; } }
        }
        void Menu()
        {
            float w = ui.W, cx = w / 2, h = ayuda ? 372 : 312, y = (390 - h) / 2; ui.Tapa("nada", new Rect(0, 0, w, 390)); ui.Tarjeta(new Rect(cx - 215, y, 430, h), 16, .96f); ui.Texto(new Rect(cx - 195, y + 14, 390, 34), "LANDORISCO", 26, TextAnchor.MiddleCenter, true); ui.Texto(new Rect(cx - 195, y + 46, 390, 18), "737 MAX 8  ·  Ciudad de México", 12, TextAnchor.MiddleCenter, false, 1); y += 70;
            var t = new[] { ("Despegar del AICM", "Pista 05 derecha, rumbo a Cancún"), ("Aterrizar en el AICM", "Seis millas de la pista, listo para bajar"), ("Ya en el aire", "Subiendo a Cancún con piloto automático"), ("Aterrizar en Cancún", "Seis millas de la pista 12 derecha, con el mar enfrente") }; for (int i = 0; i < 4; i++) { var r = new Rect(cx - 195, y, 390, 44); ui.Boton("m" + i, r, "", i == 0); ui.Texto(new Rect(r.x + 16, r.y + 4, 350, 20), t[i].Item1, 16, TextAnchor.MiddleLeft, true, i == 0 ? 2 : 0); ui.Texto(new Rect(r.x + 16, r.y + 24, 350, 16), t[i].Item2, 11, TextAnchor.MiddleLeft, false, i == 0 ? 2 : 1); y += 49; }
            ui.Boton("ayuda", new Rect(cx - 70, y + 4, 140, 28), ayuda ? "Ocultar teclas" : "Ver teclas", false, 12); if (ayuda) ui.Texto(new Rect(cx - 200, y + 38, 400, 62), "Flechas o WASD: palanca (abajo jala, la nariz sube)   ·   E y Q: más y menos gas\nF y R: flaps   ·   G: tren   ·   Espacio: freno   ·   P: piloto automático\nC: cambiar vista   ·   T: adelantar el tiempo   ·   Arrastra para mirar   ·   1, 2, 3: contestar a la torre", 11, TextAnchor.UpperCenter, false, 1);
        }
        void Final()
        {
            float cx = ui.W / 2, h = 128 + j.Notas.Count * 20 + (j.Choque ? 0 : 40), y = (390 - h) / 2; ui.Tapa("nada", new Rect(0, 0, ui.W, 390)); ui.Tarjeta(new Rect(cx - 190, y, 380, h), 16, .97f); ui.Texto(new Rect(cx - 180, y + 14, 360, 28), j.Fin, 21, TextAnchor.MiddleCenter, true); y += 46; if (!j.Choque) { ui.Texto(new Rect(cx - 180, y, 360, 36), $"{j.Puntos} de 100", 26, TextAnchor.MiddleCenter, true, 3); y += 40; }
            foreach (var n in j.Notas) { ui.Texto(new Rect(cx - 180, y, 360, 18), n, 12, TextAnchor.MiddleCenter, false, 1); y += 20; } ui.Boton("otra", new Rect(cx - 160, y + 14, 150, 40), "Otra vez", true, 15); ui.Boton("menu", new Rect(cx + 10, y + 14, 150, 40), "Menú", false, 15);
        }
    }
}
