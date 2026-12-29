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
        static void Todo() { Proyecto(); Escena(); EditorUtility.DisplayDialog("Landorisco", "Listo, ya quedó armado.", "OK"); }

        /// <summary>Arma y arranca de un jalón.</summary>
        [MenuItem("Landorisco/Jugar", false, -10)]
        static void Jugar() { EditorPrefs.SetInt("ScriptCompilationDuringPlay", 1); EditorPrefs.SetInt("kAutoRefreshMode", 2); /* si llegan archivos nuevos mientras juegas, esperan a que pares */ if (EditorApplication.isPlaying) { EditorApplication.isPlaying = false; EditorUtility.DisplayDialog("Landorisco", "Ya paré el juego. Vuelve a darle a Jugar.", "OK"); return; } Proyecto(); Escena(); Nitido(); EditorApplication.isPlaying = true; }

        /// <summary>El visor de Unity trae prendido "Low Resolution Aspect Ratios": en una pantalla Retina dibuja a la mitad y estira. Aquí se apaga, y el juego llena la ventana al arrancar.</summary>
        static void Nitido()
        {
            try
            {
                var t = typeof(EditorWindow).Assembly.GetType("UnityEditor.GameView"); if (t == null) return; const System.Reflection.BindingFlags F = System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.NonPublic; var v = EditorWindow.GetWindow(t);
                var b = t.GetProperty("lowResolutionForAspectRatios", F); if (b != null && b.CanWrite) b.SetValue(v, false); else Debug.LogWarning("En la pestaña Game, abre el menú de la proporción y apaga Low Resolution Aspect Ratios.");
                var m = t.GetProperty("enterPlayModeBehavior", F); if (m != null && m.CanWrite && System.Enum.IsDefined(m.PropertyType, "PlayMaximized")) m.SetValue(v, System.Enum.Parse(m.PropertyType, "PlayMaximized")); v.Repaint();
            }
            catch (System.Exception e) { Debug.LogWarning("No pude poner nítido el visor: " + e.Message); }
        }

        [MenuItem("Landorisco/1. Preparar proyecto", false, 20)]
        static void Proyecto()
        {
            Carpeta(); var ren = AssetDatabase.LoadAssetAtPath<UniversalRendererData>("Assets/Ajustes/Dibujo.asset"); bool nuevo = ren == null; if (nuevo) ren = ScriptableObject.CreateInstance<UniversalRendererData>(); ren.postProcessData = AssetDatabase.LoadAssetAtPath<PostProcessData>("Packages/com.unity.render-pipelines.universal/Runtime/Data/PostProcessData.asset"); if (nuevo) AssetDatabase.CreateAsset(ren, "Assets/Ajustes/Dibujo.asset"); else EditorUtility.SetDirty(ren); var urp = nuevo ? null : AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>("Assets/Ajustes/URP.asset"); bool otro = urp == null; if (otro) urp = UniversalRenderPipelineAsset.Create(ren); urp.msaaSampleCount = 4; urp.shadowDistance = 140; urp.supportsHDR = true; urp.mainLightShadowmapResolution = 4096; urp.shadowCascadeCount = 4; urp.cascade4Split = new Vector3(.03f, .12f, .4f); if (otro) AssetDatabase.CreateAsset(urp, "Assets/Ajustes/URP.asset"); else EditorUtility.SetDirty(urp); var so = new SerializedObject(urp); so.FindProperty("m_SoftShadowsSupported").boolValue = true; so.ApplyModifiedPropertiesWithoutUndo(); Tono();
            GraphicsSettings.defaultRenderPipeline = urp; QualitySettings.renderPipeline = urp; PlayerSettings.colorSpace = ColorSpace.Linear; PlayerSettings.companyName = "Landorisco"; PlayerSettings.productName = "Landorisco"; PlayerSettings.iOS.targetOSVersionString = "16.0"; PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation;
            foreach (var g in AssetDatabase.FindAssets("t:Texture2D", new[] { "Assets/Arte" }))
            {
                string r = AssetDatabase.GUIDToAssetPath(g); if (!(AssetImporter.GetAtPath(r) is TextureImporter i)) continue; bool ta = r.Contains("/Cabina/"); string YA = ta ? "landorisco 4" : "landorisco 3"; if (i.userData == YA) continue; i.userData = YA; // ya acomodada: volver a importar tarda
                if (r.StartsWith("Assets/Arte/Paisaje/") || r.EndsWith("/ruta.jpg") || r.EndsWith("/cancun.jpg")) { DePaisaje(i, r); continue; } i.maxTextureSize = r.Contains("pintura") || r.Contains("tablero_") || r.Contains("pista.") || r.Contains("ruta.") ? 8192 : 4096; i.anisoLevel = ta ? 16 : 8; i.mipmapEnabled = true; if (ta) { i.mipMapBias = -.6f; i.mipmapFilter = TextureImporterMipFilter.KaiserFilter; i.textureCompression = TextureImporterCompression.CompressedHQ; } i.wrapMode = r.Contains("muro") || r.Contains("grano") ? TextureWrapMode.Repeat : TextureWrapMode.Clamp; if (r.EndsWith("grano.png")) { i.sRGBTexture = false; i.mipmapFadeDistanceStart = 2; i.mipmapFadeDistanceEnd = 7; } if (r.Contains("/Mundo/") && r.EndsWith("numeros.png")) i.alphaIsTransparency = true;
                if (r.EndsWith("_alto.png")) { i.textureType = TextureImporterType.NormalMap; i.convertToNormalmap = true; i.heightmapScale = .02f; } else if (r.EndsWith("disco.png")) i.alphaIsTransparency = true; else if (r.EndsWith("letras.png")) { i.alphaIsTransparency = true; i.textureCompression = TextureImporterCompression.Uncompressed; } else if (r.EndsWith("_relieve.jpg")) i.textureType = TextureImporterType.NormalMap; i.SaveAndReimport();
            }
            Moviles.Permite(); AssetDatabase.SaveAssets(); Debug.Log("Proyecto listo");
        }

        /// <summary>Las fotos del paisaje van tal cual, sin pasar por la curva de color: el programa hace esa cuenta, como en la web.</summary>
        static void DePaisaje(TextureImporter i, string r)
        {
            i.sRGBTexture = false; i.maxTextureSize = 8192; i.npotScale = TextureImporterNPOTScale.None; i.mipmapEnabled = true; i.anisoLevel = 8; i.alphaSource = TextureImporterAlphaSource.None; i.wrapMode = r.EndsWith("mur.png") || r.EndsWith("vid.png") || r.EndsWith("lam.png") ? TextureWrapMode.Repeat : TextureWrapMode.Clamp; i.textureCompression = r.EndsWith("aero.png") || r.EndsWith("normal.png") || r.EndsWith("capas.png") || r.Contains("nubes_") ? TextureImporterCompression.CompressedHQ : TextureImporterCompression.Compressed; i.SaveAndReimport();
        }

        /// <summary>El revelado de la imagen: curva de cine AgX, brillo en lo muy claro y un poco de contraste.</summary>
        static VolumeProfile Tono()
        {
            const string r = AJ + "/Tono.asset"; var p = AssetDatabase.LoadAssetAtPath<VolumeProfile>(r); if (p != null) { AssetDatabase.DeleteAsset(r); } p = ScriptableObject.CreateInstance<VolumeProfile>(); AssetDatabase.CreateAsset(p, r);
            var t = p.Add<Tonemapping>(); t.mode.Override(TonemappingMode.AgX); var b = p.Add<Bloom>(); b.threshold.Override(1.4f); b.intensity.Override(.35f); b.scatter.Override(.6f); var c = p.Add<ColorAdjustments>(); c.postExposure.Override(.45f); c.contrast.Override(10); c.saturation.Override(8);
            foreach (var q in p.components) { q.hideFlags = HideFlags.HideInInspector | HideFlags.HideInHierarchy; AssetDatabase.AddObjectToAsset(q, p); } EditorUtility.SetDirty(p); AssetDatabase.SaveAssets(); return p;
        }

        [MenuItem("Landorisco/2. Armar escena de prueba", false, 21)]
        static void Escena()
        {
            Carpeta(); hechos.Clear(); var es = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single); var pin = Material("pintura", "Universal Render Pipeline/Lit"); pin.SetTexture("_BaseMap", AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Arte/Avion/pintura.png")); pin.SetColor("_BaseColor", Color.white); pin.SetFloat("_Smoothness", .72f);
            // Blender entrega la nariz hacia atrás: una vuelta de 180 y queda viendo a +z, como lo pide el vuelo
            var av = new GameObject("Avion"); var cu = Pon("Assets/Arte/Avion/737.fbx", Vector3.zero); cu.transform.SetParent(av.transform, false); cu.transform.localEulerAngles = new Vector3(0, 180, 0); foreach (var r in av.GetComponentsInChildren<Renderer>()) r.sharedMaterial = pin;
            // la cabina va dentro del avión, en su lugar; de adentro se esconde el fuselaje y de afuera se esconde ella
            var cab = new GameObject("Cabina 737").transform; cab.SetParent(av.transform, false); cab.localPosition = new Vector3(0, -.39f, 15.7f); Cuerpo(cab);
Tabla(cab, "tablero", new Vector3(0, .68f, .955f), new Vector3(-75, 0, 0)); Tabla(cab, "mcp", new Vector3(0, 1.04f, .73f), new Vector3(-84, 0, 0)); Tabla(cab, "efis", new Vector3(-.477f, 1.04f, .73f), new Vector3(-84, 0, 0)); Tabla(cab, "efis", new Vector3(.477f, 1.04f, .73f), new Vector3(-84, 0, 0)); Tabla(cab, "cdus", new Vector3(0, .485f, .77f), new Vector3(-15, 0, 0)); Tabla(cab, "pedestal", new Vector3(0, .46f, -.07f), new Vector3(-6, 0, 0)); Tabla(cab, "techo", new Vector3(0, 1.66f, .12f), new Vector3(-152, 0, 0));
            var v = new GameObject("Vuelo").AddComponent<VueloVivo>(); v.avion = av.transform; v.palancas = Moviles.Separa(cab); v.tablero = Pantallas(cab.gameObject); var cam = Camera.main.gameObject.AddComponent<CamaraLibre>(); cam.avion = av.transform; cam.cabina = cab; cam.fuselaje = cu; v.camara = cam; v.sonido = v.gameObject.AddComponent<Sonido>(); v.relieve = AssetDatabase.LoadAssetAtPath<TextAsset>("Assets/Arte/Mundo/alturas.bytes"); v.superficies = Bisagras.Arma(av.transform, pin, Disco()); cam.adentro = true; cam.gameObject.GetComponent<Camera>().GetUniversalAdditionalCameraData().renderPostProcessing = true; var vo = new GameObject("Tono").AddComponent<Volume>(); vo.isGlobal = true; vo.sharedProfile = AssetDatabase.LoadAssetAtPath<VolumeProfile>(AJ + "/Tono.asset") ?? Tono();
            v.mundo = Tierra.Arma(); v.mundo.position = v.Lugar(); v.cancun = GameObject.Find("Cancun").transform; v.cancun.position = v.LugarCancun(); Object.FindAnyObjectByType<Paisaje>().avion = av.transform; v.camino = AssetDatabase.LoadAssetAtPath<TextAsset>("Assets/Arte/Mundo/alturas2.bytes"); var vo_ = new List<AudioClip>(); foreach (var g in AssetDatabase.FindAssets("t:AudioClip", new[] { "Assets/Arte/Voces" })) vo_.Add(AssetDatabase.LoadAssetAtPath<AudioClip>(AssetDatabase.GUIDToAssetPath(g))); v.voces = vo_.ToArray(); Extras(v); av.transform.rotation = Quaternion.Euler(0, v.Rumbo(), 0); Camera.main.farClipPlane = 160000;
            var sol = Object.FindAnyObjectByType<Light>(); sol.transform.eulerAngles = new Vector3(36, 310, 0); sol.intensity = 2.1f; sol.color = new Color(1, .95f, .87f); sol.shadows = LightShadows.Soft; EditorSceneManager.SaveScene(es, "Assets/Prueba.unity");
        }
        static Material Disco() { var m = Material("disco", "Sprites/Default"); m.SetTexture("_MainTex", AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Arte/Avion/disco.png")); return m; }
        /// <summary>Lo que piden las lecciones y emergencias: aros, humo y otros aviones. Nada de esto toca la cabina.</summary>
        static void Extras(VueloVivo v)
        {
            Material Liso(string n, Color c) { var m = Material(n, "Universal Render Pipeline/Unlit"); m.SetColor("_BaseColor", c); m.SetFloat("_Cull", 0); return m; } v.aroSigue = Liso("aro_sigue", new Color(1, .42f, .08f) * 1.6f); v.aroLuego = Liso("aro_luego", new Color(.95f, .93f, .86f)); v.humo = Material("humo", "Sprites/Default"); var o = new List<Transform>(); var su = new List<Superficies>();
            for (int i = 0; i < 3; i++) { var g = new GameObject("Otro avion " + (i + 1)); var c = Pon("Assets/Arte/Avion/737.fbx", Vector3.zero); c.transform.SetParent(g.transform, false); c.transform.localEulerAngles = new Vector3(0, 180, 0); foreach (var r in g.GetComponentsInChildren<Renderer>()) { r.sharedMaterial = Material("pintura", "Universal Render Pipeline/Lit"); r.shadowCastingMode = ShadowCastingMode.Off; } su.Add(Bisagras.Arma(g.transform, Material("pintura", "Universal Render Pipeline/Lit"), Disco())); g.SetActive(false); o.Add(g.transform); } v.otros = o.ToArray(); v.suOtros = su.ToArray();
        }
        // nombre del material en Blender -> color, brillo, metal y luz propia
        static readonly Dictionary<string, (string color, float brillo, float metal, float luz)> Tonos = new Dictionary<string, (string, float, float, float)>
        {
            ["neg"] = ("#1D1D1E", .55f, 0, 0), ["cro"] = ("#CECDCB", .80f, 1, 0), ["pun"] = ("#DEDDD8", .62f, 0, 0), ["per"] = ("#D8D7D2", .55f, 0, 0), ["roj"] = ("#AC1D1A", .68f, 0, 0), ["gun"] = ("#242425", .66f, 0, 0), ["mar"] = ("#4D5157", .50f, 0, 0), ["tor"] = ("#959593", .65f, 1, 0), ["agu"] = ("#F3F3F1", .5f, 0, .2f),
            ["am"] = ("#FFAD31", .7f, 0, 2.6f), ["az"] = ("#59B3FF", .7f, 0, 2.2f), ["ve"] = ("#50F990", .7f, 0, 2.2f), ["amb"] = ("#FFBC50", .7f, 0, 2.6f), ["num"] = ("#EDF9E7", .6f, 0, 1.8f), ["of"] = ("#22201D", .86f, 0, 0), ["lcd"] = ("#111814", .90f, 0, 0), ["neop"] = ("#7C776C", .5f, 0, 0), ["tecla"] = ("#424447", .54f, 0, 0), ["cla"] = ("#D6D6D2", .60f, 0, 0), ["ama"] = ("#E7C427", .6f, 0, 0),
        };
        static TableroVivo Pantallas(GameObject cab)
        {
            var t = cab.AddComponent<TableroVivo>(); var vu = new List<Renderer>(); var ma = new List<Renderer>(); var re = new List<Renderer>();
            foreach (var r in cab.GetComponentsInChildren<Renderer>()) { string k = r.sharedMaterial != null ? r.sharedMaterial.name : ""; if (k == "p_vuelo") vu.Add(r); else if (k == "p_mapa" || k == "p_motor") ma.Add(r); else if (k == "p_respaldo") re.Add(r); }
            t.vuelo = vu.ToArray(); t.mapa = ma.ToArray(); t.respaldo = re.ToArray(); var m = Material("trazo", "Sprites/Default"); m.SetTexture("_MainTex", AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Arte/Pantallas/letras.png")); t.trazo = m; if (vu.Count != 2 || ma.Count != 2 || re.Count != 1) Debug.LogError($"Faltan pantallas: {vu.Count} {ma.Count} {re.Count}"); return t;
        }
        static readonly Dictionary<string, float> Brillo = new Dictionary<string, float> { ["forro"] = .28f, ["crema"] = .30f, ["oscuro"] = .36f, ["parasol"] = .10f, ["gris"] = .42f, ["piso"] = .08f, ["borrega"] = .02f, ["tela"] = .05f, ["cuero"] = .42f, ["cinta"] = .15f, ["metal"] = .70f, ["goma"] = .30f, ["volante"] = .50f, ["blanco"] = .45f, ["rojo"] = .5f, ["ambar"] = .5f, ["ama"] = .5f, ["letra"] = .2f, ["tinta"] = .2f };
        static void Cuerpo(Transform padre)
        {
            var g = Pon("Assets/Arte/Cabina/cabina.fbx", Vector3.zero); g.transform.SetParent(padre, false); g.transform.localPosition = Vector3.zero; g.transform.localRotation = Quaternion.Euler(0, 180, 0); var col = AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Arte/Cabina/cabina_color.jpg"); var rel = AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Arte/Cabina/cabina_relieve.jpg");
            foreach (var r in g.GetComponentsInChildren<Renderer>())
            {
                r.shadowCastingMode = ShadowCastingMode.TwoSided; var ms = r.sharedMaterials;
                for (int i = 0; i < ms.Length; i++)
                {
                    string k = ms[i] != null ? ms[i].name.Split('.')[0] : r.name; if (k == "ventana") { ms[i] = De("cabina", "vidrio"); r.shadowCastingMode = ShadowCastingMode.Off; r.enabled = false; continue; }
                    if (k == "pelo") { var pe = Material("cab_pelo", "Universal Render Pipeline/Lit"); pe.SetColor("_BaseColor", Color.white); pe.SetTexture("_BaseMap", AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Arte/Cabina/pelo.png")); pe.SetFloat("_Smoothness", .05f); pe.SetFloat("_Cull", 0); ms[i] = pe; r.shadowCastingMode = ShadowCastingMode.Off; continue; }
                    if (k == "letra" || k == "tinta") { var le = Material("cab_" + k, "Universal Render Pipeline/Lit"); le.SetColor("_BaseColor", k == "letra" ? new Color(.80f, .81f, .79f) : new Color(.07f, .07f, .07f)); le.SetFloat("_Smoothness", .2f); ms[i] = le; continue; }
                    var m = Material("cab_" + k, "Universal Render Pipeline/Lit"); m.SetColor("_BaseColor", Color.white); m.SetTexture("_BaseMap", col); m.SetTexture("_BumpMap", rel); m.EnableKeyword("_NORMALMAP"); m.SetFloat("_Smoothness", Brillo.TryGetValue(k, out var b) ? b : .3f); m.SetFloat("_Metallic", k == "metal" ? .5f : 0); if (k == "cinta") m.SetFloat("_Cull", 0); ms[i] = m;
                }
                r.sharedMaterials = ms;
            }
        }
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
            string id = k == "placa" ? "placa_" + tabla : k; if (hechos.TryGetValue(id, out var m) && m != null) return m; bool luz = k.StartsWith("p_") || (Tonos.TryGetValue(k, out var q) && q.luz > 1); m = Material(id, luz ? "Universal Render Pipeline/Unlit" : "Universal Render Pipeline/Lit"); hechos[id] = m;
            if (k == "placa") { m.SetTexture("_BaseMap", AssetDatabase.LoadAssetAtPath<Texture2D>($"Assets/Arte/Cabina/{tabla}_color.png")); m.SetTexture("_BumpMap", AssetDatabase.LoadAssetAtPath<Texture2D>($"Assets/Arte/Cabina/{tabla}_alto.png")); m.EnableKeyword("_NORMALMAP"); m.SetFloat("_Smoothness", .42f); }
            else if (k.StartsWith("p_")) { m.SetColor("_BaseColor", Color.white * 1.15f); m.SetTexture("_BaseMap", AssetDatabase.LoadAssetAtPath<Texture2D>($"Assets/Arte/Cabina/pant_{k.Substring(2)}.png")); }
            else if (k == "vidrio") { m.SetFloat("_Surface", 1); m.SetFloat("_Blend", 0); m.SetOverrideTag("RenderType", "Transparent"); m.SetInt("_SrcBlend", (int)BlendMode.SrcAlpha); m.SetInt("_DstBlend", (int)BlendMode.OneMinusSrcAlpha); m.SetInt("_ZWrite", 0); m.EnableKeyword("_SURFACE_TYPE_TRANSPARENT"); m.renderQueue = 3000; m.SetColor("_BaseColor", new Color(1, 1, 1, .05f)); m.SetFloat("_Smoothness", .95f); }
            else if (Tonos.TryGetValue(k, out var t)) { ColorUtility.TryParseHtmlString(t.color, out var c); m.SetColor("_BaseColor", luz ? c * t.luz * .8f : c); if (!luz) { m.SetFloat("_Smoothness", t.brillo); m.SetFloat("_Metallic", t.metal); } }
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
