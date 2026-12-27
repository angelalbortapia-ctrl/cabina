// Oído de torre: que cada respuesta salga de lo que de verdad dice la grabación. Correr: node --test tests/
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const w = {}; const ctx = { window: w, document: { querySelector() { }, addEventListener() { } }, addEventListener() { }, location: { hash: '' }, Map, Date, console }; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../oido.js'), 'utf8'), ctx);
const { T, preguntas, enEs } = w.Oido, D = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
const num = (s) => (s || '').trim().split(' ').filter((x) => x in D).map((x) => D[x]).join('');
test('pista, viento, frecuencia y orden coinciden con el texto', () => {
  assert.equal(new Set(T.map((t) => t[0])).size, T.length);
  for (const [at, pi, ind, acc, pis, vi, dat, tx, pl, nota] of T) {
    const q = tx.replace(/,/g, ''), r = /runway ((?:\w+ ){1}\w+)/.exec(q); assert.equal(pis ? String(pis) : '', r ? num(r[1]) : '', at + ' pista');
    const v = /wind (\w+ \w+ \w+)(?: degrees)?(?: (\w+) knots)?/.exec(q) || /and (zero one zero) degrees (\w+) knots/.exec(q);
    if (/wind calm/.test(q)) assert.equal(vi, 'calma'); else if (v) { assert.equal(+num(v[1]), vi[0], at + ' viento'); assert.equal(v[2] ? +num(v[2]) : null, vi[1], at + ' nudos'); } else assert.equal(vi, 0);
    assert.equal(acc, /immediate takeoff/.test(q) ? 'ya' : /cleared for takeoff/.test(q) ? 'des' : /clear(ed)? to land/.test(q) ? 'ate' : /line up/.test(q) ? 'ent' : /contact/.test(q) ? 'fre' : /reduce/.test(q) ? 'vel' : '?', at + ' orden');
    if (dat === '121.9') assert.match(q, /one two one decimal nine/); assert.equal(!!pi, !!pl); assert.ok(ind && nota);
    const dig = ind.replace(/\D/g, ''); assert.ok(num(q.split(/runway|contact|reduce|tower|line up|departing/)[0]).includes(dig) || num(pl).includes(dig), at + ' indicativo ' + dig);
  }
});
test('cada pregunta trae 4 opciones distintas con la buena', () => { for (let k = 0; k < 20; k++) for (const t of T) for (const q of preguntas(t)) { assert.equal(q.o.length, 4); assert.equal(new Set(q.o).size, 4, t[0] + JSON.stringify([...q.o])); assert.ok(q.o.includes(q.ok)); } for (const t of T) assert.doesNotMatch(enEs(t), /undefined|null/); });
