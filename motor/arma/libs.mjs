import { build } from 'esbuild'; import fs from 'fs'; const B=new URL(import.meta.url.includes('/traspaso/')?'./':'../../traspaso/motor/',import.meta.url).pathname+'node_modules/three/build/', O=process.argv[2]+'/';
const ex={name:'e',setup(b){b.onResolve({filter:/^\.\/three\.(core|tsl)\.js$/},a=>({path:a.path.replace('.js','.min.js'),external:true}))}};
for(const f of ['core','module','tsl','webgpu']) await build({entryPoints:[B+`three.${f}.js`],bundle:true,format:'esm',minify:true,outfile:O+`three.${f}.min.js`,plugins:f==='core'?[]:[ex],legalComments:'inline',logLevel:'error'});
for(const f of fs.readdirSync(O)) console.log(f,fs.statSync(O+f).size);
