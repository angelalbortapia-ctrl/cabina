using System.Collections.Generic;
using System.IO;
using Landorisco.Juego;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Landorisco.Editor
{
    /// <summary>Menú Landorisco: deja el proyecto listo para iPhone y arma la escena de prueba con el 737 y el tablero del techo.</summary>
    public static class Prepara
    {
        const string AJ = "Assets/Ajustes";
        static void Carpeta() { if (!AssetDatabase.IsValidFolder(AJ)) { if (Directory.Exists(AJ)) AssetDatabase.Refresh(); if (!AssetDatabase.IsValidFolder(AJ)) AssetDatabase.CreateFolder("Assets", "Ajustes"); } }

        /// <summary>Hace las dos cosas de un jalón. Se puede repetir sin daño.</summary>
        [MenuItem("Landorisco/Armar todo", false, 0)]
        static void Todo() { Proyecto(); Escena(); }

        [MenuItem("Landorisco/1. Preparar proyecto", false, 20)]
        static void Proyecto()
        {
            Carpeta(); var ren = ScriptableObject.CreateInstance<UniversalRendererData>(); AssetDatabase.CreateAsset(ren, "Assets/Ajustes/Dibujo.asset"); var urp = UniversalRenderPipelineAsset.Create(ren); urp.msaaSampleCount = 4; urp.shadowDistance = 140; AssetDatabase.CreateAsset(urp, "Assets/Ajustes/URP.asset");
            GraphicsSettings.defaultRenderPipeline = urp; QualitySettings.renderPipeline = urp; PlayerSettings.colorSpace = ColorSpace.Linear; PlayerSettings.companyName = "Landorisco"; PlayerSettings.productName = "Landorisco"; PlayerSettings.iOS.targetOSVersionString = "16.0"; PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation;
            foreach (var g in AssetDatabase.FindAssets("t:Texture2D", new[] { "Assets/Arte" }))
            {
                string r = AssetDatabase.GUIDToAssetPath(g); if (!(AssetImporter.GetAtPath(r) is TextureImporter i)) continue; i.maxTextureSize = r.Contains("pintura") || r.Contains("tablero_") ? 8192 : 4096; i.anisoLevel = 8; i.mipmapEnabled = true; i.wrapMode = TextureWrapMode.Clamp;
                if (r.EndsWith("_alto.png")) { i.textureType = TextureImporterType.NormalMap; i.convertToNormalmap = true; i.heightmapScale = .02f; } i.SaveAndReimport();
            }
            AssetDatabase.SaveAssets(); Debug.Log("Proyecto listo");
        }

        [MenuItem("Landorisco/2. Armar escena de prueba", false, 21)]
        static void Escena()
        {
            Carpeta(); hechos.Clear(); var es = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single); var pin = Material("pintura", "Universal Render Pipeline/Lit"); pin.SetTexture("_BaseMap", AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Arte/Avion/pintura.png")); pin.SetColor("_BaseColor", Color.white); pin.SetFloat("_Smoothness", .72f);
            // Blender entrega la nariz hacia atrás: una vuelta de 180 y queda viendo a +z, como lo pide el vuelo
            var av = new GameObject("Avion"); var cu = Pon("Assets/Arte/Avion/737.fbx", Vector3.zero); cu.transform.SetParent(av.transform, false); cu.transform.localEulerAngles = new Vector3(0, 180, 0); foreach (var r in av.GetComponentsInChildren<Renderer>()) r.sharedMaterial = pin;
            var cab = new GameObject("Cabina 737").transform; cab.position = new Vector3(0, 0, -40);
            Tabla(cab, "tablero", new Vector3(0, .74f, .92f), new Vector3(-75, 0, 0)); Tabla(cab, "mcp", new Vector3(0, 1.06f, .86f), new Vector3(-84, 0, 0)); Tabla(cab, "pedestal", new Vector3(0, .46f, .08f), new Vector3(-6, 0, 0)); Tabla(cab, "techo", new Vector3(0, 1.62f, .32f), new Vector3(-155, 0, 0));
            var v = new GameObject("Vuelo").AddComponent<VueloVivo>(); v.avion = av.transform; var cam = Camera.main.gameObject.AddComponent<CamaraLibre>(); cam.avion = av.transform; cam.cabina = cab;
            var piso = GameObject.CreatePrimitive(PrimitiveType.Plane); piso.name = "Piso"; piso.transform.position = new Vector3(0, -3.195f, 0); piso.transform.localScale = Vector3.one * 200; var mp = Material("piso", "Universal Render Pipeline/Lit"); mp.SetColor("_BaseColor", new Color(.36f, .355f, .34f)); mp.SetFloat("_Smoothness", .12f); piso.GetComponent<Renderer>().sharedMaterial = mp;
            var sol = Object.FindAnyObjectByType<Light>(); sol.transform.eulerAngles = new Vector3(32, 200, 0); sol.intensity = 1.6f; sol.color = new Color(1, .95f, .87f); sol.shadows = LightShadows.Soft; EditorSceneManager.SaveScene(es, "Assets/Prueba.unity");
        }
        // nombre del material en Blender -> color, brillo, metal y luz propia
        static readonly Dictionary<string, (string color, float brillo, float metal, float luz)> Tonos = new Dictionary<string, (string, float, float, float)>
        {
            ["neg"] = ("#1D1D1E", .55f, 0, 0), ["cro"] = ("#CECDCB", .80f, 1, 0), ["pun"] = ("#DEDDD8", .62f, 0, 0), ["per"] = ("#D8D7D2", .55f, 0, 0), ["roj"] = ("#AC1D1A", .68f, 0, 0), ["gun"] = ("#242425", .66f, 0, 0), ["mar"] = ("#4D5157", .50f, 0, 0), ["tor"] = ("#959593", .65f, 1, 0), ["agu"] = ("#F3F3F1", .5f, 0, .2f),
            ["am"] = ("#FFAD31", .7f, 0, 2.6f), ["az"] = ("#59B3FF", .7f, 0, 2.2f), ["ve"] = ("#50F990", .7f, 0, 2.2f), ["amb"] = ("#FFBC50", .7f, 0, 2.6f), ["num"] = ("#EDF9E7", .6f, 0, 1.8f), ["of"] = ("#22201D", .86f, 0, 0), ["lcd"] = ("#111814", .90f, 0, 0), ["neop"] = ("#7C776C", .5f, 0, 0), ["tecla"] = ("#424447", .54f, 0, 0), ["cla"] = ("#D6D6D2", .60f, 0, 0), ["ama"] = ("#E7C427", .6f, 0, 0),
        };
        static readonly Dictionary<string, Material> hechos = new Dictionary<string, Material>();
        static void Tabla(Transform padre, string n, Vector3 p, Vector3 giro)
        {
            var g = Pon($"Assets/Arte/Cabina/{n}.fbx", Vector3.zero); g.transform.SetParent(padre, false); g.transform.localPosition = p; g.transform.localRotation = Quaternion.Euler(giro) * Quaternion.Euler(0, 180, 0);
            foreach (var r in g.GetComponentsInChildren<Renderer>())
            {
                var ms = r.sharedMaterials; for (int i = 0; i < ms.Length; i++) { string k = ms[i] != null ? ms[i].name.Split('.')[0] : r.name; k = k switch { "punta" => "pun", "negro" => "neg", "cromo" => "cro", "perilla" => "per", "guarda" => "roj", "guardanegra" => "gun", "marco" => "mar", "tornillo" => "tor", "aguja" => "agu", "ambar" => "am", "azul" => "az", "verde" => "ve", "radio" => "amb", "apagada" => "of", "letrap" => "neop", "palancas" => "cla", "amarillo" => "ama", _ => k }; ms[i] = De(n, k); } r.sharedMaterials = ms;
            }
        }
        static Material De(string tabla, string k)
        {
            string id = k == "placa" ? "placa_" + tabla : k; if (hechos.TryGetValue(id, out var m) && m != null) return m; m = Material(id, "Universal Render Pipeline/Lit"); hechos[id] = m;
            if (k == "placa") { m.SetTexture("_BaseMap", AssetDatabase.LoadAssetAtPath<Texture2D>($"Assets/Arte/Cabina/{tabla}_color.png")); m.SetTexture("_BumpMap", AssetDatabase.LoadAssetAtPath<Texture2D>($"Assets/Arte/Cabina/{tabla}_alto.png")); m.EnableKeyword("_NORMALMAP"); m.SetFloat("_Smoothness", .42f); }
            else if (k.StartsWith("p_")) { m.SetColor("_BaseColor", Color.black); m.SetTexture("_EmissionMap", AssetDatabase.LoadAssetAtPath<Texture2D>($"Assets/Arte/Cabina/pant_{k.Substring(2)}.png")); m.SetColor("_EmissionColor", Color.white * 1.2f); m.EnableKeyword("_EMISSION"); m.SetFloat("_Smoothness", .85f); }
            else if (k == "vidrio") { m.SetFloat("_Surface", 1); m.SetFloat("_Blend", 0); m.SetOverrideTag("RenderType", "Transparent"); m.SetInt("_SrcBlend", (int)BlendMode.SrcAlpha); m.SetInt("_DstBlend", (int)BlendMode.OneMinusSrcAlpha); m.SetInt("_ZWrite", 0); m.EnableKeyword("_SURFACE_TYPE_TRANSPARENT"); m.renderQueue = 3000; m.SetColor("_BaseColor", new Color(1, 1, 1, .05f)); m.SetFloat("_Smoothness", .95f); }
            else if (Tonos.TryGetValue(k, out var t)) { ColorUtility.TryParseHtmlString(t.color, out var c); m.SetColor("_BaseColor", c); m.SetFloat("_Smoothness", t.brillo); m.SetFloat("_Metallic", t.metal); if (t.luz > 0) { m.SetColor("_EmissionColor", c * t.luz); m.EnableKeyword("_EMISSION"); } }
            return m;
        }
        static GameObject Pon(string r, Vector3 p) { var g = (GameObject)PrefabUtility.InstantiatePrefab(AssetDatabase.LoadAssetAtPath<GameObject>(r)); g.transform.position = p; return g; }
        static Material Material(string n, string s)
        {
            var sh = Shader.Find(s); if (sh == null) { Debug.LogError("No encuentro el material " + s); sh = Shader.Find("Universal Render Pipeline/Lit"); }
            string r = $"{AJ}/{n}.mat"; var m = AssetDatabase.LoadAssetAtPath<Material>(r); if (m != null) { m.shader = sh; return m; } m = new Material(sh); AssetDatabase.CreateAsset(m, r); return m;
        }
    }
}
