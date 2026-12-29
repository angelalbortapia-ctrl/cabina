using System.Collections.Generic;
using UnityEngine;

namespace Landorisco.Juego
{
    /// <summary>Lo que se dibuja encima del vuelo: menú, instrumentos, listas, resultado y bitácora. Sirve con el iPhone parado o acostado.</summary>
    public partial class VueloVivo
    {
        string hoja = "Vuelos"; int pagina; bool teclas;
        float Bajo => ui.H - Mathf.Max(ui.Parado ? ui.Aba : 0, 0); bool Dentro => camara != null && camara.adentro; Rect RGas() => Dentro ? new Rect(ui.Izq + 12, Bajo - 176, 32, 162) : new Rect(ui.Izq + 14, Bajo - 262, 40, 236); Vector2 Centro() => Dentro ? new Vector2(ui.W - ui.Der - 68, Bajo - 68) : new Vector2(ui.W - ui.Der - 80, Bajo - 90);
        static string Mil(double x) => (System.Math.Round(x) + 0.0).ToString("#,0", System.Globalization.CultureInfo.InvariantCulture);

        void EnMenu()
        {
            foreach (var g in Retos.Grupos) if (ui.Toco("g-" + g)) { hoja = g; sonido?.Clic(); } if (ui.Toco("g-Bitácora")) { hoja = "Bitácora"; pagina = 0; sonido?.Clic(); } if (ui.Toco("teclas")) teclas = !teclas; if (ui.Toco("mas")) pagina++; if (ui.Toco("menos")) pagina = Mathf.Max(0, pagina - 1);
            if (ui.Toco("toca") && libro.Toca != null) { Empieza(libro.Toca); return; } foreach (var f in Retos.Todos) if (ui.Toco("v-" + f.Id)) { Empieza(f.Id); return; }
        }

        void OnGUI()
        {
            if (j == null || libro == null || sinHud) return; GUI.depth = 0; ui.Empieza();
            switch (va) { case Donde.Menu: Menu(); break; case Donde.Volando: Vuelo(); break; case Donde.Pausa: Vuelo(); Pausa(); break; case Donde.Final: Final(); break; case Donde.Repite: ui.Boton("cierra", new Rect(ui.W / 2 - 60, Bajo - 50, 120, 36), "Cerrar", true, 14); ui.Tarjeta(new Rect(ui.W / 2 - 70, 10 + ui.Arr, 140, 28)); ui.Texto(new Rect(ui.W / 2 - 70, 10 + ui.Arr, 140, 28), "Repetición", 13, TextAnchor.MiddleCenter, true); break; }
            ui.Velo(new Color(1, 1, 1, velo)); ui.Velo(new Color(1, .75f, .45f, chispa * .22f)); ui.Acaba();
        }

