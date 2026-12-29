using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Text;
using Landorisco.Juego;
using UnityEditor;
using UnityEngine;
using UnityEngine.Rendering;

namespace Landorisco.Editor
{
    /// <summary>Lee Assets/Arte/Mundo/mundo.bytes (lo escribe Arte/mundo.py) y arma el terreno, los aeropuertos y el paisaje.</summary>
    public static class Tierra
    {
        const string AR = "Assets/Arte/Mundo/", AJ = "Assets/Ajustes/";
        const string PA = "Assets/Arte/Paisaje/";
        static T Trae<T>(string r) where T : Object { var q = AssetDatabase.LoadAssetAtPath<T>(r); if (q == null) Debug.LogError("Falta " + r); return q; }
        /// <summary>Material con un programa del paisaje; quien lo llama le pone sus fotos y medidas.</summary>
        static Material M(string n, string programa, string clave = null)
        {
            var sh = Shader.Find("Landorisco/" + programa); if (sh == null) sh = Trae<Shader>(PA + "Sombras/" + programa + ".shader"); string r = AJ + "p_" + n + ".mat"; var m = AssetDatabase.LoadAssetAtPath<Material>(r); if (m == null) { m = new Material(sh); AssetDatabase.CreateAsset(m, r); } m.shader = sh; if (clave != null) foreach (var k in clave.Split(' ')) m.EnableKeyword(k); return m;
        }
        [System.Serializable] class Pis { public float[] _PA0, _PA1, _PB0, _PB1, _Plat; } [System.Serializable] class Datos { public float[] foto, calles, aero, valle, altura; public Pis mex, cun; }
        static Datos dat; static Vector4 V(float[] f) => new Vector4(f[0], f[1], f[2], f[3]); static Texture2D Tx(string n) => Trae<Texture2D>(PA + n);
        static void Fotos(Material m, bool cun)
        {
            var c = cun ? new Vector4(-17000, 17000, 34000, 34000) : V(dat.foto); m.SetTexture("_Foto", cun ? Trae<Texture2D>(AR + "cancun.jpg") : Tx("foto.jpg")); m.SetTexture("_Valle", cun ? Trae<Texture2D>(AR + "cancun.jpg") : Tx("valle.jpg")); m.SetTexture("_Capas", Tx("capas.png")); m.SetVector("_FotoC", c); m.SetVector("_ValleC", cun ? c : V(dat.valle));
        }
        static void Pistas(Material m, bool cun) { var p = cun ? dat.cun : dat.mex; m.SetVector("_PA0", V(p._PA0)); m.SetVector("_PA1", V(p._PA1)); m.SetVector("_PB0", V(p._PB0)); m.SetVector("_PB1", V(p._PB1)); m.SetVector("_Plat", V(p._Plat)); m.SetTexture("_Aero", Tx("aero.png")); m.SetVector("_AeroC", V(dat.aero)); }
        const float ELEV = 7297 * .3048f;

        public static Transform Arma()
        {
            dat = JsonUtility.FromJson<Datos>(Trae<TextAsset>(PA + "pistas.json").text); Material Suelo(string n, string k, bool cun) { var m = M("suelo_" + n, "Suelo", k); Fotos(m, cun); if (n != "ruta") Pistas(m, cun); m.SetTexture("_Calles", Tx("calles.jpg")); m.SetVector("_CallesC", V(dat.calles)); m.SetTexture("_Normal", Tx("normal.png")); m.SetTexture("_Num", Tx("cabeceras.png")); m.SetTexture("_SombraNubes", Tx("sombra_nubes.png")); m.SetVector("_AltC", new Vector4(cun ? 0 : ELEV, 0, 0, 0)); return m; }
            var va = Suelo("valle", "_VALLE", false); var ru = Suelo("ruta", "_RUTA", false); ru.SetTexture("_Valle", Trae<Texture2D>(AR + "ruta.jpg")); var (x0, z1, an, al) = Ruta(); ru.SetVector("_ValleC", new Vector4(x0, z1, an, al)); var co = Suelo("cancun", "_COSTA", true);
            Dictionary<string, Material[]> Todos(Material m) => new Dictionary<string, Material[]> { ["cerca"] = new[] { m }, ["lejos"] = new[] { m }, ["ruta"] = new[] { ru }, ["campo"] = new[] { m } };
            var raiz = Lee("Mundo", "mundo.bytes", Todos(va)); var ca = Lee("Camino", "ruta.bytes", Todos(va)); ca.SetParent(raiz, false); var cu = Lee("Cancun", "cancun.bytes", Todos(co)); Cielo(); Piezas(raiz, cu); Vivo(raiz, cu); return raiz;
        }
        /// <summary>El recuadro de ruta.jpg (de 102 a 86 oeste y de 16 a 24 norte) en metros del juego.</summary>
        static (float, float, float, float) Ruta() { var m = Plan.MexicoCancun().Mapa; var (n1, e0) = m.A(24, -102); var (n0, e1) = m.A(16, -86); return ((float)e0, (float)n1, (float)(e1 - e0), (float)(n1 - n0)); }

