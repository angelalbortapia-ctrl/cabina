using UnityEngine;

namespace Landorisco.Juego
{
    /// <summary>Todo lo que se mueve por fuera del 737: alerones, flaps, aerofrenos, timones, tren, llantas y abanicos. Cada pieza cuelga de su bisagra; las pone Bisagras, en Editor.</summary>
    public class Superficies : MonoBehaviour
    {
        [System.Serializable] public class Pieza { public Transform t; public Vector3 sitio, eje; }
        public Pieza aI, aD, sI, sD, el, ti, pI, pD, pN; public Pieza[] flaps, llantas, puertas; public Transform[] abanicos, discos; public float[] radio; float al, ca, tm, sp, giro, vuelta, luz; MaterialPropertyBlock b; static readonly int BC = Shader.PropertyToID("_BaseColor"), CO = Shader.PropertyToID("_Color");
        static void Gira(Pieza p, float g) { if (p != null && p.t != null) p.t.localRotation = Quaternion.AngleAxis(g, p.eje); }
        static void Mete(Pieza p, bool ve) { if (p != null && p.t != null && p.t.gameObject.activeSelf != ve) p.t.gameObject.SetActive(ve); }

        public void Mueve(Avion737 a, float alto, float dt)
        {
            if (a == null) return; var c = a.Ctl; float k = 1 - Mathf.Exp(-dt * 12); al = Mathf.Lerp(al, Mathf.Clamp((float)c.Alabeo, -1, 1), k); ca = Mathf.Lerp(ca, Mathf.Clamp((float)(c.Cabeceo + c.Comp * .6), -1, 1), k); tm = Mathf.Lerp(tm, Mathf.Clamp((float)c.Timon, -1, 1), k);
            Pon((float)a.Flap, (float)a.Aerofrenos, a.O.Tierra, (float)a.Tren, alto); Rueda(a.O.Tierra ? (float)a.O.Gs : Mathf.Max(0, giro - dt * 9), dt); for (int i = 0; i < 2; i++) Abanico(i, (float)a.Motores[i].N1, dt);
        }
        /// <summary>Para los otros aviones y la repetición: tren arriba o abajo y lo demás en su lugar.</summary>
        public void Quieto(float tren, float alto) { al = ca = tm = 0; Pon(tren, 0, alto < 1, tren, alto); for (int i = 0; i < 2; i++) Abanico(i, 60, Time.deltaTime); }

        void Pon(float f, float aero, bool tierra, float tren, float alto)
        {
            Gira(aI, -al * 18); Gira(aD, al * 18); Gira(el, ca * 17); Gira(ti, -tm * 20);
            // los flaps primero se recorren hacia atrás y luego bajan
            float q = Mathf.Min(1, f * 1.6f); if (flaps != null) foreach (var p in flaps) if (p != null && p.t != null) { p.t.localPosition = p.sitio + new Vector3(0, -.05f * f - .02f * q, -.36f * q); Gira(p, -f * f * 34); }
            void Tapa(Pieza p, float lado) { float r = tierra ? 0 : Mathf.Max(0, lado * al - .25f) * .35f, x = Mathf.Min(1, aero * (tierra ? 1 : .55f) + r); Gira(p, x * 52); Mete(p, x > .01f); } Tapa(sI, -1); Tapa(sD, 1);
            // el tren tarda nueve segundos: el principal se dobla hacia adentro y el de nariz hacia adelante. En el aire las patas cuelgan; al tocar, se sumen
            float g = 1 - tren, u = g * g * (3 - 2 * g), baja = Mathf.Clamp(alto, 0, .26f) * tren; Gira(pD, -u * 84); Gira(pI, u * 84); Gira(pN, -u * 98); foreach (var p in new[] { pD, pI, pN }) if (p != null && p.t != null) { Mete(p, tren > .02f); p.t.localPosition = p.sitio + new Vector3(0, -baja, 0); } if (puertas != null) foreach (var p in puertas) Mete(p, tren > .02f);
        }
        void Rueda(float v, float dt) { giro = v; vuelta = (vuelta + v * dt) % 3600; if (llantas != null) for (int i = 0; i < llantas.Length; i++) if (llantas[i] != null && llantas[i].t != null) llantas[i].t.localRotation = Quaternion.AngleAxis(vuelta / radio[i] * Mathf.Rad2Deg % 360, Vector3.right); }
        /// <summary>Las palas giran; de ralentí para arriba el ojo ya no las distingue y se vuelven un disco.</summary>
        void Abanico(int i, float n1, float dt)
        {
            if (abanicos == null || i >= abanicos.Length || abanicos[i] == null) return; abanicos[i].Rotate(0, 0, -n1 / 100 * 1490 * dt, Space.Self); if (discos == null || i >= discos.Length || discos[i] == null) return; float o = Mathf.Clamp01((n1 - 14) / 16) * .88f; var d = discos[i].gameObject; if (d.activeSelf != o > .01f) d.SetActive(o > .01f); if (o <= .01f) return; discos[i].Rotate(0, 0, 130 * dt, Space.Self); if (b == null) b = new MaterialPropertyBlock(); var c = new Color(.50f, .52f, .55f, o); b.SetColor(BC, c); b.SetColor(CO, c); discos[i].GetComponent<Renderer>().SetPropertyBlock(b);
        }
    }
}