        /// <summary>En la cabina los datos los dan las pantallas del avión: aquí solo quedan los mandos, chicos, en vidrio y en las orillas.</summary>
        void VueloDentro()
        {
            ui.Vidrio = true; float iz = ui.Izq + 12, de = ui.W - ui.Der - 12, y0 = 8 + ui.Arr, b = Bajo; bool pa = ui.Parado; var a = j.Av; var o = a.O; var r = j.R;
            ui.Boton("salir", new Rect(iz, y0, 50, 26), "Pausa", false, 11); ui.Boton("vista", new Rect(iz + 55, y0, 52, 26), "Afuera", false, 11); ui.Boton("mira", new Rect(iz + 112, y0, 82, 26), "Ver " + camara.Sigue.ToLower(), false, 11);
            float rw = pa ? de - iz : Mathf.Min(236, ui.W * .27f), rx = de - rw, gx = pa ? iz : iz + 202, gw = pa ? de - iz : rx - 8 - gx, yG = pa ? y0 + 32 : y0; string s = j.Inst != null && j.Inst.Lleva ? "El instructor lleva los mandos." : j.Guia;
            if (s != "") { float w = Mathf.Min(gw, 330), x = gx + (gw - w) / 2, al = Mathf.Max(26, ui.Alto(s, 12, w - 18) + 10); ui.Tarjeta(new Rect(x, yG, w, al), 9); ui.Texto(new Rect(x + 9, yG, w - 18, al), s, 12, TextAnchor.MiddleCenter, true, j.Inst != null && j.Inst.Lleva ? 3 : 0); yG += al + 5; }
            if (camara.Vista > 1) { float w = 236, x = gx + (gw - w) / 2; ui.Tarjeta(new Rect(x, yG, w, 22), 9); ui.Texto(new Rect(x, yG, w, 22), $"{o.Ias / M.KT:F0} nudos   {Mil(System.Math.Round(o.Alt / M.FT / 10) * 10)} pies   {j.Pantallas.Magnetico:000}°", 11, TextAnchor.MiddleCenter, true); yG += 27; }
            float ry = Radio(rx, pa ? yG : y0, rw); Lista(rx, ry, rw); Senal();
            ui.Regla(RGas(), gas, $"{gas * 100:F0}"); ui.Texto(new Rect(iz - 6, b - 192, 44, 14), "Gas", 10, TextAnchor.MiddleCenter, true, 2); int f = 0; for (int k = 1; k < 4; k++) if (a.Ctl.Flaps > Avion737.Flaps[k] - .05) f = k; float bx = iz + 40; const float aw = 76, ah = 36, sa = 42;
            ui.Boton("aero", new Rect(bx, b - 14 - ah - sa * 3, aw, ah), "Aerofrenos", a.Ctl.Aerofrenos > .5, 12, a.Ctl.Aerofrenos > .5 || a.Aerofrenos > .5 ? "Afuera" : "Guardados"); float yf = b - 14 - ah - sa * 2; ui.Boton("fmen", new Rect(bx, yf, 24, ah), "−", false, 15); ui.Tarjeta(new Rect(bx + 26, yf, 24, ah), 6); ui.Texto(new Rect(bx + 24, yf + 3, 28, 13), "Flaps", 8, TextAnchor.MiddleCenter, false, 1); ui.Texto(new Rect(bx + 24, yf + 14, 28, 20), Avion737.FlapsNombre[f], 14, TextAnchor.MiddleCenter, true); ui.Boton("fmas", new Rect(bx + 52, yf, 24, ah), "+", false, 15);
            ui.Boton("tren", new Rect(bx, b - 14 - ah - sa, aw, ah), "Tren", a.Ctl.Tren > .5, 12, System.Math.Abs(a.Tren - a.Ctl.Tren) > .03 ? "Moviendo" : a.Ctl.Tren > .5 ? "Abajo" : "Arriba"); ui.Boton("freno", new Rect(bx, b - 14 - ah, aw, ah), "Freno", ui.Aprieta("freno") || j.Freno > 0, 12, a.Ctl.Park ? "Puesto" : "Mantén");
            var c = Centro(); ui.Palanca(new Rect(c.x - 56, c.y - 56, 112, 112), px, py); Rect Uno = pa ? new Rect(c.x - 56, b - 186, 54, 38) : new Rect(c.x - 144, b - 50, aw, ah), Dos = pa ? new Rect(c.x + 2, b - 186, 54, 38) : new Rect(c.x - 144, b - 92, aw, ah); Extra(r, pa, 12, Uno, Dos, pa ? new Rect(c.x - 56, b - 186, 112, 38) : new Rect(c.x - 144, b - 62, aw, 48));
            if (r is Corazon k2) { var q = pa ? new Rect(iz, RGas().y - 50, 108, 24) : new Rect(iz, y0 + 32, 108, 24); ui.Tarjeta(q, 8); ui.Texto(q, k2.Queda > 0 ? $"Quedan {(int)k2.Queda / 60}:{(int)k2.Queda % 60:00}" : "Vas tarde", 12, TextAnchor.MiddleCenter, true, k2.Queda < 60 ? 3 : 0); }
            ui.Vidrio = false;
        }
        /// <summary>Lo que pide cada vuelo junto a la palanca: piloto automático, pedales o el botón de la misión.</summary>
        void Extra(Reto r, bool pa, int z, Rect Uno, Rect Dos, Rect Todo)
        {
            if (r == null) { if (j.Modo != Modo.Aterrizaje && j.Modo != Modo.Cancun) ui.Boton("auto", Uno, pa ? "Piloto" : "Piloto autom.", j.Auto.Puesto, pa ? 11 : z, j.Auto.Puesto ? "Prendido" : "Apagado"); if (Puede()) ui.Boton("rapido", Dos, "Tiempo", rapido, pa ? 11 : z, rapido ? "× 12" : "Normal"); }
            else if (r.Pedales) { var R1 = pa ? Uno : new Rect(Todo.x, Todo.y, Todo.width / 2 - 2, Todo.height); var R2 = pa ? Dos : new Rect(Todo.x + Todo.width / 2 + 2, Todo.y, Todo.width / 2 - 2, Todo.height); ui.Boton("pieI", R1, "Pedal", pie < -.2f, z, "Izq"); ui.Boton("pieD", R2, "Pedal", pie > .2f, z, "Der"); }
            else if (r.Boton != null) ui.Boton("accion", Todo, r.Boton, true, z + 3);
        }

