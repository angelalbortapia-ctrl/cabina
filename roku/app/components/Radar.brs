' El radar: mapa, aviones, estelas, anillos y las tarjetas de encima. Vive dentro de Escena.

function niveles() as object
    ' Los mapas se pintan con arma/pinta.py; k son pixeles por radián.
    return [
        { id: "z1", la: 19.52, lo: -99.13, k: 100192.55, disco: 1.0, km: [10, 20, 30], nom: "Ciudad" }
        { id: "z2", la: 19.45, lo: -99.05, k: 50967.392, disco: 1.0169, km: [20, 40, 60], nom: "Valle de México" }
        { id: "z3", la: 19.45, lo: -99.05, k: 15826.716, disco: 0.9474, km: [60, 120, 180], nom: "Centro del país" }
    ]
end function

function merc(la as float) as float
    return Log(Tan(0.785398163 + rad(la) / 2))
end function

function aPantalla(la as float, lo as float) as object
    n = m.niv[m.nivel]
    return [960 + rad(lo - n.lo) * n.k, 540 - (merc(la) - n.m0) * n.k]
end function

function aTierra(x as float, y as float) as object
    n = m.niv[m.nivel]
    q = n.m0 - (y - 540) / n.k
    return { la: (2 * Atn(Exp(q)) - 1.57079633) / 0.017453292519943, lo: n.lo + (x - 960) / n.k / 0.017453292519943 }
end function

sub radarInicia()
    m.niv = niveles()
    for each n in m.niv : n.m0 = merc(n.la) : end for
    m.nivel = 0
    if guardado("nivel") <> "" then m.nivel = Val(guardado("nivel"), 10)
    m.nA = m.top.findNode("mapaA") : m.nB = m.top.findNode("mapaB")
    m.disco = m.top.findNode("disco") : m.mira = m.top.findNode("mira")
    m.gA = m.top.findNode("aviones") : m.gE = m.top.findNode("estelas")
    m.giro = m.top.findNode("giro")
    m.f = {
        i24: letra("Inter-400", 24), i26: letra("Inter-400", 26), i28: letra("Inter-400", 28), i32: letra("Inter-400", 32)
        s26: letra("Inter-600", 26), s28: letra("Inter-600", 28), s34: letra("Inter-600", 34), s40: letra("Inter-600", 40)
        m24: letra("JBM-Medium", 24), m28: letra("JBM-Medium", 28), m34: letra("JBM-Bold", 34), m76: letra("JBM-Bold", 64)
    }
    ' lugares fijos para los aviones: crear nodos cuesta, moverlos no
    m.lug = []
    for i = 0 to 47
        g = m.gA.createChild("Group") : g.visible = false
        h = g.createChild("Poster") : h.width = 60 : h.height = 60 : h.translation = [-30, -30] : h.scaleRotateCenter = [30, 30]
        a = g.createChild("Poster") : a.width = 60 : a.height = 60 : a.translation = [-30, -30] : a.scaleRotateCenter = [30, 30]
        b = g.createChild("Poster") : b.uri = "pkg:/images/pastilla.9.png"
        l = g.createChild("Label") : l.font = m.f.m24
        d = g.createChild("Label") : d.font = m.f.i24
        e = []
        for j = 0 to 6
            r = m.gE.createChild("Rectangle") : r.height = 4 : r.scaleRotateCenter = [0, 2] : r.visible = false
            e.push(r)
        end for
        m.lug.push({ g: g, h: h, a: a, b: b, l: l, d: d, e: e, hex: "", s: "" })
    end for
    ' --- reloj
    g = m.top.findNode("reloj")
    m.rj = { f: caja(g, 0, 0, 500, 208) }
    m.rj.h = eti(g, 28, 20, 460, m.f.m76)
    m.rj.d = eti(g, 28, 106, 420, m.f.i28)
    m.rj.c = g.createChild("Poster") : m.rj.c.uri = "pkg:/images/pastilla.9.png" : m.rj.c.translation = [28, 152] : m.rj.c.width = 84 : m.rj.c.height = 36
    m.rj.ct = eti(g, 28, 152, 84, m.f.m24) : m.rj.ct.horizAlign = "center" : m.rj.ct.height = 36 : m.rj.ct.vertAlign = "center"
    m.rj.w = eti(g, 126, 154, 362, m.f.i26)
    ' --- los más cercanos
    g = m.top.findNode("cerca")
    m.ce = { f: caja(g, 0, 0, 436, 730), r: [] }
    m.ce.t = eti(g, 26, 20, 390, m.f.s28)
    for i = 0 to 4
        q = g.createChild("Group") : q.translation = [0, 72 + i * 130]
        r = { g: q }
        r.li = q.createChild("Rectangle") : r.li.width = 384 : r.li.height = 1 : r.li.translation = [26, 0]
        r.av = q.createChild("Poster") : r.av.width = 56 : r.av.height = 56 : r.av.translation = [20, 34] : r.av.scaleRotateCenter = [28, 28]
        r.c = eti(q, 88, 12, 220, m.f.m34)
        r.km = eti(q, 270, 16, 142, m.f.m28) : r.km.horizAlign = "right"
        r.n = eti(q, 88, 53, 324, m.f.i24)
        r.ru = eti(q, 88, 86, 170, m.f.m24)
        r.al = eti(q, 230, 86, 182, m.f.i24) : r.al.horizAlign = "right"
        m.ce.r.push(r)
    end for
    m.ce.vacio = eti(g, 26, 84, 384, m.f.i26) : m.ce.vacio.wrap = true
    ' --- el escogido con el control
    g = m.top.findNode("elegido")
    m.el = { g: g, f: caja(g, 0, 0, 900, 116) }
    m.el.k = g.createChild("Rectangle") : m.el.k.width = 8 : m.el.k.height = 76 : m.el.k.translation = [24, 20]
    m.el.c = eti(g, 50, 16, 260, m.f.m34)
    m.el.n = eti(g, 50, 64, 460, m.f.i26)
    m.el.r = eti(g, 470, 16, 400, m.f.m34) : m.el.r.horizAlign = "right"
    m.el.a = eti(g, 470, 64, 400, m.f.i26) : m.el.a.horizAlign = "right"
    ' --- pie
    g = m.top.findNode("pie")
    m.pi = { f: caja(g, 0, 0, 1330, 52) }
    m.pi.p = g.createChild("Poster") : m.pi.p.uri = "pkg:/images/punto.png" : m.pi.p.width = 16 : m.pi.p.height = 16 : m.pi.p.translation = [22, 18]
    m.pi.s = eti(g, 50, 11, 440, m.f.i24)
    m.pi.e0 = eti(g, 500, 11, 20, m.f.i24) : m.pi.e0.text = "0"
    m.pi.e = g.createChild("Poster") : m.pi.e.width = 110 : m.pi.e.height = 12 : m.pi.e.translation = [522, 20]
    m.pi.e1 = eti(g, 642, 11, 120, m.f.i24) : m.pi.e1.text = "41 mil ft"
    m.pi.a = eti(g, 750, 11, 556, m.f.i24) : m.pi.a.horizAlign = "right"
