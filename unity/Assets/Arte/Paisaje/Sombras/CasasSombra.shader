Shader "Landorisco/CasasSombra"
{
    Properties
    {
        [NoScaleOffset] _Foto ("Foto", 2D) = "gray" {}
        [NoScaleOffset] _Valle ("Valle", 2D) = "gray" {}
        [NoScaleOffset] _Capas ("Capas", 2D) = "black" {}
        _FotoC ("FotoC", Vector) = (0,0,1,1)
        _ValleC ("ValleC", Vector) = (0,0,1,1)
    }
    SubShader
    {
        Tags { "RenderPipeline" = "UniversalPipeline" "RenderType" = "Transparent" "Queue" = "Transparent-200" }
        Pass
        {
            Tags { "LightMode" = "UniversalForward" } Cull Off ZWrite Off Blend Zero SrcColor Offset -4, -20 Stencil { Ref 1 Comp NotEqual Pass Replace }
            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_local _ _TORRE
            #pragma multi_compile_local _ _COSTA
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Paisaje.hlsl"
            #include "Casas.hlsl"
            StructuredBuffer<uint> _Casas; StructuredBuffer<float> _Torres; float4 _Cuadro, _Raiz, _Van; // esquina y tamaño del cuadro; cero del mapa y su altura; primera casa, cuántas hay, parte que se dibuja
            Casa saca(uint i)
            {
                Casa c;
            #if defined(_TORRE)
                uint k = i * 8; c.en = float2(_Torres[k], _Torres[k + 1]); c.l = _Torres[k + 2]; c.w = _Torres[k + 3]; c.h = _Torres[k + 4]; c.an = _Torres[k + 5]; c.g = _Torres[k + 6]; c.id = 0; float3 q = _Raiz.xyz + float3(c.en.x, c.g, c.en.y) - _PCam.xyz; c.h *= 1 - smoothstep(.8, 1, length(q) / (_Van.z * (1 + c.h / 25)));
            #else
                uint k = ((uint)_Van.x + i) * 3, a = _Casas[k], b = _Casas[k + 1]; float2 q = float2(a & 65535, a >> 16) / 65535; c.en = _Cuadro.xy + q * _Cuadro.zw; float l8 = b & 255, w8 = (b >> 8) & 255, h8 = (b >> 16) & 255; c.l = l8 * l8 / 160; c.w = w8 * w8 / 160; c.an = (b >> 24) / 255.0 * 3.14159265; c.g = asfloat(_Casas[k + 2]); c.id = i / _Van.y; c.h = h8 * smoothstep(0, 1, saturate((_Van.z - c.id) / (_Van.z * .14 + .002)));
            #endif
                return c;
            }
            VCasa vert(uint v : SV_VertexID, uint n : SV_InstanceID) { VCasa o; float3 w; Casa c = saca(n); casaV(v, c, _Raiz.xyz, true, w, o); o.pos = c.h < .4 ? float4(2, 2, 2, 1) : TransformWorldToHClip(w); return o; }
            float4 frag(VCasa i) : SV_Target { return float4(sombraF(i.v), 1); }
            ENDHLSL
        }
    }
}
