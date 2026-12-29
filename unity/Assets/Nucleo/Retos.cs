using System;
using System.Collections.Generic;

namespace Landorisco
{
    public class Ficha { public string Id, Grupo, T, D; public Modo Modo = Modo.Reto; public Func<Reto> Haz; }

    /// <summary>Todo lo que se puede volar. Viene de la app de Safari (vuela/js), con las velocidades, alturas y tolerancias del 737.</summary>
    public static class Retos
    {
        public static readonly string[] Grupos = { "Vuelos", "Escuela", "Emergencias", "Misiones" };
        public static readonly List<Ficha> Todos = new List<Ficha>
        {
            new Ficha { Id = "des", Grupo = "Vuelos", T = "Despegar del AICM", D = "Pista 05 derecha, rumbo a Cancún, con torre y copiloto.", Modo = Modo.Despegue },
            new Ficha { Id = "ate", Grupo = "Vuelos", T = "Aterrizar en el AICM", D = "Seis millas de la pista, listo para bajar.", Modo = Modo.Aterrizaje },
            new Ficha { Id = "air", Grupo = "Vuelos", T = "Ruta a Cancún", D = "Ya en el aire, con piloto automático hasta el Caribe.", Modo = Modo.Aire },
            new Ficha { Id = "can", Grupo = "Vuelos", T = "Aterrizar en Cancún", D = "Pista 12 derecha, con el mar enfrente.", Modo = Modo.Cancun },
            new Ficha { Id = "ciu", Grupo = "Vuelos", T = "Vuela sobre la ciudad", D = "Sin prisa ni calificación. Baja, sube y busca lugares.", Haz = () => new Ciudad() },
            new Ficha { Id = "pas", Grupo = "Vuelos", T = "Entre los volcanes", D = "Cruza el Paso de Cortés, con el Popo y el Izta a los lados.", Haz = () => new Volcanes() },
            new Ficha { Id = "pri", Grupo = "Escuela", T = "Primer vuelo", D = "El instructor te suelta los mandos, practicas arriba y aterrizas con él a un lado.", Haz = () => new Primero() },
            new Ficha { Id = "cir", Grupo = "Escuela", T = "Circuito completo", D = "Despegas, das la vuelta por la izquierda y regresas a aterrizar.", Haz = () => new Circuito() },
            new Ficha { Id = "per", Grupo = "Escuela", T = "Pérdida y recuperación", D = "Frenas el avión hasta que deja de volar y lo recuperas perdiendo poca altura.", Haz = () => new Perdida() },
            new Ficha { Id = "cru", Grupo = "Escuela", T = "Viento cruzado", D = "Aterriza con el viento de lado. Aquí sí usas los pedales.", Haz = () => new Cruzado() },
            new Ficha { Id = "aal", Grupo = "Escuela", T = "Motor y al aire", D = "La pista no está libre. Decide rápido, sube y vuelve a intentarlo.", Haz = () => new AlAire() },
            new Ficha { Id = "uno", Grupo = "Emergencias", T = "Se va un motor", D = "Se apaga justo al despegar. Súbelo con el otro y aterriza.", Haz = () => new UnMotor() },
            new Ficha { Id = "fue", Grupo = "Emergencias", T = "Fuego en un motor", D = "Suena la alarma en plena subida. Haz la lista en orden y regresa.", Haz = () => new EnLlamas() },
            new Ficha { Id = "pla", Grupo = "Emergencias", T = "Los dos motores fuera", D = "Pájaros en los dos. Planea hasta la pista 23 izquierda.", Haz = () => new Planeo() },
            new Ficha { Id = "sor", Grupo = "Emergencias", T = "Vuelo con sorpresa", D = "Puede fallar algo o puede no fallar nada. No se avisa.", Haz = null },
            new Ficha { Id = "cor", Grupo = "Misiones", T = "Un corazón para Cancún", D = "Va en hielo y ya queda poco tiempo. Rápido arriba, suave al tocar.", Haz = () => new Corazon() },
            new Ficha { Id = "fot", Grupo = "Misiones", T = "Fotos de la ciudad", D = "Cuatro lugares, cuatro fotos. Encuádralos bien.", Haz = () => new Fotografo() },
        };
        public static Ficha Ficha(string id) => Todos.Find(f => f.Id == id);
        public static Partida Empieza(string id, byte[] valle, int semilla = 1, byte[] camino = null, int mejor = 0)
        {
            var f = Ficha(id); if (f.Modo != Modo.Reto) return new Partida(f.Modo, valle, semilla, camino) { Id = id }; Reto r; if (id == "sor") { var a = new Random(semilla); r = a.Next(5) switch { 0 => new UnMotor(), 1 => new EnLlamas(), 2 => new AlAire(), 3 => new Cruzado { Fuerte = true }, _ => new Circuito() }; } else r = f.Haz(); if (r is Cruzado c && mejor >= 75) c.Fuerte = true; r.Id = id; return new Partida(Modo.Reto, valle, semilla, camino, r) { Id = id };
        }
    }

