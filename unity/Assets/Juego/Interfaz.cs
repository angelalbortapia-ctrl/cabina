using System;
using System.Collections.Generic;
using UnityEngine;

namespace Landorisco.Juego
{
    /// <summary>Dedos, ratón y teclas; y los dibujos planos de encima. Todo se mide en una pantalla cuyo lado corto es de 390, parada o acostada.</summary>
    public class Interfaz
    {
        struct Zona { public string Id; public Rect R; } struct Dedo { public Vector2 P; public bool Baja, Sube; }
        readonly List<Zona> zonas = new List<Zona>(), listas = new List<Zona>(); readonly Dictionary<int, string> due = new Dictionary<int, string>(); readonly Dictionary<int, Vector2> ult = new Dictionary<int, Vector2>(); readonly Dictionary<int, Dedo> dedos = new Dictionary<int, Dedo>(); readonly HashSet<string> toques = new HashSet<string>(), fijos = new HashSet<string>();
        public float E => Mathf.Min(Screen.width, Screen.height) / 390f; public float W => Screen.width / E; public float H => Screen.height / E; public bool Parado => Screen.height > Screen.width; public float Arr => (Screen.height - Screen.safeArea.yMax) / E; public float Aba => Screen.safeArea.yMin / E; public float Izq => Screen.safeArea.xMin / E; public float Der => (Screen.width - Screen.safeArea.xMax) / E; public Vector2 Mira; public float Pellizca; /// <summary>Un toque corto fuera de los botones, en este cuadro.</summary>
        public Vector2? Golpe; readonly Dictionary<int, (Vector2 p, float t)> ini = new Dictionary<int, (Vector2, float)>();
        readonly Dictionary<string, Vector2> dedoEn = new Dictionary<string, Vector2>(); Vector2? dos;

        /// <summary>Una vez por cuadro, antes de leer nada.</summary>
        public void Lee()
        {
            toques.Clear(); fijos.Clear(); dedoEn.Clear(); dedos.Clear(); Mira = Vector2.zero; Pellizca = 0; Golpe = null; Vector2 A(Vector2 p) => new Vector2(p.x / E, (Screen.height - p.y) / E);
            if (Input.touchCount > 0) for (int i = 0; i < Input.touchCount; i++) { var t = Input.GetTouch(i); dedos[t.fingerId] = new Dedo { P = A(t.position), Baja = t.phase == TouchPhase.Began, Sube = t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled }; }
            else if (Input.GetMouseButton(0) || Input.GetMouseButtonUp(0)) dedos[-1] = new Dedo { P = A(Input.mousePosition), Baja = Input.GetMouseButtonDown(0), Sube = Input.GetMouseButtonUp(0) };
            int sueltos = 0; Vector2 a = default, b = default;
            foreach (var kv in dedos)
            {
                var d = kv.Value; if (d.Baja) { string id = ""; for (int i = listas.Count - 1; i >= 0; i--) if (listas[i].R.Contains(d.P)) { id = listas[i].Id; break; } due[kv.Key] = id; if (id != "") toques.Add(id); ult[kv.Key] = d.P; ini[kv.Key] = (d.P, Time.unscaledTime); }
                if (!due.TryGetValue(kv.Key, out var q)) continue; if (q != "") { fijos.Add(q); dedoEn[q] = d.P; } else { if (sueltos++ == 0) { a = d.P; Mira = d.P - ult[kv.Key]; } else b = d.P; } ult[kv.Key] = d.P; if (d.Sube) { if (q == "" && dedos.Count == 1 && ini.TryGetValue(kv.Key, out var z) && Time.unscaledTime - z.t < .35f && (z.p - d.P).magnitude < 9) Golpe = d.P; due.Remove(kv.Key); ult.Remove(kv.Key); }
            }
            if (sueltos >= 2) { Mira = Vector2.zero; var v = b - a; if (dos != null) Pellizca = dos.Value.magnitude - v.magnitude; dos = v; } else dos = null; Pellizca -= Input.mouseScrollDelta.y * 6; if (dedos.Count == 0) { due.Clear(); ult.Clear(); }
        }
        public bool Toco(string id) => toques.Contains(id); public bool Aprieta(string id) => fijos.Contains(id); public bool Donde(string id, out Vector2 p) => dedoEn.TryGetValue(id, out p);

