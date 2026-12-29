using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Text;
using UnityEditor;
using UnityEngine;
using UnityEngine.Rendering;

namespace Landorisco.Editor
{
    /// <summary>Lee Assets/Arte/Mundo/mundo.bytes (lo escribe Arte/mundo.py) y arma el Valle de México: terreno, AICM, pistas y edificios.</summary>
    public static class Tierra
    {
        const string AR = "Assets/Arte/Mundo/", AJ = "Assets/Ajustes/";
        static Material M(string n, string foto, Color c, float grano = 0, bool recorte = false)
        {
            var sh = Shader.Find("Universal Render Pipeline/Lit"); string r = AJ + "m_" + n + ".mat"; var m = AssetDatabase.LoadAssetAtPath<Material>(r); if (m == null) { m = new Material(sh); AssetDatabase.CreateAsset(m, r); } m.shader = sh; m.SetColor("_BaseColor", c); m.SetFloat("_Smoothness", .08f); m.SetFloat("_SpecularHighlights", 0); m.EnableKeyword("_SPECULARHIGHLIGHTS_OFF"); m.SetFloat("_EnvironmentReflections", 0); m.EnableKeyword("_ENVIRONMENTREFLECTIONS_OFF");
            if (foto != null) m.SetTexture("_BaseMap", AssetDatabase.LoadAssetAtPath<Texture2D>(AR + foto));
            if (grano > 0) { m.SetTexture("_DetailAlbedoMap", AssetDatabase.LoadAssetAtPath<Texture2D>(AR + "grano.png")); m.SetTextureScale("_DetailAlbedoMap", new Vector2(grano, grano)); m.SetFloat("_DetailAlbedoMapScale", 1); m.EnableKeyword("_DETAIL_MULX2"); }
            if (recorte) { m.SetFloat("_AlphaClip", 1); m.SetFloat("_Cutoff", .5f); m.EnableKeyword("_ALPHATEST_ON"); m.SetOverrideTag("RenderType", "TransparentCutout"); m.renderQueue = 2450; } return m;
        }

        public static Transform Arma()
        {
            var bl = Color.white; Material[] Casas(string techo) => new[] { M("muro0", "muro0.jpg", bl), M("muro1", "muro1.jpg", bl), M("muro2", "muro2.jpg", bl), M("muro3", "muro3.jpg", bl), M("muro4", "muro4.jpg", bl), M("muro5", "muro5.jpg", bl), M("muro6", "muro6.jpg", bl), M("techos_" + techo, techo + ".jpg", bl) };
            var pi = M("pista", "pista.jpg", bl, 40); var ma = M("marcas", null, new Color(.86f, .86f, .84f)); var nu = M("numeros", "numeros.png", new Color(.97f, .97f, .95f), 0, true); var am = M("rodaje", null, new Color(.86f, .70f, .16f));
            Dictionary<string, Material[]> Todos(string cerca, string campo) => new Dictionary<string, Material[]> { ["cerca"] = new[] { M(cerca, cerca + ".jpg", bl, 1400) }, ["lejos"] = new[] { M("lejos", "lejos.jpg", bl) }, ["ruta"] = new[] { M("ruta", "ruta.jpg", bl) }, ["campo"] = new[] { M(campo, campo + ".jpg", bl, 700) }, ["pista"] = new[] { pi }, ["marcas"] = new[] { ma }, ["numeros"] = new[] { nu }, ["rodaje"] = new[] { am }, ["casas"] = Casas(cerca) };
            var raiz = Lee("Mundo", "mundo.bytes", Todos("cerca", "campo")); var ru = Lee("Camino", "ruta.bytes", Todos("cerca", "campo")); ru.SetParent(raiz, false); Lee("Cancun", "cancun.bytes", Todos("cancun", "campo-cancun")); Cielo(); return raiz;
        }

        static Transform Lee(string nombre, string archivo, Dictionary<string, Material[]> mat)
        {
            var raiz = new GameObject(nombre).transform; var pa = AssetDatabase.LoadAssetAtPath<TextAsset>(AR + archivo); if (pa == null) { Debug.LogError("Falta " + archivo); return raiz; } byte[] b; using (var ms = new MemoryStream(pa.bytes)) using (var gz = new GZipStream(ms, CompressionMode.Decompress)) using (var o = new MemoryStream()) { gz.CopyTo(o); b = o.ToArray(); }
            int p = 4, cuantas = System.BitConverter.ToInt32(b, 0); for (int q = 0; q < cuantas; q++)
            {
                int l = System.BitConverter.ToInt32(b, p); string nom = Encoding.ASCII.GetString(b, p + 4, l); p += 4 + l; int nv = System.BitConverter.ToInt32(b, p), ns = System.BitConverter.ToInt32(b, p + 4); p += 8; var su = new int[ns]; for (int i = 0; i < ns; i++) su[i] = System.BitConverter.ToInt32(b, p + 4 * i); p += 4 * ns;
                var f = new float[nv * 5]; System.Buffer.BlockCopy(b, p, f, 0, nv * 20); p += nv * 20; var v = new Vector3[nv]; var u = new Vector2[nv]; for (int i = 0; i < nv; i++) { v[i] = new Vector3(f[i * 3], f[i * 3 + 1], f[i * 3 + 2]); u[i] = new Vector2(f[nv * 3 + i * 2], f[nv * 3 + i * 2 + 1]); }
                var m = new Mesh { name = nom, indexFormat = IndexFormat.UInt32 }; m.SetVertices(v); m.SetUVs(0, u); m.subMeshCount = ns; for (int s = 0; s < ns; s++) { var t = new int[su[s]]; System.Buffer.BlockCopy(b, p, t, 0, su[s] * 4); p += su[s] * 4; m.SetTriangles(t, s, false); } m.RecalculateNormals(); m.RecalculateBounds();
                string r = AJ + "malla_" + nombre + "_" + nom + ".asset"; AssetDatabase.DeleteAsset(r); AssetDatabase.CreateAsset(m, r); var g = new GameObject(nom); g.transform.SetParent(raiz, false); g.AddComponent<MeshFilter>().sharedMesh = m; var re = g.AddComponent<MeshRenderer>(); re.sharedMaterials = mat[nom]; re.shadowCastingMode = nom == "casas" ? ShadowCastingMode.On : ShadowCastingMode.Off;
            }
            return raiz;
        }

        static void Cielo()
        {
            // cielo de nubes, luz de relleno del mismo cielo y bruma del Valle
            var sk = AssetDatabase.LoadAssetAtPath<Material>(AJ + "cielo.mat"); if (sk == null) { sk = new Material(Shader.Find("Skybox/Panoramic")); AssetDatabase.CreateAsset(sk, AJ + "cielo.mat"); } sk.SetTexture("_MainTex", AssetDatabase.LoadAssetAtPath<Texture2D>(AR + "cielo.jpg")); sk.SetFloat("_Exposure", 1.25f); sk.SetFloat("_Mapping", 1); sk.SetFloat("_ImageType", 0); sk.SetFloat("_Rotation", 90); RenderSettings.skybox = sk;
            RenderSettings.fog = true; RenderSettings.fogMode = FogMode.ExponentialSquared; RenderSettings.fogDensity = .000022f; RenderSettings.fogColor = new Color(.77f, .82f, .87f);
        }
    }
}
