using System;
using System.Collections.Generic;

namespace Landorisco
{
    public enum Fase { EnPuerta, Remolque, Encendido, Rodaje, Espera, EnPista, Carrera, Subida, Crucero, Descenso, Aproximacion, Final, Aterrizado, RodajeLlegada, EnPuertaLlegada }

    /// <summary>Una línea de radio o de cabina. Con opciones, espera que contestes; la buena va primero y el juego las revuelve.</summary>
    public class Mensaje
    {
        public string De, Frecuencia, Texto; public string[] Opciones; public string Porque; public bool Tuyo;
        /// <summary>El juego llama aquí con el número de la opción tocada (0 es la buena) o -1 si no contestaste a tiempo.</summary>
        public Action<int> Contesta; public double Espera = 14;
    }

    /// <summary>Lo que el juego le cuenta a la torre en cada paso.</summary>
    public class Situacion { public double AlPuntoEspera = 1e9, DentroDePista; public bool EnPuerta = true, LibreDePista, Motores; }

    /// <summary>
    /// Los controladores de todo el vuelo, desde la autorización hasta la puerta. Es una radio simulada con fraseología en español parecida a la
    /// que se usa en México. Si haces algo sin permiso te lo dicen y queda en la calificación.
    /// </summary>
    public class Torre
    {
        public readonly Plan P; public Fase Fase = Fase.EnPuerta; public string Frecuencia; public readonly Queue<Mensaje> Cola = new Queue<Mensaje>(); public Mensaje Esperando;
        public bool Autorizado, RemolqueOk, RodajeOk, CruceOk, DespegueOk, AterrizajeOk; public int Bien, Mal; public readonly List<string> Faltas = new List<string>();
        public string Pasos => string.Join(">", hechos); readonly List<string> hechos = new List<string>(); readonly HashSet<string> dicho = new HashSet<string>();
        double t, tEsp, tCharla = 25; readonly Random azar; readonly Avion737 av; string com, quien; int viento, nudosV; string qnhDe, qnhA; double autorizada;
        public Torre(Plan p, Avion737 a, int semilla = 1, int vientoDe = 60, int vientoKt = 8) { P = p; av = a; azar = new Random(semilla); viento = vientoDe; nudosV = vientoKt; Pon(P.De.Autorizacion, "AUTORIZACIONES MÉXICO"); qnhDe = "30.24"; qnhA = "29.92"; }
        /// <summary>Para empezar ya alineado en la pista: lo de la puerta y el rodaje se da por hecho.</summary>
        public void EnCabecera() { Autorizado = RemolqueOk = RodajeOk = CruceOk = true; Fase = Fase.EnPista; Pon(P.De.Torre, "TORRE MÉXICO"); }
        /// <summary>Para empezar volando: ya con Salidas y con altitud autorizada.</summary>
        public void EnElAire() { EnCabecera(); DespegueOk = true; Fase = Fase.Subida; autorizada = 13000; }
        /// <summary>Para empezar en final al AICM, ya autorizado a aterrizar.</summary>
        public void EnFinal(bool cancun = false) { EnCabecera(); if (cancun) Pon(P.A.Torre, "TORRE CANCÚN"); var p = cancun ? P.Llega : P.Sale; Fase = Fase.Final; AterrizajeOk = true; Dice(quien, $"{Yo}, {(cancun ? "viento uno uno cero grados, uno dos nudos" : Viento)}, autorizado a aterrizar, pista {Voz.Pista(p.Id)}."); Dice("TÚ", $"Autorizado a aterrizar, {Voz.Pista(p.Id)}, {Yo}."); }
        /// <summary>En las lecciones y emergencias la torre no lleva el vuelo; solo sabe en qué va, para que el copiloto cante lo suyo.</summary>
        public void Mudo(Fase f) { Autorizado = RemolqueOk = RodajeOk = CruceOk = DespegueOk = AterrizajeOk = true; Fase = f; Cola.Clear(); }
        void Pon(string f, string q) { com = Frecuencia = f; quien = q; }
        string Yo => P.Hablado;
        static string Numero(int n) => n < 10 ? Voz.Cifras(n.ToString()) : Voz.Cifras(n.ToString("00"));
        string Viento => $"viento {Voz.Cifras(viento.ToString("000"))} grados, {Numero(nudosV)} nudos";

