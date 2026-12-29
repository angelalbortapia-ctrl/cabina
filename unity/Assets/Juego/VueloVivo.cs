using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Landorisco.Juego
{
    /// <summary>El juego: mandos, radio, cámara y lo que se guarda. Las cuentas del vuelo van en Partida; lo que se dibuja encima, en Tablas.</summary>
    public partial class VueloVivo : MonoBehaviour
    {
        public Transform avion, mundo, cancun; public TableroVivo tablero; public CamaraLibre camara; public Palancas palancas; public Sonido sonido; public TextAsset relieve, camino; public AudioClip[] voces; public Superficies superficies; public Superficies[] suOtros; public Material aroSigue, aroLuego, humo; public Transform[] otros;
        enum Donde { Menu, Volando, Pausa, Final, Repite }
        Partida j; Donde va = Donde.Menu; readonly Interfaz ui = new Interfaz(); readonly Adornos ad = new Adornos(); readonly Cinta cinta = new Cinta(); Cuaderno libro; Trafico traf; string id = "des"; float px, py, pie, gas, pinta, oye, tDicho, velo, chispa, tFin, repite; double resto; Mensaje actual; string dicho = "", quien = ""; bool rapido, tierra = true, sinHud, urgente; int campana, brinco; Paso gano; readonly List<int> orden = new List<int>(); readonly List<Texture2D> fotos = new List<Texture2D>();
        // dónde está el avión que se ve: el del vuelo o el de la repetición
        double pn, pe, ph; Vector3 adelante = Vector3.forward, arriba = Vector3.up; bool conTren = true;

        void Awake() { Application.targetFrameRate = 60; Screen.sleepTimeout = SleepTimeout.NeverSleep; libro = Cuaderno.Lee(PlayerPrefs.GetString("cuaderno", "")); }
        void Nueva(string que)
        {
            id = que; j = Retos.Empieza(que, relieve != null ? relieve.bytes : null, System.Environment.TickCount, camino != null ? camino.bytes : null, libro != null ? libro.De(que) : 0); rapido = false; sonido?.Calla(); gas = (float)j.Av.Ctl.Gas; px = py = pie = 0; resto = 0; oye = .5f; actual = null; dicho = ""; tierra = j.Av.O.Tierra; campana = j.Campana; brinco = j.Brinco; gano = null; tFin = 0; velo = 1; cinta.Limpia(); ad.Limpia(); foreach (var f in fotos) if (f != null) Destroy(f); fotos.Clear(); if (traf == null) traf = new Trafico(j.Plan); Postura();
        }
        void Postura() { pn = j.Av.Pos[0]; pe = j.Av.Pos[1]; ph = -j.Av.Pos[2]; Gira(j.Av.O.R); conTren = j.Av.Tren > .05; }
        void Gira(double[] r) { var a = new Vector3((float)r[3], (float)-r[6], (float)r[0]); if (a.sqrMagnitude > .1f) { adelante = a; arriba = new Vector3((float)-r[5], (float)r[8], (float)-r[2]); } }
        /// <summary>Unity usa x al este, y arriba, z al norte. El origen viaja con el avión: así no tiembla a mil kilómetros.</summary>
        Vector3 Aqui(double n, double e, double h) => new Vector3((float)(e - pe), (float)(h - ph), (float)(n - pn));
        public Vector3 Lugar() { if (j == null) Nueva("des"); return Aqui(0, 0, j.Plan.Sale.Elev); }
        public Vector3 LugarCancun() { if (j == null) Nueva("des"); var (n, e) = j.Plan.Mapa.A(21.036, -86.8765); return Aqui(n, e, 0); }
        public float Rumbo() { if (j == null) Nueva("des"); return (float)(j.Av.O.Rumbo / M.D2R); }

        void Vuela(string que) { Nueva(que); va = Donde.Volando; if (j.R != null && j.R.Visor) camara?.PonteFoto(); else camara?.Ponte(true); sonido?.Clic(); }
        void AlMenu() { Apunta(); va = Donde.Menu; velo = .6f; sonido?.Calla(); }
        bool apuntado; /// <summary>Todo vuelo de más de un minuto se apunta; los terminados, siempre.</summary>
        void Apunta() { if (apuntado || j == null || libro == null || j.Fin == null && j.T < 60) return; apuntado = true; int fpm = j.Fin != null && !j.Choque && j.Av.O.Tierra && j.Av.Toques.Count > 0 ? (int)System.Math.Abs(j.Av.Toques[0].Fpm) : -1; gano = libro.Apunta(id, j.T, j.Fin != null ? j.Puntos : -1, j.Choque, fpm, j.Inst != null ? j.Inst.Veces : 0, System.DateTime.Now.Ticks / System.TimeSpan.TicksPerDay); PlayerPrefs.SetString("cuaderno", libro.Escribe()); PlayerPrefs.Save(); }

        void Update()
        {
            if (libro == null) Awake(); if (j == null) Nueva("des"); ui.Lee(); float dt = Mathf.Min(Time.deltaTime, .1f), ud = Mathf.Min(Time.unscaledDeltaTime, .1f); velo = Mathf.MoveTowards(velo, 0, ud * 2.6f); chispa = Mathf.MoveTowards(chispa, 0, ud * 3); bool para = va != Donde.Volando;
            switch (va)
            {
                case Donde.Menu: EnMenu(); if (va == Donde.Menu) camara?.Pasea(4.5f); break;
                case Donde.Pausa: if (ui.Toco("sigue") || Input.GetKeyDown(KeyCode.Escape)) va = Donde.Volando; else if (ui.Toco("otra")) { Apunta(); Empieza(id); } else if (ui.Toco("menu")) AlMenu(); break;
                case Donde.Final: tFin += ud; if (ui.Toco("otra") || Input.GetKeyDown(KeyCode.Return)) Empieza(id); else if (ui.Toco("sig") && gano != null && libro.Toca != null) Empieza(libro.Toca); else if (ui.Toco("rep") && cinta.Cuantos > 20) { va = Donde.Repite; repite = 0; velo = .6f; } else if (ui.Toco("menu") || Input.GetKeyDown(KeyCode.Escape)) AlMenu(); break;
                case Donde.Repite: repite += dt; if (repite > cinta.Dura || ui.Toco("cierra") || Input.GetKeyDown(KeyCode.Escape)) { va = Donde.Final; Postura(); camara?.Ponte(false); } else { camara?.Pasea(3); var c = cinta.En(repite); pn = c.N; pe = c.E; ph = c.H; Gira(Matriz(c)); conTren = c.Tren; } break;
                case Donde.Volando: Manda(dt); break;
            }
            if (va == Donde.Volando && !para)
            {
                j.Px = px; j.Py = py; j.Pie = pie; if (!Puede() || actual?.Opciones != null) rapido = false; resto += dt * (rapido ? 12 : 1); while (resto >= 1 / 120.0 && j.Fin == null) { resto -= 1 / 120.0; j.Paso(1 / 120.0); cinta.Graba(j.Av, 1 / 120.0); traf.Paso(1 / 120.0); } Platica(dt); Postura();
                if (j.Av.O.Tierra && !tierra) { sonido?.Toque((float)(System.Math.Abs(j.Av.Golpe?.Fpm ?? 200) / 500)); for (int i = 0; i < 14; i++) Desde(new Vector3(i % 2 == 0 ? -2.86f : 2.86f, -3, -1.4f - i * .2f), .8f, 1.5f, true); camara?.Golpea(Mathf.Clamp((float)System.Math.Abs(j.Av.Golpe?.Fpm ?? 200) / 450, .25f, 1.6f)); } tierra = j.Av.O.Tierra; Sacude(dt); if (j.Campana != campana) { campana = j.Campana; sonido?.Bien(); chispa = 1; } if (j.Brinco != brinco) { brinco = j.Brinco; velo = 1; gas = (float)j.Av.Ctl.Gas; cinta.Limpia(); ad.Limpia(); } Humea(dt);
                if (j.Fin != null) { apuntado = false; Apunta(); va = Donde.Final; tFin = 0; sonido?.Calla(); if (j.Puntos >= 60) sonido?.Bien(); if (j.Choque) velo = 1; else if (gano != null) chispa = 1; camara?.Ponte(false); }
            }
            else if (va == Donde.Menu) traf.Paso(dt);
            if ((pinta -= Time.deltaTime) < 0 && tablero != null && tablero.isActiveAndEnabled) { pinta = .03f; tablero.Pinta(j.Pantallas); }
            Coloca(); if (palancas != null && palancas.isActiveAndEnabled) palancas.Mueve(j.Av, dt); if (va == Donde.Volando && ui.Golpe != null && camara != null && camara.adentro) Toca(ui.Golpe.Value); if (camara != null) camara.Mueve(va == Donde.Menu ? Vector2.zero : ui.Mira, va == Donde.Menu ? 0 : ui.Pellizca, (float)(j.Av.Aire.Suelo(pn, pe) - ph)); ad.Aros(va == Donde.Volando || va == Donde.Pausa ? j.R?.Aros : null, Aqui, aroSigue, aroLuego); ad.Humo(va == Donde.Pausa ? 0 : dt, Aqui, Camera.main, humo); if (sonido != null) { sonido.Lleva(j.Av, camara != null && camara.adentro, va != Donde.Volando); sonido.Alarma(va == Donde.Volando && j.R != null && j.R.Fuego >= 0); }
        }
        /// <summary>Junta lo que mueve la cabeza: aceleración, gravedades, pista y aire movido. Las juntas de la pista van cada quince metros.</summary>
        float gs0 = -1, acel, junta; void Sacude(float dt)
        {
            var o = j.Av.O; float gs = (float)o.Gs; if (dt < 1e-4f || camara == null) return; if (gs0 >= 0 && !rapido) acel = Mathf.Lerp(acel, Mathf.Clamp((gs - gs0) / dt, -7, 7), 1 - Mathf.Exp(-dt * 5)); gs0 = gs; if (rapido) return; float ai = (float)(j.Turb > 0 ? System.Math.Min(1, j.Turb / .5) * .8 : 0) + (float)(j.Av.Aerofrenos * System.Math.Min(1, o.Ias / 130) * .5) * (o.Tierra ? 0 : 1) + Mathf.Clamp01((float)o.Aviso) * .5f;
            camara.Siente(dt, acel, (float)o.G, (float)o.Bola, o.Tierra ? Mathf.Min(1, gs / 65) : 0, ai + .05f); if (o.Tierra && gs > 4) { junta += gs * dt; if (junta > 15) { junta %= 15; float f = Mathf.Min(1, gs / 60); camara.Golpea(.05f + .10f * f); sonido?.Bache(.12f + .28f * f); } }
        }
        /// <summary>Dedo dentro de la cabina: la palanca del tren y la de los aerofrenos funcionan; lo demás se acerca para verlo.</summary>
        void Toca(Vector2 p)
        {
            var c = Camera.main; if (c == null) return; bool En(Transform t, Vector3 l) { if (t == null) return false; var v = c.WorldToViewportPoint(t.TransformPoint(l)); return v.z > 0 && (new Vector2(v.x * ui.W, (1 - v.y) * ui.H) - p).magnitude < 22; }
            if (palancas != null && En(palancas.tren, new Vector3(0, .040f, -.071f))) { if (j.Tren()) sonido?.Tren(); return; } if (palancas != null && En(palancas.aerofrenos, new Vector3(-.078f, .160f, .179f))) { j.Aerofrenos(); sonido?.Clic(); return; } camara.Acerca(new Vector2(p.x / ui.W, 1 - p.y / ui.H));
        }
        void Empieza(string que) { apuntado = false; Vuela(que); }
        static double[] Matriz(Cinta.Cuadro c) { double w = c.Qw, x = c.Qx, y = c.Qy, z = c.Qz, n = 1 / System.Math.Sqrt(w * w + x * x + y * y + z * z); w *= n; x *= n; y *= n; z *= n; return new[] { 1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y) }; }
        void Desde(Vector3 local, float r, float dura, bool claro = false) { if (avion == null) return; var p = avion.TransformPoint(local); ad.Sopla(pn + p.z, pe + p.x, ph + p.y, r, dura, false, claro); }
        /// <summary>Lumbre si hay fuego; un poco de humo los primeros segundos de un motor que se fue.</summary>
        float tHumo; void Humea(float dt)
        {
            if (j.R == null || avion == null) return; bool a = j.Av.Motores[0].On, b = j.Av.Motores[1].On; int f = j.R.Fuego; bool uno = !a || !b; tHumo = uno ? tHumo + dt : 0; if (f < 0 && (!uno || tHumo > 9)) return; int m = f >= 0 ? f : !a ? 0 : 1; var p = avion.TransformPoint(new Vector3(m == 0 ? -4.83f : 4.83f, -1.5f, .6f)); ad.Chorro(dt, f >= 0 ? 34 : 12, pn + p.z, pe + p.x, ph + p.y, f >= 0);
        }
        /// <summary>Adelantar solo cuando el automático ya va lejos del suelo.</summary>
        bool Puede() => j.Auto.Puesto && j.Av.O.Agl > 1500;

        void Manda(float dt)
        {
            // palanca: flechas o WASD; en pantalla, el dedo. Abajo o S jala la nariz para arriba
            float tx = (Input.GetKey(KeyCode.RightArrow) || Input.GetKey(KeyCode.D) ? 1 : 0) - (Input.GetKey(KeyCode.LeftArrow) || Input.GetKey(KeyCode.A) ? 1 : 0), ty = (Input.GetKey(KeyCode.DownArrow) || Input.GetKey(KeyCode.S) ? 1 : 0) - (Input.GetKey(KeyCode.UpArrow) || Input.GetKey(KeyCode.W) ? 1 : 0);
            if (ui.Donde("palanca", out var p)) { var c = Centro(); px = Curva((p.x - c.x) / 46); py = Curva((p.y - c.y) / 46); } else { px = Mathf.MoveTowards(px, tx * .85f, dt * (tx == 0 ? 5 : 2.4f)); py = Mathf.MoveTowards(py, ty * .85f, dt * (ty == 0 ? 5 : 2.4f)); }
            pie = Mathf.MoveTowards(pie, (Input.GetKey(KeyCode.X) || ui.Aprieta("pieD") ? 1 : 0) - (Input.GetKey(KeyCode.Z) || ui.Aprieta("pieI") ? 1 : 0), dt * 2.5f);
            float g = (Input.GetKey(KeyCode.E) ? 1 : 0) - (Input.GetKey(KeyCode.Q) ? 1 : 0); if (ui.Donde("gas", out var q)) { var r = RGas(); gas = Mathf.Clamp01((r.yMax - r.width / 2 - q.y) / (r.height - r.width)); j.Gas(gas); } else if (g != 0) { gas = Mathf.Clamp01(gas + g * dt * .55f); j.Gas(gas); } else if (j.Auto.GasPuesto || j.Inst != null && j.Inst.Lleva) gas = (float)j.Av.Ctl.Gas;
            j.Freno = ui.Aprieta("freno") || Input.GetKey(KeyCode.Space) || Input.GetKey(KeyCode.B) ? 1 : 0; if (j.Freno > 0 && j.Av.O.Tierra && gas > 0 && j.Av.O.Gs > 20 && ui.Toco("freno")) { gas = 0; j.Gas(0); }
            if (ui.Toco("fmas") || Input.GetKeyDown(KeyCode.F)) { j.Flaps(1); sonido?.Clic(); } if (ui.Toco("fmen") || Input.GetKeyDown(KeyCode.R)) { j.Flaps(-1); sonido?.Clic(); } if ((ui.Toco("tren") || Input.GetKeyDown(KeyCode.G)) && j.Tren()) sonido?.Tren(); if (ui.Toco("aero") || Input.GetKeyDown(KeyCode.V)) { j.Aerofrenos(); sonido?.Clic(); } if (ui.Toco("auto") || Input.GetKeyDown(KeyCode.P)) { j.Piloto(); sonido?.Clic(); }
            if ((ui.Toco("rapido") || Input.GetKeyDown(KeyCode.T)) && Puede()) rapido = !rapido; if (ui.Toco("vista") || Input.GetKeyDown(KeyCode.C)) { if (camara != null) { if (j.R != null && j.R.Visor) { if (camara.adentro) camara.PonteFoto(); else camara.Ponte(true); } else camara.Ponte(!camara.adentro); } } if ((ui.Toco("mira") || Input.GetKeyDown(KeyCode.Tab)) && camara != null && camara.adentro) { camara.OtraVista(); sonido?.Clic(); } if (ui.Toco("salir") || Input.GetKeyDown(KeyCode.Escape)) { va = Donde.Pausa; return; }
            if (actual != null && actual.Opciones != null) for (int i = 0; i < orden.Count; i++) if (ui.Toco("op" + i) || Input.GetKeyDown(KeyCode.Alpha1 + i)) { var m = actual; int k = orden[i]; actual = null; oye = .2f; m.Contesta(k); return; }
            var li = j.R?.Lista; if (li != null && !li.Completa) { int v = li.Va; var t = li.L[v]; if (t.Op != null) { for (int i = 0; i < t.Op.Length; i++) if (ui.Toco("li" + i) || Input.GetKeyDown(KeyCode.Alpha1 + i)) { li.Toca(v, i); sonido?.Clic(); return; } } else if (t.Hace != null && (ui.Toco("li0") || Input.GetKeyDown(KeyCode.Return))) { li.Toca(v); sonido?.Clic(); return; } }
            if (j.R != null && j.R.Boton != null && (ui.Toco("accion") || Input.GetKeyDown(KeyCode.Return))) { if (j.R.Visor) Dispara(); else j.R.Toca(); }
        }
        static float Curva(float x) { x = Mathf.Clamp(x, -1, 1); return x * (.45f + .55f * Mathf.Abs(x)); }

        // ---------- fotos
        /// <summary>El cuadro de la cámara, en medidas de la interfaz.</summary>
        Rect Visor() { float a = Mathf.Min(ui.W * .8f, ui.H * .56f * 1.4f), b = a / 1.4f; return new Rect((ui.W - a) / 2, (ui.H - b) / 2, a, b); }
        /// <summary>Dónde cae un lugar en la pantalla; falso si queda atrás.</summary>
        bool EnPantalla(double n, double e, double h, out Vector2 p) { p = Vector2.zero; var c = Camera.main; if (c == null) return false; var v = c.WorldToViewportPoint(Aqui(n, e, h)); p = new Vector2(v.x * ui.W, (1 - v.y) * ui.H); return v.z > 0; }
        void Dispara() { var l = j.R.Lugar; if (l == null) return; bool ve = EnPantalla(l.Value.n, l.Value.e, l.Value.h, out var p); var r = Visor(); sonido?.Foto(); if (j.R.Toma((p.x - r.center.x) / (r.width / 2), (p.y - r.center.y) / (r.height / 2), ve)) StartCoroutine(Retrata()); else velo = .35f; }
        IEnumerator Retrata() { sinHud = true; yield return new WaitForEndOfFrame(); var t = new Texture2D(Screen.width, Screen.height, TextureFormat.RGB24, false); t.ReadPixels(new Rect(0, 0, Screen.width, Screen.height), 0, 0); t.Apply(); fotos.Add(t); sinHud = false; velo = .8f; }

        // ---------- voces
        void Platica(float dt)
        {
            if (actual != null && actual.Opciones != null && j.Torre.Esperando != actual) actual = null; if ((tDicho -= dt) < 0 && actual == null) dicho = ""; bool ya = j.Voces.Count > 0 && !urgente && actual == null; if ((oye -= dt) > 0 && !ya) return;
            if (j.Voces.Count > 0 && actual == null) { var (de, x) = j.Voces.Dequeue(); quien = de; dicho = x; urgente = true; while (j.Copiloto.Voces.Count > 2) j.Copiloto.Voces.Dequeue(); float du = Suena(de, x); oye = du > 0 ? du + .25f : Mathf.Min(6, 1 + x.Length * .045f); tDicho = oye + 1.5f; return; } urgente = false;
            if (actual == null) { var m = j.Torre.Siguiente(); if (m != null) { quien = m.De; dicho = m.Texto; float du = Suena(m.De, m.Texto); oye = m.Opciones != null ? .1f : du > 0 ? du + .35f : Mathf.Min(7, 1 + m.Texto.Length * .045f); if (du > 0 && m.Opciones != null) m.Espera = 14 + du; tDicho = oye + 1.5f; if (m.Opciones != null) { actual = m; orden.Clear(); for (int i = 0; i < m.Opciones.Length; i++) orden.Insert(Random.Range(0, orden.Count + 1), i); } return; } }
            if (actual == null && j.Copiloto.Voces.Count > 0) { quien = "COPILOTO"; dicho = j.Copiloto.Voces.Dequeue(); float dv = Suena(quien, dicho); oye = dv > 0 ? dv + .15f : 1.3f; tDicho = oye + 1.2f; }
        }
        Dictionary<string, AudioClip> banco;
        /// <summary>Pone la grabación de la frase y dice cuánto dura; 0 si no hay.</summary>
        float Suena(string de, string texto)
        {
            if (banco == null) { banco = new Dictionary<string, AudioClip>(); if (voces != null) foreach (var c in voces) if (c != null) banco[c.name] = c; } if (sonido == null || rapido || !banco.TryGetValue(Habla.Clave(de, texto), out var v)) return 0; sonido.Habla(v, de == "COPILOTO" || de == "INSTRUCTOR"); return v.length;
        }

        void Coloca()
        {
            if (avion == null) return; avion.localPosition = Vector3.zero; avion.localRotation = Quaternion.LookRotation(adelante, arriba); if (mundo != null) mundo.position = Lugar(); if (cancun != null) cancun.position = LugarCancun(); Paisaje.AltoAvion = (float)(ph - j.Av.Aire.Suelo(pn, pe)) - 3.2f; if (superficies != null) { if (va == Donde.Repite) superficies.Quieto(conTren ? 1 : 0, Paisaje.AltoAvion); else superficies.Mueve(j.Av, Paisaje.AltoAvion, va == Donde.Pausa ? 0 : Time.deltaTime); }
            if (otros != null && traf != null) for (int i = 0; i < otros.Length && i < traf.L.Length; i++) { var o = traf.L[i]; if (otros[i] == null) continue; bool v = o.Visible && M.Hip(o.N - pn, o.E - pe) < 26000; var g = otros[i].gameObject; if (g.activeSelf != v) g.SetActive(v); if (v) { otros[i].position = Aqui(o.N, o.E, o.H); if (suOtros != null && i < suOtros.Length && suOtros[i] != null) { float al = (float)(o.H - j.Av.Aire.Suelo(o.N, o.E)) - 3.2f; suOtros[i].Quieto(al < 600 ? 1 : 0, al); } otros[i].rotation = Quaternion.Euler((float)(-o.Cab / M.D2R), (float)(o.Rumbo / M.D2R), 0); } }
        }
    }
}