        void Vuelo()
        {
            if (Dentro) { VueloDentro(); return; }
            float w = ui.W, iz = ui.Izq + 14, de = w - ui.Der - 14, cx = w / 2, y0 = 8 + ui.Arr, b = Bajo; bool pa = ui.Parado; var o = j.Av.O; var a = j.Av; var r = j.R;
            // arriba: datos, qué hacer ahora y radio
            ui.Boton("salir", new Rect(iz, y0, 58, 30), "Pausa"); if (camara != null) ui.Boton("vista", new Rect(iz + 64, y0, 78, 30), camara.adentro ? r != null && r.Visor ? "Cámara" : "Ver afuera" : "Ver cabina", false, 11);
            float rw = pa ? de - iz : Mathf.Min(270, w * .29f), rx = de - rw, yD = pa ? y0 + 38 : y0, dw = pa ? de - iz : Mathf.Min(330, rx - 8 - (iz + 150)), dx = pa ? iz : (iz + 150 + rx - 8 - dw) / 2; cx = dx + dw / 2; ui.Tarjeta(new Rect(dx, yD, dw, 36)); int i = 0; foreach (var (t, v) in new[] { ("nudos", $"{o.Ias / M.KT:F0}"), ("pies", Mil(System.Math.Round(o.Alt / M.FT / 10) * 10)), ("rumbo", $"{j.Pantallas.Magnetico:000}"), ("pies/min", Mil(System.Math.Round(o.Vs / M.FT * 60 / 50) * 50)) }) { float q = dw / 4; ui.Texto(new Rect(dx + i * q, yD + 1, q, 12), t, 9, TextAnchor.MiddleCenter, false, 1); ui.Texto(new Rect(dx + i * q, yD + 12, q, 22), v, 17, TextAnchor.MiddleCenter, true); i++; }
            float yG = yD + 41; if (j.Guia != "") { float gw = dw, al = Mathf.Max(30, ui.Alto(j.Guia, 13, gw - 20) + 12); bool el = j.Inst != null && j.Inst.Lleva; ui.Tarjeta(new Rect(cx - gw / 2, yG, gw, al)); ui.Texto(new Rect(cx - gw / 2 + 10, yG, gw - 20, al), el ? "El instructor lleva los mandos." : j.Guia, 13, TextAnchor.MiddleCenter, true, el ? 3 : 0); yG += al + 5; }
            float ry = pa ? yG : y0; ry = Radio(rx, ry, rw); Lista(rx, ry, rw); Senal();
            // izquierda: gas, aerofrenos, flaps, tren y freno
            ui.Regla(RGas(), gas, $"{gas * 100:F0}"); ui.Texto(new Rect(iz - 8, b - 280, 56, 14), "Gas", 11, TextAnchor.MiddleCenter, true, 2); int f = 0; for (int k = 1; k < 4; k++) if (a.Ctl.Flaps > Avion737.Flaps[k] - .05) f = k; float bx = iz + 54;
            ui.Boton("aero", new Rect(bx, b - 229, 92, 44), "Aerofrenos", a.Ctl.Aerofrenos > .5, 14, a.Ctl.Aerofrenos > .5 || a.Aerofrenos > .5 ? "Afuera" : "Guardados"); ui.Tarjeta(new Rect(bx, b - 176, 92, 44)); ui.Boton("fmen", new Rect(bx + 3, b - 173, 27, 38), "−", false, 17); ui.Texto(new Rect(bx + 30, b - 173, 32, 14), "Flaps", 9, TextAnchor.MiddleCenter, false, 1); ui.Texto(new Rect(bx + 30, b - 160, 32, 24), Avion737.FlapsNombre[f], 16, TextAnchor.MiddleCenter, true); ui.Boton("fmas", new Rect(bx + 62, b - 173, 27, 38), "+", false, 17);
            ui.Boton("tren", new Rect(bx, b - 123, 92, 44), "Tren", a.Ctl.Tren > .5, 14, System.Math.Abs(a.Tren - a.Ctl.Tren) > .03 ? "Moviendo" : a.Ctl.Tren > .5 ? "Abajo" : "Arriba"); ui.Boton("freno", new Rect(bx, b - 70, 92, 44), "Freno", ui.Aprieta("freno") || j.Freno > 0, 14, a.Ctl.Park ? "Puesto" : "Mantén");
            // derecha: palanca y, junto, lo que pida el vuelo
            var c = Centro(); ui.Palanca(new Rect(c.x - 66, c.y - 66, 132, 132), px, py); Rect Uno = pa ? new Rect(c.x - 66, b - 226, 63, 48) : new Rect(c.x - 170, b - 70, 92, 44), Dos = pa ? new Rect(c.x + 3, b - 226, 63, 48) : new Rect(c.x - 170, b - 123, 92, 44);
            if (r == null) { if (j.Modo != Modo.Aterrizaje && j.Modo != Modo.Cancun) ui.Boton("auto", Uno, pa ? "Piloto" : "Piloto autom.", j.Auto.Puesto, pa ? 11 : 14, j.Auto.Puesto ? "Prendido" : "Apagado"); if (Puede()) ui.Boton("rapido", Dos, "Tiempo", rapido, pa ? 12 : 14, rapido ? "× 12" : "Normal"); }
            else if (r.Pedales) { var R1 = pa ? Uno : new Rect(c.x - 178, b - 78, 48, 56); var R2 = pa ? Dos : new Rect(c.x - 126, b - 78, 48, 56); ui.Boton("pieI", R1, "Pedal", pie < -.2f, 14, "Izq"); ui.Boton("pieD", R2, "Pedal", pie > .2f, 14, "Der"); }
            else if (r.Boton != null) ui.Boton("accion", pa ? new Rect(c.x - 66, b - 226, 132, 48) : new Rect(c.x - 170, b - 78, 92, 56), r.Boton, true, 17);
            if (r is Corazon k2) { float q = pa ? 0 : 0; ui.Tarjeta(new Rect(iz, y0 + (pa ? 0 : 36) + q, pa ? 0 : 142, pa ? 0 : 26)); if (!pa) ui.Texto(new Rect(iz, y0 + 36, 142, 26), k2.Queda > 0 ? $"Quedan {(int)k2.Queda / 60}:{(int)k2.Queda % 60:00}" : "Vas tarde", 13, TextAnchor.MiddleCenter, true, k2.Queda < 60 ? 3 : 0); }
        }