        /// <summary>Dice algo; si trae opciones, espera la respuesta. Al fallar lo repite, y al acertar sigue.</summary>
        void Di(string id, string txt, string[] op, string porque, Action bien, int intento = 0)
        {
            if (intento == 0 && !dicho.Add(id)) return; var m = new Mensaje { De = quien, Frecuencia = com, Texto = Yo + ", " + txt, Opciones = op, Porque = porque }; if (intento == 0) hechos.Add(id);
            if (op != null) m.Contesta = k => { if (Esperando != m) return; Esperando = null; if (k == 0) { Bien++; Dice("TÚ", op[0]); bien?.Invoke(); } else { Mal++; if (k > 0) { Dice("TÚ", op[k]); Dice(quien, intento < 2 ? "Negativo, " + txt + "." : "Negativo. " + porque); } else Dice(quien, Yo + ", ¿me copia?"); if (intento < 2) Di(id, txt, op, porque, bien, intento + 1); else bien?.Invoke(); } };
            else bien?.Invoke(); Cola.Enqueue(m);
        }
        void Dice(string de, string txt) => Cola.Enqueue(new Mensaje { De = de, Frecuencia = com, Texto = char.ToUpper(txt[0]) + txt.Substring(1), Tuyo = de == "TÚ" });
        /// <summary>Tú llamas. Regresa falso si ahora no toca.</summary>
        public bool Llama(string que)
        {
            if (Esperando != null) return false; string info = "alfa";
            switch (que)
            {
                case "autorizacion" when Fase == Fase.EnPuerta && !Autorizado:
                    Dice("TÚ", $"Autorizaciones, buenas tardes, {Yo}, puerta {Voz.Cifras(P.Puerta)}, información {info}, solicita autorización a {P.A.Nombre}.");
                    Di("autorizacion", $"autorizado a {P.A.Nombre} vía {P.Ruta[1].Nom.ToLower()}, ruta de plan de vuelo. Ascienda y mantenga uno tres mil pies. Transpondedor {Voz.Cifras(P.Transpondedor)}, frecuencia de salidas {Voz.Frecuencia(P.De.Salidas)}",
                        new[] { $"Autorizado a {P.A.Nombre}, uno tres mil pies, transpondedor {Voz.Cifras(P.Transpondedor)}, {Yo}", $"Autorizado a {P.A.Nombre}, uno cinco mil pies, transpondedor {Voz.Cifras(P.Transpondedor)}, {Yo}", $"Recibido, {Yo}" }, "La autorización se repite completa: destino, altitud y transpondedor.",
                        () => { Autorizado = true; Di("copia", $"copia correcta. Para remolque llame a Terrestre en {Voz.Frecuencia(P.De.Terrestre)}", null, null, () => Cambia(P.De.Terrestre, "TERRESTRE MÉXICO")); }); return true;
                case "remolque" when Fase == Fase.EnPuerta && Autorizado && !RemolqueOk:
                    Dice("TÚ", $"Terrestre, {Yo}, puerta {Voz.Cifras(P.Puerta)}, listo para remolque y encendido.");
                    Di("remolque", $"remolque y encendido aprobados, cola al norte. Ajuste altimétrico {Voz.Cifras(qnhDe)}", new[] { $"Remolque y encendido aprobados, cola al norte, {Voz.Cifras(qnhDe)}, {Yo}", $"Remolque aprobado, cola al sur, {Voz.Cifras(qnhDe)}, {Yo}", $"Autorizado a rodar, {Yo}" }, "Te dijeron cola al norte. Todavía no tienes permiso de rodar.", () => { RemolqueOk = true; }); return true;
                case "rodaje" when (Fase == Fase.Encendido || Fase == Fase.Remolque) && !RodajeOk:
                    Dice("TÚ", $"Terrestre, {Yo}, listo para rodar.");
                    Di("rodaje", $"ruede al punto de espera de la pista {Voz.Pista(P.Sale.Id)} vía bravo. Mantenga corto de pista", new[] { $"Al punto de espera {Voz.Pista(P.Sale.Id)} vía bravo, mantendré corto de pista, {Yo}", $"Pista {Voz.Pista(P.Sale.Id)} vía bravo, entro y mantengo, {Yo}", $"Pista {Voz.Pista(Otra(P.Sale.Id))} vía bravo, {Yo}" }, "Rodar al punto de espera no es permiso para entrar a la pista.", () => { RodajeOk = true; Fase = Fase.Rodaje; }); return true;
                case "listo" when Fase == Fase.Espera && !DespegueOk && Frecuencia == P.De.Torre: Dice("TÚ", $"Torre, {Yo}, listo en el punto de espera, pista {Voz.Pista(P.Sale.Id)}."); Despegue(); return true;
                case "puerta" when Fase == Fase.RodajeLlegada: Llegada(); return true;
            }
            return false;
        }
        static string Otra(string id) => id.EndsWith("R") ? id.Replace('R', 'L') : id.Replace('L', 'R');
        void Cambia(string f, string q, Action luego = null) { Pon(f, q); luego?.Invoke(); }
        void Despegue()
        {
            if (azar.NextDouble() < .5 && dicho.Add("alinee")) { hechos.Add("alinee"); Dice(quien, $"{Ajeno()}, autorizado a despegar, pista {Voz.Pista(P.Sale.Id)}."); Di("alinear", $"detrás del tráfico que despega, entre y mantenga en pista {Voz.Pista(P.Sale.Id)}", new[] { $"Detrás del tráfico, entro y mantengo {Voz.Pista(P.Sale.Id)}, {Yo}", $"Autorizado a despegar {Voz.Pista(P.Sale.Id)}, {Yo}", $"Mantengo corto, {Yo}" }, "Entrar y mantener es alinearte y esperar, sin despegar.", () => { CruceOk = true; dicho.Remove("ya"); }); }
            else YaDespega();
        }
        void YaDespega() => Di("despegue", $"{Viento}, autorizado a despegar, pista {Voz.Pista(P.Sale.Id)}", new[] { $"Autorizado a despegar, {Voz.Pista(P.Sale.Id)}, {Yo}", $"Autorizado a despegar, {Voz.Pista(Otra(P.Sale.Id))}, {Yo}", $"Entro y mantengo, {Yo}" }, "Se repite la autorización con la pista correcta.", () => { DespegueOk = CruceOk = true; });
        void Llegada() => Di("puerta", $"ruede a la puerta {P.PuertaLlega} vía alfa. Bienvenido a {P.A.Ciudad}", new[] { $"A la puerta {P.PuertaLlega} vía alfa, {Yo}", $"A la puerta C5 vía alfa, {Yo}", $"Recibido, {Yo}" }, "Se repite la puerta y por dónde vas a rodar.", () => { RodajeOk = true; });
        void Falta(string id, string txt, string nota) { if (!dicho.Add("falta-" + id)) return; Faltas.Add(nota); Mal++; Dice(quien, $"{Yo}, {txt}"); }