    public class Ciudad : Reto
    {
        protected override void Pon() { var (n, e) = J.Plan.Mapa.A(19.400, -99.02); J.EnAire(n, e, P.Elev + 900, 288 * M.D2R, 200, .5, 1); }
        public override string Guia() => Vuela1() ?? (H < 700 ? "Vas muy bajo. Gas y jala suave." : T < 12 ? "Es todo tuyo. Adelante, Reforma; a la izquierda, los volcanes." : T < 26 ? "Con el piloto automático apagado, donde sueltas la palanca se queda." : "");
    }

    public class Volcanes : Reto
    {
        double min = 1e9; protected override void Pon()
        {
            var L = new[] { (19.135, -98.80, 4650.0), (19.107, -98.705, 4650.0), (19.088, -98.646, 4620.0), (19.066, -98.555, 4560.0) }; var m = J.Plan.Mapa; var (n, e) = m.A(19.1555, -98.90); J.Vn = 0; J.Turb = .55; for (int i = 0; i < 4; i++) { var a = m.A(L[i].Item1, L[i].Item2); var b = m.A(L[Math.Min(3, i + 1)].Item1, L[Math.Min(3, i + 1)].Item2); var c = m.A(L[Math.Max(0, i - 1)].Item1, L[Math.Max(0, i - 1)].Item2); Aro(a.n, a.e, L[i].Item3, Math.Atan2(b.e - c.e, b.n - c.n), 170); }
            J.EnAire(n, e, 4600, Math.Atan2(Aros[0].E - e, Aros[0].N - n), 230, .55, 0);
        }
        public override void Cada(double dt) { min = Math.Min(min, O.Agl); if (Sig == null) { double pu = 100 - (4 - Hechos) * 18 - Pun(260 - min, 0, 180, 20); Nota($"Cruzaste {Hechos} de 4 aros."); Nota($"Lo más cerca del suelo: {Nf(min / M.FT)} pies."); J.Termina(Hechos == 4 ? "Pasaste entre los volcanes" : "Ya estás del otro lado", pu); } }
        public override string Guia() => Vuela1() ?? (O.Agl < 170 ? "El suelo sube. Gas a fondo y jala." : T < 7 ? "Cuatro aros. A la derecha el Popo, a la izquierda el Izta." : AlAro(Sig));
    }

    // ---------- escuela
    public class Primero : Reto
    {
        int k; double t, b; public override bool ConInstructor => true;
        protected override void Pon() { var (n, e) = P.De(9000, -2500); J.EnAire(n, e, P.Elev + 1400, P.Rumbo, 220, .47, 0); J.Turb = .06; Ins("Yo la traigo. Pon las manos en la palanca."); }
        void Sigue(string s) { k++; t = b = 0; J.Campana++; Ins(s); }
        public override void Cada(double dt)
        {
            t += dt; if (J.Inst != null && J.Inst.Lleva) { b = 0; return; } double al = O.Alabeo / M.D2R, vs = O.Vs / M.FT * 60; void Cuenta(bool bien) => b = bien ? b + dt : Math.Max(0, b - dt * .5);
            if (k == 0) { if (t > 5) { k = 1; t = 0; Ins("Es tuyo. Mantén las alas parejas y la nariz donde está."); } }
            else if (k == 1) { Cuenta(Math.Abs(al) < 7 && Math.Abs(vs) < 900); if (b > 7) Sigue("Muy bien. Ahora vira a la izquierda, veinte grados, y suelta la palanca."); }
            else if (k == 2) { Cuenta(al < -13 && al > -32); if (b > 6) Sigue("Eso es. Ahora endereza las alas."); }
            else if (k == 3) { Cuenta(Math.Abs(al) < 5); if (b > 2.5) Sigue("Sube un poco la nariz y mete gas. Vamos a subir."); }
            else if (k == 4) { Cuenta(vs > 600); if (b > 6) Sigue("Nivela. Baja la nariz tantito y quita gas."); }
            else if (k == 5) { Cuenta(Math.Abs(vs) < 500); if (b > 5 || t > 45) { k = 6; J.Campana++; J.EnFinal(P, 5); ArosFinal(P, 4, 3, 2, 1); Ins("Te la pongo en final. Sigue los aros hasta la pista. Yo voy contigo."); } }
        }
        public override string Guia()
        {
            double al = Math.Abs(O.Alabeo) / M.D2R, vs = O.Vs / M.FT * 60; switch (k)
            {
                case 0: return "Mira y no toques todavía."; case 1: return Vuela1() ?? "Alas parejas y que la altura no cambie."; case 2: return $"Vira a la izquierda hasta 20 grados. Llevas {al:F0}."; case 3: return "Endereza hasta que las alas queden parejas."; case 4: return $"Nariz arriba y más gas. Subes a {Nf(Math.Round(vs / 50) * 50)} pies por minuto."; case 5: return "Baja tantito la nariz y pon el gas a la mitad."; default: return null;
            }
        }
        public override double Extra(double pu) => Math.Min(100, pu + 8);
    }

