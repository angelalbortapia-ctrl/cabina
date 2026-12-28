using System; using System.IO; using Landorisco;
/// <summary>PANT=carpeta dotnet run -- ref.txt : pinta las pantallas en tres momentos del vuelo, con /tmp/letras.raw, para verlas.</summary>
static class Pinta
{
    static byte[] hoja;
    public static void Guarda(Lienzo l, string f)
    {
        hoja = hoja ?? File.ReadAllBytes("/tmp/letras.raw"); const int K = 3; int W = l.W * K, H = l.H * K; var q = new float[W * H * 3];
        for (int t = 0; t < l.T.Count; t += 3)
        {
            var a = l.P[l.T[t]]; var b = l.P[l.T[t + 1]]; var c = l.P[l.T[t + 2]]; double ar = (b.X - a.X) * (double)(c.Y - a.Y) - (c.X - a.X) * (double)(b.Y - a.Y); if (Math.Abs(ar) < 1e-9) continue;
            int x0 = Math.Max(0, (int)(Math.Min(a.X, Math.Min(b.X, c.X)) * K)), x1 = Math.Min(W - 1, (int)(Math.Max(a.X, Math.Max(b.X, c.X)) * K) + 1), y0 = Math.Max(0, (int)(Math.Min(a.Y, Math.Min(b.Y, c.Y)) * K)), y1 = Math.Min(H - 1, (int)(Math.Max(a.Y, Math.Max(b.Y, c.Y)) * K) + 1);
            for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++)
                { double px = (x + .5) / K, py = (y + .5) / K, u = ((b.X - px) * (c.Y - py) - (c.X - px) * (b.Y - py)) / ar, v = ((c.X - px) * (a.Y - py) - (a.X - px) * (c.Y - py)) / ar, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue; int tx = (int)((a.U * u + b.U * v + c.U * w) * Letras.Ancho), ty = (int)((a.V * u + b.V * v + c.V * w) * Letras.Alto); float al = hoja[Math.Min(Letras.Alto - 1, Math.Max(0, ty)) * Letras.Ancho + Math.Min(Letras.Ancho - 1, Math.Max(0, tx))] / 255f * (a.C >> 24) / 255f; int k = (y * W + x) * 3; q[k] += (((a.C >> 16) & 255) - q[k]) * al; q[k + 1] += (((a.C >> 8) & 255) - q[k + 1]) * al; q[k + 2] += ((a.C & 255) - q[k + 2]) * al; }
        }
        var o = new byte[l.W * l.H * 3]; for (int y = 0; y < l.H; y++) for (int x = 0; x < l.W; x++) for (int c = 0; c < 3; c++) { float s = 0; for (int j = 0; j < K; j++) for (int i = 0; i < K; i++) s += q[((y * K + j) * W + x * K + i) * 3 + c]; o[(y * l.W + x) * 3 + c] = (byte)Math.Min(255, s / K / K); }
        using var fs = File.Create(f); var e = System.Text.Encoding.ASCII.GetBytes($"P6 {l.W} {l.H} 255\n"); fs.Write(e, 0, e.Length); fs.Write(o, 0, o.Length); Console.WriteLine($"{Path.GetFileName(f)}: {l.T.Count / 3} triángulos");
    }
    public static void Todo(string dir)
    {
        var plan = Plan.MexicoCancun(); var p = plan.Sale; var av = new Avion737(new Entorno { Suelo = (n, e) => e < 60000 ? plan.Sale.Elev : plan.Llega.Elev, Aire = h => Atmosfera.En(h, 0, 25) }); var es = new Estable(av); var au = new Automatico(av, es) { Plan = plan, Lateral = ModoLateral.Ruta }; var pa = new Pantallas(av, plan, au) { Hora = new DateTime(2026, 12, 28, 20, 54, 10) }; var g = new Lienzo(1024, 928); var c = new Lienzo(512, 512);
        void Saca(string n) { pa.Vuelo(g); Guarda(g, $"{dir}/{n}-vuelo.ppm"); pa.Mapa(g); Guarda(g, $"{dir}/{n}-mapa.ppm"); pa.Respaldo(c); Guarda(c, $"{dir}/{n}-respaldo.ppm"); }
        av.Pon(p.N0, p.E0, null, p.Rumbo); av.Paso(1 / 120.0); Saca("tierra"); Despega(av, es, au, pa, 95); Saca("sube"); var ll = plan.Llega; av.Pon(ll.N0 - ll.Un * 9000 - ll.Ue * 60, ll.E0 - ll.Ue * 9000 + ll.Un * 60, ll.Senda(-9000) + 12, ll.Rumbo + .03, 78, .03, .35); av.Ctl.Tren = av.Tren = 1; av.Ctl.Flaps = av.Flap = 1; au.Ils = ll; au.Punto = plan.Ruta.Count; es.Reinicia(); for (int i = 0; i < 600; i++) { es.Mano(1 / 120.0, 0, 0, 0); av.Paso(1 / 120.0); pa.Paso(1 / 120.0); } Saca("final");
    }
    static void Despega(Avion737 av, Estable es, Automatico au, Pantallas pa, double t)
    {
        av.Ctl.Park = false; av.Ctl.Flaps = .45; av.Flap = .45; av.Ctl.Gas = 1; double dt = 1 / 120.0; for (int i = 0; i < t * 120; i++) { if (au.Puesto) { var (pi, nu, fl, tr) = au.Perfil(); au.Altitud = pi; au.Nudos = nu; au.Vertical = ModoVertical.Senda; av.Ctl.Flaps = fl; au.Paso(dt); } else { es.Mano(dt, 0, av.O.Ias / M.KT > 142 ? .3 : 0, 0); if (av.O.Agl > 20) av.Ctl.Tren = 0; if (av.O.Agl > 250) { au.Nudos = 170; au.Altitud = 13000; au.Prende(); } } av.Paso(dt); pa.Paso(dt); }
    }
}
