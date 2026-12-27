// Dibuja las siluetas de Cabina (siluetas.js) como PNG blancos para la tele, con su halo aparte.
const fs = require('fs'), path = require('path');
const { createCanvas, Path2D, ImageData } = require(process.env.CANVAS || 'canvas');
global.window = {}; global.Path2D = Path2D || class { constructor(d) { this.d = d; } };
global.document = { createElement: () => createCanvas(8, 8) };
require(path.join(__dirname, '../../siluetas.js'));
const S = window.Siluetas, out = path.join(__dirname, '../app/images/');
const blanco = (im) => { for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; } return im; };
// el lienzo de Node no llena Path2D escalado igual que Safari: el helicóptero se dibuja con su contorno a mano
function heli(tam) {
  const c = createCanvas(tam, tam), x = c.getContext('2d'), k = tam / 128; x.scale(k, k); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineCap = 'round';
  x.beginPath(); x.ellipse(64, 50, 13, 25, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(57, 66); x.lineTo(71, 66); x.lineTo(66.5, 118); x.lineTo(61.5, 118); x.fill(); x.beginPath(); x.roundRect(52, 106, 24, 6, 3); x.fill();
  x.lineWidth = 4.5; x.beginPath(); x.moveTo(16, 24); x.lineTo(112, 72); x.moveTo(88, 0); x.lineTo(40, 96); x.stroke();
  return c;
}
for (const n of S.nombres) {
  for (const [suf, tam, mar] of [['', 128, 0], ['_g', 640, 0]]) {
    const c = createCanvas(tam, tam), x = c.getContext('2d'); if (n === 'heli') x.drawImage(heli(tam), 0, 0); else x.putImageData(blanco(S.draw(n, tam)), 0, 0);
    fs.writeFileSync(out + 'av_' + n + suf + '.png', c.toBuffer('image/png'));
  }
}
console.log(S.nombres.join(' '));
