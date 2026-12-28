// node listo.mjs : junta vuela/js, el motor y three en vuela/listo/, partido en lo que abre al entrar y lo que se baja al usarse.
// Los nombres llevan huella, así que el teléfono los guarda para siempre; app.js lleva ?v=.
import { build } from 'esbuild'; import path from 'path'; import fs from 'fs';
const R = path.resolve(import.meta.dirname, '../..'), S = R + '/vuela/listo'; fs.rmSync(S, { recursive: true, force: true });
const r = await build({ entryPoints: { app: R + '/vuela/js/app.js' }, bundle: true, splitting: true, format: 'esm', target: 'safari16', minify: true, outdir: S, chunkNames: '[name]-[hash]', legalComments: 'none', metafile: true, logLevel: 'error' });
for (const [k, v] of Object.entries(r.metafile.outputs).sort((a, b) => b[1].bytes - a[1].bytes)) console.log(Math.round(v.bytes / 1024) + ' KB', path.basename(k), Object.entries(v.inputs).sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput).slice(0, process.argv.includes('-v') ? 40 : 3).map(([a, b]) => path.basename(a) + ' ' + Math.round(b.bytesInOutput / 1024)).join(', '));
// el índice sabe qué pedazos pedir desde el principio
const N = Object.entries(r.metafile.outputs), ent = N.find(([k]) => k.endsWith('listo/app.js'))[1], pide = new Set(ent.imports.filter((i) => i.kind === 'import-statement').map((i) => path.basename(i.path))); for (const [k, v] of N) if (/grafico-|motor-/.test(k)) { pide.add(path.basename(k)); for (const i of v.imports) if (i.kind === 'import-statement') pide.add(path.basename(i.path)); } pide.delete('app.js');
const I = R + '/vuela/index.html'; fs.writeFileSync(I, fs.readFileSync(I, 'utf8').replace(/\/\*L\*\/.*?\/\*F\*\//s, `/*L*/${[...pide].map((x) => `'${x}'`).join(',')}/*F*/`));
