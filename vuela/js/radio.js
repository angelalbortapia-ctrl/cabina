// La torre en pleno vuelo: una frase y tres respuestas para tocar. El avión sigue volando mientras contestas.
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])), ESPERA = 40;
export class Radio {
  constructor(el) { this.el = el; this.abierta = this.espera = false; this.t = 0; }
  cierra() { this.abierta = this.espera = false; this.el.hidden = true; this.el.innerHTML = ''; }
  // q = { id, q, op: [la buena primero], por }; al contestar avisa con { id, bien, d }
  pregunta(q, fin) {
    this.abierta = this.espera = true; this.t = ESPERA; this.fin = () => { this.espera = false; this.cierra(); fin({ id: q.id, bien: false, d: 'No contestaste' }); };
    const op = q.op.map((t, i) => ({ t, ok: !i, r: Math.random() })).sort((a, b) => a.r - b.r); this.el.hidden = false;
    this.com = q.com ?? this.com ?? '118.10'; const lcd = (h) => `<div class="lcd"><small><span>${q.de || (q.id === 'aviso' ? 'TÚ HABLAS' : 'TORRE')}</span><span class="num">${this.com}</span></small>${h}</div>`;
    this.el.innerHTML = lcd(`<p>${esc(q.q)}</p>`) + op.map((o, i) => `<button data-i="${i}"${window.__pruebas && o.ok ? ' data-ok="1"' : ''}>${esc(o.t)}</button>`).join('');
    this.oye?.(q); this.contesta = () => { if (this.espera) this.el.querySelector(`button[data-i="${op.findIndex((o) => o.ok)}"]`)?.click(); };
    this.el.onclick = (e) => { const b = e.target.closest('button'); if (!b || !this.espera) return; const o = op[+b.dataset.i]; this.espera = false; this.t = o.ok ? 1.2 : 5.5; if (o.ok) this.dije?.(o.t);
      this.el.innerHTML = lcd(o.ok ? '<p class="bien">Correcto</p>' : `<p class="mal">Así no.</p><p>${esc(q.por)}</p>`); fin({ id: q.id, bien: o.ok, d: o.ok ? '' : `Contestaste «${o.t}»` }); };
  }
  // el tiempo lo lleva el vuelo: si se pausa, la torre también
  paso(dt) { if (!this.abierta || (this.t -= dt) > 0) return; if (this.espera) this.fin(); else this.cierra(); }
}
