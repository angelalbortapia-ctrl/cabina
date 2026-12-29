using System.Collections.Generic;
using Landorisco.Juego;
using UnityEditor;
using UnityEngine;

namespace Landorisco.Editor
{
    /// <summary>Cuelga cada pieza móvil del 737 de su bisagra (medidas de vuela/modelo/max.json) y pone las del lado izquierdo, que el modelo trae solo del derecho.</summary>
    public static class Bisagras
    {
        // en los ejes del avión: x derecha, y arriba, z adelante
        static Vector3 W(float x, float y, float z) => new Vector3(x, y, -z);
        public static Superficies Arma(Transform av, Material pintura, Material disco)
        {
            var s = av.gameObject.AddComponent<Superficies>(); var M = new Dictionary<string, List<MeshFilter>>(); foreach (var f in av.GetComponentsInChildren<MeshFilter>(true)) { string n = f.name.Split('.')[0].Split(' ')[0]; if (!M.TryGetValue(n, out var l)) M[n] = l = new List<MeshFilter>(); l.Add(f); }
            MeshFilter Una(string n) { if (M.TryGetValue(n, out var l)) return l[0]; Debug.LogError("Al avión le falta " + n); return null; }
            // copia una malla al lado que toque, colgada de su bisagra
            Superficies.Pieza Cuelga(string n, Vector3 a, Vector3 b, bool izq, bool original)
            {
                var mf = Una(n); var p = new Superficies.Pieza(); if (mf == null) return p; if (izq) { a.x = -a.x; b.x = -b.x; } var e = (b - a).normalized; if (izq) e = -e; // al otro lado la misma vuelta va con el eje viendo hacia el mismo costado
                var t = new GameObject(n + (izq ? " izq" : " der")).transform; t.SetParent(av, false); t.localPosition = a; p.t = t; p.sitio = a; p.eje = e; var g = original ? mf.transform : Object.Instantiate(mf.gameObject, mf.transform.parent).transform; if (!original) { g.localPosition = mf.transform.localPosition; g.localRotation = mf.transform.localRotation; g.localScale = mf.transform.localScale; }
                if (izq) { var esp = new GameObject("espejo").transform; esp.SetParent(av, false); g.SetParent(esp, true); esp.localScale = new Vector3(-1, 1, 1); esp.SetParent(t, true); } else g.SetParent(t, true); var r = g.GetComponent<Renderer>(); if (r != null) r.sharedMaterial = pintura; return p;
            }
            Superficies.Pieza D(string n, Vector3 a, Vector3 b) => Cuelga(n, a, b, false, true); Superficies.Pieza I(string n, Vector3 a, Vector3 b) => Cuelga(n, a, b, true, false);
            Vector3 aa = W(12.42f, -.0622f, 4.4454f), ab = W(15.75f, .3408f, 5.7364f), f1 = W(2.15f, -1.5792f, 1.0048f), g1 = W(5.6f, -1.0592f, 1.704f), f2 = W(5.78f, -1.0356f, 1.7511f), g2 = W(13, -.1243f, 4.601f), sa = W(6.45f, -.5514f, 1.4979f), sb = W(11.8f, -.0074f, 3.7631f), pm = W(2.72f, -1.25f, 1.1f), pn = W(0, -1.45f, -14.33f);
            // primero las copias de la izquierda, con el modelo todavía en su lugar
            s.aI = I("al", aa, ab); var i1 = I("f1", f1, g1); var i2 = I("f2", f2, g2); s.sI = I("spo", sa, sb); s.pI = I("trm", pm, pm + Vector3.forward);
            s.aD = D("al", aa, ab); s.flaps = new[] { i1, i2, D("f1", f1, g1), D("f2", f2, g2) }; s.sD = D("spo", sa, sb); s.pD = D("trm", pm, pm + Vector3.forward); s.pN = D("trn", pn, pn + Vector3.right); s.el = D("el", W(0, 1.22f, 18.65f), W(1, 1.22f, 18.65f)); s.ti = D("ti", W(0, 2.2f, 17.3337f), W(0, 8.8f, 20.0954f)); s.pI.eje = s.pD.eje = Vector3.forward;
            // las llantas van colgadas de su pata
            var ll = new List<Superficies.Pieza>(); var ra = new List<float>(); void Llanta(string n, float r) { if (!M.TryGetValue(n, out var l)) return; foreach (var mf in l) { var c = av.InverseTransformPoint(mf.GetComponent<Renderer>().bounds.center); var pa = n == "lln" ? s.pN : c.x > 0 ? s.pD : s.pI; var t = new GameObject(mf.name + " eje").transform; t.SetParent(av, false); t.localPosition = c; mf.transform.SetParent(t, true); t.SetParent(pa.t, true); ll.Add(new Superficies.Pieza { t = t }); ra.Add(r); } } Llanta("llp", .565f); Llanta("lln", .345f); s.llantas = ll.ToArray(); s.radio = ra.ToArray();
            var pu = new List<Superficies.Pieza>(); if (M.TryGetValue("pun", out var q)) foreach (var mf in q) pu.Add(new Superficies.Pieza { t = mf.transform }); s.puertas = pu.ToArray();
            var ab_ = new Transform[2]; var di = new Transform[2]; if (M.TryGetValue("hel", out var h)) foreach (var mf in h) { bool de = av.InverseTransformPoint(mf.GetComponent<Renderer>().bounds.center).x > 0; var c = W(de ? 4.83f : -4.83f, -1.5f, -4.67f); var t = new GameObject("abanico").transform; t.SetParent(av, false); t.localPosition = c; mf.transform.SetParent(t, true); ab_[de ? 1 : 0] = t; var o = GameObject.CreatePrimitive(PrimitiveType.Quad); Object.DestroyImmediate(o.GetComponent<Collider>()); o.name = "disco"; o.transform.SetParent(av, false); o.transform.localPosition = c + Vector3.forward * .10f; o.transform.localRotation = Quaternion.Euler(0, 180, 0); o.transform.localScale = Vector3.one * 1.752f; var r = o.GetComponent<Renderer>(); r.sharedMaterial = disco; r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; di[de ? 1 : 0] = o.transform; } s.abanicos = ab_; s.discos = di; return s;
        }
    }
}
