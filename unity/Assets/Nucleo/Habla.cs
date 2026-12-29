namespace Landorisco
{
    /// <summary>Qué grabación le toca a cada frase. Las graba Arte/voces.py; si falta una, se queda solo escrita.</summary>
    public static class Habla
    {
        public static string Rol(string de)
        {
            switch (de)
            {
                case "INSTRUCTOR": return "in"; case "TÚ": return "tu"; case "COPILOTO": return "co"; case "AUTORIZACIONES MÉXICO": return "au"; case "TERRESTRE MÉXICO": return "te"; case "TORRE MÉXICO": return "to"; case "SALIDAS MÉXICO": return "sa"; case "CENTRO MÉXICO": return "ce"; case "CENTRO MÉRIDA": return "me"; case "APROXIMACIÓN CANCÚN": return "ap"; case "TORRE CANCÚN": return "tc"; case "TERRESTRE CANCÚN": return "tr"; default: return "ot";
            }
        }
        public static string Clave(string de, string texto) { uint h = 2166136261; foreach (char c in texto) { h = (h ^ (byte)c) * 16777619; h = (h ^ (byte)(c >> 8)) * 16777619; } return Rol(de) + "_" + h.ToString("x8"); }
    }
}
