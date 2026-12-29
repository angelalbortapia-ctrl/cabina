using System.Collections.Generic;
using UnityEngine;

namespace Landorisco.Juego
{
    /// <summary>Pasa a las pantallas del tablero lo que dibuja el núcleo. Las de capitán y copiloto comparten imagen.</summary>
    public class TableroVivo : MonoBehaviour
    {
        public Renderer[] vuelo, mapa, respaldo; public Material trazo;
        class Hoja { public Lienzo L; public RenderTexture R; public Mesh M; public readonly List<Vector3> P = new List<Vector3>(); public readonly List<Vector2> U = new List<Vector2>(); public readonly List<Color> C = new List<Color>(); }
        Hoja a, b, c; MaterialPropertyBlock bloque; static readonly int BaseMap = Shader.PropertyToID("_BaseMap");

        /// <summary>La imagen sale al doble del dibujo: al acercarte, las letras siguen nítidas.</summary>
        static Hoja Nueva(int w, int h) { float k = Application.isMobilePlatform ? 1.5f : 2; var q = new Hoja { L = new Lienzo(w, h), M = new Mesh { indexFormat = UnityEngine.Rendering.IndexFormat.UInt32, hideFlags = HideFlags.HideAndDontSave } }; q.M.MarkDynamic(); q.R = new RenderTexture((int)(w * k), (int)(h * k), 0, RenderTextureFormat.ARGB32, RenderTextureReadWrite.sRGB) { antiAliasing = 4, useMipMap = true, autoGenerateMips = false, anisoLevel = 16, mipMapBias = -.7f, filterMode = FilterMode.Trilinear, wrapMode = TextureWrapMode.Clamp, hideFlags = HideFlags.HideAndDontSave }; q.R.Create(); return q; }

        public void Pinta(Pantallas p)
        {
            if (p == null || trazo == null) return; if (a == null) { a = Nueva(1024, 928); b = Nueva(1024, 928); c = Nueva(512, 512); bloque = new MaterialPropertyBlock(); Pon(vuelo, a); Pon(mapa, b); Pon(respaldo, c); }
            p.Vuelo(a.L); Pasa(a); p.Mapa(b.L); Pasa(b); p.Respaldo(c.L); Pasa(c);
        }
        void Pon(Renderer[] rs, Hoja h) { if (rs == null) return; foreach (var r in rs) if (r != null) { r.GetPropertyBlock(bloque); bloque.SetTexture(BaseMap, h.R); r.SetPropertyBlock(bloque); } }

        void Pasa(Hoja h)
        {
            h.P.Clear(); h.U.Clear(); h.C.Clear(); foreach (var q in h.L.P) { h.P.Add(new Vector3(q.X, q.Y, 0)); h.U.Add(new Vector2(q.U, 1 - q.V)); h.C.Add(new Color((q.C >> 16 & 255) / 255f, (q.C >> 8 & 255) / 255f, (q.C & 255) / 255f, (q.C >> 24) / 255f).linear); }
            h.M.Clear(); h.M.SetVertices(h.P); h.M.SetUVs(0, h.U); h.M.SetColors(h.C); h.M.SetTriangles(h.L.T, 0, false);
            var antes = RenderTexture.active; Graphics.SetRenderTarget(h.R); GL.Clear(false, true, Color.black); GL.PushMatrix(); GL.LoadPixelMatrix(0, h.L.W, h.L.H, 0); if (trazo.SetPass(0)) Graphics.DrawMeshNow(h.M, Matrix4x4.identity); GL.PopMatrix(); RenderTexture.active = antes; h.R.GenerateMips();
        }

        /// <summary>Suelta las imágenes; las pantallas regresan a la fija del material.</summary>
        public void Apaga()
        {
            foreach (var rs in new[] { vuelo, mapa, respaldo }) if (rs != null) foreach (var r in rs) if (r != null) r.SetPropertyBlock(null);
            foreach (var h in new[] { a, b, c }) if (h != null) { h.R.Release(); if (Application.isPlaying) { Destroy(h.R); Destroy(h.M); } else { DestroyImmediate(h.R); DestroyImmediate(h.M); } } a = b = c = null;
        }
        void OnDestroy() => Apaga();
    }
}