        /// <summary>Lo que se oye y, si toca contestar, las opciones. Devuelve dónde sigue lo de abajo.</summary>
        float Radio(float x, float y, float rw)
        {
            if (dicho == "" && actual == null) return y; float al = ui.Alto(dicho, 12, rw - 20); int n = actual?.Opciones != null ? orden.Count : 0; var hs = new float[n]; float tot = 24 + al + 8; for (int k = 0; k < n; k++) { hs[k] = ui.Alto(actual.Opciones[orden[k]], 11, rw - 34) + 12; tot += hs[k] + 5; } if (n > 0) tot += 3; ui.Tarjeta(new Rect(x, y, rw, tot)); ui.Texto(new Rect(x + 10, y + 5, rw - 20, 15), n > 0 ? quien + "  ·  contesta" : quien, 10, TextAnchor.MiddleLeft, true, 3); ui.Texto(new Rect(x + 10, y + 21, rw - 20, al + 2), dicho, 12, TextAnchor.UpperLeft); float yy = y + 27 + al; for (int k = 0; k < n; k++) { ui.Boton("op" + k, new Rect(x + 8, yy, rw - 16, hs[k]), "", false); ui.Texto(new Rect(x + 17, yy, rw - 34, hs[k]), actual.Opciones[orden[k]], 11, TextAnchor.MiddleLeft); yy += hs[k] + 5; } return y + tot + 6;
        }
        /// <summary>La lista de emergencia: solo el renglón que toca y el que sigue, para no tapar el vuelo.</summary>
        void Lista(float x, float y, float rw)
        {
            var l = j.R?.Lista; if (l == null || l.Completa) return; int v = l.Va; var t = l.L[v]; bool bot = t.Op != null || t.Hace != null; float h = 30 + (bot ? t.Op != null ? 62 : 42 : 26) + (v + 1 < l.L.Count ? 20 : 4); ui.Tarjeta(new Rect(x, y, rw, h), 10, .96f); ui.Texto(new Rect(x + 10, y + 6, rw - 70, 18), l.Titulo, 12, TextAnchor.MiddleLeft, true, 3); ui.Texto(new Rect(x + rw - 70, y + 6, 60, 18), $"{v + 1} de {l.L.Count}", 11, TextAnchor.MiddleRight, false, 1); float yy = y + 28;
            if (t.Op != null) { ui.Texto(new Rect(x + 10, yy, rw - 20, 18), t.T, 13, TextAnchor.MiddleLeft, true); float q = (rw - 26) / t.Op.Length; for (int i = 0; i < t.Op.Length; i++) ui.Boton("li" + i, new Rect(x + 10 + i * (q + 6), yy + 21, q, 36), t.Op[i], false, 13); yy += 62; } else if (t.Hace != null) { ui.Boton("li0", new Rect(x + 10, yy, rw - 20, 36), t.T, true, 13); yy += 42; } else { ui.Texto(new Rect(x + 10, yy, rw - 20, 22), t.T, 14, TextAnchor.MiddleLeft, true); yy += 26; }
            if (v + 1 < l.L.Count) ui.Texto(new Rect(x + 10, yy - 2, rw - 20, 16), "Sigue: " + l.L[v + 1].T, 10, TextAnchor.MiddleLeft, false, 1);
        }
        /// <summary>Hacia dónde queda lo que buscas: el aro que sigue o el lugar de la foto.</summary>
        void Senal()
        {
            var r = j.R; if (r == null) return; var L = r.Lugar; string que = L?.que; double n, e, h; if (L != null) { (n, e, h, _) = L.Value; } else { Aro a = null; foreach (var q in r.Aros) if (!q.Pasado) { a = q; break; } if (a == null) return; n = a.N; e = a.E; h = a.H; que = "Aro"; }
            bool ve = EnPantalla(n, e, h, out var p); if (r.Visor && camara != null && !camara.adentro) { var q = Visor(); foreach (var (x, y, sx, sy) in new[] { (q.x, q.y, 1, 1), (q.xMax, q.y, -1, 1), (q.x, q.yMax, 1, -1), (q.xMax, q.yMax, -1, -1) }) { ui.Raya(new Rect(sx > 0 ? x : x - 26, sy > 0 ? y : y - 3, 26, 3), Color.white, 1); ui.Raya(new Rect(sx > 0 ? x : x - 3, sy > 0 ? y : y - 26, 3, 26), Color.white, 1); } }
            if (ve && p.x > 20 && p.x < ui.W - 20 && p.y > 20 && p.y < ui.H - 20) { if (L != null) { bool ab = p.y < (ui.Parado ? 290 : 170); ui.Raya(new Rect(p.x - .75f, ab ? p.y + 4 : p.y - 34, 1.5f, 30), Color.white); var q = new Rect(p.x - 80, ab ? p.y + 34 : p.y - 56, 160, 22); ui.Tarjeta(q, 11, .9f); ui.Texto(q, que, 11, TextAnchor.MiddleCenter, true); } return; }
            double g = M.Dif(System.Math.Atan2(e - pe, n - pn), j.Av.O.Rumbo) / M.D2R; if (System.Math.Abs(g) < 24) return; float yy = ui.H * .40f; string s = L != null ? "Foto" : que; if (g < 0) { ui.Tarjeta(new Rect(ui.Izq + 168, yy, 66, 26), 13); ui.Texto(new Rect(ui.Izq + 168, yy, 66, 26), "‹ " + s, 13, TextAnchor.MiddleCenter, true, 3); } else { ui.Tarjeta(new Rect(ui.W - ui.Der - 234, yy, 66, 26), 13); ui.Texto(new Rect(ui.W - ui.Der - 234, yy, 66, 26), s + " ›", 13, TextAnchor.MiddleCenter, true, 3); }
        }

