using System;
using System.Collections.Generic;

namespace Landorisco
{
    /// <summary>Lleva de latitud y longitud a metros. Un solo plano para todo el vuelo; entre México y Cancún se desvía medio por ciento.</summary>
    public class Mapa
    {
        public readonly double Lat0, Lon0; readonly double kn, ke;
        public Mapa(double lat0, double lon0, double latMedia) { Lat0 = lat0; Lon0 = lon0; double s = Math.Sin(latMedia * M.D2R), w = 1 - .00669438 * s * s; kn = 6378137 * (1 - .00669438) / Math.Pow(w, 1.5) * M.D2R; ke = 6378137 / Math.Sqrt(w) * Math.Cos(latMedia * M.D2R) * M.D2R; }
        public (double n, double e) A(double lat, double lon) => ((lat - Lat0) * kn, (lon - Lon0) * ke);
        public (double lat, double lon) De(double n, double e) => (Lat0 + n / kn, Lon0 + e / ke);
    }

    public class Pista
    {
        public string Id; public double N0, E0, Un, Ue, Largo, Elev, Rumbo;
        public Pista(string id, Mapa m, double lat0, double lon0, double lat1, double lon1, double elevPies)
        { Id = id; (N0, E0) = m.A(lat0, lon0); var (n, e) = m.A(lat1, lon1); Largo = M.Hip(n - N0, e - E0); Un = (n - N0) / Largo; Ue = (e - E0) / Largo; Elev = elevPies * M.FT; Rumbo = M.Vuelta(Math.Atan2(Ue, Un)); }
        /// <summary>Avance desde el umbral y desvío a la derecha del eje, en metros.</summary>
        public (double s, double t) En(double n, double e) { double a = n - N0, b = e - E0; return (a * Un + b * Ue, b * Un - a * Ue); }
        Pista() { } /// <summary>El punto que queda a s metros del umbral y t a la derecha.</summary>
        public (double n, double e) De(double s, double t) => (N0 + Un * s - Ue * t, E0 + Ue * s + Un * t);
        /// <summary>La misma pista por el otro lado.</summary>
        public Pista AlReves(string id) => new Pista { Id = id, N0 = N0 + Un * Largo, E0 = E0 + Ue * Largo, Un = -Un, Ue = -Ue, Largo = Largo, Elev = Elev, Rumbo = M.Vuelta(Rumbo + Math.PI) };
        /// <summary>Altura de la senda de tres grados, para tocar a 300 metros del umbral.</summary>
        public double Senda(double s) => Elev + Avion737.Alto + Math.Max(0, 300 - s) * Math.Tan(3 * M.D2R);
    }

    public class Punto { public string Nom; public double N, E; /// <summary>Altitud en pies; null, la que lleves.</summary>
        public double? Pies; public double? Nudos; }

    public class Aeropuerto { public string Icao, Nombre, Ciudad, Elev; public string Autorizacion, Terrestre, Torre, Salidas, Llegadas; }

    public class Plan
    {
        public string Vuelo, Hablado; public Aeropuerto De, A; public Pista Sale, Llega; public List<Punto> Ruta = new List<Punto>(); public double Crucero; public string Puerta, PuertaLlega, Transpondedor; public Mapa Mapa;
        /// <summary>Declinación en grados; positiva al este.</summary>
        public double DecSale, DecLlega;

