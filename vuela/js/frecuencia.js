// La frecuencia: lo que dicen la torre, el centro y los demás aviones. Es una radio simulada: los textos salen de lo que
// de verdad pasa alrededor (quién rueda, quién va en final, qué avión del radar traes cerca). La voz sale del banco (voces.js) con
// filtro de radio; si falta una palabra, la dice la voz del teléfono.
import { habla } from './voces.js'; export { habla };
export class Frecuencia {
  // k: { el, son, ocupada(), voz() }
  constructor(k) { this.k = k; this.q = []; this.t = 0; this.ya = new Map(); this.libre = 0; }
  limpia() { this.q = []; this.t = 0; this.act = null; this.ya.clear(); this.libre = 3; this.k.el.hidden = true; this.k.son.cortaVoz?.(); try { speechSynthesis.cancel(); } catch { } }
  // iOS solo deja hablar si la primera vez fue con un toque
  toque() { try { if (this.k.voz() && !this.dio) { this.dio = 1; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch { } }
  voces() { try { const V = speechSynthesis.getVoices().filter((v) => /^es/i.test(v.lang)); return this.vs = [...V.filter((v) => /MX|419/.test(v.lang)), ...V.filter((v) => !/MX|419/.test(v.lang))]; } catch { return []; } }
  /** pone una línea en la cola; cada quien suena con su propio tono */
  di(de, com, txt, prisa) { const e = { de, com, txt }; if (prisa) this.q.unshift(e); else if (this.q.length < 4) this.q.push(e); }
  // lo que ya dijo la torre en tu tarjeta de preguntas: solo voz
  soloVoz(de, txt) { this.voz(de, txt); }
  voz(de, txt) { const s = this.k.son; if (!s.on) return; { const B = this.k.banco, v = de === 'TORRE' || de === 'METEOROLOGÍA' ? 'torre' : de === 'CENTRO MÉXICO' ? 'centro' : 'piloto', L = this.k.voz() && B?.tiene(v, txt); if (L) { let h = 7; for (const c of de) h = (h * 31 + c.charCodeAt(0)) % 997; const q = s.frase(B, v, L, { tono: v === 'piloto' && de !== 'TÚ' ? [.95, 1, 1.05, 1.11][h % 4] : de === 'TÚ' ? 1.08 : 1, lejos: de === 'TÚ' ? 0 : v === 'torre' ? .2 : v === 'centro' ? .45 : .3 + (h % 5) * .1, fin: () => { this.fin = 0; } }); if (q) { try { speechSynthesis.cancel(); } catch { } this.fin = q + 1.5; this.banco = 1; return; } } } this.banco = 0; s.radio?.(1); if (!this.k.voz() || s.mus) { this.fin = Math.min(5, 1 + txt.length * .035); return; } try { const V = this.vs?.length ? this.vs : this.voces(); if (!V.length) { this.fin = 2; return; } let h = 7; for (const c of de) h = (h * 31 + c.charCodeAt(0)) % 997; const u = new SpeechSynthesisUtterance(habla(txt)); u.voice = V[0]; u.lang = u.voice.lang; u.rate = 1.12 + (h % 5) * .035; u.pitch = de === 'TORRE' ? .82 : de === 'CENTRO MÉXICO' ? 1.12 : .8 + (h % 9) * .055; u.volume = .9; u.onend = u.onerror = () => { this.fin = 0; }; this.fin = 14; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { this.fin = 2; } }
  /** el instructor, a tu lado: sin ruido de radio. Si alguien habla por la frecuencia espera, salvo que urja */
  junto(txt, urge) { if (!this.k.son.on) return; if (this.fin != null && !urge) return; { const B = this.k.banco, L = B?.tiene('ins', txt); if (L) { if (this.fin != null) this.calla(); const q = this.k.son.frase(B, 'ins', L, { canal: 'inter', tono: urge ? 1.07 : 1 }); if (q) { this.libre = Math.max(this.libre, q + .5); return q; } } } try { const V = this.vs?.length ? this.vs : this.voces(); if (!V.length) return; if (this.fin != null) this.calla(); const u = new SpeechSynthesisUtterance(habla(txt)); u.voice = V[0]; u.lang = u.voice.lang; u.rate = urge ? 1.28 : 1.16; u.pitch = .94; u.volume = 1; speechSynthesis.cancel(); speechSynthesis.speak(u); this.libre = Math.max(this.libre, .6 + txt.length * .055); } catch { } }
  calla() { try { speechSynthesis.cancel(); } catch { } this.k.son.cortaVoz?.(); this.k.son.radio?.(0); this.fin = null; }
  paso(dt) { const el = this.k.el; if (this.fin != null) { this.fin -= dt; if (this.fin <= 0) { this.fin = null; this.k.son.radio?.(0); } } if (this.act) { this.t -= dt; if (this.k.ocupada() || this.t <= 0 && this.fin == null) { this.act = null; el.hidden = true; this.libre = 1.6; } return; }
    this.libre -= dt; if (this.libre > 0 || this.k.ocupada() || !this.q.length) return; const e = this.act = this.q.shift(); this.t = Math.max(4.5, e.txt.length * .062); el.innerHTML = `<small><span>${e.de}</span><span class="num">${e.com}</span></small><p>${e.txt}</p>`; el.hidden = false; this.k.pon?.(); this.voz(e.de, e.txt); }
}