end sub

function eti(g as object, x as float, y as float, w as float, f as object) as object
    l = g.createChild("Label")
    l.translation = [x, y] : l.font = f
    if w > 0 then l.width = w
    return l
end function

' Tarjeta de Cabina: superficie y línea de 1 px, sin sombra.
function caja(g as object, x as float, y as float, w as float, h as float) as object
    a = g.createChild("Poster") : a.uri = "pkg:/images/tarjeta.9.png" : a.translation = [x, y] : a.width = w : a.height = h
    b = g.createChild("Poster") : b.uri = "pkg:/images/marco.9.png" : b.translation = [x, y] : b.width = w : b.height = h
    return { a: a, b: b }
end function

sub pintaCaja(c as object, t as object, alfa = 248 as integer)
    c.a.blendColor = aa(t.sup, alfa)
    c.b.blendColor = t.linea
end sub

sub radarTema()
    t = m.t
    m.top.backgroundColor = t.fondo
    m.top.backgroundUri = ""
    m.nA.uri = "pkg:/images/mapa_" + m.niv[m.nivel].id + "_" + t.k + ".jpg"
    m.nB.opacity = 0
    pintaCaja(m.rj.f, t) : pintaCaja(m.ce.f, t) : pintaCaja(m.el.f, t) : pintaCaja(m.pi.f, t)
    m.rj.h.color = t.tinta : m.rj.d.color = t.tinta2 : m.rj.w.color = t.tinta2 : m.rj.ct.color = t.sobre
    m.ce.t.color = t.tinta : m.ce.vacio.color = t.tinta2
    for each r in m.ce.r
        r.li.color = t.linea : r.c.color = t.tinta : r.km.color = t.tinta : r.n.color = t.tinta2 : r.ru.color = t.tinta : r.al.color = t.tinta2
    end for
    m.el.c.color = t.tinta : m.el.n.color = t.tinta2 : m.el.r.color = t.tinta : m.el.a.color = t.tinta2
    m.pi.e.uri = "pkg:/images/escala_" + t.k + ".png" : m.pi.e0.color = t.tinta2 : m.pi.e1.color = t.tinta2
    m.pi.s.color = t.tinta2 : m.pi.a.color = t.tinta2
    m.top.findNode("anillos").blendColor = t.tinta
    m.top.findNode("barrido").blendColor = t.acc
    m.top.findNode("zonaP").blendColor = t.tinta
    for each k in ["an1", "an2", "an3"]
        l = m.top.findNode(k) : l.color = t.tinta2 : l.font = m.f.i24
    end for
    m.mira.blendColor = t.tinta
    for each l in m.lug
        l.h.blendColor = t.halo : l.l.color = t.tinta : l.d.color = t.tinta2 : l.b.blendColor = aa(t.sup, 236)
    end for
    radarDisco() : radarPinta() : radarClima() : radarReloj()