    public class Circuito : Reto
    {
        double dh; int n; public override bool ConInstructor => Id == "cir";
        protected override void Pon()
        {
            J.EnCabecera(P); J.Turb = .15;
            EnPista(P, 8200, 0, 1300, 0, 170, "Sube derecho, sin subir los flaps."); EnPista(P, 11200, -2900, 1900, -90, 190, "Vira a la izquierda, veinticinco grados."); EnPista(P, 7600, -5800, 2000, 180, 190, "Otra vez a la izquierda, paralelo a la pista. Nivela en dos mil pies."); EnPista(P, 900, -5800, 2000, 180, 180, "Viento en cola. Tren abajo y flaps quince."); EnPista(P, -8600, -5700, 1950, 180, 190, "Ya casi. Prepárate para virar a base."); EnPista(P, -12000, -3000, 1950, 90, 200, "Vira a la izquierda, a base."); EnPista(P, -8600, 0, 1540, 0, 150, "Vira a final y flaps treinta.");
        }
        int dijo = -1; public override void Cada(double dt)
        {
            if (O.Tierra) return; int i = Aros.IndexOf(Sig); if (i < 0) i = Aros.Count; if (i > dijo && (i > 0 || H > 200)) { dijo = i; if (i < Aros.Count) J.Di(ConInstructor ? "INSTRUCTOR" : "COPILOTO", Aros[i].Dice); } if (i >= 3 && J.Torre.Fase == Fase.Subida) J.Torre.Mudo(Fase.Aproximacion); if (i == 3 || i == 4) { dh += Math.Abs((O.Alt - Aros[3].H) / M.FT) * dt; n++; }
            if (i >= 6 && J.Meta == null) { double g = Math.Abs(M.Dif(O.Ruta, P.Rumbo)); var (s, t) = P.En(Av.Pos[0], Av.Pos[1]); if (i >= Aros.Count || g < .35 && Math.Abs(t) < 900) J.AFinal(P); }
        }
        public override string Guia()
        {
            if (J.Meta != null) return null; var g = Vuela1() ?? Despega(); if (g != null) return g; if (Av.Ctl.Tren > .5 && H > 40 && Aros.IndexOf(Sig) < 3) return "Sube el tren."; int i = Aros.IndexOf(Sig); if (i >= 1 && i < 3 && K > 195) return "Baja el gas: quieres unos 180 nudos."; if (i >= 3 && Av.Ctl.Tren < .5) return "Baja el tren."; if (i >= 4 && Av.Ctl.Flaps < .6) return K > 195 ? "Quita gas para poder bajar flaps 15." : "Baja los flaps a 15."; if (i >= 2 && K > 205) return "Vas rápido. Quita gas: 180 nudos."; if (i >= 2 && K < 150) return "Vas lento. Mete gas."; return i < 0 ? "Vira a final." : AlAro(Aros[i]);
        }
        public override double Extra(double pu) { double m = dh / Math.Max(1, n / 120.0); int f = Aros.Count - Hechos; Nota($"Cruzaste {Hechos} de {Aros.Count} aros."); Nota($"En viento en cola te moviste {Nf(m)} pies de la altura."); return pu - f * 5 - Pun(m, 120, 500, 12); }
    }

