Shader "Landorisco/Cielo"
{
    SubShader
    {
        Tags { "Queue" = "Geometry+50" "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" }
        Pass
        {
            Tags { "LightMode" = "UniversalForward" }
            Cull Off ZWrite On ZTest LEqual
            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Paisaje.hlsl"
            #include "Cielo.hlsl"
            struct V { float4 pos : SV_POSITION; float3 d : TEXCOORD0; };
            V vert(uint v : SV_VertexID)
            {
                V o; float2 p = float2(v == 1 ? 3 : -1, v == 2 ? 3 : -1); float4 w = mul(UNITY_MATRIX_I_VP, float4(p, .5, 1)); o.d = w.xyz / w.w - _WorldSpaceCameraPos;
            #if UNITY_REVERSED_Z
                o.pos = float4(p, 1e-7, 1);
            #else
                o.pos = float4(p, .9999999, 1);
            #endif
                return o;
            }
            float4 frag(V i) : SV_Target { return revela(cieloF(i.d), 1); }
            ENDHLSL
        }
    }
}
