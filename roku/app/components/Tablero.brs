' Tablero de aeropuerto con fichas que giran. 52 columnas de 33 px: JetBrains Mono a 55 mide justo 33.
sub init()
    m.g = m.top.findNode("filas")
    g = m.g
    m.ti = eti(g, 102, 46, 1100, letra("Inter-600", 56))
    m.su = eti(g, 102, 118, 1200, letra("Inter-400", 30))
    m.ho = eti(g, 1418, 42, 400, letra("JBM-Bold", 72)) : m.ho.horizAlign = "right"
    m.cp = g.createChild("Poster") : m.cp.uri = "pkg:/images/pastilla.9.png" : m.cp.width = 96 : m.cp.height = 40 : m.cp.translation = [1722, 128]
    m.ct = eti(g, 1722, 128, 96, letra("JBM-Medium", 26)) : m.ct.horizAlign = "center" : m.ct.height = 40 : m.ct.vertAlign = "center"
    m.cl = eti(g, 1100, 130, 606, letra("Inter-400", 28)) : m.cl.horizAlign = "right"
    fh = letra("Inter-600", 32) : fc = letra("Inter-400", 26) : ff = letra("JBM-Bold", 55)
    m.cab = [] : m.fil = []
    for s = 0 to 1
        y0 = 190 + s * 400
        c = { t: eti(g, 102, y0, 700, fh), c: [] }
        for each k in [[0, "Hora"], [6, "Vuelo"], [15, "Ciudad"], [32, "Avión"], [37, "Radar"]]
            if k[0] > 0
                l = eti(g, 102 + k[0] * 33, y0 + 6, 300, fc) : l.text = k[1] : c.c.push(l)
            end if
        end for
        m.cab.push(c)
        for i = 0 to 4
            y = y0 + 48 + i * 68
            p = g.createChild("Poster") : p.uri = "pkg:/images/fichas.png" : p.width = 1716 : p.height = 64 : p.translation = [102, y]
            l = eti(g, 102, y, 1760, ff) : l.height = 64 : l.vertAlign = "center"
            e = eti(g, 102 + 37 * 33, y, 520, ff) : e.height = 64 : e.vertAlign = "center"
            j = g.createChild("Rectangle") : j.width = 1716 : j.height = 2 : j.translation = [102, y + 31]
            m.fil.push({ p: p, l: l, e: e, j: j, a: esp(37), m: esp(37), ae: esp(15), me: esp(15), n: 0 })
        end for
    end for
    m.pie = eti(g, 102, 1000, 1716, letra("Inter-400", 26))
    m.pie.text = "Lo que alcanza a ver el radar en este momento. No es el horario oficial: la hora de llegada es un cálculo."
    m.gi = m.top.findNode("gira") : m.gi.observeField("fire", "alGira")
    m.abc = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.-"
    m.fr = 0
end sub

function esp(n as integer) as string
    return String(n, " ")
end function

function ancho(s as string, n as integer) as string
    s = plano(s)
    if Len(s) >= n then return Left(s, n)
    return s + String(n - Len(s), " ")
end function

sub alTema()
    t = m.top.tema : m.t = t
    m.top.findNode("fondo").color = t.fondo
    m.top.findNode("mapa").uri = "pkg:/images/mapa_fondo_" + t.k + ".jpg"
    m.ti.color = t.tinta : m.ho.color = t.tinta : m.su.color = t.tinta2 : m.cl.color = t.tinta2 : m.ct.color = t.sobre : m.pie.color = t.tinta2
    for each c in m.cab
        c.t.color = t.tinta
        for each l in c.c : l.color = t.tinta3 : end for
    end for
    for each f in m.fil
        f.p.blendColor = t.ficha : f.l.color = t.fichaT : f.j.color = "0x00000070" : f.e.color = t.fichaT
    end for
end sub

sub alDatos()
    d = m.top.datos : t = m.t
    if d = invalid or t = invalid then return
    nom = { MMMX: ["Ciudad de México, AICM", "Aeropuerto Internacional Benito Juárez · MEX"], MMSM: ["Santa Lucía, AIFA", "Aeropuerto Internacional Felipe Ángeles · NLU"], MMTO: ["Toluca", "Aeropuerto Internacional de Toluca · TLC"] }
    m.ti.text = nom[d.ap][0] : m.su.text = nom[d.ap][1] : m.ho.text = d.hora
    w = d.clima
    m.cp.visible = w <> invalid : m.ct.visible = w <> invalid
    if w <> invalid
        m.ct.text = w.cat : m.cp.blendColor = t[LCase(w.cat)]
        s = w.cielo
        if esNum(w.temp) then s = Int(w.temp + 0.5).toStr() + " °C · " + s
        if esNum(w.vto)
            if w.vto < 1
                s = s + " · sin viento"
            else
                s = s + " · viento " + Int(w.vto).toStr() + " kt"
            end if
        end if
        m.cl.text = s
    else
        m.cl.text = "Sin reporte del clima"
    end if
    m.cab[0].t.text = "Llegan" : m.cab[1].t.text = "Salen"
    for s = 0 to 1
        li = d.lle
        if s = 1 then li = d.sal
        for i = 0 to 4
            f = m.fil[s * 5 + i]
            if i < li.count()
                x = li[i]
                c = x.l
                if c = "" then c = "sin dato"
                f.m = ancho(txt(x.h), 6) + ancho(x.v, 9) + ancho(c, 17) + ancho(x.t, 5)
                f.me = ancho(x.e, 15)
                co = t.fichaT
                n = tema("noche")
                if x.k = "baja" then co = n.baja
                if x.k = "sube" then co = n.sube
                f.e.color = co
            else
                f.m = esp(37) : f.me = esp(15)
                if i = 0 then f.m = ancho("      ninguno a la vista", 37)
            end if
        end for
    end for
    m.gi.control = "start"
end sub

' Cada ficha pasa letras hasta caer en la suya; las de la izquierda caen primero.
sub alGira()
    m.fr = m.fr + 1 : mueve = false : hechas = 0
    for each f in m.fil
        if (f.a <> f.m or f.ae <> f.me) and hechas < 4
            hechas = hechas + 1
            f.n = f.n + 1
            f.a = avanza(f.a, f.m, f.n) : f.ae = avanza(f.ae, f.me, f.n - 3)
            f.l.text = f.a : f.e.text = f.ae
            mueve = true
            if f.a = f.m and f.ae = f.me then f.n = 0
        end if
    end for
    if not mueve then m.gi.control = "stop"
end sub

function avanza(a as string, q as string, n as integer) as string
    if a = q then return q
    o = "" : lim = n * 3 - 8
    for i = 1 to Len(q)
        if i <= lim
            o = o + Mid(q, i, 1)
        else if Mid(a, i, 1) = Mid(q, i, 1)
            o = o + Mid(q, i, 1)
        else
            o = o + Mid(m.abc, ((m.fr * 7 + i * 11) mod 40) + 1, 1)
        end if
    end for
    return o
end function
