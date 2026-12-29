using System;
using UnityEngine;

namespace Landorisco.Juego
{
    /// <summary>Motores, viento, rodada y golpes, hechos con cuentas: no usa grabaciones de nadie.</summary>
    public class Sonido : MonoBehaviour
    {
        AudioSource voz, aire, ronco, silbo, viento, rueda, golpe, alarma; AudioClip cToque, cTren, cClic, cBien, cFoto, cBache; const int F = 32000;
        static AudioClip Haz(string n, double seg, Func<int, int, float> f) { int m = (int)(F * seg); var d = new float[m]; for (int i = 0; i < m; i++) d[i] = f(i, m); var c = AudioClip.Create(n, m, 1, F, false); c.SetData(d, 0); return c; }
        /// <summary>Ruido filtrado que cierra sin brinco: el final se funde con el principio.</summary>
        static AudioClip Ruido(string n, double seg, double bajo, double alto, float fuerza, int semilla)
        {
            var r = new System.Random(semilla); int m = (int)(F * seg), x = F / 2; var d = new float[m + x]; double a = 0, b = 0, c = 0, ka = 1 - Math.Exp(-6.2832 * alto / F), kb = 1 - Math.Exp(-6.2832 * bajo / F), top = 0; for (int i = 0; i < d.Length; i++) { double w = r.NextDouble() * 2 - 1; a += (w - a) * ka; c += (a - c) * ka; b += (c - b) * kb; d[i] = (float)(c - b); top = Math.Max(top, Math.Abs(d[i])); }
            return Haz(n, seg, (i, q) => { float t = i < x ? i / (float)x : 1; return (d[i] * Mathf.Sqrt(t) + (i < x ? d[m + i] * Mathf.Sqrt(1 - t) : 0)) / (float)top * fuerza; });
        }
        AudioSource Pon(AudioClip c, bool sigue = true) { var s = gameObject.AddComponent<AudioSource>(); s.clip = c; s.loop = sigue; s.volume = 0; s.spatialBlend = 0; if (sigue) s.Play(); return s; }
        /// <summary>Al conectar o quitar una diadema Unity cambia de salida y calla todo, incluidos los sonidos hechos aquí: se arman otra vez.</summary>
        void OnEnable() { AudioSettings.OnAudioConfigurationChanged += Cambio; } void OnDisable() { AudioSettings.OnAudioConfigurationChanged -= Cambio; }
        void Cambio(bool aparato) { foreach (var s in GetComponents<AudioSource>()) Destroy(s); Awake(); }
        void Awake()
        {
            ronco = Pon(Ruido("ronco", 5, 28, 210, .95f, 3)); aire = Pon(Ruido("aire", 4, 160, 1100, .7f, 12)); cBache = Haz("bache", .16, (i, m) => { double t = i / (double)F; return (float)(Math.Sin(6.2832 * 58 * t) * Math.Exp(-t * 34) + Math.Sin(6.2832 * 131 * t) * Math.Exp(-t * 60) * .35); }); viento = Pon(Ruido("viento", 5, 300, 2600, .8f, 5)); rueda = Pon(Ruido("rueda", 3, 20, 95, .95f, 9));
            silbo = Pon(Haz("silbo", 2, (i, m) => { double t = i / (double)F; float v = 0; foreach (var (h, a) in new[] { (420, .5), (840, .26), (1263, .16), (2105, .10), (2940, .05) }) v += (float)(a * Math.Sin(6.283185307 * h * t + .6 * Math.Sin(6.283185307 * 3 * t))); return v * .5f; })); golpe = Pon(null, false); golpe.volume = 1; voz = Pon(null, false); voz.priority = 0; var r = new System.Random(2);
            cToque = Haz("toque", .7, (i, m) => { double t = i / (double)F; return (float)((Math.Sin(6.2832 * 52 * t) * Math.Exp(-t * 11) + (r.NextDouble() * 2 - 1) * .5 * Math.Exp(-t * 7) * (.6 + .4 * Math.Sin(6.2832 * 700 * t))) * .8); }); cTren = Haz("tren", 1.1, (i, m) => { double t = i / (double)F; return (float)((Math.Sin(6.2832 * 74 * t) * .3 + (r.NextDouble() * 2 - 1) * .16) * Math.Min(1, t * 9) * Math.Exp(-Math.Max(0, t - .7) * 12) + (t > .8 ? Math.Sin(6.2832 * 60 * t) * Math.Exp(-(t - .8) * 30) * .8 : 0)); }); cBien = Haz("bien", .5, (i, m) => { double t = i / (double)F; float N(double f, double a) => t < a ? 0 : (float)(Math.Sin(6.2832 * f * (t - a)) * Math.Exp(-(t - a) * 9)); return (N(660, 0) + N(990, .11)) * .32f; }); cFoto = Haz("foto", .16, (i, m) => { double t = i / (double)F; return (float)((r.NextDouble() * 2 - 1) * (Math.Exp(-t * 90) + (t > .07 ? .8 * Math.Exp(-(t - .07) * 110) : 0)) * .6); });
            // la campana de fuego: dos tonos que se turnan
            alarma = Pon(Haz("alarma", 1, (i, m) => { double t = i / (double)F, u = t % .125; return (float)(Math.Sin(6.2832 * (t % .25 < .125 ? 1480 : 1240) * t) * Math.Exp(-u * 16) * .5); })); cClic = Haz("clic", .05, (i, m) => (float)((r.NextDouble() * 2 - 1) * Math.Exp(-i / (double)F * 160) * .5));
        }
        public void Habla(AudioClip c, bool cerca) { voz.Stop(); voz.clip = c; voz.volume = 1; voz.spatialBlend = 0; voz.panStereo = 0; voz.bypassEffects = true; voz.Play(); }
        public void Calla() { if (voz != null) voz.Stop(); }
        public void Bien() => golpe.PlayOneShot(cBien, .7f); public void Foto() => golpe.PlayOneShot(cFoto, .9f); public void Alarma(bool si) { if (alarma != null) alarma.volume = si ? .22f : 0; }
        /// <summary>Las llantas al pasar una junta de la pista.</summary>
        public void Bache(float f) => golpe.PlayOneShot(cBache, Mathf.Clamp01(f)); public void Toque(float f) => golpe.PlayOneShot(cToque, Mathf.Clamp01(f)); public void Tren() => golpe.PlayOneShot(cTren, .6f); public void Clic() => golpe.PlayOneShot(cClic, .5f);
        public void Lleva(Avion737 a, bool adentro, bool pausa)
        {
            if (voz == null || aire == null) { Cambio(true); return; } // el código se recargó a media partida
            float k = Time.unscaledDeltaTime * 6, n = (float)((a.Motores[0].N1 + a.Motores[1].N1) / 200), v = (float)Math.Min(1.2, a.O.Ias / 150), ad = adentro ? 1 : 0, s = pausa ? 0 : voz.isPlaying ? .34f : 1; if (pausa && voz.isPlaying) voz.Pause(); else if (!pausa) voz.UnPause(); void Va(AudioSource q, float vol, float t) { q.volume = Mathf.Lerp(q.volume, vol * s, k); q.pitch = Mathf.Lerp(q.pitch, t, k); }
            Va(ronco, (.10f + n * n * .85f) * (adentro ? .62f : 1), .65f + n * .75f); Va(silbo, (.03f + n * .10f) * (adentro ? .55f : 1), .45f + n * 1.05f); Va(aire, .10f * ad, 1); Va(viento, v * v * .42f * (.55f + .45f * ad), .7f + v * .5f); Va(rueda, a.O.Tierra ? Mathf.Min(1, (float)a.O.Gs / 45) * .8f : 0, .6f + (float)a.O.Gs / 90);
        }
    }
}