    public class Perdida : Reto
    {
        int f; double h0, min, ru, dr, ala, t0, kp; protected override void Pon() { var (n, e) = P.De(12000, 0); J.EnAire(n, e, P.Elev + 3200, P.Rumbo, 210, .45, 0); J.Turb = .04; J.Est.Libre = true; J.Ayuda = false; ru = P.Rumbo; Cop("Quita todo el gas y mantén la altura jalando poco a poco."); }
        public override void Cada(double dt)
        {
            if (f == 0 && O.Perdida > .22) { f = 1; h0 = min = O.Alt; ru = O.Rumbo; t0 = T; kp = K; Cop("¡Pérdida! Baja la nariz."); } if (f != 1) return; J.Est.Libre = false; min = Math.Min(min, O.Alt); dr = Math.Max(dr, Math.Abs(M.Dif(O.Rumbo, ru)) / M.D2R); ala = Math.Max(ala, Math.Abs(O.Alabeo) / M.D2R);
            if (K > 165 && O.Perdida < .05 && O.Vs > .5) { double per = (h0 - min) / M.FT, t = T - t0; Nota($"Perdiste {Nf(per)} pies. " + (per < 1200 ? "Muy bien." : "Baja la nariz antes y mete gas junto.")); Nota($"El rumbo cambió {dr:F0} grados; lo ideal es 10 o menos."); Nota($"Dejó de volar a {kp:F0} nudos."); Nota($"Tardaste {t:F0} segundos en salir."); J.Termina("Recuperado", 100 - Pun(per, 1100, 4200, 50) - Pun(dr, 10, 45, 20) - Pun(ala, 20, 55, 15) - Pun(t, 14, 40, 15)); }
        }
        public override string Guia() => f == 0 ? G > .08 ? "Quita todo el gas y mantén la altura jalando poco a poco." : O.Aviso > .4 ? "Ya tiembla. Sigue jalando hasta que la nariz se caiga sola." : $"Vas a {K:F0} nudos. Sigue jalando, sin subir." : O.Perdida > .08 || O.Aviso > .5 ? "Baja la nariz y mete todo el gas." : G < .85 ? "Gas a fondo. Alas parejas." : K < 165 ? "Deja que acelere." : "Ya vuela. Sube la nariz con calma.";
    }

    public class Cruzado : Reto
    {
        public bool Fuerte; double kt, nar = double.NaN; public override bool Pedales => true; protected override void Pon() { kt = Fuerte ? 23 : 16; double r = P.Rumbo + Math.PI / 2; J.EnFinal(P, 4.5); J.Brinco = 0; J.Vn = -Math.Cos(r) * kt * M.KT; J.Ve = -Math.Sin(r) * kt * M.KT; Av.V[0] += J.Vn; Av.V[1] += J.Ve; J.Turb = .22; ArosFinal(P, 3, 2, 1); Cop("Viento fuerte por la derecha. La nariz va hacia el viento; la enderezas con el pedal al último."); }
        double Nariz => M.Dif(O.Rumbo, P.Rumbo) / M.D2R; public override void Cada(double dt) { if (O.Tierra && double.IsNaN(nar)) nar = Nariz; }
        public override string Guia() { if (O.Tierra) return O.Gs > 25 ? "Palanca a la derecha, al viento. Dirección con los pedales." : null; if (T < 8) return $"Viento de {kt:F0} nudos por la derecha. Deja la nariz metida en el viento."; if (H < 25 && Math.Abs(Nariz) > 4) return "Pedal izquierdo hasta que la nariz vea la pista."; if (H < 90) return "Endereza con el pedal izquierdo y baja tantito el ala derecha."; return null; }
        public override double Extra(double pu) { if (double.IsNaN(nar)) return pu; double a = Math.Abs(nar); Nota($"Tocaste con la nariz {a:F0} grados chueca. " + (a < 4 ? "Derechito." : "Usa el pedal antes de tocar.")); return pu - Pun(a, 4, 13, 20) + (Fuerte ? 5 : 0); }
    }

