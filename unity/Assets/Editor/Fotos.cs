using System.IO;
using Landorisco.Juego;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;
using UnityEngine.Rendering.Universal;

namespace Landorisco.Editor
{
    /// <summary>Fotos fijas de la escena, sin darle Play. Quedan en la carpeta Capturas del proyecto.</summary>
    public static class Fotos
    {
        [MenuItem("Landorisco/Tomar fotos", false, 40)]
        public static void Toma()
        {
            if (EditorApplication.isPlaying) { EditorUtility.DisplayDialog("Landorisco", "Primero apaga Play.", "OK"); return; }
            var cu = GameObject.Find("Cabina 737"); var li = Object.FindAnyObjectByType<CamaraLibre>(); if (cu == null || li == null || li.fuselaje == null) { Debug.LogError("Primero dale a Armar todo."); return; }
            Directory.CreateDirectory("Capturas"); var cab = cu.transform; var go = new GameObject("foto"); var c = go.AddComponent<Camera>(); c.farClipPlane = 160000; c.GetUniversalAdditionalCameraData().renderPostProcessing = true;
            void Saca(string n, Vector3 p, Quaternion r, float fov, float cerca)
            {
                c.transform.SetPositionAndRotation(p, r); c.fieldOfView = fov; c.nearClipPlane = cerca; var rt = new RenderTexture(1600, 900, 24, RenderTextureFormat.ARGB32, RenderTextureReadWrite.sRGB) { antiAliasing = 4 }; c.targetTexture = rt; c.Render(); c.Render();
                var a = RenderTexture.active; RenderTexture.active = rt; var t = new Texture2D(1600, 900, TextureFormat.RGB24, false); t.ReadPixels(new Rect(0, 0, 1600, 900), 0, 0); t.Apply(); RenderTexture.active = a; File.WriteAllBytes($"Capturas/{n}.png", t.EncodeToPNG()); c.targetTexture = null; rt.Release(); Object.DestroyImmediate(t); Object.DestroyImmediate(rt);
            }
            var av = li.avion; void Mira(string n, Vector3 p, Vector3 a, float f) { p = av.TransformPoint(p); a = av.TransformPoint(a); Saca(n, p, Quaternion.LookRotation(a - p), f, .3f); }
            CamaraLibre.Ambiente(false); cu.SetActive(false); Mira("1-frente", new Vector3(-24, 3, 30), new Vector3(0, .5f, 2), 42); Mira("2-cola", new Vector3(-26, 5, -33), new Vector3(0, 1.8f, -8), 42);
            cu.SetActive(true); li.fuselaje.SetActive(false); CamaraLibre.Ambiente(true); var tv = cu.GetComponent<TableroVivo>(); tv.Pinta(Momento()); var ojo = cab.TransformPoint(CamaraLibre.OJO); void Den(string n, float baja, float gira, float f) => Saca(n, ojo, cab.rotation * Quaternion.Euler(baja, gira, 0), f, .03f);
            Den("3-cabina", 4, 2, 58); Saca("4-centro", cab.TransformPoint(new Vector3(-.62f, 1.32f, .02f)), cab.rotation * Quaternion.LookRotation(new Vector3(.70f, -.68f, .60f)), 60, .03f); Saca("5-techo", cab.TransformPoint(new Vector3(-.50f, 1.22f, .02f)), cab.rotation * Quaternion.LookRotation(new Vector3(.56f, .28f, .64f)), 58, .03f);
            Den("6-frente", 16, 16, 66); Den("7-lado", 14, -62, 70); Saca("8-atras", cab.TransformPoint(new Vector3(.1f, 1.55f, -1.2f)), cab.rotation * Quaternion.Euler(19, -4, 0), 70, .03f);
            tv.Apaga(); li.fuselaje.SetActive(true); CamaraLibre.Ambiente(false);
            Object.DestroyImmediate(go); Debug.Log("Fotos listas en Capturas"); EditorUtility.DisplayDialog("Landorisco", "Listo: ocho fotos en la carpeta Capturas.", "OK");
        }
        /// <summary>El avión en la cabecera de la pista 05 derecha, para que las pantallas salgan con datos.</summary>
        static Pantallas Momento()
        {
            var plan = Plan.MexicoCancun(); var p = plan.Sale; var av = new Avion737(new Entorno { Suelo = (n, e) => p.Elev, Aire = h => Atmosfera.En(h, 0, 25) }); av.Pon(p.N0, p.E0, null, p.Rumbo); av.Ctl.Flaps = av.Flap = .45; av.Paso(1 / 120.0); return new Pantallas(av, plan, new Automatico(av, new Estable(av)) { Plan = plan, Lateral = ModoLateral.Ruta });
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
