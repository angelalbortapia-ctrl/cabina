using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Landorisco.Juego
{
    /// <summary>Arrastra para girar, rueda o dos dedos en el trackpad para acercar. El botón pasa de afuera a la cabina.</summary>
    [RequireComponent(typeof(Camera))]
    public class CamaraLibre : MonoBehaviour
    {
        public Transform avion, cabina; public GameObject fuselaje; public bool adentro; public static readonly Vector3 OJO = new Vector3(-.53f, 1.2f, .04f); float ax = -38, ay = 9, d = 34, cx = 14, cy = 14, fov = 62; Camera cam;
        void Awake() { cam = GetComponent<Camera>(); Cambia(adentro); }
        void Cambia(bool a) { adentro = a; Ambiente(a); if (cabina != null) cabina.gameObject.SetActive(a); if (fuselaje != null) fuselaje.SetActive(!a); }
        /// <summary>Adentro llega menos cielo: la luz de relleno es más baja y pareja que afuera.</summary>
        public static void Ambiente(bool dentro)
        {
            RenderSettings.ambientMode = dentro ? AmbientMode.Trilight : AmbientMode.Skybox; RenderSettings.reflectionIntensity = dentro ? .35f : 1; if (GraphicsSettings.currentRenderPipeline is UniversalRenderPipelineAsset u) u.shadowDistance = dentro ? 7 : 140;
            if (dentro) { RenderSettings.ambientSkyColor = new Color(.90f, .92f, .94f); RenderSettings.ambientEquatorColor = new Color(.84f, .845f, .85f); RenderSettings.ambientGroundColor = new Color(.66f, .65f, .63f); }
        }
        void LateUpdate()
        {
            if (adentro && cabina != null) { transform.position = cabina.TransformPoint(OJO); transform.rotation = cabina.rotation * Quaternion.Euler(cy, cx, 0); cam.fieldOfView = fov; cam.nearClipPlane = .03f; }
            else if (avion != null) { var g = avion.rotation * Quaternion.Euler(ay, 180 + ax, 0); var c = avion.position + Vector3.up * .6f; transform.position = c - g * Vector3.forward * d; if (transform.position.y < -2.6f) transform.position = new Vector3(transform.position.x, -2.6f, transform.position.z); transform.LookAt(c); cam.fieldOfView = 46; cam.nearClipPlane = .3f; }
        }
        void OnGUI()
        {
            GUI.depth = 10; float e = Screen.height / 390f; GUI.matrix = Matrix4x4.Scale(new Vector3(e, e, 1)); if (GUI.Button(new Rect(10, 10, 110, 34), adentro ? "Ver afuera" : "Ver cabina")) Cambia(!adentro);
            var v = Event.current; if (v.type == EventType.MouseDrag) { if (adentro) { cx += v.delta.x * .22f; cy = Mathf.Clamp(cy + v.delta.y * .22f, -80, 75); } else { ax += v.delta.x * .4f; ay = Mathf.Clamp(ay + v.delta.y * .3f, -6, 85); } v.Use(); }
            else if (v.type == EventType.ScrollWheel) { if (adentro) fov = Mathf.Clamp(fov + v.delta.y * 1.2f, 18, 80); else d = Mathf.Clamp(d * (1 + v.delta.y * .03f), 7, 160); v.Use(); }
        }
    }
}
