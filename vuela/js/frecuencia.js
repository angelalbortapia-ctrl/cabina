// La frecuencia: lo que dicen la torre, el centro y los demás aviones. Es una radio simulada: los textos salen de lo que
// de verdad pasa alrededor (quién rueda, quién va en final, qué avión del radar traes cerca) y la voz es la de tu teléfono.
const FON = { A: 'Alfa', B: 'Bravo', C: 'Charli', D: 'Delta', E: 'Eco', F: 'Foxtrot', G: 'Golf', H: 'Hotel', I: 'India', J: 'Yuliet', K: 'Kilo', L: 'Lima', M: 'Maik', N: 'Noviembre', O: 'Óscar', P: 'Papa', Q: 'Quebec', R: 'Romeo', S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Víctor', W: 'Uiski', X: 'Extra', Y: 'Yanqui', Z: 'Zulú' }, NUM = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
const cifra = (s) => [...s].map((c) => NUM[c] ?? c).join(' ');
/** como se dice por radio: matrículas letra por letra, pistas y rumbos cifra por cifra, altitudes con miles */
export function habla(t) { return t.replace(/<[^>]+>/g, '').replace(/\b(X[A-C]|N)-?([A-Z0-9]{2,5})\b/g, (m) => [...m.replace('-', '')].map((c) => FON[c] || NUM[c] || c).join(' ')).replace(/\b(\d{1,2}),(\d)00\b/g, (_, a, b) => `${a.length > 1 ? cifra(a) : NUM[a]} mil${b === '0' ? '' : ' ' + ['', 'cien', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'][b]}`).replace(/\b(\d{3})\.(\d{1,2})\b/g, (_, a, b) => cifra(a) + ' punto ' + cifra(b)).replace(/\bpista (\d\d)([LRC]?)\b/gi, (_, a, b) => 'pista ' + cifra(a) + ({ L: ' izquierda', R: ' derecha', C: ' centro' }[b] || '')).replace(/\b(\d{3})( grados)/g, (_, a, b) => cifra(a) + b).replace(/\b([A-Z]{3})(\d{2,4})\b/g, (_, a, b) => (LINEA[a] || [...a].map((c) => FON[c]).join(' ')) + ' ' + cifra(b)).replace(/\bA(\d{3})\b/g, 'Érbus $1'); }
const LINEA = { AMX: 'Aeroméxico', VOI: 'Volaris', VIV: 'Viva', SLI: 'Aeroméxico Connect', UAL: 'United', AAL: 'American', DAL: 'Delta', IBE: 'Iberia', AFR: 'Air France', DLH: 'Lufthansa', KLM: 'KLM', TAO: 'Aeromar', CMP: 'Copa', AVA: 'Avianca', BAW: 'Speedbird', UPS: 'UPS', FDX: 'Fedex', ACA: 'Air Canada', JBU: 'Jetblue', LAN: 'Latam' };
export class Frecuencia {
  // k: { el, son, ocupada(), voz() }
  constructor(k) { this.k = k; this.q = []; this.t = 0; this.ya = new Map(); this.libre = 0; }
  limpia() { this.q = []; this.t = 0; this.act = null; this.ya.clear(); this.libre = 3; this.k.el.hidden = true; try { speechSynthesis.cancel(); } catch { } }
  // iOS solo deja hablar si la primera vez fue con un toque
  toque() { try { if (this.k.voz() && !this.dio) { this.dio = 1; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch { } }
  voces() { try { const V = speechSynthesis.getVoices().filter((v) => /^es/i.test(v.lang)); return this.vs = [...V.filter((v) => /MX|419/.test(v.lang)), ...V.filter((v) => !/MX|419/.test(v.lang))]; } catch { return []; } }
  /** pone una línea en la cola; cada quien suena con su propio tono */
  di(de, com, txt, prisa) { const e = { de, com, txt }; if (prisa) this.q.unshift(e); else if (this.q.length < 4) this.q.push(e); }
  // lo que ya dijo la torre en tu tarjeta de preguntas: solo voz
  soloVoz(de, txt) { this.voz(de, txt); }
  voz(de, txt) { const s = this.k.son; if (!s.on) return; s.radio?.(1); if (!this.k.voz()) { this.fin = Math.min(5, 1 + txt.length * .035); return; } try { const V = this.vs?.length ? this.vs : this.voces(); if (!V.length) { this.fin = 2; return; } let h = 7; for (const c of de) h = (h * 31 + c.charCodeAt(0)) % 997; const u = new SpeechSynthesisUtterance(habla(txt)); u.voice = V[0]; u.lang = u.voice.lang; u.rate = 1.12 + (h % 5) * .035; u.pitch = de === 'TORRE' ? .82 : de === 'CENTRO MÉXICO' ? 1.12 : .8 + (h % 9) * .055; u.volume = .9; u.onend = u.onerror = () => { this.fin = 0; }; this.fin = 14; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { this.fin = 2; } }
  calla() { try { speechSynthesis.cancel(); } catch { } this.k.son.radio?.(0); this.fin = null; }
  paso(dt) { const el = this.k.el; if (this.fin != null) { this.fin -= dt; if (this.fin <= 0) { this.fin = null; this.k.son.radio?.(0); } } if (this.act) { this.t -= dt; if (this.k.ocupada() || this.t <= 0 && this.fin == null) { this.act = null; el.hidden = true; this.libre = 1.6; } return; }
    this.libre -= dt; if (this.libre > 0 || this.k.ocupada() || !this.q.length) return; const e = this.act = this.q.shift(); this.t = Math.max(4.5, e.txt.length * .062); el.innerHTML = `<small><span>${e.de}</span><span class="num">${e.com}</span></small><p>${e.txt}</p>`; el.hidden = false; this.k.pon?.(); this.voz(e.de, e.txt); }
}
