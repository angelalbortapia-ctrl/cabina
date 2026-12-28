using System;

namespace Landorisco
{
    /// <summary>Unidades y cuentas cortas que usa todo el núcleo. Todo va en metros, segundos, kilos y radianes.</summary>
    public static class M
    {
        public const double KT = 0.514444, FT = 0.3048, MN = 1852, D2R = Math.PI / 180, G = 9.80665;

        public static double Cl(double x, double a, double b) => x < a ? a : x > b ? b : x;

        public static double Suave(double a, double b, double x)
        {
            double t = Cl((x - a) / (b - a), 0, 1);
            return t * t * (3 - 2 * t);
        }

        /// <summary>Diferencia entre dos rumbos, de -π a π.</summary>
        public static double Dif(double a, double b = 0) => Math.Atan2(Math.Sin(a - b), Math.Cos(a - b));

        public static double Vuelta(double a) => (a % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);

        public static double Hip(double a, double b) => Math.Sqrt(a * a + b * b);
    }

    public struct V3
    {
        public double X, Y, Z;
        public V3(double x, double y, double z) { X = x; Y = y; Z = z; }
    }

    public struct Atmosfera
    {
        /// <summary>Presión en pascales, temperatura en kelvin y densidad en kg/m³.</summary>
        public double P, T, Rho;

        public static Atmosfera En(double alt, double elev = 0, double tC = 15, double qnh = 1013.25)
        {
            double p = qnh * 100 * Math.Pow(Math.Max(0.2, 1 - 0.0065 * alt / 288.15), 5.25588);
            double t = tC + 273.15 + 0.0065 * (elev - alt);
            return new Atmosfera { P = p, T = t, Rho = p / (287.053 * t) };
        }
    }
}
