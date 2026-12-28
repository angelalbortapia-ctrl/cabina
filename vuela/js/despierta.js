// La pantalla se queda prendida mientras se vuela. Al inclinar el teléfono nadie la toca y iOS la apagaría sola.
// iOS suelta el permiso al salir de la app y a veces solo lo vuelve a dar con un toque: por eso se intenta al regresar y en cada toque.
export class Despierta {
  constructor(quiere, nav = navigator, doc = document, win = globalThis) {
    this.quiere = quiere; this.nav = nav; this.doc = doc; this.lazo = null; this.pide = false; this.hay = !!nav.wakeLock?.request; this.falla = '';
    if (!this.hay) return;
    const ve = () => this.revisa();
    doc.addEventListener('visibilitychange', ve); win.addEventListener('pageshow', ve);
    for (const q of ['pointerup', 'touchend', 'click']) win.addEventListener(q, ve, { capture: true, passive: true });
    this.reloj = win.setInterval(ve, 5000);
  }
  get prendida() { return !!this.lazo && !this.lazo.released; }
  async revisa() {
    if (!this.hay || this.pide) return;
    const q = !this.doc.hidden && !!this.quiere();
    if (q === this.prendida) return;
    this.pide = true;
    try {
      if (q) { this.lazo = await this.nav.wakeLock.request('screen'); this.falla = ''; } else { const l = this.lazo; this.lazo = null; await l.release(); }
    } catch (e) { this.falla = e?.name || 'error'; } finally { this.pide = false; }
  }
}