        /// <summary>Terminales, aviones parados, letreros y monumentos.</summary>
        static void Piezas(Transform mex, Transform cun)
        {
            Material Pz(string n, string prog, float alto, float piso) { var m = M(n, prog); if (prog == "Pieza") { m.SetTexture("_Mur", Tx("mur.png")); m.SetTexture("_Vid", Tx("vid.png")); m.SetTexture("_Lam", Tx("lam.png")); m.SetTexture("_Letreros", Tx("letreros.png")); } m.SetVector("_AltC", new Vector4(alto, piso, 0, 0)); return m; }
            var b = Trae<TextAsset>(PA + "piezas.bytes").bytes; int p = 4, n = System.BitConverter.ToInt32(b, 0); for (int q = 0; q < n; q++)
            {
                int l = System.BitConverter.ToInt32(b, p); string nom = Encoding.ASCII.GetString(b, p + 4, l); p += 4 + l; int nv = System.BitConverter.ToInt32(b, p), ni = System.BitConverter.ToInt32(b, p + 4); p += 8; var v = new Vector3[nv]; var no = new Vector3[nv]; var c = new Color32[nv]; var u = new Vector2[nv]; float F(int i) => System.BitConverter.ToSingle(b, i);
                for (int i = 0; i < nv; i++, p += 28) { v[i] = new Vector3(F(p), F(p + 4), F(p + 8)); no[i] = new Vector3((sbyte)b[p + 12], (sbyte)b[p + 13], (sbyte)b[p + 14]) * (1 / 127f); c[i] = new Color32(b[p + 16], b[p + 17], b[p + 18], b[p + 19]); u[i] = new Vector2(F(p + 20), F(p + 24)); } var t = new int[ni]; System.Buffer.BlockCopy(b, p, t, 0, ni * 4); p += ni * 4;
                var m = new Mesh { name = nom, indexFormat = IndexFormat.UInt32 }; m.SetVertices(v); m.SetNormals(no); m.SetColors(c); m.SetUVs(0, u); m.SetTriangles(t, 0, true); string r = AJ + "malla_pieza_" + nom + ".asset"; AssetDatabase.DeleteAsset(r); AssetDatabase.CreateAsset(m, r); bool k = nom == "cun"; float al = k ? 0 : ELEV, pi = k ? 19 * .3048f : 0;
                void Pon(string nn, Material ma) { var g = new GameObject(nn); g.transform.SetParent(k ? cun : mex, false); g.AddComponent<MeshFilter>().sharedMesh = m; var re = g.AddComponent<MeshRenderer>(); re.sharedMaterial = ma; re.shadowCastingMode = ShadowCastingMode.Off; re.receiveShadows = false; } Pon("Piezas " + nom, Pz("pieza_" + (k ? "cun" : "mex"), "Pieza", al, pi)); if (nom != "ciudad") Pon("Sombra " + nom, Pz("piezasombra_" + (k ? "cun" : "mex"), "PiezaSombra", al, pi));
            }
        }
        /// <summary>Casas, árboles, tinacos, cielo y nubes: los dibuja Paisaje cuadro por cuadro.</summary>
        static void Vivo(Transform mex, Transform cun)
        {
            var q = new GameObject("Paisaje").AddComponent<Paisaje>(); q.enabled = false; Paisaje.Campo C(Transform r, bool k) { string n = k ? "cun" : "mex", s = k ? " _COSTA" : ""; Material H(string a, string prog, string cl) { var m = M(a + "_" + n, prog, (cl + s).Trim() == "" ? null : (cl + s).Trim()); Fotos(m, k); return m; } var ar = H("arbol", "Arboles", ""); Pistas(ar, k); ar.SetVector("_AlturaC", V(dat.altura)); ar.SetVector("_AlturaP", new Vector4(19 * .3048f, k ? 0 : 1, k ? 0 : ELEV, k ? .8f : .45f)); return new Paisaje.Campo { raiz = r, casas = Trae<TextAsset>(PA + (k ? "casasc.bytes" : "casas.bytes")), casa = H("casa", "Casas", ""), torre = H("torre", "Casas", "_TORRE"), sombra = H("sombra", "CasasSombra", ""), sombraTorre = H("sombratorre", "CasasSombra", "_TORRE"), arbol = ar, elev = k ? 0 : ELEV, base_ = k ? 0 : 2250, bruma = k ? 70000 : 90000 }; }
            q.mexico = C(mex, false); q.cancun = C(cun, true); q.azotea = M("azotea", "Azotea"); q.cielo = M("cielo", "Cielo"); q.nube = M("nube", "Nubes"); q.nube.SetTexture("_NubeA", Tx("nubes_a.png")); q.nube.SetTexture("_NubeB", Tx("nubes_b.png")); q.nube.SetTexture("_NubeO", Tx("nubes_o.png")); q.altura = Trae<TextAsset>(PA + "altura.bytes"); q.silueta = Tx("silueta.png"); q.tabla = Trae<TextAsset>(PA + "tabla.bytes"); q.nubes = Trae<TextAsset>(PA + "nubes.bytes"); foreach (var l in Object.FindObjectsByType<Light>()) if (l.type == LightType.Directional) q.sol = l; q.enabled = true;
        }