        static readonly string[] Otros = { "Costeño dos uno cuatro", "Quetzal nueve cero cinco", "Mezcal tres seis uno", "Faisán siete dos cero", "Obsidiana uno ocho siete" };
        string Ajeno() => Otros[azar.Next(Otros.Length)];
        /// <summary>Los demás aviones en la misma frecuencia.</summary>
        void Charla()
        {
            string a = Ajeno(); switch (Fase)
            {
                case Fase.Rodaje: case Fase.Encendido: case Fase.Remolque: { var (d, r) = new[] { ("ruede vía bravo, siga al Embraer a su derecha", "Vía bravo, sigo al Embraer"), ("mantenga posición, cruza tráfico de izquierda a derecha", "Mantengo posición"), ("remolque aprobado, cola al sur", "Remolque aprobado, cola al sur"), ("llame a Torre en " + Voz.Frecuencia(P.De.Torre), Voz.Frecuencia(P.De.Torre)) }[azar.Next(4)]; Dice(quien, $"{a}, {d}."); Dice(a.ToUpper(), $"{r}, {a}."); break; }
                case Fase.Espera: Dice(quien, $"{a}, {Viento}, autorizado a aterrizar, pista {Voz.Pista(Otra(P.Sale.Id))}."); Dice(a.ToUpper(), $"Autorizado a aterrizar, {a}."); break;
                case Fase.Subida: case Fase.Crucero: case Fase.Descenso: int n = new[] { 330, 280, 310, 240, 350 }[Array.IndexOf(Otros, a)]; Dice(quien, $"{a}, {(n > 300 ? "ascienda" : "descienda")} y mantenga nivel {Voz.Cifras(n.ToString())}."); Dice(a.ToUpper(), $"Nivel {Voz.Cifras(n.ToString())}, {a}."); break;
                case Fase.Aproximacion: { var (d, r) = new[] { ("reduzca a uno ocho cero nudos, es el número dos", "Uno ocho cero nudos"), ("descienda y mantenga cuatro mil pies", "Cuatro mil pies"), ("vire a la izquierda, rumbo uno cinco cero", "Izquierda, uno cinco cero"), ("autorizado aproximación I L S, pista " + Voz.Pista(P.Llega.Id), "Autorizado I L S " + Voz.Pista(P.Llega.Id)) }[azar.Next(4)]; Dice(quien, $"{a}, {d}."); Dice(a.ToUpper(), $"{r}, {a}."); break; }
            }
        }