    public class AlAire : Reto
    {
        int f; double t0, tg = -1, min = 1e9; protected override void Pon() { J.EnFinal(P, 3.5); J.Brinco = 0; J.Turb = .1; }
        public override void Cada(double dt)
        {
            if (f == 0 && H < 330) { f = 1; t0 = T; Cop("¡Hay un vehículo en la pista! Motor y al aire."); J.Meta = null; J.Ayuda = false; } if (f != 1) return; min = Math.Min(min, H); if (tg < 0 && G > .85) tg = T - t0; if (O.Tierra) { J.Choque = true; Nota("Tocaste con un vehículo en la pista."); J.Termina("Había que irse al aire", 0); return; }
            if (H > 1400 && Av.Ctl.Tren < .5) { f = 2; J.Ayuda = true; J.EnFinal(P, 4); ArosFinal(P, 3, 2, 1); Cop("Pista libre. Ahora sí."); }
        }
        public override string Guia() => f != 1 ? null : G < .85 ? "Gas a tope. Al aire." : O.Aviso > .5 ? "Baja tantito la nariz." : O.Vs < 2 ? "Jala la nariz arriba." : Av.Ctl.Tren > .5 ? "Sube el tren." : Av.Ctl.Flaps > .75 ? "Flaps a 15." : "Sube a 1,400 pies sobre la pista.";
        public override double Extra(double pu) { Nota($"Tardaste {Math.Max(0, tg):F1} segundos en meter gas. " + (tg < 3 ? "Rápido." : "Hay que decidir antes.")); Nota($"Lo más bajo que llegaste: {Nf(min)} pies."); return pu - Pun(tg, 3, 9, 20) - Pun(180 - min, 0, 170, 15); }
    }

    // ---------- emergencias
    public abstract class ConUno : Reto
    {
        protected int malo; protected bool fallo; protected static readonly string[] Lado = { "Izquierdo", "Derecho" };
        protected Tarea Corta(string t) => new Tarea { T = t, Op = Lado, Elige = i => { Av.Motores[i].On = Av.Motores[i].Combustible = false; if (i != malo) { Cop("¡Ese era el bueno! Lo prendo otra vez."); Av.Motores[i].On = Av.Motores[i].Combustible = true; return false; } return true; } };
        protected void Vuelve(double mi, string s) { J.EnFinal(P, mi); ArosFinal(P, 4, 3, 2, 1); Cop(s); }
        public override double Extra(double pu) { if (Lista == null) return pu; int h = Lista.L.FindAll(q => q.Hecha).Count; Nota($"Lista de emergencia: {h} de {Lista.L.Count}, en {Lista.T:F0} segundos."); if (Lista.Mal > 0) Nota(Lista.Mal == 1 ? "Un paso equivocado o fuera de orden." : $"{Lista.Mal} pasos equivocados o fuera de orden."); return pu + 6 - (Lista.L.Count - h) * 8 - Lista.Mal * 8 - Pun(Lista.T, 30, 110, 12); }
        /// <summary>Con un motor, lo primero es volar el avión.</summary>
        protected string Con1() => Vuela1() ?? (G < .9 && J.Meta == null ? "Gas a tope en el que queda." : Math.Abs(O.Alabeo) > .3 ? "Alas parejas." : null);
    }

    public class UnMotor : ConUno
    {
        double desv; bool volvio; protected override void Pon() { J.EnCabecera(P); J.Turb = .1; malo = J.Azar.Next(2); }
        public override void Cada(double dt)
        {
            if (!fallo && !O.Tierra && H > 60) { fallo = true; Av.Motores[malo].On = false; Cop(malo == 0 ? "¡Se fue el motor izquierdo! Vuela el avión." : "¡Se fue el motor derecho! Vuela el avión."); Lista = new ListaEmergencia { Titulo = "Se va un motor" }; Lista.L.Add(new Tarea { T = "Gas a tope", Listo = () => G > .93 }); Lista.L.Add(new Tarea { T = "Tren arriba", Listo = () => Av.Ctl.Tren < .5 }); Lista.L.Add(new Tarea { T = "Pasa de 400 pies", Listo = () => H > 400 }); Lista.L.Add(Corta("Corta el motor que falló")); Lista.L.Add(new Tarea { T = "Avisa a la torre", Hace = () => { J.Di("TÚ", "Mayday, mayday, mayday. Perdimos un motor, regresamos."); J.Di("TORRE MÉXICO", "Recibido, mayday. Pista cero cinco derecha a su disposición. Bomberos en camino."); } }); }
            if (fallo && !volvio) { desv = Math.Max(desv, Math.Abs(M.Dif(O.Ruta, P.Rumbo)) / M.D2R); if (Lista.Completa && H > 1200) { volvio = true; Vuelve(6, "Listo, ya vamos en final con un solo motor. Suave con el gas."); } }
        }
        public override string Guia() { if (J.Meta != null) return null; if (!fallo) return Vuela1() ?? Despega() ?? "Mantén la nariz ahí."; return Con1() ?? (Av.Ctl.Tren > .5 ? "Sube el tren." : O.Vs < .5 && K > 150 ? "Jala tantito: hay que subir." : H < 400 ? "Vuela el avión. La lista espera." : !Lista.Completa ? "Sigue la lista." : "Sube a 1,200 pies sobre la pista."); }
        public override double Extra(double pu) { Nota($"Al fallar te desviaste {desv:F0} grados."); return base.Extra(pu) - Pun(desv, 12, 45, 12); }
    }

