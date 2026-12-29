using System.Collections.Generic;
using Landorisco.Juego;
using UnityEditor;
using UnityEngine;

namespace Landorisco.Editor
{
    /// <summary>Aparta de los modelos de la cabina las palancas y los volantes para que se puedan mover. No cambia los modelos: los mismos triángulos, en el mismo lugar, colgados de un eje.</summary>
    public static class Moviles
    {
        static readonly Vector3 PEDESTAL = new Vector3(0, .46f, -.07f), TABLERO = new Vector3(0, .68f, .955f); static readonly Quaternion GP = Quaternion.Euler(-6, 0, 0), GT = Quaternion.Euler(-75, 0, 0);
        const float R0 = .178f; static readonly Vector3 TAMBOR = new Vector3(0, -.098f, .520f); // eje del cuadrante: alto y fondo dentro del pedestal

        /// <summary>Las piezas se leen al armar la escena; Unity pide marcarlas para eso.</summary>
        public static void Permite() { foreach (var n in new[] { "pedestal", "tablero", "cabina" }) if (AssetImporter.GetAtPath($"Assets/Arte/Cabina/{n}.fbx") is ModelImporter i && !i.isReadable) { i.isReadable = true; i.SaveAndReimport(); } }

        public static Palancas Separa(Transform cab)
        {
            var p = cab.gameObject.AddComponent<Palancas>(); Transform Eje(string n, Transform padre, Vector3 l, Quaternion g) { var t = new GameObject(n).transform; t.SetParent(padre, false); t.localPosition = l; t.localRotation = g; return t; }
            var ej = PEDESTAL + GP * TAMBOR; p.gas1 = Eje("Gas 1", cab, ej, GP); p.gas2 = Eje("Gas 2", cab, ej, GP); p.flaps = Eje("Flaps", cab, ej, GP); p.aerofrenos = Eje("Aerofrenos", cab, ej, GP); p.tren = Eje("Tren", cab, TABLERO, GT);
            p.columna1 = Eje("Columna 1", cab, new Vector3(-.53f, .02f, .63f), Quaternion.identity); p.columna2 = Eje("Columna 2", cab, new Vector3(.53f, .02f, .63f), Quaternion.identity); p.volante1 = Eje("Volante 1", p.columna1, new Vector3(0, .758f, -.187f), Quaternion.identity); p.volante2 = Eje("Volante 2", p.columna2, new Vector3(0, .758f, -.187f), Quaternion.identity);
            var ejes = new HashSet<Transform> { p.gas1, p.gas2, p.flaps, p.aerofrenos, p.tren, p.columna1, p.columna2 }; var cuenta = new Dictionary<Transform, int>(); int k = 0;
            foreach (Transform h in cab)
            {
                string pieza = h.name.Split('(')[0].Trim(); if (ejes.Contains(h) || pieza != "pedestal" && pieza != "tablero" && pieza != "cabina") continue;
                foreach (var mf in h.GetComponentsInChildren<MeshFilter>()) if (mf.sharedMesh != null && mf.name.Split('.')[0] != "pelo" && mf.name.Split('.')[0] != "ventana") Parte(cab, mf, pieza, p, cuenta, ref k);
            }
            foreach (var t in new[] { p.gas1, p.gas2, p.flaps, p.aerofrenos, p.tren, p.columna1, p.columna2, p.volante1, p.volante2 }) if (!cuenta.ContainsKey(t)) Debug.LogError("No encontré la pieza que se mueve: " + t.name); return p;
        }

        /// <summary>De quién es un pedazo suelto, por su caja en los ejes de la cabina; nada si es fijo.</summary>
        static Transform Cual(string pieza, Bounds b, Palancas p)
        {
            var c = b.center; if (pieza == "cabina")
            {
                float x = Mathf.Abs(c.x) - .53f; if (Mathf.Abs(x) + b.extents.x > .225f || b.min.z < .34f || b.max.z > .74f || b.max.y > 1.02f || b.max.y < .5f) return null; bool iz = c.x < 0; return b.size.y > .5f ? iz ? p.columna1 : p.columna2 : b.min.y > .58f ? iz ? p.volante1 : p.volante2 : null;
            }
            if (pieza == "tablero") { var q = Quaternion.Inverse(GT) * (c - TABLERO); return Mathf.Abs(q.x) < .004f && q.y > .012f && q.z > -.085f && q.z < -.055f ? p.tren : null; }
            var l = Quaternion.Inverse(GP) * (c - PEDESTAL) - TAMBOR; float r = Mathf.Sqrt(l.y * l.y + l.z * l.z), a = Mathf.Atan2(l.z, l.y); if (r < R0 + .008f) return null;
            if (l.x > -.062f && l.x < -.002f && a > -.75f && a < .3f) return p.gas1; if (l.x < .062f && l.x > .002f && a > -.75f && a < .3f) return p.gas2; if (l.x > .06f && l.x < .096f && a > .5f && a < 1.2f) return p.flaps; if (l.x < -.06f && l.x > -.096f && a > .5f && a < 1.2f) return p.aerofrenos; return null;
        }

