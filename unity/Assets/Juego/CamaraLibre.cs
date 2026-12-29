using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Landorisco.Juego
{
    /// <summary>Arrastra para girar, rueda o dos dedos en el trackpad para acercar. El botón pasa de afuera a la cabina.</summary>
    [RequireComponent(typeof(Camera))]
    public class CamaraLibre : MonoBehaviour
    {
        public Transform avion, cabina; public GameObject fuselaje; public bool adentro; public static readonly Vector3 OJO = new Vector3(-.53f, 1.2f, 0); float ax = 0, ay = 8, d = 58, rumbo; bool listo; float cx = 3, cy = 5, fov = 58; Camera cam;
        void Awake() { cam = GetComponent<Camera>(); Cambia(adentro); }
        void Cambia(bool a) { adentro = a; Ambiente(a); if (cabina != null) cabina.gameObject.SetActive(a); if (fuselaje != null) fuselaje.SetActive(!a); }
        /// <summary>Adentro llega menos cielo: la luz de relleno es más baja y pareja que afuera.</summary>
        public static void Ambiente(bool dentro)
        {
            RenderSettings.ambientMode = dentro ? AmbientMode.Trilight : AmbientMode.Skybox; RenderSettings.reflectionIntensity = dentro ? .35f : 1; if (GraphicsSettings.currentRenderPipeline is UniversalRenderPipelineAsset u) u.shadowDistance = dentro ? 7 : 140;
            if (dentro) { RenderSettings.ambientSkyColor = new Color(.90f, .92f, .94f); RenderSettings.ambientEquatorColor = new Color(.84f, .845f, .85f); RenderSettings.ambientGroundColor = new Color(.66f, .65f, .63f); }
        }
        public void Ponte(bool a) => Cambia(a);
        /// <summary>El juego la llama en cada cuadro: cuánto arrastraste, cuánto pellizcaste y dónde está el piso.</summary>
        public void Mueve(Vector2 arrastra, float pellizca, float piso)
        {
            float dt = Time.deltaTime; if (cam == null) return;
            if (adentro && cabina != null)
            {
                cx = Mathf.Clamp(cx + arrastra.x * -.22f, -150, 150); cy = Mathf.Clamp(cy + arrastra.y * -.22f, -80, 75); fov = Mathf.Clamp(fov + pellizca * .22f, 18, 80);
                transform.position = cabina.TransformPoint(OJO); transform.rotation = cabina.rotation * Quaternion.Euler(cy, cx, 0); cam.fieldOfView = fov; cam.nearClipPlane = .03f;
            }
            else if (avion != null)
            {
                ax += arrastra.x * .4f; ay = Mathf.Clamp(ay + arrastra.y * .3f, -6, 85); d = Mathf.Clamp(d * (1 + pellizca * .006f), 24, 400); float ru = avion.eulerAngles.y; if (!listo) { rumbo = ru; listo = true; } rumbo = Mathf.LerpAngle(rumbo, ru, 1 - Mathf.Exp(-dt * 2.2f));
                var g = Quaternion.Euler(ay, rumbo + ax, 0); var c = avion.position + Vector3.up * 2.5f; var p = c - g * Vector3.forward * d; if (p.y < piso + 1.6f) p.y = piso + 1.6f; transform.position = p; transform.LookAt(c); cam.fieldOfView = 46; cam.nearClipPlane = .3f;
            }
        }
    }
}
