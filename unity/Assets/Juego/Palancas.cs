using UnityEngine;

namespace Landorisco.Juego
{
    /// <summary>Mueve las palancas y los volantes de la cabina con lo que hace el avión, lo mandes tú o el automático. Las piezas las aparta Moviles, en Editor.</summary>
    public class Palancas : MonoBehaviour
    {
        public Transform gas1, gas2, flaps, aerofrenos, tren, columna1, columna2, volante1, volante2; Quaternion g1, g2, fl, ae; Vector3 tr; bool listo; float a, b, c, d, e, f;
        void Lee() { if (listo) return; listo = true; if (gas1 != null) g1 = gas1.localRotation; if (gas2 != null) g2 = gas2.localRotation; if (flaps != null) fl = flaps.localRotation; if (aerofrenos != null) ae = aerofrenos.localRotation; if (tren != null) tr = tren.localPosition; }
        /// <summary>De 0 a 30 grados de flaps, en qué muesca va la palanca: UP, 1, 2, 5, 10, 15, 25, 30.</summary>
        static float Muesca(float x) => x < .45f ? x / .45f * 3 : x < .7f ? 3 + (x - .45f) / .25f * 2 : 5 + (x - .7f) / .3f * 2;
        public void Mueve(Avion737 av, float dt)
        {
            if (av == null) return; Lee(); var m = av.Ctl; float k = 1 - Mathf.Exp(-dt * 11), l = 1 - Mathf.Exp(-dt * 5); a = Mathf.Lerp(a, (float)m.Gas, k); b = Mathf.Lerp(b, Muesca((float)m.Flaps), l); c = Mathf.Lerp(c, (float)m.Aerofrenos, l); d = Mathf.Lerp(d, (float)m.Tren, l); e = Mathf.Lerp(e, Mathf.Clamp((float)m.Cabeceo, -1, 1), k); f = Mathf.Lerp(f, Mathf.Clamp((float)m.Alabeo, -1, 1), k);
            var x = Vector3.right; if (gas1 != null) gas1.localRotation = g1 * Quaternion.AngleAxis(a * 46, x); if (gas2 != null) gas2.localRotation = g2 * Quaternion.AngleAxis(a * 46, x); if (flaps != null) flaps.localRotation = fl * Quaternion.AngleAxis(-b * 12.9f, x); if (aerofrenos != null) aerofrenos.localRotation = ae * Quaternion.AngleAxis(-c * 68, x); if (tren != null) tren.localPosition = tr + tren.localRotation * Vector3.forward * ((1 - d) * .094f);
            var co = Quaternion.AngleAxis(-e * 8, x); var vo = Quaternion.AngleAxis(-f * 55, EJE); foreach (var q in new[] { columna1, columna2 }) if (q != null) q.localRotation = co; foreach (var q in new[] { volante1, volante2 }) if (q != null) q.localRotation = vo;
        }
        /// <summary>Hacia dónde apunta el centro del volante.</summary>
        static readonly Vector3 EJE = new Vector3(0, .26f, .966f);
    }
}
