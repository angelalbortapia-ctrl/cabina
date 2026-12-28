using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Landorisco.Editor
{
    /// <summary>Fotos fijas de la escena, sin darle Play. Quedan en la carpeta Capturas del proyecto.</summary>
    public static class Fotos
    {
        [MenuItem("Landorisco/Tomar fotos", false, 40)]
        public static void Toma()
        {
            var cu = GameObject.Find("Cabina 737"); if (cu == null) { Debug.LogError("Primero dale a Armar todo."); return; }
            Directory.CreateDirectory("Capturas"); var cab = cu.transform; var go = new GameObject("foto"); var c = go.AddComponent<Camera>(); c.farClipPlane = 3000;
            void Saca(string n, Vector3 p, Quaternion r, float fov, float cerca)
            {
                c.transform.SetPositionAndRotation(p, r); c.fieldOfView = fov; c.nearClipPlane = cerca; var rt = new RenderTexture(1600, 900, 24, RenderTextureFormat.ARGB32, RenderTextureReadWrite.sRGB) { antiAliasing = 4 }; c.targetTexture = rt; c.Render();
                var a = RenderTexture.active; RenderTexture.active = rt; var t = new Texture2D(1600, 900, TextureFormat.RGB24, false); t.ReadPixels(new Rect(0, 0, 1600, 900), 0, 0); t.Apply(); RenderTexture.active = a; File.WriteAllBytes($"Capturas/{n}.png", t.EncodeToPNG()); c.targetTexture = null; rt.Release(); Object.DestroyImmediate(t); Object.DestroyImmediate(rt);
            }
            void Mira(string n, Vector3 p, Vector3 a, float f) => Saca(n, p, Quaternion.LookRotation(a - p), f, .3f);
            Mira("1-frente", new Vector3(-24, 3, 30), new Vector3(0, .5f, 2), 42); Mira("2-cola", new Vector3(-26, 5, -33), new Vector3(0, 1.8f, -8), 42); var ojo = cab.TransformPoint(new Vector3(-.53f, 1.2f, -.38f));
            Saca("3-cabina", ojo, cab.rotation * Quaternion.Euler(16, 18, 0), 74, .03f); Saca("4-pedestal", ojo, cab.rotation * Quaternion.Euler(52, 42, 0), 66, .03f); Saca("5-techo", ojo, cab.rotation * Quaternion.Euler(-48, 34, 0), 70, .03f); Saca("6-lado", cab.TransformPoint(new Vector3(-3.2f, 1.5f, -.6f)), cab.rotation * Quaternion.LookRotation(new Vector3(3.2f, -.6f, .9f)), 50, .03f);
            Object.DestroyImmediate(go); Debug.Log("Fotos listas en Capturas");
        }
    }

    /// <summary>Arma el proyecto de Xcode en Builds/iOS.</summary>
    public static class Iphone
    {
        [MenuItem("Landorisco/Armar para iPhone", false, 41)]
        static void Arma()
        {
            PlayerSettings.SetApplicationIdentifier(UnityEditor.Build.NamedBuildTarget.iOS, "com.angelalbor.landorisco"); PlayerSettings.iOS.appleEnableAutomaticSigning = true; PlayerSettings.bundleVersion = "0.1";
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation; PlayerSettings.allowedAutorotateToPortrait = PlayerSettings.allowedAutorotateToPortraitUpsideDown = false; PlayerSettings.allowedAutorotateToLandscapeLeft = PlayerSettings.allowedAutorotateToLandscapeRight = true;
            var b = BuildPipeline.BuildPlayer(new BuildPlayerOptions { scenes = new[] { "Assets/Prueba.unity" }, locationPathName = "Builds/iOS", target = BuildTarget.iOS, options = BuildOptions.None }).summary;
            Debug.Log($"iPhone: {b.result}, {b.totalErrors} errores, {b.totalSize / 1048576} MB, {b.totalTime.TotalMinutes:F1} min"); if (b.result == BuildResult.Succeeded) EditorUtility.RevealInFinder("Builds/iOS/Unity-iPhone.xcodeproj");
        }
    }
}