        static void Parte(Transform cab, MeshFilter mf, string pieza, Palancas p, Dictionary<Transform, int> cuenta, ref int k)
        {
            var m = mf.sharedMesh; var v = m.vertices; var aCab = cab.worldToLocalMatrix * mf.transform.localToWorldMatrix; int n = v.Length; var w = new Vector3[n]; var pa = new int[n]; var ya = new Dictionary<Vector3Int, int>(n); int Raiz(int i) { while (pa[i] != i) i = pa[i] = pa[pa[i]]; return i; }
            for (int i = 0; i < n; i++) { w[i] = aCab.MultiplyPoint3x4(v[i]); var q = Vector3Int.RoundToInt(w[i] * 20000); if (ya.TryGetValue(q, out int j)) pa[i] = j; else { pa[i] = i; ya[q] = i; } }
            int ns = m.subMeshCount; var tr = new int[ns][]; for (int s = 0; s < ns; s++) { var t = tr[s] = m.GetTriangles(s); for (int i = 0; i < t.Length; i += 3) { int a = Raiz(t[i]), b = Raiz(t[i + 1]); if (a != b) pa[b] = a; b = Raiz(t[i + 2]); a = Raiz(a); if (a != b) pa[b] = a; } }
            var caja = new Dictionary<int, Bounds>(); for (int i = 0; i < n; i++) { int r = Raiz(i); if (caja.TryGetValue(r, out var b)) { b.Encapsulate(w[i]); caja[r] = b; } else caja[r] = new Bounds(w[i], Vector3.zero); }
            var due = new Dictionary<int, Transform>(); foreach (var c in caja) { var t = Cual(pieza, c.Value, p); if (t != null) { due[c.Key] = t; cuenta[t] = cuenta.TryGetValue(t, out int q) ? q + 1 : 1; } } if (due.Count == 0) return;
            var no = m.normals; var ta = m.tangents; var uv = m.uv; var mats = mf.GetComponent<MeshRenderer>().sharedMaterials; var sombra = mf.GetComponent<MeshRenderer>().shadowCastingMode; var queda = Object.Instantiate(m); queda.name = mf.name + " fija"; for (int s = 0; s < ns; s++) { var t = new List<int>(tr[s].Length); for (int i = 0; i < tr[s].Length; i += 3) if (!due.ContainsKey(Raiz(tr[s][i]))) { t.Add(tr[s][i]); t.Add(tr[s][i + 1]); t.Add(tr[s][i + 2]); } queda.SetTriangles(t, s, false); } Guarda(queda, ref k); mf.sharedMesh = queda;
            foreach (var e in new HashSet<Transform>(due.Values))
            {
                var aE = e.worldToLocalMatrix * mf.transform.localToWorldMatrix; bool vuelta = aE.determinant < 0; var nv = new List<Vector3>(); var nn = new List<Vector3>(); var nt = new List<Vector4>(); var nu = new List<Vector2>(); var ix = new Dictionary<int, int>(); var subs = new List<List<int>>(); var ms = new List<Material>();
                for (int s = 0; s < ns; s++)
                {
                    var t = new List<int>(); int De(int i) { if (ix.TryGetValue(i, out int j)) return j; j = ix[i] = nv.Count; nv.Add(aE.MultiplyPoint3x4(v[i])); if (no.Length == n) nn.Add(aE.MultiplyVector(no[i]).normalized); if (ta.Length == n) { var g = aE.MultiplyVector(ta[i]).normalized; nt.Add(new Vector4(g.x, g.y, g.z, vuelta ? -ta[i].w : ta[i].w)); } if (uv.Length == n) nu.Add(uv[i]); return j; }
                    for (int i = 0; i < tr[s].Length; i += 3) if (due.TryGetValue(Raiz(tr[s][i]), out var q) && q == e) { t.Add(De(tr[s][i])); t.Add(De(tr[s][i + (vuelta ? 2 : 1)])); t.Add(De(tr[s][i + (vuelta ? 1 : 2)])); } if (t.Count > 0) { subs.Add(t); ms.Add(mats[Mathf.Min(s, mats.Length - 1)]); }
                }
                var x = new Mesh { name = mf.name + " " + e.name, indexFormat = UnityEngine.Rendering.IndexFormat.UInt32, subMeshCount = subs.Count }; x.SetVertices(nv); if (nn.Count > 0) x.SetNormals(nn); if (nt.Count > 0) x.SetTangents(nt); if (nu.Count > 0) x.SetUVs(0, nu); x.subMeshCount = subs.Count; for (int s = 0; s < subs.Count; s++) x.SetTriangles(subs[s], s, false); x.RecalculateBounds(); Guarda(x, ref k);
                var o = new GameObject(x.name); o.transform.SetParent(e, false); o.AddComponent<MeshFilter>().sharedMesh = x; var re = o.AddComponent<MeshRenderer>(); re.sharedMaterials = ms.ToArray(); re.shadowCastingMode = sombra;
            }
        }
        static void Guarda(Mesh m, ref int k) { string r = $"Assets/Ajustes/mueve_{k++}.asset"; AssetDatabase.DeleteAsset(r); AssetDatabase.CreateAsset(m, r); }
    }
}