        /// <summary>
        /// México a Cancún. Coordenadas de pista y frecuencias del AICM, reales (SkyVector); la de torre de Cancún también. Las demás de Cancún y
        /// Centro van aproximadas. La ruta es en líneas generales: no copia ninguna carta ni sirve para volar de verdad.
        /// </summary>
        public static Plan MexicoCancun(string numero = "101")
        {
            var m = new Mapa(19.4361, -99.0719, 20.23); var p = new Plan
            {
                Vuelo = "LDR " + numero, Hablado = "Landorisco " + Voz.Cifras(numero), Mapa = m, Crucero = 35000, Puerta = "24", PuertaLlega = "C8", Transpondedor = "4261", DecSale = 4.5, DecLlega = -2.5,
                De = new Aeropuerto { Icao = "MMMX", Nombre = "México", Ciudad = "Ciudad de México", Autorizacion = "122.10", Terrestre = "121.00", Torre = "118.55", Salidas = "120.50", Llegadas = "119.10" },
                A = new Aeropuerto { Icao = "MMUN", Nombre = "Cancún", Ciudad = "Cancún", Autorizacion = "121.90", Terrestre = "121.90", Torre = "118.60", Salidas = "120.40", Llegadas = "120.40" },
                Sale = new Pista("05R", m, 19.427014, -99.085847, 19.444936, -99.053875, 7297), Llega = new Pista("12R", m, 21.0453, -86.890999, 21.0278, -86.8629, 19),
            };
            void Pon(string nom, double la, double lo, double? pies = null, double? kt = null) { var (n, e) = m.A(la, lo); p.Ruta.Add(new Punto { Nom = nom, N = n, E = e, Pies = pies, Nudos = kt }); }
            void Eje(string nom, Pista q, double s, double t, double? pies, double? kt) => p.Ruta.Add(new Punto { Nom = nom, N = q.N0 + q.Un * s - q.Ue * t, E = q.E0 + q.Ue * s + q.Un * t, Pies = pies, Nudos = kt });
            Eje("SAL05", p.Sale, 16000, 0, 13000, 220); Pon("APAN", 19.70, -98.45, 19000, 280); Pon("VERACRUZ", 19.35, -96.10); Pon("CÁRMEN", 19.90, -91.80); Pon("MÉRIDA", 20.75, -89.70);
            Eje("BAJA", p.Llega, -95000, 9000, 18000, 280); Eje("VUELTA", p.Llega, -42000, 5000, 7000, 230); Eje("INTER", p.Llega, -24000, 0, 3000, 190); Eje("FINAL", p.Llega, -15000, 0, 2500, 165);
            return p;
        }

        public double Falta(double n, double e, int i) { double d = 0; for (; i < Ruta.Count; i++) { d += M.Hip(Ruta[i].N - n, Ruta[i].E - e); n = Ruta[i].N; e = Ruta[i].E; } return d + M.Hip(Llega.N0 - n, Llega.E0 - e); }
    }

    public static class Velocidades
    {
        /// <summary>Salen del modelo de vuelo con flaps 5 y a 62 toneladas; con otro peso cambian con su raíz. No son las del manual.</summary>
        static double Con(double kt, double masa) => Math.Round(kt * Math.Sqrt(masa / 62000));
        public static double VR(double m) => Con(142, m); public static double V1(double m) => VR(m) - 4; public static double V2(double m) => VR(m) + 6; public static double Vref(double m) => Con(140, m);
        public static double Limpio(double m) => Con(212, m);
    }

    /// <summary>Cómo se dicen los números por radio.</summary>
    public static class Voz
    {
        static readonly string[] N = { "cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve" };
        public static string Cifras(string s) { var L = new List<string>(); foreach (char c in s) if (char.IsDigit(c)) L.Add(N[c - '0']); else if (c == '.') L.Add("punto"); return string.Join(" ", L); }
        public static string Pista(string id) => Cifras(id) + (id.EndsWith("L") ? " izquierda" : id.EndsWith("R") ? " derecha" : id.EndsWith("C") ? " centro" : "");
        public static string Frecuencia(string f) => Cifras(f.TrimEnd('0').TrimEnd('.'));
        public static string Pies(double p) { int m = (int)Math.Round(p / 100); return m >= 180 ? "nivel " + Cifras(m.ToString("000")) : (m / 10 == 1 ? "" : m / 10 < 10 && m / 10 > 0 ? N[m / 10] + " " : m / 10 == 0 ? "" : Cifras((m / 10).ToString()) + " ") + (m / 10 > 0 ? "mil" : "") + (m % 10 > 0 ? " " + Cien(m % 10) : "") + " pies"; }
        static string Cien(int c) => new[] { "", "cien", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos" }[c];
        public static string Rumbo(double rad) { int g = (int)Math.Round(M.Vuelta(rad) / M.D2R); return Cifras((g == 0 ? 360 : g).ToString("000")); }
    }
}
