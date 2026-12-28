// La pintura del avión: donde el color del vértice trae alfa 1 va la imagen de Landorisco; en lo demás, el color de la pieza.
Shader "Landorisco/Pintura"
{
    Properties { _Pintura ("Pintura", 2D) = "white" {} _Brillo ("Brillo", Range(0,1)) = .82 }
    SubShader
    {
        Tags { "RenderPipeline"="UniversalPipeline" "RenderType"="Opaque" }
        Pass
        {
            Name "ForwardLit" Tags { "LightMode"="UniversalForward" }
            HLSLPROGRAM
            #pragma vertex v
            #pragma fragment f
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #pragma multi_compile_fragment _ _SHADOWS_SOFT
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            TEXTURE2D(_Pintura); SAMPLER(sampler_Pintura);
            CBUFFER_START(UnityPerMaterial) float4 _Pintura_ST; float _Brillo; CBUFFER_END
            struct A { float4 p : POSITION; float3 n : NORMAL; float2 u : TEXCOORD0; float4 c : COLOR; };
            struct B { float4 h : SV_POSITION; float3 w : TEXCOORD1; float3 n : TEXCOORD2; float2 u : TEXCOORD0; float4 c : COLOR; };
            B v(A i) { B o; o.w = TransformObjectToWorld(i.p.xyz); o.h = TransformWorldToHClip(o.w); o.n = TransformObjectToWorldNormal(i.n); o.u = i.u; o.c = i.c; return o; }
            half4 f(B i) : SV_Target
            {
                InputData d = (InputData)0; d.positionWS = i.w; d.normalWS = normalize(i.n); d.viewDirectionWS = GetWorldSpaceNormalizeViewDir(i.w); d.shadowCoord = TransformWorldToShadowCoord(i.w); d.bakedGI = SampleSH(d.normalWS); d.shadowMask = 1;
                SurfaceData s = (SurfaceData)0; s.albedo = lerp(i.c.rgb, SAMPLE_TEXTURE2D(_Pintura, sampler_Pintura, i.u).rgb, step(.5, i.c.a)); s.smoothness = _Brillo; s.occlusion = 1; s.alpha = 1; return UniversalFragmentPBR(d, s);
            }
            ENDHLSL
        }
        UsePass "Universal Render Pipeline/Lit/ShadowCaster"
        UsePass "Universal Render Pipeline/Lit/DepthOnly"
    }
}
