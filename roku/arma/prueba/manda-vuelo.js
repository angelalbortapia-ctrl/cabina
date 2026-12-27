// manda el vuelo de prueba al simulador; argumentos: desde, hasta, saltos
const O = require('./vuelo.json'), http = require('http'), [a, b, k, ini, ...x] = process.argv.slice(2).map(Number); let i = a;
setTimeout(() => { const h = setInterval(() => { const q = http.request('http://127.0.0.1:8099/manda', { method: 'POST' }); q.on('error', () => {}); q.end(JSON.stringify({ vuelo: O[Math.min(i, O.length - 1)] })); if (i >= b) clearInterval(h); i = Math.min(b, i + k); }, 1000); }, ini * 1000);
