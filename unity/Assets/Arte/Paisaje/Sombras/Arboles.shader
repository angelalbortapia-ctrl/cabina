Shader "Landorisco/Arboles"
{
    Properties
    {
        [NoScaleOffset] _Foto ("Foto", 2D) = "gray" {}
        [NoScaleOffset] _Valle ("Valle", 2D) = "gray" {}
        [NoScaleOffset] _Capas ("Capas", 2D) = "black" {}
        _FotoC ("FotoC", Vector) = (0,0,1,1)
        _ValleC ("ValleC", Vector) = (0,0,1,1)
        [NoScaleOffset] _Altura ("Altura", 2D) = "black" {}
        [NoScaleOffset] _Aero ("Aero", 2D) = "black" {}
        _AeroC ("AeroC", Vector) = (0,0,1,1)
        _AlturaC ("AlturaC", Vector) = (0,0,1,1)
        _AlturaP ("AlturaP", Vector) = (0,1,0,0)
        _PA0 ("PA0", Vector) = (0,0,1,0)
        _PA1 ("PA1", Vector) = (0,0,0,0)
        _PB0 ("PB0", Vector) = (0,0,1,0)
        _PB1 ("PB1", Vector) = (0,0,0,0)
        _Plat ("Plat", Vector) = (0,0,0,0)
    }
    SubShader
    {
        Tags { "RenderPipeline" = "UniversalPipeline" "RenderType" = "Opaque" "Queue" = "Geometry" }
        Pass
        {
            Tags { "LightMode" = "UniversalForward" } Cull Off
            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_local _ _COSTA
            float4 _AeroC, _AlturaC, _AlturaP, _PA0, _PA1, _PB0, _PB1, _Plat, _Rejilla, _Raiz; StructuredBuffer<float2> _Casillas;
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Paisaje.hlsl"
            #include "Verde.hlsl"
            VArbol vert(uint v : SV_VertexID, uint n : SV_InstanceID) { VArbol o; float3 w; arbolV(v, _Casillas[n], _Raiz.xyz, w, o); o.pos = o.w.w < .01 ? float4(2, 2, 2, 1) : TransformWorldToHClip(w); return o; }
            float4 frag(VArbol i) : SV_Target { return revela(arbolF(i), 1); }
            ENDHLSL
        }
    }
}
