Shader "Landorisco/Azotea"
{
    Properties
    {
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
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Paisaje.hlsl"
            StructuredBuffer<float> _Cosas; float4 _Raiz; struct V { float4 pos : SV_POSITION; float3 n : TEXCOORD0; float3 v : TEXCOORD1; float4 c : TEXCOORD2; }; // tinacos y cuartitos: lugar (3), medidas y giro (4), color (3)
            struct A { float3 p : POSITION; float3 n : NORMAL; };
            V vert(A i, uint n : SV_InstanceID) { V o; uint k = n * 10; float3 P = float3(_Cosas[k], _Cosas[k + 1], _Cosas[k + 2]); float4 q = float4(_Cosas[k + 3], _Cosas[k + 4], _Cosas[k + 5], _Cosas[k + 6]); float2 u = float2(cos(q.w), sin(q.w)), v = float2(-u.y, u.x), e = P.xz + u * i.p.x * q.x + v * i.p.z * q.z, nn = u * i.n.x + v * i.n.z; float3 w = _Raiz.xyz + float3(e.x, P.y + i.p.y * q.y * smoothstep(650, 480, length(P.xz + _Raiz.xz - _PCam.xz)), e.y); o.n = float3(nn.x, i.n.y, nn.y); o.v = w - _PCam.xyz; o.c = float4(_Cosas[k + 7], _Cosas[k + 8], _Cosas[k + 9], P.y + _Raiz.w); o.pos = TransformWorldToHClip(w); return o; }
            float4 frag(V i) : SV_Target { float3 n = normalize(i.n); float d = length(i.v); float3 am = lerp(_PCAmb.rgb, dot(_PCAmb.rgb, .33) * float3(1.08, 1, .92), .55), dir = i.v / d, o = i.c.rgb * (_PCSol.rgb * max(dot(n, _PSol.xyz), 0) + am * (.62 + .36 * n.y) + _PCSol.rgb * _PSol.y * .10 * (1 - n.y)); o += _PCSol.rgb * pow(max(dot(reflect(dir, n), _PSol.xyz), 0), 24) * .10; return revela(bruma(o, dir, d, i.c.a), 1); }
            ENDHLSL
        }
    }
}