        public void Paso(double dt, Situacion s)
        {
            t += dt; var o = av.O; double pies = o.Alt / M.FT, falta;
            if (Esperando != null && (tEsp -= dt) < 0) Esperando.Contesta(-1);
            if (Esperando == null && Cola.Count == 0 && (tCharla -= dt) < 0) { tCharla = Fase == Fase.Crucero ? 110 + azar.NextDouble() * 240 : Fase == Fase.Subida || Fase == Fase.Descenso ? 45 + azar.NextDouble() * 70 : 25 + azar.NextDouble() * 40; Charla(); }
            bool libre = Esperando == null && Cola.Count == 0;
            switch (Fase)
            {
                case Fase.EnPuerta: if (!s.EnPuerta) { if (!RemolqueOk) Falta("remolque", "¿quién le autorizó el remolque? Mantenga posición.", "Saliste de la puerta sin permiso"); Fase = Fase.Remolque; } break;
                case Fase.Remolque: if (s.Motores) Fase = Fase.Encendido; if (o.Gs > 4 && !RodajeOk && s.Motores) Falta("rodaje", "detenga su rodaje, no tiene autorización.", "Rodaste sin permiso"); break;
                case Fase.Encendido: if (o.Gs > 4 && !RodajeOk) Falta("rodaje", "detenga su rodaje, no tiene autorización.", "Rodaste sin permiso"); break;
                case Fase.Rodaje:
                    if (o.Gs > 16 && s.AlPuntoEspera > 60) Falta("rapido", "reduzca su velocidad de rodaje.", "Rodaste a más de 30 nudos");
                    if (s.AlPuntoEspera < 250 && libre) Di("torre", $"llame a Torre en {Voz.Frecuencia(P.De.Torre)}", new[] { $"{Voz.Frecuencia(P.De.Torre)}, {Yo}", $"{Voz.Frecuencia("118.70")}, {Yo}", $"Recibido, {Yo}" }, "La frecuencia se repite.", () => Cambia(P.De.Torre, "TORRE MÉXICO"));
                    if (s.AlPuntoEspera < 25 && o.Gs < 1.5 && Frecuencia == P.De.Torre) Fase = Fase.Espera; if (s.DentroDePista > 5) goto case Fase.Espera; break;
                case Fase.Espera:
                    if (s.DentroDePista > 5) { if (!CruceOk && !DespegueOk) Falta("incursion", "¡deténgase! Entró a la pista sin autorización.", "Entraste a la pista sin permiso"); Fase = Fase.EnPista; } break;
                case Fase.EnPista: if (!DespegueOk && libre && !dicho.Contains("despegue") && o.Gs < 2) YaDespega(); if (o.Gs > 25) { if (!DespegueOk) Falta("despegue", "¡cancele el despegue!", "Despegaste sin permiso"); Fase = Fase.Carrera; } break;
                case Fase.Carrera: if (!o.Tierra && o.Agl > 250) { Fase = Fase.Subida; autorizada = 13000; } break;
                case Fase.Subida:
                    if (o.Agl > 350 && libre) Di("salidas", $"llame a Salidas en {Voz.Frecuencia(P.De.Salidas)}. Buen viaje", new[] { $"{Voz.Frecuencia(P.De.Salidas)}, buena tarde, {Yo}", $"{Voz.Frecuencia("129.10")}, {Yo}", $"Recibido, {Yo}" }, "La frecuencia se repite.", () => { Cambia(P.De.Salidas, "SALIDAS MÉXICO"); Dice("TÚ", $"Salidas, {Yo}, pasando {Voz.Pies(Math.Round(pies / 1000) * 1000)} para uno tres mil."); Di("contacto", $"contacto radar. Ascienda y mantenga nivel {Voz.Cifras((P.Crucero / 100).ToString("000"))}, directo {P.Ruta[2].Nom.ToLower()}", new[] { $"Nivel {Voz.Cifras((P.Crucero / 100).ToString("000"))}, directo {P.Ruta[2].Nom.ToLower()}, {Yo}", $"Nivel {Voz.Cifras((P.Crucero / 100 - 20).ToString("000"))}, directo {P.Ruta[2].Nom.ToLower()}, {Yo}", $"Subiendo, {Yo}" }, "El nivel y el punto se repiten.", () => autorizada = P.Crucero); });
                    if (pies > 19000 && libre && Frecuencia == P.De.Salidas && dicho.Contains("contacto")) Di("centro", $"llame a Centro México en {Voz.Frecuencia("125.60")}", new[] { $"{Voz.Frecuencia("125.60")}, {Yo}", $"{Voz.Frecuencia("126.50")}, {Yo}", $"Recibido, {Yo}" }, "La frecuencia se repite.", () => { Cambia("125.60", "CENTRO MÉXICO"); Dice("TÚ", $"Centro, {Yo}, pasando {Voz.Pies(Math.Round(pies / 1000) * 1000)}."); Di("radar", "contacto radar, buenas tardes", null, null, null); });
                    if (pies > autorizada + 400) Falta("altitud", "verifique su altitud, está arriba de lo autorizado.", "Te pasaste de la altitud autorizada"); if (pies > P.Crucero - 300) Fase = Fase.Crucero; break;
                case Fase.Crucero:
                    falta = Lejos(); if (falta < 330 && libre) Di("merida", $"llame a Centro Mérida en {Voz.Frecuencia("128.20")}", new[] { $"{Voz.Frecuencia("128.20")}, {Yo}", $"{Voz.Frecuencia("125.60")}, {Yo}", $"Recibido, {Yo}" }, "La frecuencia se repite.", () => { Cambia("128.20", "CENTRO MÉRIDA"); Dice("TÚ", $"Mérida, {Yo}, {Voz.Pies(P.Crucero)}."); });
                    if (falta < 160 && libre && Frecuencia == "128.20") Di("descenso", $"descienda y mantenga uno cero mil pies. Ajuste altimétrico de {P.A.Nombre}, {Voz.Cifras(qnhA)}", new[] { $"Descendiendo a uno cero mil pies, {Voz.Cifras(qnhA)}, {Yo}", $"Descendiendo a uno dos mil pies, {Voz.Cifras(qnhA)}, {Yo}", $"Mantengo nivel {Voz.Cifras((P.Crucero / 100).ToString("000"))}, {Yo}" }, "Se repite la altitud y el ajuste altimétrico.", () => { autorizada = 10000; Fase = Fase.Descenso; }); break;
                case Fase.Descenso:
                    falta = Lejos(); if (falta < 60 && libre) Di("llegadas", $"llame a Aproximación {P.A.Nombre} en {Voz.Frecuencia(P.A.Llegadas)}", new[] { $"{Voz.Frecuencia(P.A.Llegadas)}, {Yo}", $"{Voz.Frecuencia("121.40")}, {Yo}", $"Recibido, {Yo}" }, "La frecuencia se repite.", () => { Cambia(P.A.Llegadas, "APROXIMACIÓN CANCÚN"); Dice("TÚ", $"Aproximación, buenas tardes, {Yo}, descendiendo a uno cero mil pies."); Di("vector", $"contacto radar. Descienda y mantenga dos mil quinientos pies, espere aproximación I L S a la pista {Voz.Pista(P.Llega.Id)}", new[] { $"Dos mil quinientos pies, espero I L S {Voz.Pista(P.Llega.Id)}, {Yo}", $"Dos mil quinientos pies, espero I L S {Voz.Pista(Otra(P.Llega.Id))}, {Yo}", $"Autorizado a la aproximación, {Yo}" }, "Esperar la aproximación no es estar autorizado a hacerla.", () => { autorizada = 2500; Fase = Fase.Aproximacion; }); }); break;
                case Fase.Aproximacion:
                    falta = Lejos(); if (falta < 20 && libre) Di("ils", $"autorizado aproximación I L S, pista {Voz.Pista(P.Llega.Id)}. Establecido llame a Torre en {Voz.Frecuencia(P.A.Torre)}", new[] { $"Autorizado I L S {Voz.Pista(P.Llega.Id)}, establecido llamo a Torre en {Voz.Frecuencia(P.A.Torre)}, {Yo}", $"Autorizado a aterrizar {Voz.Pista(P.Llega.Id)}, {Yo}", $"Autorizado visual {Voz.Pista(P.Llega.Id)}, {Yo}" }, "Te autorizaron la aproximación, todavía no el aterrizaje.", null);
                    { var (e, d) = P.Llega.En(av.Pos[0], av.Pos[1]); if (dicho.Contains("ils") && libre && e < 0 && Math.Abs(d) < 300 && e > -17000) { Cambia(P.A.Torre, "TORRE CANCÚN"); Dice("TÚ", $"Torre, {Yo}, establecido I L S pista {Voz.Pista(P.Llega.Id)}."); Di("aterrizaje", $"viento uno uno cero grados, uno dos nudos, autorizado a aterrizar, pista {Voz.Pista(P.Llega.Id)}", new[] { $"Autorizado a aterrizar, {Voz.Pista(P.Llega.Id)}, {Yo}", $"Autorizado a aterrizar, {Voz.Pista(Otra(P.Llega.Id))}, {Yo}", $"Continúo la aproximación, {Yo}" }, "Se repite la autorización con la pista.", () => AterrizajeOk = true); Fase = Fase.Final; } } break;
                case Fase.Final: if (o.Tierra) { if (!AterrizajeOk) Falta("aterrizaje", "aterrizó sin autorización. Llame a la torre por teléfono.", "Aterrizaste sin permiso"); Fase = Fase.Aterrizado; RodajeOk = false; } break;
                case Fase.Aterrizado: if (s.LibreDePista && o.Gs < 13 && libre) Di("terrestre", $"libere por la siguiente a la derecha y llame a Terrestre en {Voz.Frecuencia(P.A.Terrestre)}", new[] { $"{Voz.Frecuencia(P.A.Terrestre)}, {Yo}", $"{Voz.Frecuencia("122.80")}, {Yo}", $"Recibido, {Yo}" }, "La frecuencia se repite.", () => { Cambia(P.A.Terrestre, "TERRESTRE CANCÚN"); Fase = Fase.RodajeLlegada; Dice("TÚ", $"Terrestre, {Yo}, pista libre, a la puerta."); Llegada(); }); break;
                case Fase.RodajeLlegada: if (s.EnPuerta && o.Gs < .3 && RodajeOk) { Fase = Fase.EnPuertaLlegada; hechos.Add("fin"); } break;
            }
        }
        double Lejos() => M.Hip(P.Llega.N0 - av.Pos[0], P.Llega.E0 - av.Pos[1]) / M.MN;
        /// <summary>El juego toma la siguiente línea cuando la anterior ya se oyó.</summary>
        public Mensaje Siguiente() { if (Esperando != null || Cola.Count == 0) return null; var m = Cola.Dequeue(); if (m.Opciones != null) { Esperando = m; tEsp = m.Espera; } return m; }
        public int Calificacion => Bien + Mal == 0 ? 100 : (int)Math.Round(100.0 * Bien / (Bien + Mal));
    }
}