end sub

sub radarNivel(d as integer)
    n = m.nivel + d
    if n < 0 or n > 2 then return
    m.nivel = n
    guarda("nivel", n.toStr())
    m.nB.uri = "pkg:/images/mapa_" + m.niv[n].id + "_" + m.t.k + ".jpg"
    m.top.findNode("cambiaMapa").control = "start"
    radarDisco() : radarPinta()
    dice(m.niv[n].nom)
end sub

sub radarMapaListo()
    if m.nB.opacity > 0.98
        m.nA.uri = m.nB.uri
    end if
end sub

sub radarDisco()
    n = m.niv[m.nivel]
    m.disco.translation = aPantalla(m.ref.la, m.ref.lo)
    for each k in ["anillos", "barrido"]
        m.top.findNode(k).scale = [n.disco, n.disco]
    end for
    ys = [500 / 3, 1000 / 3, 500]
    for i = 0 to 2
        l = m.top.findNode("an" + (i + 1).toStr())
        l.text = n.km[i].toStr() + " km"
        l.translation = [-60, ys[i] * n.disco - 34]
    end for
    m.top.findNode("zonaP").visible = true
end sub

' Dónde va ahora: última lectura más velocidad y rumbo (máximo 20 s), como predicted() de Cabina.
function ahora(p as object) as object
    s = (m.crono.TotalMilliseconds() - p.t0) / 1000 + p.ed
    if s > 20 then s = 20
    if not esNum(p.gs) or not esNum(p.tr) or not esNum(p.al) or p.al < 0 then return [p.la, p.lo]
    v = p.gs * 0.000514444 * s / 6371 / 0.017453292519943
    return [p.la + v * Cos(rad(p.tr)), p.lo + v * Sin(rad(p.tr)) / Cos(rad(p.la))]
end function

' Cinco veces por segundo: solo mueve lo que ya está pintado.
sub radarMueve()
    for each l in m.lug
        if l.hex <> ""
            p = m.av[l.hex]
            if p <> invalid
                q = ahora(p)
                xy = aPantalla(q[0], q[1])
                l.g.translation = xy
                if l.hex = m.sel then m.mira.translation = [xy[0] - 52, xy[1] - 52]
            end if
        end if
    end for
end sub

function choca(x as float, y as float, w as float, h as float, caj as object) as boolean
    for each c in caj
        if x < c[0] + c[2] and x + w > c[0] and y < c[1] + c[3] and y + h > c[1] then return true
    end for
    return false
end function

