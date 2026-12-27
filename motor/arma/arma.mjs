import { build } from 'esbuild'; import path from 'path'; import fs from 'fs';
const R='/home/claude/cabina', M=R+'/motor', min=process.argv.includes('--min');
const ext={name:'x',setup(b){ b.onResolve({filter:/^three(\/webgpu|\/tsl)?$/},a=>({path:a.path==='three/tsl'?'../lib187/three.tsl.min.js':'../lib187/three.webgpu.min.js',external:true})); b.onResolve({filter:/^three\/examples\//},a=>({path:path.join('/home/user/motor/node_modules/three','examples',a.path.slice('three/examples/'.length))}));
 const tr=p=>{ for(const e of ['.ts','.tsx','/index.ts','.js','']) if(fs.existsSync(p+e)&&fs.statSync(p+e).isFile()) return p+e; return p; };
 b.onResolve({filter:/^@engine\//},a=>({path:tr(M+'/tailfin/engine/'+a.path.slice(8))})); b.onResolve({filter:/^@\//},a=>({path:tr(M+'/tailfin/'+a.path.slice(2))})); }};
const r=await build({entryPoints:[M+'/src/motor.ts'],bundle:true,format:'esm',target:'es2022',minify:min,outfile:R+'/vuela/motor/motor.js',plugins:[ext],define:{'import.meta.env.BASE_URL':'"./"','import.meta.env.DEV':'false'},legalComments:'none',metafile:true,logLevel:'error',tsconfigRaw:{}});
console.log(Object.entries(Object.values(r.metafile.outputs)[0].inputs).map(([k,v])=>[v.bytesInOutput,k.replace(/.*cabina\/motor\//,'')]).sort((a,b)=>b[0]-a[0]).slice(0,process.argv.includes('-v')?60:3).map(a=>a.join(' ')).join('\n'), fs.statSync(R+'/vuela/motor/motor.js').size);
