// Motor, viento, bocina de pérdida y llantas, todo generado; sin archivos.
export class Sonido {
  constructor() { this.on = true; }
  abre() { if (this.c) { this.c.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.c = new A(), m = this.m = c.createGain(); m.gain.value = 0; m.connect(c.destination);
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let u = 0; for (let i = 0; i < d.length; i++) { u = u * .94 + (Math.random() * 2 - 1) * .3; d[i] = u; }
    const rui = (tipo, f, q) => { const s = c.createBufferSource(), fi = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; fi.type = tipo; fi.frequency.value = f; fi.Q.value = q; g.gain.value = 0; s.connect(fi).connect(g).connect(m); s.start(); return { fi, g }; };
    const osc = (t, det) => { const o = c.createOscillator(); o.type = t; o.detune.value = det; o.start(); return o; };
    this.o = [osc('sawtooth', 0), osc('sawtooth', 9), osc('square', -1200)]; const f = this.f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; f.Q.value = .8; const g = this.g = c.createGain(); g.gain.value = 0; this.o.forEach((o, i) => { const k = c.createGain(); k.gain.value = [.5, .35, .3][i]; o.connect(k).connect(f); }); f.connect(g).connect(m);
    this.v = rui('bandpass', 700, .5); this.r = rui('lowpass', 160, .7); const h = osc('square', 0); h.frequency.value = 520; const hf = c.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 1100; hf.Q.value = 2; this.h = c.createGain(); this.h.gain.value = 0; h.connect(hf).connect(this.h).connect(m); }
  mueve(o, gas, vivo, dentro) { if (!this.c) return; const t = this.c.currentTime, s = (p, v, k = .08) => p.setTargetAtTime(v, t, k); s(this.m.gain, this.on && vivo ? .5 : 0, .2); const f = o.rpm / 60 * 2; this.o[0].frequency.setTargetAtTime(f, t, .06); this.o[1].frequency.setTargetAtTime(f, t, .06); this.o[2].frequency.setTargetAtTime(f, t, .06); s(this.f.frequency, (dentro ? 210 : 330) + gas * 520); s(this.g.gain, o.hp > 0 ? .10 + .22 * gas : .015);
    s(this.v.g.gain, Math.min(.55, (o.tas / 75) ** 2 * .42)); s(this.v.fi.frequency, 420 + o.tas * 9); s(this.r.g.gain, o.tierra ? Math.min(.9, o.gs / 28) : 0); s(this.h.gain, o.aviso > .3 ? .16 : 0, .03); }
  toca(fu) { if (!this.c || !this.on) return; const c = this.c, g = c.createGain(), o = c.createOscillator(), t = c.currentTime; o.type = 'sawtooth'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(260, t + .22); g.gain.setValueAtTime(.12 * fu, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g).connect(this.m); o.start(); o.stop(t + .3); }
  calla() { if (this.c) this.m.gain.setTargetAtTime(0, this.c.currentTime, .1); }
}