    public class EnLlamas : ConUno
    {
        double t, ap; int bot; bool volvio; protected override void Pon() { malo = J.Azar.Next(2); var (n, e) = P.De(8000, 0); J.EnAire(n, e, P.Elev + 900, P.Rumbo, 215, .85, 0, .1); J.Turb = .1; }
        public override void Cada(double dt)
        {
            t += dt; if (!fallo && t > 9) { fallo = true; Fuego = malo; Cop(malo == 0 ? "¡Fuego en el motor izquierdo!" : "¡Fuego en el motor derecho!"); Lista = new ListaEmergencia { Titulo = "Fuego en un motor" }; Lista.L.Add(Corta("Corta el motor con fuego")); Lista.L.Add(new Tarea { T = "Descarga el extintor 1", Hace = () => { bot = 1; ap = 0; } }); Lista.L.Add(new Tarea { T = "Espera y mira la alarma", Listo = () => ap > 8 }); Lista.L.Add(new Tarea { T = "Sigue el fuego: extintor 2", Hace = () => { bot = 2; ap = 0; } }); Lista.L.Add(new Tarea { T = "Avisa a la torre", Hace = () => { J.Di("TÚ", "Mayday, mayday, mayday. Fuego en un motor, regresamos."); J.Di("TORRE MÉXICO", "Recibido, mayday. Pista cero cinco derecha a su disposición. Bomberos en camino."); } }); }
            if (bot > 0) ap += dt; if (bot == 1 && ap > 8 && ap - dt <= 8) Cop("La alarma sigue prendida."); if (bot == 2 && ap > 3 && Fuego >= 0) { Fuego = -1; Cop("Se apagó. Ya no hay fuego."); } if (fallo && Fuego >= 0 && Lista.T > 150) { J.Choque = true; Nota("El fuego llegó al ala. La lista se hace de inmediato."); J.Termina("Se acabó el tiempo", 0); return; }
            if (Lista != null && Lista.Completa && Fuego < 0 && !volvio && ap > 6) { volvio = true; Vuelve(6, "Listo, ya vamos en final con un solo motor. Suave con el gas."); }
        }
        public override string Guia() { if (J.Meta != null) return null; return Vuela1() ?? (!fallo ? "Sigue subiendo derecho." : Math.Abs(O.Alabeo) > .35 ? "Alas parejas." : H < 900 ? "No pierdas altura. Jala tantito." : !Lista.Completa ? "Vuela el avión y sigue la lista." : "Mantén la altura."); }
    }