' Con cada lectura: quién se ve, su color, su estela y su letrero.
sub radarPinta()
    t = m.t
    ver = []
    for each h in m.av
        p = m.av[h]
        q = ahora(p) : xy = aPantalla(q[0], q[1])
        p.x = xy[0] : p.y = xy[1]
        if xy[0] > -40 and xy[0] < 1960 and xy[1] > -40 and xy[1] < 1120
            if not (p.al <> invalid and p.al < 0 and m.nivel > 0) then ver.push({ h: h, d: p.d, s: h = m.sel })
        end if
    end for
    ver.SortBy("d")
    ' tarjetas fijas: ahí no caben letreros
    ocup = [[44, 40, 520, 224], [1420, 40, 500, 748], [44, 974, 1350, 70]]
    if m.el.g.visible then ocup.push([44, 842, 920, 130])
    dc = m.disco.translation
    for each y in [500 / 3, 1000 / 3, 500]
        ocup.push([dc[0] - 50, dc[1] + y * m.niv[m.nivel].disco - 36, 100, 34])
    end for
    for each v in ver
        p = m.av[v.h] : ocup.push([p.x - 20, p.y - 20, 40, 40])
    end for
    i = 0
    for each v in ver
        if i > 47 then exit for
        p = m.av[v.h] : l = m.lug[i] : i = i + 1
        l.hex = v.h
        col = colorAlt(t, p.al)
        if l.s <> p.s
            l.s = p.s
            l.a.uri = "pkg:/images/av_" + p.s + ".png" : l.h.uri = "pkg:/images/av_" + p.s + "_h.png"
        end if
        l.a.blendColor = col
        if p.em then l.a.blendColor = t.mal
        k = tamanio(p.s)
        if p.al <> invalid and p.al < 0 then k = k * 0.6
        if m.nivel = 2 then k = k * 0.8
        l.a.scale = [k, k] : l.h.scale = [k, k]
        r = 0
        if esNum(p.tr) then r = -rad(p.tr)
        l.a.rotation = r : l.h.rotation = r
        l.g.translation = [p.x, p.y]
        ' letrero: a la derecha, a la izquierda, arriba o abajo; si no cabe, no va
        nom = p.c
        if nom = "" then nom = p.r
        if nom = "" then nom = UCase(p.h)
        an = Len(nom) * 14.6 + 16 : alto = 34
        dos2 = m.nivel = 0 or v.s
        det = ""
        if dos2 and p.al <> invalid and p.al >= 0
            det = miles(p.al) + " ft" + flecha(p.vs)
            alto = 62
            if an < 132 then an = 132
        end if
        puso = false
        if p.al = invalid or p.al >= 0 or v.s
            r = 30
            if v.s then r = 58
            for each o in [[r, -alto / 2], [-r - an, -alto / 2], [-an / 2, -r - 2 - alto], [-an / 2, r + 2]]
                if not choca(p.x + o[0], p.y + o[1], an, alto, ocup)
                    l.b.translation = o : l.b.width = an : l.b.height = alto
                    l.l.translation = [o[0] + 8, o[1] + 2] : l.l.text = nom
                    l.d.translation = [o[0] + 8, o[1] + 30] : l.d.text = det
                    ocup.push([p.x + o[0] - 4, p.y + o[1] - 2, an + 8, alto + 4])
                    puso = true
                    exit for
                end if
            end for
        end if
        l.b.visible = puso : l.l.visible = puso : l.d.visible = puso and det <> ""
        ' estela: tramos entre lecturas, más clara hacia atrás
        e = p.pts : n = e.count() : ex = p.x : ey = p.y
        for j = 0 to 6
            r2 = l.e[j] : ix = n - 1 - j * 2
            if ix >= 0 and (p.al = invalid or p.al >= 0)
                w = aPantalla(e[ix][0], e[ix][1])
                dx = ex - w[0] : dy = ey - w[1] : la2 = Sqr(dx * dx + dy * dy)
                if la2 > 1 and la2 < 400
                    r2.translation = [w[0], w[1] - 2] : r2.width = la2 + 1 : r2.rotation = -atan2(dy, dx)
                    r2.color = aa(col, 200 - j * 26) : r2.visible = true
                else
                    r2.visible = false
                end if
                ex = w[0] : ey = w[1]
            else
                r2.visible = false
            end if
        end for
        l.g.visible = true
    end for
    for j = i to 47
        l = m.lug[j]
        if l.hex <> ""
            l.hex = "" : l.g.visible = false
            for each r2 in l.e : r2.visible = false : end for
        end if
    end for
    s = m.av[m.sel]
    m.mira.visible = s <> invalid and s.x <> invalid
    if m.mira.visible then m.mira.translation = [s.x - 52, s.y - 52]
end sub

function tamanio(s as string) as float
    tam = { a380: 1.45, cuatri: 1.36, pesado: 1.26, b757: 1.08, jet: 1, ejet: 0.9, rjet: 0.86, ejecutivo: 0.78, helice: 0.88, ligera: 0.66, heli: 1.0, caza: 0.82 }
    k = tam[s]
    if k = invalid then return 1
    return k
end function

function flecha(vs as dynamic) as string
    if not esNum(vs) then return ""
    if vs > 300 then return " " + Chr(8593)
    if vs < -300 then return " " + Chr(8595)
    return ""
end function

sub radarReloj()
    m.rj.h.text = horaTxt() : m.rj.d.text = fechaTxt()
end sub

