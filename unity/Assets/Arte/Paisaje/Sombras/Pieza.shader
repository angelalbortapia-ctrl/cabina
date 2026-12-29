Shader "Landorisco/Pieza"
{
    Properties
    {
        [NoScaleOffset] _Mur ("Mur", 2D) = "white" {}
        [NoScaleOffset] _Vid ("Vid", 2D) = "gray" {}
        [NoScaleOffset] _Lam ("Lam", 2D) = "white" {}
        [NoScaleOffset] _Letreros ("Letreros", 2D) = "white" {}
        _AltC ("AltC", Vector) = (0,0,0,0)
    }
    SubShader
    {
        Tags { "RenderPipeline" = "UniversalPipeline" "RenderType" = "Opaque" "Queue" = "Geometry" }
        Pass
        {
            Tags { "LightMode" = "UniversalForward" } Cull Back Offset -1, -1
            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            CBUFFER_START(UnityPerMaterial)
            float4 _AltC;
            CBUFFER_END
            #include "Paisaje.hlsl"
            #include "Pieza.hlsl"
            struct A { float3 p : POSITION; float3 n : NORMAL; float4 c : COLOR; float2 u : TEXCOORD0; }; struct V { float4 pos : SV_POSITION; float3 n : TEXCOORD0; float3 v : TEXCOORD1; float4 c : TEXCOORD2; float3 u : TEXCOORD3; };
            V vert(A i) { V o; float3 w = TransformObjectToWorld(i.p); o.pos = TransformWorldToHClip(w); o.n = i.n; o.v = w - _PCam.xyz; o.c = i.c; o.u = float3(i.u, i.p.y + _AltC.x); return o; }
            float4 frag(V i) : SV_Target { return revela(piezaF(i.n, i.v, i.c, i.u.xy, i.u.z), 1); }
            ENDHLSL
        }
    }
}