        // ---------- menú
        void Menu()
        {
            bool pa = ui.Parado; float iz = ui.Izq + 10, y = 8 + ui.Arr, w = pa ? ui.W - 20 : Mathf.Min(570, ui.W - ui.Izq - ui.Der - 20), h = Bajo - 8 - y; if (hoja != "Bitácora") { int c0 = Retos.Todos.FindAll(q => q.Grupo == hoja).Count; h = Mathf.Min(h, (pa && libro.Sigue != null ? 52 : 0) + 106 + (pa ? c0 * 73 : (c0 + 1) / 2 * 69) + (Application.isMobilePlatform ? 0 : teclas ? 40 : 30)); } float fin = y + h; ui.Tapa("nada", new Rect(0, 0, ui.W, ui.H)); ui.Tarjeta(new Rect(iz, y, w, h), 14, .95f); float x = iz + 14, an = w - 28; y += 10;
            ui.Texto(new Rect(x, y, an, 26), "LANDORISCO", 22, TextAnchor.MiddleLeft, true); ui.Texto(new Rect(x, y + 25, an * .5f, 15), libro.Rango, 11, TextAnchor.MiddleLeft, false, 1); var s = libro.Sigue; float yb = y;
            if (s != null) { var f = Retos.Ficha(libro.Toca); var r = pa ? new Rect(x, y + 48, an, 46) : new Rect(x + an - 262, y, 262, 42); ui.Boton("toca", r, "", true); ui.Texto(new Rect(r.x + 12, r.y + 4, r.width - 24, 15), $"Tu carrera: {s.T.ToLower()}", 10, TextAnchor.MiddleLeft, false, 2); ui.Texto(new Rect(r.x + 12, r.y + 19, r.width - 24, 20), f.T, 15, TextAnchor.MiddleLeft, true, 2); if (pa) y += 52; } y += 50;
            var gs = new List<string>(Retos.Grupos) { "Bitácora" }; float gw = (an - 4 * 5) / 5; for (int i = 0; i < 5; i++) ui.Boton("g-" + gs[i], new Rect(x + i * (gw + 5), y, gw, 30), gs[i] == "Emergencias" && pa ? "Emerg." : gs[i], hoja == gs[i], pa ? 11 : 12); y += 38;
            if (hoja == "Bitácora") { Bitacora(x, y, an, Bajo - 16 - y); return; }
            int col = pa ? 1 : 2, k = 0; float cw = (an - (col - 1) * 7) / col, ch = pa ? 66 : 62; foreach (var f in Retos.Todos) if (f.Grupo == hoja) { var r = new Rect(x + k % col * (cw + 7), y + k / col * (ch + 7), cw, ch); ui.Boton("v-" + f.Id, r, ""); int m = libro.De(f.Id); ui.Texto(new Rect(r.x + 12, r.y + 6, cw - (m > 0 ? 62 : 24), 20), f.T, 15, TextAnchor.MiddleLeft, true); ui.Texto(new Rect(r.x + 12, r.y + 27, cw - 24, ch - 30), f.D, 11, TextAnchor.UpperLeft, false, 1); if (m > 0) ui.Texto(new Rect(r.xMax - 52, r.y + 6, 40, 20), m.ToString(), 15, TextAnchor.MiddleRight, true, 3); k++; }
            y += (k + col - 1) / col * (ch + 7) + 2; if (!Application.isMobilePlatform) { if (teclas) ui.Texto(new Rect(x, y, an - 92, 62), "Flechas o WASD: palanca (abajo jala)  ·  E y Q: gas  ·  F y R: flaps  ·  G: tren  ·  V: aerofrenos  ·  Espacio: freno\nZ y X: pedales  ·  P: piloto automático  ·  C: vista  ·  T: adelantar  ·  Enter: acción  ·  1, 2, 3: contestar", 10, TextAnchor.UpperLeft, false, 1); ui.Boton("teclas", new Rect(x + an - 84, fin - 32, 84, 24), teclas ? "Ocultar" : "Ver teclas", false, 11); }
        }
        void Bitacora(float x, float y, float an, float h)
        {
            if (libro.Vuelos == 0) { ui.Texto(new Rect(x, y + 10, an, 40), "Todavía no hay vuelos. Al terminar uno, aquí se apunta solo.", 13, TextAnchor.UpperLeft, false, 1); return; } int i = 0; float q = an / 4; foreach (var (t, v) in new[] { ("horas", $"{(int)libro.Minutos / 60}:{(int)libro.Minutos % 60:00}"), ("vuelos", libro.Vuelos.ToString()), ("aterrizajes", libro.Aterrizajes.ToString()), ("tu toque más suave", libro.Suave < 0 ? "—" : libro.Suave + " p/min") }) { ui.Texto(new Rect(x + i * q, y, q, 24), v, 17, TextAnchor.MiddleLeft, true); ui.Texto(new Rect(x + i * q, y + 22, q, 14), t, 10, TextAnchor.MiddleLeft, false, 1); i++; } y += 44; h -= 44;
            int cab = Mathf.Max(1, (int)((h - 34) / 27)), tot = libro.Libro.Count; pagina = Mathf.Clamp(pagina, 0, (tot - 1) / cab); long hoy = System.DateTime.Now.Ticks / System.TimeSpan.TicksPerDay; for (int k = pagina * cab; k < Mathf.Min(tot, (pagina + 1) * cab); k++) { var a = libro.Libro[k]; var f = Retos.Ficha(a.Id); long d = hoy - a.Dia; ui.Raya(new Rect(x, y + 26, an, 1), new Color(0, 0, 0, .08f)); ui.Texto(new Rect(x, y, an * .46f, 26), f != null ? f.T : a.Id, 12, TextAnchor.MiddleLeft, true); ui.Texto(new Rect(x + an * .47f, y, an * .18f, 26), d <= 0 ? "hoy" : d == 1 ? "ayer" : $"hace {d} días", 11, TextAnchor.MiddleLeft, false, 1); ui.Texto(new Rect(x + an * .65f, y, an * .15f, 26), $"{a.Min:F0} min", 11, TextAnchor.MiddleLeft, false, 1); ui.Texto(new Rect(x + an * .78f, y, an * .22f, 26), a.Choque ? "Accidente" : a.Puntos < 0 ? "—" : a.Puntos + " de 100", 12, TextAnchor.MiddleRight, true, a.Choque ? 1 : 3); y += 27; }
            if (tot > cab) { if (pagina > 0) ui.Boton("menos", new Rect(x, Bajo - 44, 90, 26), "Más nuevos", false, 11); if ((pagina + 1) * cab < tot) ui.Boton("mas", new Rect(x + 96, Bajo - 44, 90, 26), "Más viejos", false, 11); }
        }
        void Pausa()
        {
            float cx = ui.W / 2, y = ui.H / 2 - 98; ui.Tapa("nada", new Rect(0, 0, ui.W, ui.H)); ui.Tarjeta(new Rect(cx - 130, y, 260, 196), 16, .97f); ui.Texto(new Rect(cx - 120, y + 12, 240, 26), "En pausa", 19, TextAnchor.MiddleCenter, true); ui.Boton("sigue", new Rect(cx - 106, y + 48, 212, 38), "Seguir", true, 15); ui.Boton("otra", new Rect(cx - 106, y + 94, 212, 38), "Empezar de nuevo", false, 14); ui.Boton("menu", new Rect(cx - 106, y + 140, 212, 38), "Salir al menú", false, 14);
        }
        void Final()
        {
            bool fo = fotos.Count > 0; float w = Mathf.Min(420, ui.W - 24), cx = ui.W / 2, an = w - 32, hn = 0; foreach (var n in j.Notas) hn += ui.Alto(n, 12, an) + 4; if (fo) hn = 0; float h = 122 + hn + (j.Choque ? -34 : 0) + (gano != null ? 50 : 0) + (fo ? 92 : 0); float y = Mathf.Max(6 + ui.Arr, (ui.H - h) / 2); ui.Tapa("nada", new Rect(0, 0, ui.W, ui.H)); ui.Tarjeta(new Rect(cx - w / 2, y, w, h), 16, .97f); float x = cx - w / 2 + 16;
            ui.Texto(new Rect(x, y + 10, an, 28), j.Fin, 20, TextAnchor.MiddleCenter, true); y += 40; if (!j.Choque) { float q = Mathf.Clamp01(tFin / .7f); q = 1 - (1 - q) * (1 - q) * (1 - q); ui.Texto(new Rect(x, y - 2, an, 32), $"{j.Puntos * q:F0} de 100", 25, TextAnchor.MiddleCenter, true, 3); y += 34; }
            if (fo) { float q = (an - 18) / 4; var L = (j.R as Fotografo)?.Fotos; for (int i = 0; i < fotos.Count && i < 4; i++) { var r = new Rect(x + i * (q + 6), y, q, 60); ui.Foto(r, fotos[i]); if (L != null && i < L.Count) ui.Texto(new Rect(r.x, r.yMax + 2, q, 26), $"{L[i].T} {L[i].N}", 9, TextAnchor.UpperCenter, false, 1); } y += 92; } else foreach (var n in j.Notas) { float al = ui.Alto(n, 12, an); ui.Texto(new Rect(x, y, an, al + 2), n, 12, TextAnchor.UpperCenter, false, 1); y += al + 4; }
            if (gano != null) { ui.Raya(new Rect(x, y + 4, an, 40), new Color(Interfaz.Acento.r, Interfaz.Acento.g, Interfaz.Acento.b, .13f), 9); ui.Texto(new Rect(x + 8, y + 4, an - 16, 40), gano.Gana, 13, TextAnchor.MiddleCenter, true, 3); y += 50; }
            bool sig = gano != null && libro.Toca != null, rep = cinta.Cuantos > 20; int nb = 2 + (rep ? 1 : 0), kb = 0; float bw = (an - (nb - 1) * 8) / nb; ui.Boton(sig ? "sig" : "otra", new Rect(x + kb++ * (bw + 8), y + 6, bw, 36), sig ? "Sigue" : "Otra vez", true, 14); if (rep) ui.Boton("rep", new Rect(x + kb++ * (bw + 8), y + 6, bw, 36), "Repetición", false, 13); ui.Boton("menu", new Rect(x + kb * (bw + 8), y + 6, bw, 36), "Menú", false, 14);
        }
    }
}
