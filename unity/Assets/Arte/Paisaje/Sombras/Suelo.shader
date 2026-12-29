Shader "Landorisco/Suelo"
{
    Properties
    {
        [NoScaleOffset] _Foto ("Foto", 2D) = "gray" {}
        [NoScaleOffset] _Valle ("Valle", 2D) = "gray" {}
        [NoScaleOffset] _Capas ("Capas", 2D) = "black" {}
        [NoScaleOffset] _Calles ("Calles", 2D) = "black" {}
        [NoScaleOffset] _Aero ("Aero", 2D) = "black" {}
        [NoScaleOffset] _Normal ("Normal", 2D) = "gray" {}
        [NoScaleOffset] _Num ("Num", 2D) = "black" {}
        [NoScaleOffset] _SombraNubes ("SombraNubes", 2D) = "black" {}
        _FotoC ("FotoC", Vector) = (0,0,1,1)
        _ValleC ("ValleC", Vector) = (0,0,1,1)
        _CallesC ("CallesC", Vector) = (0,0,1,1)
        _AeroC ("AeroC", Vector) = (0,0,1,1)
        _PA0 ("PA0", Vector) = (0,0,1,0)
        _PA1 ("PA1", Vector) = (0,0,0,0)
        _PB0 ("PB0", Vector) = (0,0,1,0)
        _PB1 ("PB1", Vector) = (0,0,0,0)
        _Plat ("Plat", Vector) = (0,0,0,0)
        _AltC ("AltC", Vector) = (0,0,0,0)
    }
    SubShader
    {
        Tags { "RenderPipeline" = "UniversalPipeline" "RenderType" = "Opaque" "Queue" = "Geometry+10" }
        Pass
        {
            Tags { "LightMode" = "UniversalForward" } Cull Back
            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_local _VALLE _COSTA _RUTA
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #pragma multi_compile_fragment _ _SHADOWS_SOFT
            CBUFFER_START(UnityPerMaterial)
            float4 _CallesC, _AeroC, _PA0, _PA1, _PB0, _PB1, _Plat, _AltC;
            CBUFFER_END
            #include "Paisaje.hlsl"
            #include "Suelo.hlsl"
            struct A { float4 p : POSITION; UNITY_VERTEX_INPUT_INSTANCE_ID }; struct V { float4 pos : SV_POSITION; float3 en : TEXCOORD0; float3 v : TEXCOORD1; };
            V vert(A i) { V o; float3 w = TransformObjectToWorld(i.p.xyz); o.pos = TransformWorldToHClip(w); o.en = float3(i.p.xz, i.p.y + _AltC.x); o.v = w - _PCam.xyz; return o; }
            float4 frag(V i) : SV_Target { float3 w = i.v + _PCam.xyz; float so = lerp(MainLightRealtimeShadow(TransformWorldToShadowCoord(w)), 1, GetMainLightShadowFade(w)); so = min(lerp(so, 1, saturate(_PAvion.w * 4)), sombraAvion(w)); return revela(suelo(i.en.xy, i.en.z, i.v, so), 1); }
            ENDHLSL
        }
    }
}
