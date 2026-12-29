using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Landorisco.Juego
{
    /// <summary>Arrastra para girar, rueda o dos dedos en el trackpad para acercar. El botón pasa de afuera a la cabina.</summary>
    [RequireComponent(typeof(Camera))]
    public class CamaraLibre : MonoBehaviour
    {
        public Transform avion, cabina; public GameObject fuselaje; public bool adentro; public static readonly Vector3 OJO = new Vector3(-.53f, 1.2f, 0); float ax = 0, ay = 8, d = 58, rumbo; bool listo; float cx, cy, fov = 50; Camera cam;
        void Awake() { cam = GetComponent<Camera>(); Cambia(adentro); }
        /// <summary>Lugares desde donde se mira la cabina: ojo, giro, inclinación y qué tan cerca; el último número es con el iPhone parado.</summary>
        public static readonly (string n, Vector3 p, float x, float y, float f, float fp)[] Vistas = { /* las pantallas se ven desde adelante del volante, que así no las tapa ni atraviesa la cámara */ ("Frente", OJO, 8, 14, 50, 62), ("Pantallas", new Vector3(-.31f, .93f, .62f), 1, 29, 45, 60), ("Palancas", new Vector3(-.53f, 1.28f, -.06f), 42, 34, 54, 66), ("Techo", new Vector3(-.50f, 1.22f, .02f), 41, -18, 58, 70), ("Ventanilla", new Vector3(-.60f, 1.2f, -.02f), -66, 6, 60, 70) };
        public int Vista { get; private set; } public bool Cerca { get; private set; } public string Sigue => Vistas[(Vista + 1) % Vistas.Length].n; Vector3 ojo = OJO; float tx, ty, tf; bool yendo;
        public void OtraVista() => Pide((Vista + 1) % Vistas.Length);
        void Pide(int v, bool ya = false) { Vista = v; Cerca = false; var q = Vistas[v]; bool pa = Screen.height > Screen.width; tx = pa && v == 1 ? -18 : q.x; ty = q.y; tf = pa ? q.fp : q.f; yendo = true; if (ya) { ojo = q.p; cx = tx; cy = ty; fov = tf; yendo = false; } }
        /// <summary>Un toque acerca lo que tocaste; otro toque te regresa.</summary>
        public void Acerca(Vector2 pantalla)
        {
            if (!adentro || cabina == null || cam == null) return; if (Cerca) { Pide(Vista); return; } var d = Quaternion.Inverse(cabina.rotation) * cam.ViewportPointToRay(new Vector3(pantalla.x, pantalla.y, 0)).direction; Cerca = true; yendo = true; tx = Mathf.Atan2(d.x, d.z) * Mathf.Rad2Deg; ty = -Mathf.Asin(Mathf.Clamp(d.y, -1, 1)) * Mathf.Rad2Deg; tf = Mathf.Min(fov * .42f, 22) * (Screen.height > Screen.width ? 1.5f : 1);
        }
        // ---------- lo que siente el cuerpo
        Vector3 mece, vel, quiere; float tiembla, sacude, reloj;
        /// <summary>La cabeza se queda atrás cuando el avión acelera, frena o jala; tiembla con la pista y brinca al tocar tierra.</summary>
        public void Siente(float dt, float acelera, float g, float lado, float rodando, float aire) { quiere = new Vector3(Mathf.Clamp(-lado * .010f, -.02f, .02f), Mathf.Clamp(-(g - 1) * .030f, -.03f, .03f), Mathf.Clamp(-acelera * .009f, -.035f, .035f)); tiembla = Mathf.Lerp(tiembla, rodando * .9f + aire * .8f, 1 - Mathf.Exp(-dt * 6)); }
        public void Golpea(float f) { vel.y -= .28f * f; sacude = Mathf.Max(sacude, f); }
        void Mece(float dt)
        {
            dt = Mathf.Min(dt, .05f); for (int i = 0; i < 3; i++) { vel += ((quiere - mece) * 130 - vel * 15) * dt / 3; mece += vel * dt / 3; } mece = Vector3.ClampMagnitude(mece, .05f); sacude *= Mathf.Exp(-dt * 5); reloj += dt;
        }
        float Rui(float v, float s) => Mathf.PerlinNoise(reloj * v, s) * 2 - 1;

        bool foto; float gira; void Cambia(bool a) { foto = false; if (a) Pide(0, true); quiere = mece = vel = Vector3.zero; tiembla = sacude = 0; adentro = a; Ambiente(a); if (cabina != null) cabina.gameObject.SetActive(a); if (fuselaje != null) fuselaje.SetActive(!a); }
        /// <summary>Adentro la luz de relleno es pareja, y alcanza para leer cada tablero de día: el ojo se abre al ver un lugar oscuro.</summary>
        public static void Ambiente(bool dentro)
        {
            RenderSettings.ambientMode = dentro ? AmbientMode.Trilight : AmbientMode.Skybox; RenderSettings.reflectionIntensity = dentro ? .55f : 1; if (GraphicsSettings.currentRenderPipeline is UniversalRenderPipelineAsset u) u.shadowDistance = dentro ? 7 : 140;
            if (dentro) { const float K = 3.1f; Color A(float r, float g, float b) => (new Color(r, g, b).linear * K).gamma; RenderSettings.ambientSkyColor = A(.90f, .92f, .94f); RenderSettings.ambientEquatorColor = A(.84f, .845f, .85f); RenderSettings.ambientGroundColor = A(.70f, .69f, .67f); }
        }
        public void Ponte(bool a) => Cambia(a);
        /// <summary>Cámara de fotos: va bajo la nariz y mira un poco hacia abajo.</summary>
        public void PonteFoto() { Cambia(false); foto = true; cx = 0; cy = 6; if (fuselaje != null) fuselaje.SetActive(false); }
        /// <summary>De afuera, desde un lado; para el menú y la repetición.</summary>
        public void Pasea(float porSegundo) { if (adentro || foto) Cambia(false); gira = porSegundo; }
        /// <summary>El juego la llama en cada cuadro: cuánto arrastraste, cuánto pellizcaste y dónde está el piso.</summary>
        public void Mueve(Vector2 arrastra, float pellizca, float piso)
        {
            float dt = Time.deltaTime; if (cam == null) return;
            if (foto && avion != null)
            {
                cx = Mathf.Clamp(cx + arrastra.x * -.16f, -110, 110); cy = Mathf.Clamp(cy + arrastra.y * -.16f, -15, 80); transform.position = avion.TransformPoint(new Vector3(0, -2.6f, 13)); transform.rotation = Quaternion.Euler(0, avion.eulerAngles.y, 0) * Quaternion.Euler(cy, cx, 0); cam.fieldOfView = 46; cam.nearClipPlane = .3f;
            }
            else if (adentro && cabina != null)
            {
                if (arrastra != Vector2.zero || pellizca != 0) { if (yendo) { yendo = false; } float s = fov / 50; cx = Mathf.Clamp(cx + arrastra.x * -.20f * s, -150, 150); cy = Mathf.Clamp(cy + arrastra.y * -.20f * s, -80, 75); fov = Mathf.Clamp(fov + pellizca * .22f, 9, 80); }
                float k = 1 - Mathf.Exp(-Time.unscaledDeltaTime * 6.5f); ojo = Vector3.Lerp(ojo, Vistas[Vista].p, k); if (yendo) { cx = Mathf.Lerp(cx, tx, k); cy = Mathf.Lerp(cy, ty, k); fov = Mathf.Lerp(fov, tf, k); if (Mathf.Abs(cx - tx) + Mathf.Abs(cy - ty) + Mathf.Abs(fov - tf) < .05f) yendo = false; } Mece(dt); float t = tiembla + sacude * 1.6f, q = Mathf.Min(1, fov / 40);
                transform.position = cabina.TransformPoint(ojo + mece + new Vector3(Rui(17, 1), Rui(23, 5) * 1.6f, 0) * (.0011f * t)); transform.rotation = cabina.rotation * Quaternion.Euler(cy + (mece.y * 24 + Rui(19, 9) * .11f * t) * q, cx + Rui(14, 13) * .05f * t * q, mece.x * -18 * q); cam.fieldOfView = fov; cam.nearClipPlane = .03f;
            }
            else if (avion != null)
            {
                ax += arrastra.x * .4f + gira * dt; gira = 0; ay = Mathf.Clamp(ay + arrastra.y * .3f, -6, 85); d = Mathf.Clamp(d * (1 + pellizca * .006f), 24, 400); float ru = avion.eulerAngles.y; if (!listo) { rumbo = ru; listo = true; } rumbo = Mathf.LerpAngle(rumbo, ru, 1 - Mathf.Exp(-dt * 2.2f));
                var g = Quaternion.Euler(ay, rumbo + ax, 0); var c = avion.position + Vector3.up * 2.5f; var p = c - g * Vector3.forward * d; if (p.y < piso + 1.6f) p.y = piso + 1.6f; transform.position = p; transform.LookAt(c); cam.fieldOfView = 46; cam.nearClipPlane = .3f;
            }
        }
    }
}
