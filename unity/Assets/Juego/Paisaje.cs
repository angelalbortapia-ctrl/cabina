using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Landorisco.Juego
{
    /// <summary>
    /// Dibuja lo que hace bonito al mundo: casas de verdad con sus ventanas y sombras, tinacos, árboles, nubes y cielo, igual que la app de Safari.
    /// El suelo y las terminales son mallas normales con sus propios programas. No cambia ni la luz ni el cielo con que Unity alumbra la cabina.
    /// </summary>
    [ExecuteAlways]
    public class Paisaje : MonoBehaviour
    {
        [System.Serializable] public class Campo { public Transform raiz; public TextAsset casas; public Material casa, torre, sombra, sombraTorre, arbol; /// <summary>Altura sobre el mar del cero de este mapa.</summary>
            public float elev, base_, bruma; }
        public Campo mexico, cancun; public Material azotea, cielo, nube; public TextAsset altura, tabla, nubes; public Light sol; public Texture2D silueta; public Transform avion; /// <summary>A cuántos metros del suelo va tu avión; de ahí en fuera la sombra es la silueta suave.</summary>
        public static float AltoAvion; public static float Alcance = 4600; const int LADO = 150, TOPE = 4200;
        class Cuadro { public float X, Z, Sx, Sz, H0, H1; public int N, De; public MaterialPropertyBlock B = new MaterialPropertyBlock(); public Bounds Caja; }
        class Listo { public Campo C; public List<Cuadro> Q = new List<Cuadro>(); public GraphicsBuffer Casas, Torres; public byte[] D; public int Ini, NT; public MaterialPropertyBlock BT = new MaterialPropertyBlock(), BA = new MaterialPropertyBlock(); }
        Listo a, b; GraphicsBuffer casillas, lados, nub, cil, caj; Mesh mCil, mCaja; Texture2D alt; Texture3D tab; float[] nu; Vector4[] nv; int[] orden; int cuadro; MaterialPropertyBlock bN, bC, bJ; float[] cC, cJ; int nC, nJ; float azX = 1e9f, azZ; readonly Plane[] pl = new Plane[6]; bool listo;
        static readonly int Raiz = Shader.PropertyToID("_Raiz"), Van = Shader.PropertyToID("_Van"), Rej = Shader.PropertyToID("_Rejilla");

        void OnEnable() { RenderPipelineManager.beginCameraRendering += Dibuja; }
        void OnDisable() { RenderPipelineManager.beginCameraRendering -= Dibuja; Suelta(); }
        void Suelta() { foreach (var q in new[] { a?.Casas, a?.Torres, b?.Casas, b?.Torres, casillas, lados, nub, cil, caj }) q?.Release(); a = b = null; casillas = lados = nub = cil = caj = null; if (alt != null) DestroyImmediate(alt); if (tab != null) DestroyImmediate(tab); if (mCil != null) DestroyImmediate(mCil); if (mCaja != null) DestroyImmediate(mCaja); listo = false; azX = 1e9f; }

        static Listo Abre(Campo c)
        {
            if (c == null || c.raiz == null || c.casas == null || c.casa == null) return null; var l = new Listo { C = c, D = c.casas.bytes }; var d = l.D; int n = System.BitConverter.ToInt32(d, 0), nt = System.BitConverter.ToInt32(d, 4), tot = 0; float F(int p) => System.BitConverter.ToSingle(d, p);
            for (int i = 0; i < n; i++) { int p = 8 + i * 32; var q = new Cuadro { X = F(p), Z = F(p + 4), Sx = F(p + 8), Sz = F(p + 12), H0 = F(p + 16), H1 = F(p + 20), N = System.BitConverter.ToInt32(d, p + 24), De = System.BitConverter.ToInt32(d, p + 28) }; q.Caja = new Bounds(new Vector3(q.X + q.Sx / 2, (q.H0 + q.H1) / 2 + 60, q.Z + q.Sz / 2), new Vector3(q.Sx + 300, q.H1 - q.H0 + 340, q.Sz + 300)); q.B.SetVector("_Cuadro", new Vector4(q.X, q.Z, q.Sx, q.Sz)); l.Q.Add(q); tot += q.N; }
            l.Ini = 8 + n * 32; l.NT = nt; l.Casas = new GraphicsBuffer(GraphicsBuffer.Target.Structured, Mathf.Max(1, tot * 3), 4); l.Casas.SetData(d, l.Ini, 0, tot * 12); l.Torres = new GraphicsBuffer(GraphicsBuffer.Target.Structured, Mathf.Max(8, nt * 8), 4); if (nt > 0) l.Torres.SetData(d, l.Ini + tot * 12, 0, nt * 32); foreach (var q in l.Q) { q.B.SetBuffer("_Casas", l.Casas); q.B.SetBuffer("_Torres", l.Torres); } l.BT.SetBuffer("_Casas", l.Casas); l.BT.SetBuffer("_Torres", l.Torres); l.BT.SetVector(Van, new Vector4(0, 0, 12000, 0)); return l;
        }
        bool Prepara()
        {
            if (listo) return true; if (tabla == null || altura == null || nubes == null || !SystemInfo.supportsComputeShaders) return false; a = Abre(mexico); b = Abre(cancun);
            tab = new Texture3D(33, 33, 33, TextureFormat.RGBAHalf, false) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear, hideFlags = HideFlags.HideAndDontSave }; tab.SetPixelData(tabla.bytes, 0); tab.Apply(false, true); alt = new Texture2D(1025, 1025, TextureFormat.R16, false, true) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear, hideFlags = HideFlags.HideAndDontSave }; alt.LoadRawTextureData(altura.bytes); alt.Apply(false, true);
            // árboles: casillas del centro hacia afuera y los triángulos de una copa
            var L = new List<Vector2>(); for (int j = 0; j < LADO; j++) for (int i = 0; i < LADO; i++) L.Add(new Vector2(i - LADO / 2, j - LADO / 2)); L.Sort((p, q) => (p.x * p.x + p.y * p.y).CompareTo(q.x * q.x + q.y * q.y)); casillas = new GraphicsBuffer(GraphicsBuffer.Target.Structured, L.Count, 8); casillas.SetData(L); var ix = new List<int>(); for (int k = 0; k < 4; k++) for (int i = 0; i < 7; i++) { int p = k * 7 + i, q = k * 7 + (i + 1) % 7; ix.AddRange(new[] { p, q, p + 7, q, q + 7, p + 7 }); } lados = new GraphicsBuffer(GraphicsBuffer.Target.Index, ix.Count, 4); lados.SetData(ix); foreach (var l in new[] { a, b }) if (l != null) l.BA.SetBuffer("_Casillas", casillas); if (a != null) a.BA.SetTexture("_Altura", alt);
            var nb = nubes.bytes; int n = System.BitConverter.ToInt32(nb, 0); nu = new float[n * 7]; System.Buffer.BlockCopy(nb, 4, nu, 0, n * 28); nv = new Vector4[n * 2]; orden = new int[n]; for (int i = 0; i < n; i++) orden[i] = i; nub = new GraphicsBuffer(GraphicsBuffer.Target.Structured, n * 2, 16); bN = new MaterialPropertyBlock(); bN.SetBuffer("_Nubes", nub); cuadro = 0;
            cil = new GraphicsBuffer(GraphicsBuffer.Target.Structured, TOPE * 10, 4); caj = new GraphicsBuffer(GraphicsBuffer.Target.Structured, TOPE * 10, 4); cC = new float[TOPE * 10]; cJ = new float[TOPE * 10]; bC = new MaterialPropertyBlock(); bC.SetBuffer("_Cosas", cil); bJ = new MaterialPropertyBlock(); bJ.SetBuffer("_Cosas", caj); mCil = Tubo(9); mCaja = Tubo(4); return listo = true;
        }
        /// <summary>Prisma de un metro de alto con tapa; con cuatro lados es una caja de 1 x 1.</summary>
        static Mesh Tubo(int n)
        {
            var v = new List<Vector3>(); var m = new List<Vector3>(); var t = new List<int>(); float r = n == 4 ? .70711f : .5f, g = n == 4 ? .785398f : 0; Vector3 P(int i, float y) => new Vector3(r * Mathf.Cos(g + i * 6.2831853f / n), y, r * Mathf.Sin(g + i * 6.2831853f / n)); for (int i = 0; i < n; i++) { float h = g + (i + .5f) * 6.2831853f / n; var q = new Vector3(Mathf.Cos(h), 0, Mathf.Sin(h)); int k = v.Count; v.Add(P(i, 0)); v.Add(P(i, 1)); v.Add(P(i + 1, 1)); v.Add(P(i + 1, 0)); for (int j = 0; j < 4; j++) m.Add(q); t.AddRange(new[] { k, k + 1, k + 2, k, k + 2, k + 3 }); } int c = v.Count; for (int i = 0; i < n; i++) { v.Add(P(i, 1)); m.Add(Vector3.up); } for (int i = 1; i + 1 < n; i++) t.AddRange(new[] { c, c + i + 1, c + i });
            var s = new Mesh { name = "tubo", hideFlags = HideFlags.HideAndDontSave }; s.SetVertices(v); s.SetNormals(m); s.SetTriangles(t, 0, true); return s;
        }

        // colores de la luz con el sol a 22 y a 60 grados, y cuánto se abre el lente (ambiente.js)
        static readonly Color[] Bajo = { new Color(1, .902f, .769f), new Color(.596f, .718f, .886f), new Color(.165f, .420f, .733f), new Color(.682f, .796f, .886f), new Color(.953f, .890f, .804f) }, Alto = { new Color(1, .957f, .894f), new Color(.635f, .753f, .910f), new Color(.141f, .404f, .741f), new Color(.651f, .788f, .902f), new Color(.788f, .863f, .918f) };
        void Luz(Vector3 cam, Campo c)
        {
            var d = sol != null ? -sol.transform.forward : new Vector3(.62f, .59f, -.52f); float dm = (mexico.raiz.position - cam).magnitude, dc = cancun.raiz != null ? (cancun.raiz.position - cam).magnitude : 1e9f, w = Mathf.SmoothStep(0, 1, (dm / (dm + dc) - .3f) / .4f), g = Mathf.Asin(Mathf.Clamp(d.y, .05f, 1)) * 57.29578f, t = Mathf.Clamp01((g - 22) / 38); Vector4 Q(int i, float f0, float f1) { Color p = Color.Lerp(Bajo[i].linear, Alto[i].linear, t); float k = Mathf.Lerp(f0, f1, t); return new Vector4(p.r * k, p.g * k, p.b * k, 0); }
            Shader.SetGlobalVector("_PSol", d); Shader.SetGlobalVector("_PCSol", Q(0, 3.6f, 3.7f)); Shader.SetGlobalVector("_PCAmb", Q(1, 1, .95f)); Shader.SetGlobalVector("_PCen", Q(2, 1, 1)); Shader.SetGlobalVector("_PHor", Q(3, 1, 1)); Shader.SetGlobalVector("_PTibio", Q(4, 1, 1)); Shader.SetGlobalTexture("_PTabla", tab); if (silueta != null) Shader.SetGlobalTexture("_PSilueta", silueta); float ru = avion != null ? avion.eulerAngles.y * Mathf.Deg2Rad : 0; Shader.SetGlobalVector("_PAvion", new Vector4(Mathf.Sin(ru), Mathf.Cos(ru), 41, silueta == null || !Application.isPlaying ? 0 : .92f * Mathf.Clamp01((AltoAvion - 14) / 14) * (1 - Mathf.Clamp01((AltoAvion - 700) / 900))));
            Shader.SetGlobalVector("_PCam", new Vector4(cam.x, cam.y, cam.z, cam.y - c.raiz.position.y + c.elev)); Shader.SetGlobalVector("_PAire", new Vector4(Mathf.Lerp(mexico.bruma, cancun.bruma, w), Mathf.Lerp(mexico.base_, cancun.base_, w), Mathf.Lerp(.80f, .64f, t), Application.isPlaying ? Time.time : 3));
        }

        void Dibuja(ScriptableRenderContext x, Camera cam)
        {
            if (cam.cameraType != CameraType.Game && cam.cameraType != CameraType.SceneView || !Prepara() || a == null) return; var p = cam.transform.position; bool aqui = b == null || (mexico.raiz.position - p).sqrMagnitude < (cancun.raiz.position - p).sqrMagnitude; var l = aqui ? a : b; Luz(p, l.C); GeometryUtility.CalculateFrustumPlanes(cam, pl);
            RenderParams R(Material m, MaterialPropertyBlock q, Bounds c) => new RenderParams(m) { matProps = q, worldBounds = c, camera = cam, shadowCastingMode = ShadowCastingMode.Off, receiveShadows = false }; var todo = new Bounds(p, Vector3.one * 60000); Graphics.RenderPrimitives(R(cielo, null, todo), MeshTopology.Triangles, 3);
            if (l != null)
            {
                var o = l.C.raiz.position; var ra = new Vector4(o.x, o.y, o.z, l.C.elev); var e = p - o;
                foreach (var q in l.Q)
                {
                    float dx = Mathf.Max(Mathf.Max(q.X - e.x, e.x - q.X - q.Sx), 0), dz = Mathf.Max(Mathf.Max(q.Z - e.z, e.z - q.Z - q.Sz), 0), dy = Mathf.Max(0, e.y - q.H1) * .8f, d = Mathf.Sqrt(dx * dx + dy * dy + dz * dz) / Alcance, f = Mathf.Clamp01((1.12f - d) / .8f); f = f * f * (3 - 2 * f); if (f < .004f) continue; var c = q.Caja; c.center += o; if (!GeometryUtility.TestPlanesAABB(pl, c)) continue;
                    q.B.SetVector(Raiz, ra); q.B.SetVector(Van, new Vector4(q.De, q.N, f, 0)); int n = Mathf.CeilToInt(q.N * f); Graphics.RenderPrimitives(R(l.C.casa, q.B, c), MeshTopology.Triangles, 30, n); if (d < .75f) Graphics.RenderPrimitives(R(l.C.sombra, q.B, c), MeshTopology.Triangles, 30, n);
                }
                l.BT.SetVector(Raiz, ra); if (l.NT > 0) { Graphics.RenderPrimitives(R(l.C.torre, l.BT, todo), MeshTopology.Triangles, 30, l.NT); Graphics.RenderPrimitives(R(l.C.sombraTorre, l.BT, todo), MeshTopology.Triangles, 30, l.NT); }
                if (e.y < 2600 && l.C.arbol != null) { l.BA.SetVector(Raiz, ra); l.BA.SetVector(Rej, new Vector4(Mathf.Floor(e.x / 17), Mathf.Floor(e.z / 17), LADO * 8.5f, 0)); Graphics.RenderPrimitivesIndexed(R(l.C.arbol, l.BA, todo), MeshTopology.Triangles, lados, lados.count, 0, 17550); }
                if (aqui && cam.cameraType == CameraType.Game) Azoteas(l, e, ra); if (aqui && (nC > 0 || nJ > 0) && azX < 1e8f) { if (nC > 0) Graphics.RenderMeshPrimitives(R(azotea, bC, todo), mCil, 0, nC); if (nJ > 0) Graphics.RenderMeshPrimitives(R(azotea, bJ, todo), mCaja, 0, nJ); }
            }
            Nubla(p, aqui ? mexico.raiz.position : p + new Vector3(4e6f, 0, 0)); if (aqui) Graphics.RenderPrimitives(R(nube, bN, todo), MeshTopology.Triangles, 6, orden.Length);
        }
        /// <summary>De la más lejana a la más cercana, para que se encimen bien.</summary>
        void Nubla(Vector3 p, Vector3 o)
        {
            int n = orden.Length; float D(int i) { float x = nu[i * 7] + o.x - p.x, y = nu[i * 7 + 2] + o.y - p.y, z = nu[i * 7 + 1] + o.z - p.z; return x * x + y * y + z * z; } if (cuadro++ % 20 == 0) { var k = new float[n]; for (int i = 0; i < n; i++) { orden[i] = i; k[i] = -D(i); } System.Array.Sort(k, orden); }
            for (int j = 0; j < n; j++) { int i = orden[j] * 7; nv[j * 2] = new Vector4(nu[i] + o.x - p.x, nu[i + 2] + o.y - p.y, nu[i + 1] + o.z - p.z, nu[i + 3]); nv[j * 2 + 1] = new Vector4(nu[i + 4], nu[i + 5], nu[i + 6], 0); } nub.SetData(nv);
        }
        /// <summary>Tinacos y cuartitos en las casas a menos de 650 metros; se rehace cada 60 metros que avanzas.</summary>
        void Azoteas(Listo l, Vector3 e, Vector4 ra)
        {
            bC.SetVector(Raiz, ra); bJ.SetVector(Raiz, ra); if (e.y > 900) { nC = nJ = 0; azX = 1e9f; return; } if (Mathf.Abs(e.x - azX) + Mathf.Abs(e.z - azZ) < 60) return; azX = e.x; azZ = e.z; nC = nJ = 0; var D = l.D; const float R2 = 650 * 650;
            void Pon(bool tubo, float x, float z, float y, float la, float h, float lb, float g, float r, float v, float w) { var A = tubo ? cC : cJ; int n = tubo ? nC : nJ; if (n >= TOPE) return; int k = n * 10; A[k] = x; A[k + 1] = y; A[k + 2] = z; A[k + 3] = la; A[k + 4] = h; A[k + 5] = lb; A[k + 6] = g; A[k + 7] = r; A[k + 8] = v; A[k + 9] = w; if (tubo) nC++; else nJ++; }
            foreach (var q in l.Q)
            {
                if (e.x < q.X - 650 || e.x > q.X + q.Sx + 650 || e.z < q.Z - 650 || e.z > q.Z + q.Sz + 650) continue; for (int i = 0; i < q.N; i++)
                {
                    int p = l.Ini + (q.De + i) * 12; int u = D[p] | D[p + 1] << 8, t = D[p + 2] | D[p + 3] << 8; float x = q.X + u / 65535f * q.Sx, z = q.Z + t / 65535f * q.Sz; if ((x - e.x) * (x - e.x) + (z - e.z) * (z - e.z) > R2) continue; float la = D[p + 4] * D[p + 4] / 160f, lb = D[p + 5] * D[p + 5] / 160f, h = D[p + 6], g = D[p + 7] / 255f * 3.14159265f; if (h > 20 || Mathf.Min(la, lb) < 5 || la * lb > 9000) continue; float y = System.BitConverter.ToSingle(D, p + 8) + h, cs = Mathf.Cos(g), sn = Mathf.Sin(g); int nk = Mathf.Clamp(Mathf.RoundToInt(la * lb / 170), 1, 9);
                    for (int k = 0; k < nk; k++)
                    {
                        double r = (u * 7919L + t * 104729L + k * 31337L) % 100003 / 100003.0; float F(int m) => (float)(r * m % 1); float s0 = nk > 1 ? (F(31) - .5f) * .86f : (F(31) > .5f ? 1 : -1) * .30f, s1 = nk > 1 ? (F(17) - .5f) * .84f : (F(17) > .5f ? 1 : -1) * .28f; float X(float m, float o) => x + cs * m * la + sn * o * lb; float Z(float m, float o) => z + sn * m * la - cs * o * lb; bool negro = F(29) < .72f;
                        if (F(53) < .62f) { float c = .30f + F(71) * .22f; Pon(false, X(s0, s1), Z(s0, s1), y, Mathf.Min(3.4f, la * .34f), 2.2f, Mathf.Min(2.8f, lb * .34f), g, c, c * .95f, c * .86f); if (F(97) < .7f) Pon(true, X(s0, s1), Z(s0, s1), y + 2.2f, 1.15f, 1.35f, 1.15f, 0, negro ? .022f : .55f, negro ? .022f : .50f, negro ? .025f : .40f); } else if (F(41) < .75f) Pon(true, X(-s0, s1), Z(-s0, s1), y + .35f, 1.2f, 1.4f, 1.2f, 0, negro ? .022f : .55f, negro ? .022f : .50f, negro ? .025f : .40f); if (F(113) < .14f) Pon(false, X(-s0, -s1), Z(-s0, -s1), y, .9f, .9f, .9f, g, .5f, .52f, .54f);
                    }
                }
            }
            if (nC > 0) cil.SetData(cC, 0, 0, nC * 10); if (nJ > 0) caj.SetData(cJ, 0, 0, nJ * 10);
        }
    }
}