    public class Planeo : Reto
    {
        Pista p; protected override void Pon() { p = P.AlReves("23L"); double s = -27500; var (n, e) = p.De(s, 0); J.EnAire(n, e, p.Elev + 1620, p.Rumbo, 215, .3, 0, .02); foreach (var m in Av.Motores) m.On = false; J.Turb = .1; J.AFinal(p); J.Quiebre = 2.2; Lista = new ListaEmergencia { Titulo = "Sin motores" }; Lista.L.Add(new Tarea { T = "210 nudos", Listo = () => T > 2 && Math.Abs(K - 212) < 12 }); Lista.L.Add(new Tarea { T = "Intenta prender los motores", Hace = () => Cop("No prenden. Nos vamos a la pista.") }); Lista.L.Add(new Tarea { T = "Avisa a la torre", Hace = () => { J.Di("TÚ", "Mayday, mayday, mayday. Perdimos los dos motores."); J.Di("TORRE MÉXICO", "Recibido, mayday. Pista dos tres izquierda, viento en calma. Autorizado a aterrizar."); } }); Cop("¡Pájaros! Se fueron los dos motores."); }
        public override string Guia()
        {
            if (O.Tierra) return O.Gs > 3 ? "Frena y mantén el centro." : ""; var (s, d) = p.En(Av.Pos[0], Av.Pos[1]); double x = 400 - s, h = O.Alt - Avion737.Alto - p.Elev; if (O.Aviso > .5) return "¡Muy lento! Baja la nariz."; if (s > p.Largo) return "Busca un claro. Alas parejas."; if (H < 140) return "Jala poquito a poco."; if (Math.Abs(d) > Math.Max(30, x * .03)) return d > 0 ? "Vira tantito a la izquierda." : "Vira tantito a la derecha.";
            double q = x / Math.Max(1, h + (O.Tas * O.Tas - 6700) / 19.6); // metros que faltan por cada metro de altura, contando la velocidad que sobra
            if (Av.Ctl.Tren < .5 && (q < 11 || x < 4500)) return "Llegas. Baja el tren."; if (Av.Ctl.Tren > .5 && q < 9 && Av.Ctl.Flaps < .6) return K < 178 ? "Vas alto: flaps 15." : "Vas alto. Frena un poco y mete flaps."; if (Av.Ctl.Tren > .5 && q < 7.7 && Av.Ctl.Flaps < .9) return K < 172 ? "Vas alto: flaps 30." : "Vas alto. Frena un poco para flaps 30."; if (q < 6.4 && Av.Ctl.Aerofrenos < .5 && H > 400) return "Vas muy alto: saca los aerofrenos."; if (Av.Ctl.Aerofrenos > .5 && (q > 7.4 || H < 400)) return "Guarda los aerofrenos."; double v = Av.Ctl.Flaps > .6 ? 155 : Av.Ctl.Tren > .5 ? 185 : 212; return K < v - 12 ? $"Baja la nariz: {v:F0} nudos." : K > v + 14 ? $"Sube un poco la nariz: {v:F0} nudos." : "Bien. A esta velocidad llegas más lejos.";
        }
        public override double Extra(double pu) { int h = Lista.L.FindAll(q => q.Hecha).Count; Nota("Aterrizaste sin motores."); return Math.Min(100, pu + 20) - (3 - h) * 4 - Lista.Mal * 4; }
    }

    // ---------- misiones
    public class Corazon : Reto
    {
        const double LIM = 540; Pista p; double g = 1, gs = 1, av; bool tarde; public override bool Cancun => true;
        protected override void Pon() { p = J.Plan.Llega; double s = -24 * M.MN; var (n, e) = p.De(s, 0); double r = p.Rumbo + 55 * M.D2R; J.EnAire(n, e, 2100, p.Rumbo, 270, .45, 0); J.Vn = -Math.Cos(r) * 13 * M.KT; J.Ve = -Math.Sin(r) * 13 * M.KT; Av.V[0] += J.Vn; Av.V[1] += J.Ve; J.Turb = .5; Cop("El corazón va atrás, en hielo. El quirófano ya está listo."); }
        public override void Cada(double dt) { double q = LIM - T; if (T > 4 && !O.Tierra) { gs += (O.G - gs) * Math.Min(1, dt * 5); g = Math.Max(g, 1 + Math.Abs(gs - 1)); if (Math.Abs(gs - 1) > .45 && T > av) { av = T + 14; Cop("Suave. La hielera va amarrada, pero no tanto."); } } if (q < 0 && !tarde) { tarde = true; Cop("Ya se pasó la hora. Aterriza lo antes posible."); } if (J.Meta == null) { var (s, _) = p.En(Av.Pos[0], Av.Pos[1]); if (s > -9 * M.MN) { J.AFinal(p); ArosFinal(p, 6, 4, 2, 1); } } }
        public override string Guia() { double q = LIM - T; string c = q > 0 ? $"Quedan {Reloj(q)}. " : ""; if (J.Meta != null || O.Tierra) return null; var h = Hacia(p.N0, p.E0, out double d, out double gi); return c + (Vuela1() ?? (Math.Abs(gi) > 9 ? gi > 0 ? "Vira tantito a la derecha." : "Vira tantito a la izquierda." : d < 15 * M.MN && K > 205 ? "Frena a 200 nudos: nivela, quita gas y saca los aerofrenos." : O.Alt > p.Senda(-d) + 250 ? "Ve bajando." : $"Cancún, {h}.")); }
        public double Queda => LIM - T; public override double Extra(double pu) { double q = LIM - T; Nota(q > 60 ? $"Llegaste con {Reloj(q)} de sobra." : q > 0 ? $"Justo a tiempo, por {Reloj(q)}." : $"Llegaste {Reloj(-q)} tarde."); Nota(g < 1.4 ? "La hielera viajó tranquila." : $"La hielera brincó: {g:F1} g."); return pu - (q > 0 ? 0 : Math.Min(45, 15 - q * .25)) - Pun(g, 1.4, 2.1, 18); }
    }