        // ---------- dibujo
        static readonly Color Hoja = new Color(.965f, .96f, .94f, .93f), Tinta = new Color(.05f, .16f, .19f), Suave = new Color(.33f, .42f, .45f), Marca = new Color(.05f, .23f, .27f), Cobre = new Color(.72f, .36f, .15f); GUIStyle st; bool pinta; /// <summary>Dentro de la cabina todo va en vidrio delgado, para que se vea lo de atrás.</summary>
        public bool Vidrio; static readonly Color Cristal = new Color(.05f, .09f, .11f, .50f), Luz = new Color(1, .74f, .46f);
        public void Empieza() { GUI.matrix = Matrix4x4.Scale(new Vector3(E, E, 1)); Vidrio = false; pinta = Event.current.type == EventType.Repaint; if (pinta) zonas.Clear(); if (st == null) st = new GUIStyle(GUI.skin.label) { wordWrap = true, padding = new RectOffset(0, 0, 0, 0), margin = new RectOffset(0, 0, 0, 0) }; }
        public void Acaba() { if (pinta) { listas.Clear(); listas.AddRange(zonas); } }
        static void Caja(Rect r, Color c, float ra) => GUI.DrawTexture(r, Texture2D.whiteTexture, ScaleMode.StretchToFill, true, 0, c, 0, ra);
        public void Tarjeta(Rect r, float ra = 10, float alfa = .93f) { if (pinta && Vidrio) Caja(r, Cristal, ra); else if (pinta) { Caja(new Rect(r.x, r.y + 1.5f, r.width, r.height), new Color(0, 0, 0, .16f * alfa), ra); Caja(r, new Color(Hoja.r, Hoja.g, Hoja.b, alfa), ra); } }
        /// <summary>Las letras se dibujan a su tamaño real en pixeles: agrandarlas con la matriz las deja borrosas.</summary>
        public void Texto(Rect r, string s, int z = 13, TextAnchor a = TextAnchor.MiddleCenter, bool fuerte = false, int tono = 0) { if (!pinta) return; float e = E; st.fontSize = Mathf.RoundToInt(z * e); st.alignment = a; st.fontStyle = fuerte ? FontStyle.Bold : FontStyle.Normal; st.normal.textColor = Vidrio ? tono == 1 ? new Color(.84f, .89f, .91f, .85f) : tono == 3 ? Luz : Color.white : tono == 1 ? Suave : tono == 2 ? Color.white : tono == 3 ? Cobre : Tinta; var m = GUI.matrix; GUI.matrix = Matrix4x4.identity; st.Draw(new Rect(r.x * e, r.y * e, r.width * e, r.height * e), s, false, false, false, false); GUI.matrix = m; }
        public float Alto(string s, int z, float w) { float e = E; st.fontSize = Mathf.RoundToInt(z * e); st.fontStyle = FontStyle.Normal; return st.CalcHeight(new GUIContent(s), w * e) / e; }
        /// <summary>Botón; prendido va en color. Se entera del toque en Toco(id).</summary>
        public void Boton(string id, Rect r, string s, bool on = false, int z = 12, string abajo = null)
        {
            if (!pinta) return; zonas.Add(new Zona { Id = id, R = new Rect(r.x - 3, r.y - 3, r.width + 6, r.height + 6) }); bool ap = Aprieta(id); if (Vidrio) Caja(r, on ? new Color(.10f, .40f, .46f, .88f) : ap ? new Color(.3f, .38f, .41f, .8f) : Cristal, 8); if (Vidrio) GUI.DrawTexture(r, Texture2D.whiteTexture, ScaleMode.StretchToFill, true, 0, new Color(1, 1, 1, .20f), .8f, 8); else { Caja(new Rect(r.x, r.y + 1.5f, r.width, r.height), new Color(0, 0, 0, .15f), 9); Caja(r, on ? Marca : ap ? new Color(.86f, .84f, .79f, .97f) : new Color(1, 1, .995f, .96f), 9); }
            if (abajo == null) Texto(r, s, z, TextAnchor.MiddleCenter, true, on ? 2 : 0); else { Texto(new Rect(r.x, r.y + 4, r.width, r.height * .42f), s, 10, TextAnchor.MiddleCenter, false, on ? 2 : 1); Texto(new Rect(r.x, r.y + r.height * .44f, r.width, r.height * .46f), abajo, z, TextAnchor.MiddleCenter, true, on ? 2 : 0); }
        }
        /// <summary>Velo de color sobre toda la pantalla: para fundir, avisar o tomar la foto.</summary>
        public void Velo(Color c) { if (pinta && c.a > .004f) GUI.DrawTexture(new Rect(0, 0, W, H), Texture2D.whiteTexture, ScaleMode.StretchToFill, true, 0, c, 0, 0); }
        public void Raya(Rect r, Color c, float ra = 0) { if (pinta) Caja(r, c, ra); }
        public void Foto(Rect r, Texture t) { if (pinta && t != null) GUI.DrawTexture(r, t, ScaleMode.ScaleAndCrop, true, 0, Color.white, 0, 6); }
        public static Color Fuerte => Marca; public static Color Acento => Cobre;
        public void Tapa(string id, Rect r) { if (pinta) zonas.Add(new Zona { Id = id, R = r }); }
        public void Palanca(Rect r, float x, float y) { if (!pinta) return; Tapa("palanca", new Rect(r.x - 14, r.y - 14, r.width + 28, r.height + 28)); float m = r.width / 2; Caja(r, Vidrio ? new Color(.9f, .95f, 1, .13f) : new Color(Hoja.r, Hoja.g, Hoja.b, .42f), m); Caja(new Rect(r.x + m - 1, r.y + 10, 2, r.height - 20), new Color(0, 0, 0, .10f), 1); Caja(new Rect(r.x + 10, r.y + m - 1, r.width - 20, 2), new Color(0, 0, 0, .10f), 1); var c = new Rect(r.x + m - 23 + x * (m - 20), r.y + m - 23 + y * (m - 20), 46, 46); Caja(new Rect(c.x, c.y + 2, 46, 46), new Color(0, 0, 0, .2f), 23); Caja(c, Vidrio ? new Color(.85f, .92f, .95f, .55f) : Marca, 23); }
        public void Regla(Rect r, float v, string s) { if (!pinta) return; Tapa("gas", new Rect(r.x - 12, r.y - 10, r.width + 24, r.height + 20)); Tarjeta(r, r.width / 2, .8f); float h = (r.height - r.width) * v; Caja(new Rect(r.x + 5, r.yMax - r.width + 5 - h, r.width - 10, h + r.width - 10), new Color(Cobre.r, Cobre.g, Cobre.b, .35f), r.width / 2 - 5); var c = new Rect(r.x + 3, r.yMax - r.width + 3 - h, r.width - 6, r.width - 6); Caja(c, Vidrio ? new Color(.10f, .40f, .46f, .95f) : Marca, c.width / 2); Texto(c, s, 12, TextAnchor.MiddleCenter, true, 2); }
    }
}
