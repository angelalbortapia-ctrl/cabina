Shader "Landorisco/PiezaSombra"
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
        Tags { "RenderPipeline" = "UniversalPipeline" "RenderType" = "Transparent" "Queue" = "Transparent-199" }
        Pass
        {
            Tags { "LightMode" = "UniversalForward" } Cull Off ZWrite Off Blend Zero SrcColor Offset -2, -8 Stencil { Ref 1 Comp NotEqual Pass Replace }
            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            CBUFFER_START(UnityPerMaterial)
            float4 _AltC;
            CBUFFER_END
            #include "Paisaje.hlsl"
            struct A { float3 p : POSITION; float4 c : COLOR; }; struct V { float4 pos : SV_POSITION; float4 v : TEXCOORD0; };
            // lo que mide menos de 30 cm no hace sombra; se quita aquí punto por punto, porque sacar un solo vértice estira el triángulo por toda la pantalla
            // todo se aplasta contra el piso (_AltC.y) siguiendo al sol; las rayas pintadas no hacen sombra
            V vert(A i) { V o; float h = i.p.y - _AltC.y; float3 p = i.p; p.xz -= _PSol.xz / max(_PSol.y, .16) * max(h, 0); p.y = _AltC.y + .16; float3 w = TransformObjectToWorld(p); o.v = float4(w - _PCam.xyz, i.c.a > 5.5 / 8 && i.c.a < 6.5 / 8 ? -9 : h); o.pos = TransformWorldToHClip(w); return o; }
            float4 frag(V i) : SV_Target { clip(i.v.w - .3); return float4(sombraF(i.v.xyz), 1); }
            ENDHLSL
        }
    }
}