        static Transform Lee(string nombre, string archivo, Dictionary<string, Material[]> mat)
        {
            var raiz = new GameObject(nombre).transform; var pa = AssetDatabase.LoadAssetAtPath<TextAsset>(AR + archivo); if (pa == null) { Debug.LogError("Falta " + archivo); return raiz; } byte[] b; using (var ms = new MemoryStream(pa.bytes)) using (var gz = new GZipStream(ms, CompressionMode.Decompress)) using (var o = new MemoryStream()) { gz.CopyTo(o); b = o.ToArray(); }
            int p = 4, cuantas = System.BitConverter.ToInt32(b, 0); for (int q = 0; q < cuantas; q++)
            {
                int l = System.BitConverter.ToInt32(b, p); string nom = Encoding.ASCII.GetString(b, p + 4, l); p += 4 + l; int nv = System.BitConverter.ToInt32(b, p), ns = System.BitConverter.ToInt32(b, p + 4); p += 8; var su = new int[ns]; for (int i = 0; i < ns; i++) su[i] = System.BitConverter.ToInt32(b, p + 4 * i); p += 4 * ns;
                var f = new float[nv * 5]; System.Buffer.BlockCopy(b, p, f, 0, nv * 20); p += nv * 20; var v = new Vector3[nv]; var u = new Vector2[nv]; for (int i = 0; i < nv; i++) { v[i] = new Vector3(f[i * 3], f[i * 3 + 1], f[i * 3 + 2]); u[i] = new Vector2(f[nv * 3 + i * 2], f[nv * 3 + i * 2 + 1]); }
                var m = new Mesh { name = nom, indexFormat = IndexFormat.UInt32 }; m.SetVertices(v); m.SetUVs(0, u); m.subMeshCount = ns; for (int s = 0; s < ns; s++) { var t = new int[su[s]]; System.Buffer.BlockCopy(b, p, t, 0, su[s] * 4); p += su[s] * 4; m.SetTriangles(t, s, false); } m.RecalculateNormals(); m.RecalculateBounds();
                string r = AJ + "malla_" + nombre + "_" + nom + ".asset"; AssetDatabase.DeleteAsset(r); AssetDatabase.CreateAsset(m, r); var g = new GameObject(nom); g.transform.SetParent(raiz, false); g.AddComponent<MeshFilter>().sharedMesh = m; var re = g.AddComponent<MeshRenderer>(); re.sharedMaterials = mat[nom]; re.shadowCastingMode = ShadowCastingMode.Off;
            }
            return raiz;
        }

        static void Cielo()
        {
            // este cielo ya no se ve (lo tapa el de Paisaje), pero es el que alumbra la cabina y el avión: no se toca
            var sk = AssetDatabase.LoadAssetAtPath<Material>(AJ + "cielo.mat"); if (sk == null) { sk = new Material(Shader.Find("Skybox/Panoramic")); AssetDatabase.CreateAsset(sk, AJ + "cielo.mat"); } sk.SetTexture("_MainTex", AssetDatabase.LoadAssetAtPath<Texture2D>(AR + "cielo.jpg")); sk.SetFloat("_Exposure", 1.25f); sk.SetFloat("_Mapping", 1); sk.SetFloat("_ImageType", 0); sk.SetFloat("_Rotation", 90); RenderSettings.skybox = sk;
            RenderSettings.fog = true; RenderSettings.fogMode = FogMode.ExponentialSquared; RenderSettings.fogDensity = .000022f; RenderSettings.fogColor = new Color(.77f, .82f, .87f);
        }
    }
}