    public class Fotografo : Reto
    {
        class Sitio { public string T; public double N, E, H; } public class Foto { public string T; public int N; } readonly List<Sitio> L = new List<Sitio>(); public readonly List<Foto> Fotos = new List<Foto>(); double fin = -1; public override bool Visor => true; const double IDEAL = 1700;
        static readonly (string, double, double)[] Sitios = { ("Zócalo", 19.4326, -99.1332), ("Ángel de la Independencia", 19.427, -99.1677), ("Estadio Azteca", 19.3029, -99.1505), ("Ciudad Universitaria", 19.3318, -99.1922), ("Basílica de Guadalupe", 19.48395, -99.1179), ("Castillo de Chapultepec", 19.42046, -99.1819), ("Monumento a la Revolución", 19.43618, -99.15457) };
        protected override void Pon()
        {
            var q = new List<(string, double, double)>(Sitios); while (q.Count > 4) q.RemoveAt(J.Azar.Next(q.Count)); var (n0, e0) = J.Plan.Mapa.A(19.39, -99.03); double n = n0, e = e0; while (q.Count > 0) { int b = 0; double m = 1e18; for (int i = 0; i < q.Count; i++) { var (a, c) = J.Plan.Mapa.A(q[i].Item2, q[i].Item3); double d = M.Hip(a - n, c - e); if (d < m) { m = d; b = i; } } var (pn, pe) = J.Plan.Mapa.A(q[b].Item2, q[b].Item3); L.Add(new Sitio { T = q[b].Item1, N = pn, E = pe, H = Av.Aire.Suelo(pn, pe) + 25 }); n = pn; e = pe; q.RemoveAt(b); }
            J.EnAire(n0, e0, P.Elev + 750, Math.Atan2(L[0].E - e0, L[0].N - n0), 185, .5, 1); J.Turb = .12; Boton = "Foto"; Cop("Primera foto al frente. Pon el lugar en el cuadro y dispara.");
        }
        public override (double n, double e, double h, string que)? Lugar { get { if (Fotos.Count >= L.Count) return null; var q = L[Fotos.Count]; return (q.N, q.E, q.H, q.T); } }
        /// <summary>x, y: dónde quedó el lugar en el cuadro, de -1 a 1.</summary>
        public override bool Toma(double x, double y, bool seVe)
        {
            if (Fotos.Count >= L.Count) return false; var q = L[Fotos.Count]; double d = M.Hip(M.Hip(q.N - Av.Pos[0], q.E - Av.Pos[1]), q.H - O.Alt); if (!seVe || Math.Abs(x) > 1 || Math.Abs(y) > 1) { Cop("No salió. Espera a que entre al cuadro."); return false; } if (d > 6500) { Cop("Muy lejos. Acércate más."); return false; }
            int n = Califica(x, y, d / IDEAL); Fotos.Add(new Foto { T = q.T, N = n }); Cop(n > 80 ? "¡Fotón!" : n > 55 ? "Buena foto." : "Salió, más o menos."); if (Fotos.Count == L.Count) { fin = T; Boton = null; } return true;
        }
        public static int Califica(double x, double y, double q) { double c = M.Hip(x, y * .8); return (int)Math.Round(M.Cl(100 - M.Cl((c - .18) / .8, 0, 1) * 55 - (q > 1 ? M.Cl((q - 1.25) / 2.6, 0, 1) : M.Cl((.75 - q) / .6, 0, 1)) * 50, 0, 100)); }
        public override void Cada(double dt) { if (fin < 0 || T - fin < 2.5) return; double s = 0; foreach (var f in Fotos) { s += f.N; Nota($"{f.T}: {f.N} de 100."); } J.Termina("Tus fotos", s / Fotos.Count); }
        public override string Guia() { if (Lugar == null) return "Listo, ya son todas."; var q = Lugar.Value; if (O.Agl < 260) return "Vas muy bajo para la ciudad. Sube."; var v = Vuela1(); if (v != null) return v; string h = Hacia(q.n, q.e, out double d, out _); return $"{q.que}, {h}." + (d < 900 ? " Estás encima: aléjate y regresa." : d < 2600 ? " Ahora, dispara." : ""); }
    }
}