sub radarClima()
    w = invalid
    if m.clima <> invalid then w = m.clima["MMMX"]
    m.rj.c.visible = w <> invalid : m.rj.ct.visible = w <> invalid
    if w = invalid
        m.rj.w.text = "" : return
    end if
    m.rj.ct.text = w.cat : m.rj.c.blendColor = m.t[LCase(w.cat)]
    s = w.cielo
    if esNum(w.temp) then s = Int(w.temp + 0.5).toStr() + " °C, " + LCase(s)
    m.rj.w.text = "AICM " + s
end sub

sub radarCerca()
    m.ce.t.text = "Más cerca del AICM"
    if m.zona then m.ce.t.text = "Más cerca de ti"
    l = []
    for each h in m.av
        p = m.av[h]
        if (p.al = invalid or p.al >= 0) and p.fuera <> true then l.push({ h: h, d: p.d })
    end for
    l.SortBy("d")
    m.orden5 = l
    t = m.t
    for i = 0 to 4
        r = m.ce.r[i]
        if i < l.count()
            p = m.av[l[i].h] : r.g.visible = true
            r.c.text = nombreVuelo(p)
            r.km.text = km(p.d)
            x = aerolinea(m.tb, p.c)
            y = p.t
            if y = "" then y = "tipo sin dato"
            if x <> "" then r.n.text = x + " · " + y else r.n.text = tipoNombre(m.tb, p.t, p.des)
            u = rutaDe(p)
            if u <> invalid
                r.ru.text = codigoAp(u.o) + Chr(8594) + codigoAp(u.d)
            else
                r.ru.text = "sin ruta"
            end if
            r.ru.color = t.tinta
            if u = invalid then r.ru.color = t.tinta3
            r.al.text = altTxt(p) + flecha(p.vs)
            r.av.uri = "pkg:/images/av_" + p.s + ".png" : r.av.blendColor = colorAlt(t, p.al)
            if esNum(p.tr) then r.av.rotation = -rad(p.tr)
        else
            r.g.visible = false
        end if
    end for
    m.ce.vacio.visible = l.count() = 0
    if l.count() = 0
        m.ce.vacio.text = "Buscando aviones…"
        if m.llego then m.ce.vacio.text = "Ningún avión en el aire por aquí en este momento."
        if not m.llego and m.fallas > 1 then m.ce.vacio.text = "Las redes de radar no contestan. Revisa el internet de la tele. Yo sigo intentando."
    end if
end sub

function nombreVuelo(p as object) as string
    if p.c <> "" then return p.c
    if p.r <> "" then return p.r
    return UCase(p.h)
end function

function altTxt(p as object) as string
    if p.al = invalid then return "sin altitud"
    if p.al < 0 then return "en tierra"
    return miles(p.al) + " ft"
end function

sub radarElegido()
    p = m.av[m.sel]
    if p = invalid
        m.el.g.visible = false : m.mira.visible = false : return
    end if
    m.el.g.visible = true
    m.el.k.color = colorAlt(m.t, p.al)
    m.el.c.text = nombreVuelo(p)
    x = aerolinea(m.tb, p.c) : y = tipoNombre(m.tb, p.t, p.des)
    if x <> "" then m.el.n.text = x + " · " + y else m.el.n.text = y
    u = rutaDe(p)
    if u <> invalid then m.el.r.text = codigoAp(u.o) + " " + Chr(8594) + " " + codigoAp(u.d) else m.el.r.text = "Ruta sin dato"
    s = altTxt(p) + flecha(p.vs)
    if esNum(p.gs) then s = s + " · " + miles(p.gs) + " kt"
    m.el.a.text = s + " · " + km(p.d)
end sub

sub radarPie()
    s = (m.crono.TotalMilliseconds() - m.tDatos) / 1000
    c = m.t.vfr
    if not m.llego
        m.pi.s.text = "Conectando con las redes de radar…" : c = m.t.baja
    else
        x = m.nAire.toStr() + " en el aire · " + m.src + " · "
        if s < 60 then x = x + "hace " + Int(s).toStr() + " s" else x = x + "hace " + Int(s / 60).toStr() + " min"
        if s > 15 then c = m.t.baja
        if s > 60
            c = m.t.mal : x = "Sin señal del radar desde hace " + Int(s / 60 + 0.5).toStr() + " min. Sigo intentando."
        end if
        m.pi.s.text = x
    end if
    m.pi.p.blendColor = c
    if m.modo = "protector" or m.quieto > 20
        m.pi.a.text = "Mapa © OpenStreetMap, Overture"
    else
        m.pi.a.text = "OK ver avión   " + Chr(8592) + Chr(8594) + " escoger   " + Chr(8593) + Chr(8595) + " zoom   " + "* menú"
    end if
end sub
