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
        [MenuItem("Landorisco/1. Preparar proyecto")]
        static void Proyecto()
        {
            Directory.CreateDirectory("Assets/Ajustes"); var ren = ScriptableObject.CreateInstance<UniversalRendererData>(); AssetDatabase.CreateAsset(ren, "Assets/Ajustes/Dibujo.asset"); var urp = UniversalRenderPipelineAsset.Create(ren); urp.msaaSampleCount = 4; urp.shadowDistance = 60; AssetDatabase.CreateAsset(urp, "Assets/Ajustes/URP.asset");
            GraphicsSettings.defaultRenderPipeline = urp; QualitySettings.renderPipeline = urp; PlayerSettings.colorSpace = ColorSpace.Linear; PlayerSettings.companyName = "Landorisco"; PlayerSettings.productName = "Landorisco"; PlayerSettings.iOS.targetOSVersionString = "16.0"; PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation;
            foreach (var r in new[] { "Avion/pintura.png", "Techo/techo_color.png", "Techo/techo_alto.png" }) { var i = (TextureImporter)AssetImporter.GetAtPath("Assets/Arte/" + r); i.maxTextureSize = r.StartsWith("Avion") ? 8192 : 4096; i.anisoLevel = 8; i.mipmapEnabled = true; if (r.EndsWith("alto.png")) { i.textureType = TextureImporterType.NormalMap; i.convertToNormalmap = true; i.heightmapScale = .02f; } i.SaveAndReimport(); }
            AssetDatabase.SaveAssets(); Debug.Log("Proyecto listo");
        }

        [MenuItem("Landorisco/2. Armar escena de prueba")]
        static void Escena()
        {
            var es = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single); var pin = Material("pintura", "Landorisco/Pintura"); pin.SetTexture("_Pintura", AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Arte/Avion/pintura.png"));
            var av = Pon("Assets/Arte/Avion/737.fbx", Vector3.zero); foreach (var r in av.GetComponentsInChildren<Renderer>()) r.sharedMaterial = pin; var te = Pon("Assets/Arte/Techo/techo.fbx", new Vector3(0, 0, -30));
            foreach (var r in te.GetComponentsInChildren<Renderer>()) if (r.name.EndsWith("_pl")) { var m = Material("placa", "Universal Render Pipeline/Lit"); m.SetTexture("_BaseMap", AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Arte/Techo/techo_color.png")); m.SetTexture("_BumpMap", AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Arte/Techo/techo_alto.png")); m.EnableKeyword("_NORMALMAP"); m.SetFloat("_Smoothness", .42f); r.sharedMaterial = m; }
            var v = new GameObject("Vuelo").AddComponent<VueloVivo>(); v.avion = av.transform; var c = Camera.main.transform; c.position = new Vector3(-30, 6, 28); c.LookAt(new Vector3(0, 2, 0)); EditorSceneManager.SaveScene(es, "Assets/Prueba.unity");
        }
        static GameObject Pon(string r, Vector3 p) { var g = (GameObject)PrefabUtility.InstantiatePrefab(AssetDatabase.LoadAssetAtPath<GameObject>(r)); g.transform.position = p; return g; }
        static Material Material(string n, string s) { var m = new Material(Shader.Find(s)); AssetDatabase.CreateAsset(m, $"Assets/Ajustes/{n}.mat"); return m; }
    }
}
