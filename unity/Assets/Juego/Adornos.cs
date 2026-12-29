using System.Collections.Generic;
using UnityEngine;

namespace Landorisco.Juego
{
    /// <summary>Lo que se ve en el aire además del avión: aros y humo. Se mueven con el origen, que viaja con el avión.</summary>
    public class Adornos
    {
        class Bola { public double N, E, H; public float T, V, R, Vh; public bool Lumbre, Claro; } readonly List<GameObject> aros = new List<GameObject>(); readonly List<Bola> humo = new List<Bola>(); Mesh dona, malla; GameObject gHumo; float sale; const int MAX = 90;
        static Mesh Dona()
        {
            const int A = 56, B = 8; var v = new Vector3[A * B]; var t = new int[A * B * 6]; for (int i = 0; i < A; i++) for (int k = 0; k < B; k++) { float a = i * 6.2831853f / A, b = k * 6.2831853f / B, r = 1 + .035f * Mathf.Cos(b); v[i * B + k] = new Vector3(r * Mathf.Cos(a), r * Mathf.Sin(a), .035f * Mathf.Sin(b)); int q = (i * B + k) * 6, i2 = (i + 1) % A, k2 = (k + 1) % B; t[q] = i * B + k; t[q + 1] = i2 * B + k; t[q + 2] = i2 * B + k2; t[q + 3] = i * B + k; t[q + 4] = i2 * B + k2; t[q + 5] = i * B + k2; }
            var m = new Mesh { name = "aro" }; m.SetVertices(v); m.SetTriangles(t, 0, true); m.RecalculateNormals(); m.RecalculateBounds(); return m;
        }
        public void Aros(List<Aro> L, System.Func<double, double, double, Vector3> aqui, Material sigue, Material luego)
        {
            if (dona == null) dona = Dona(); int n = L == null ? 0 : L.Count; while (aros.Count < n) { var g = new GameObject("Aro"); g.AddComponent<MeshFilter>().sharedMesh = dona; g.AddComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; aros.Add(g); }
            bool pri = true; int van = 0; for (int i = 0; i < aros.Count; i++) { bool si = i < n && !L[i].Pasado && van < 3; if (aros[i].activeSelf != si) aros[i].SetActive(si); if (!si) continue; van++; var a = L[i]; var t = aros[i].transform; t.position = aqui(a.N, a.E, a.H); t.rotation = Quaternion.Euler(0, (float)(a.Rumbo / M.D2R), 0); t.localScale = Vector3.one * (float)a.R; aros[i].GetComponent<MeshRenderer>().sharedMaterial = pri ? sigue : luego; pri = false; }
        }
        public void Sopla(double n, double e, double h, float r, float dura, bool lumbre = false, bool claro = false) { if (humo.Count < MAX) humo.Add(new Bola { N = n, E = e, H = h, R = r, V = dura, Lumbre = lumbre, Claro = claro, Vh = lumbre ? 0 : .8f }); }
        /// <summary>Chorro continuo desde un punto del avión; k es cuántas bolas por segundo.</summary>
        public void Chorro(float dt, float k, double n, double e, double h, bool lumbre) { sale += dt * k; while (sale > 1) { sale -= 1; float a = Random.value - .5f, b = Random.value - .5f; Sopla(n + a, e + b, h, lumbre ? 1.1f : 1.6f, lumbre ? .28f : 2.6f, lumbre && Random.value < .6f); } }
        public void Limpia() { humo.Clear(); sale = 0; }
        public void Humo(float dt, System.Func<double, double, double, Vector3> aqui, Camera cam, Material mat)
        {
            if (cam == null || mat == null) return; if (gHumo == null)
            {
                const int S = 64; var x = new Texture2D(S, S, TextureFormat.RGBA32, false); var c = new Color[S * S]; for (int j = 0; j < S; j++) for (int i = 0; i < S; i++) { float u = (i + .5f) / S * 2 - 1, v = (j + .5f) / S * 2 - 1, q = Mathf.Clamp01(1 - Mathf.Sqrt(u * u + v * v)); c[j * S + i] = new Color(1, 1, 1, q * q * (3 - 2 * q)); } x.SetPixels(c); x.Apply(); mat.mainTexture = x; malla = new Mesh { name = "humo" }; malla.MarkDynamic(); gHumo = new GameObject("Humo"); gHumo.AddComponent<MeshFilter>().sharedMesh = malla; var r = gHumo.AddComponent<MeshRenderer>(); r.sharedMaterial = mat; r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            }
            for (int i = humo.Count - 1; i >= 0; i--) { var b = humo[i]; b.T += dt; b.H += b.Vh * dt; if (b.T > b.V) humo.RemoveAt(i); } if (gHumo.activeSelf != humo.Count > 0) gHumo.SetActive(humo.Count > 0); if (humo.Count == 0) return;
            var ve = new Vector3[humo.Count * 4]; var uv = new Vector2[ve.Length]; var co = new Color[ve.Length]; var tr = new int[humo.Count * 6]; Vector3 de = cam.transform.right, ar = cam.transform.up;
            for (int i = 0; i < humo.Count; i++) { var b = humo[i]; float u = b.T / b.V, r = b.R * (b.Lumbre ? 1 - u * .4f : 1 + u * 3.2f); var p = aqui(b.N, b.E, b.H); int k = i * 4; ve[k] = p - de * r - ar * r; ve[k + 1] = p + de * r - ar * r; ve[k + 2] = p + de * r + ar * r; ve[k + 3] = p - de * r + ar * r; uv[k] = new Vector2(0, 0); uv[k + 1] = new Vector2(1, 0); uv[k + 2] = new Vector2(1, 1); uv[k + 3] = new Vector2(0, 1); var c = b.Lumbre ? new Color(1, .55f - u * .3f, .12f, (1 - u) * .95f) : b.Claro ? new Color(.86f, .88f, .90f, (1 - u) * (1 - u) * .42f) : new Color(.16f + u * .3f, .16f + u * .3f, .17f + u * .3f, (1 - u) * .6f); for (int q = 0; q < 4; q++) co[k + q] = c; int t = i * 6; tr[t] = k; tr[t + 1] = k + 2; tr[t + 2] = k + 1; tr[t + 3] = k; tr[t + 4] = k + 3; tr[t + 5] = k + 2; }
            malla.Clear(); malla.SetVertices(ve); malla.SetUVs(0, uv); malla.SetColors(co); malla.SetTriangles(tr, 0, true); malla.RecalculateBounds();
        }
    }
}
