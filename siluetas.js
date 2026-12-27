// Siluetas de Cabina: cada familia de avión dibujada vista desde arriba, nariz hacia arriba.
// Dibujo propio a partir de proporciones reales (envergadura, flecha del ala, motores).
(function () {
  const C = 64;
  // o: nariz, cola, ancho de fuselaje, raíz del ala (y), cuerda en raíz, envergadura, flecha, cuerda en punta,
  // estabilizador (envergadura, y, cuerda, flecha), motores bajo el ala [[dx, y]], motores atrás, hélices
  function avion(x, o) {
    const fw = o.fw;
    x.beginPath();
    x.moveTo(C, o.nose);
    x.bezierCurveTo(C + fw * 0.55, o.nose, C + fw / 2, o.nose + fw * 0.9, C + fw / 2, o.nose + fw * 1.8);
    x.lineTo(C + fw / 2, o.tail - (o.taper || 18));
    x.lineTo(C + fw * 0.16, o.tail);
    x.lineTo(C - fw * 0.16, o.tail);
    x.lineTo(C - fw / 2, o.tail - (o.taper || 18));
    x.lineTo(C - fw / 2, o.nose + fw * 1.8);
    x.bezierCurveTo(C - fw / 2, o.nose + fw * 0.9, C - fw * 0.55, o.nose, C, o.nose);
    x.fill();
    const ala = (w0, y, rc, span, sw, tc) => {
      for (const s of [-1, 1]) {
        x.beginPath();
        x.moveTo(C + s * w0, y);
        x.lineTo(C + s * span / 2, y + sw);
        x.lineTo(C + s * span / 2, y + sw + tc);
        x.lineTo(C + s * w0, y + rc);
        x.closePath(); x.fill();
      }
    };
    ala(fw / 2 - 0.5, o.wy, o.rc, o.span, o.sw, o.tc);
    ala(fw * 0.3, o.hy, o.hrc, o.hs, o.hsw, o.htc);
    const pod = (cx, cy, w, l) => { x.beginPath(); x.roundRect(cx - w / 2, cy - l / 2, w, l, w / 2); x.fill(); };
    for (const [dx, y] of o.eng || []) for (const s of [-1, 1]) pod(C + s * dx, y, o.ew || 7, o.el || 15);
    if (o.rear) for (const s of [-1, 1]) pod(C + s * (fw / 2 + (o.ew || 6) / 2 + 0.5), o.rear, o.ew || 6, o.el || 14);
    if (o.prop) for (const [dx, y] of o.eng || []) for (const s of [-1, 1]) { x.beginPath(); x.roundRect(C + s * dx - o.prop / 2, y - (o.el || 15) / 2 - 3, o.prop, 2.6, 1.3); x.fill(); }
    if (o.nprop) { x.beginPath(); x.roundRect(C - o.nprop / 2, o.nose - 2.5, o.nprop, 2.6, 1.3); x.fill(); }
  }
  const F = {
    jet: { nose: 8, tail: 120, fw: 11, wy: 50, rc: 26, span: 114, sw: 24, tc: 8, hs: 44, hy: 100, hrc: 15, hsw: 10, htc: 6, eng: [[21, 56]], ew: 7.5, el: 16 },
    b757: { nose: 4, tail: 124, fw: 10, wy: 50, rc: 25, span: 112, sw: 24, tc: 7, hs: 42, hy: 104, hrc: 14, hsw: 10, htc: 5, eng: [[22, 55]], ew: 7.5, el: 17 },
    pesado: { nose: 4, tail: 124, fw: 15, wy: 46, rc: 32, span: 120, sw: 30, tc: 8, hs: 50, hy: 102, hrc: 16, hsw: 11, htc: 6, eng: [[25, 53]], ew: 10, el: 20 },
    cuatri: { nose: 3, tail: 125, fw: 15, wy: 44, rc: 33, span: 120, sw: 32, tc: 8, hs: 50, hy: 102, hrc: 16, hsw: 11, htc: 6, eng: [[22, 50], [42, 62]], ew: 8, el: 15 },
    a380: { nose: 6, tail: 122, fw: 18, wy: 42, rc: 38, span: 122, sw: 30, tc: 10, hs: 54, hy: 100, hrc: 18, hsw: 11, htc: 7, eng: [[24, 50], [44, 61]], ew: 8.5, el: 15 },
    ejet: { nose: 10, tail: 118, fw: 10, wy: 52, rc: 24, span: 104, sw: 20, tc: 7, hs: 40, hy: 98, hrc: 14, hsw: 9, htc: 5, eng: [[19, 56]], ew: 7, el: 14 },
    rjet: { nose: 8, tail: 120, fw: 9, wy: 54, rc: 22, span: 98, sw: 18, tc: 6, hs: 36, hy: 104, hrc: 12, hsw: 7, htc: 5, rear: 88, ew: 7, el: 16 },
    ejecutivo: { nose: 12, tail: 116, fw: 9, wy: 56, rc: 22, span: 94, sw: 16, tc: 6, hs: 34, hy: 102, hrc: 12, hsw: 7, htc: 5, rear: 86, ew: 7, el: 14 },
    helice: { nose: 10, tail: 118, fw: 10, wy: 46, rc: 15, span: 112, sw: 1, tc: 10, hs: 38, hy: 102, hrc: 12, hsw: 3, htc: 8, eng: [[20, 46]], ew: 7, el: 18, prop: 22, taper: 22 },
    ligera: { nose: 18, tail: 112, fw: 10, wy: 42, rc: 15, span: 108, sw: 0, tc: 15, hs: 40, hy: 100, hrc: 11, hsw: 1, htc: 10, nprop: 26, taper: 34 },
    caza: null, heli: null,
  };
  const HELI = 'M32 13a8 8 0 1 1 0 17 8 8 0 1 1 0-17zM30.6 28h2.8v24h-2.8zM24 50h16v3H24zM8.5 19.6l1.6-2.2 45.4 26.9-1.6 2.2zM53.9 17.4l1.6 2.2-45.4 26.9-1.6-2.2z';
  function caza(x) {
    x.beginPath();
    x.moveTo(C, 6); x.lineTo(C + 6, 30); x.lineTo(C + 7, 56); x.lineTo(C + 44, 86); x.lineTo(C + 44, 94); x.lineTo(C + 8, 90);
    x.lineTo(C + 8, 100); x.lineTo(C + 24, 112); x.lineTo(C + 24, 118); x.lineTo(C + 5, 116); x.lineTo(C + 3, 122);
    x.lineTo(C - 3, 122); x.lineTo(C - 5, 116); x.lineTo(C - 24, 118); x.lineTo(C - 24, 112); x.lineTo(C - 8, 100); x.lineTo(C - 8, 90);
    x.lineTo(C - 44, 94); x.lineTo(C - 44, 86); x.lineTo(C - 7, 56); x.lineTo(C - 6, 30); x.closePath(); x.fill();
  }
  function draw(name, size = 128) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'); x.scale(size / 128, size / 128); x.fillStyle = '#000';
    if (name === 'heli') { x.scale(2, 2); x.fill(new Path2D(HELI)); }
    else if (name === 'caza') caza(x);
    else avion(x, F[name] || F.jet);
    return x.getImageData(0, 0, size, size);
  }
  // familia según el designador OACI del tipo y la categoría ADS-B
  function familia(t, cat, mil) {
    t = String(t || '').toUpperCase(); cat = cat || '';
    if (/^A38/.test(t)) return 'a380';
    if (/^(B74|A34|A124|AN12|AN22|K35R)/.test(t) || /^(C5|C5M|E3TF|E3CF|E6)$/.test(t)) return 'cuatri';
    if (/^(A33|A35|B76|B77|B78|A30|A31|MD11|DC10|IL96|KC10|KC46)/.test(t) || t === 'C17') return 'pesado';
    if (/^(B75)/.test(t)) return 'b757';
    if (/^(F15|F16|F18|FA18|F22|F35|EUFI|RFAL|T38|AV8|HAWK|L39|M346|T50)/.test(t) || /^(F5|A4|TOR)$/.test(t)) return 'caza';
    if (/^(B06|B407|B412|B429|B505|EC|AS3|AS5|AS6|S76|S92|UH|R44|R22|R66|A109|A119|A139|A169|H60|H47|MI|B230|EH10)/.test(t) || cat === 'A7') return 'heli';
    if (/^(CRJ|E135|E145|E45X|F100|F70|MD8|MD9|DC9|B712)/.test(t)) return 'rjet';
    if (/^(E17|E19|E75|E29|E1|BCS|A22)/.test(t)) return 'ejet';
    if (/^(C25|C5[0-9]|C6|C68|C7|LJ|GLF|GL5|GL7|GLEX|CL3|CL6|F2T|F90|FA|E35|E5|HDJ|H25|PC24|SF50|PRM|G150|G280)/.test(t)) return 'ejecutivo';
    if (/^(AT4|AT7|DH8|SF34|B190|JS3|C130|C30J|C295|CN35|D228|BE20|BE30|B350|BE9|SW4|E120|L410|Y12|P180)/.test(t)) return 'helice';
    if (/^(C15|C17[0-9]|C18|C20|C21|C31|C34|C42|PC12|PC6|BE3|BE5|BE6|P28|PA|SR2|DA4|DA6|TBM|P46|M20|AA5|CH7|GA8|C208|ULAC|TAMP)/.test(t) || cat === 'A1') return 'ligera';
    if (cat === 'A5') return 'pesado';
    if (cat === 'A2') return 'ejecutivo';
    return mil ? 'caza' : 'jet';
  }
  const TAM = { a380: 1.45, cuatri: 1.36, pesado: 1.26, b757: 1.08, jet: 1, ejet: 0.9, rjet: 0.86, ejecutivo: 0.78, helice: 0.88, ligera: 0.62, heli: 0.78, caza: 0.82 };
  window.Siluetas = { draw, familia, TAM, nombres: Object.keys(TAM) };
})();
