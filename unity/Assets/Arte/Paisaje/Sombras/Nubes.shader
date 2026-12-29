Shader "Landorisco/Nubes"
{
    Properties
    {
        [NoScaleOffset] _NubeA ("NubeA", 2D) = "gray" {}
        [NoScaleOffset] _NubeB ("NubeB", 2D) = "gray" {}
        [NoScaleOffset] _NubeO ("NubeO", 2D) = "black" {}
    }
    SubShader
    {
        Tags { "RenderPipeline" = "UniversalPipeline" "RenderType" = "Transparent" "Queue" = "Transparent-100" }
        Pass
        {
            Tags { "LightMode" = "UniversalForward" } Cull Off ZWrite Off Blend SrcAlpha OneMinusSrcAlpha
            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Paisaje.hlsl"
            #include "Cielo.hlsl"
            StructuredBuffer<float4> _Nubes;
            VNube vert(uint v : SV_VertexID, uint n : SV_InstanceID) { VNube o; float3 w; nubeV(v, _Nubes[n * 2], _Nubes[n * 2 + 1], w, o); o.pos = TransformWorldToHClip(w); return o; }
            float4 frag(VNube i) : SV_Target { float4 c = nubeF(i); return revela(c.rgb, c.a); }
            ENDHLSL
        }
    }
}
