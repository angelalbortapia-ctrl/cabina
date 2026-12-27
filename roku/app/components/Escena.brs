' Cabina en la tele: quién manda en la pantalla, qué se pide y cuándo cambia sola.
sub init()
    m.crono = CreateObject("roTimespan")
    m.tb = tablas()
    m.av = {} : m.rutas = {} : m.fichas = {}
    m.modo = "app" : m.vista = "radar" : m.sel = "" : m.orden5 = [] : m.clima = invalid
    m.tDatos = 0 : m.llego = false : m.nAire = 0 : m.src = "" : m.quieto = 0 : m.enVista = 0
    m.fallas = 0 : m.vistos = {} : m.tPaso = -999999 : m.tRutas = -999999 : m.nSeg = 0 : m.origenPaso = ""
    m.avisaKm = Val(guardado("aviso"), 10)
    if m.avisaKm = 0 then m.avisaKm = 8
    m.solo = guardado("solo") <> "no"
    ' tu zona: si no la has puesto, la referencia es el AICM
    z = guardado("zona").Split(",")
    m.zona = z.count() = 2
    if m.zona then m.ref = { la: Val(z[0]), lo: Val(z[1]) } else m.ref = { la: 19.4358, lo: -99.0703 }
    m.oficio = guardado("tema")
    if m.oficio = "" then m.oficio = "auto"
    m.t = tema(temaActual())
    m.capas = m.top.findNode("capas")
    m.gAviso = m.top.findNode("aviso")
    radarInicia()
    m.av1 = { f: caja(m.gAviso, -420, 0, 840, 68) }
    m.av1.t = eti(m.gAviso, -400, 16, 800, m.f.i28) : m.av1.t.horizAlign = "center"
    aplicaTema()
    m.top.findNode("cambiaMapa").observeField("state", "alMapa")
    radarCerca() : radarPie()
    m.tic = m.top.findNode("tic") : m.tic.observeField("fire", "alTic") : m.tic.control = "start"
    m.seg = m.top.findNode("seg") : m.seg.observeField("fire", "alSeg") : m.seg.control = "start"
    m.ra = CreateObject("roSGNode", "RedAviones") : m.ra.observeField("datos", "alDatos") : m.ra.control = "RUN"
    m.rf = CreateObject("roSGNode", "RedFicha")
    m.rf.observeField("ficha", "alFicha") : m.rf.observeField("rutas", "alRutas") : m.rf.observeField("clima", "alClima")
    m.rf.control = "RUN"
    m.top.setFocus(true)
end sub

sub alModo()
    m.modo = m.top.modo
    if m.modo = "protector"
        m.quieto = 999
        return
    end if
    ' con la app abierta la tele no se va a su protector
    v = CreateObject("roSGNode", "Video") : v.visible = false
    v.disableScreenSaver = true
    m.top.appendChild(v)
    m.rm = CreateObject("roSGNode", "RedMano")
    m.rm.observeField("orden", "alOrden") : m.rm.observeField("codigo", "alCodigo") : m.rm.observeField("enlazado", "alEnlazado") : m.rm.observeField("vuelo", "alVuelo")
    m.rm.control = "RUN"
    if not m.zona and guardado("bienvenida") = "" then abreZona(true)
end sub

function temaActual() as string
    if m.oficio = "auto" then return temaDeHora()
    return m.oficio
end function

sub aplicaTema()
    m.t = tema(temaActual())
    radarTema()
    pintaCaja(m.av1.f, m.t, 250) : m.av1.t.color = m.t.tinta
    for i = 0 to m.capas.getChildCount() - 1
        m.capas.getChild(i).tema = m.t
    end for
end sub

sub dice(s as string)
    m.av1.t.text = s
    m.av1.t.width = 0
    w = m.av1.t.boundingRect().width + 72
    m.av1.t.width = 800
    for each n in [m.av1.f.a, m.av1.f.b]
        n.width = w : n.translation = [-w / 2, 0]
    end for
    m.top.findNode("avisoAn").control = "start"
end sub

' ---------- datos ----------
sub alDatos()
    d = m.ra.datos
    if d = invalid then return
    if not d.ok
        m.fallas = d.fallas
        if not m.llego then radarCerca()
        radarPie() : return
    end if
    m.fallas = 0
    m.llego = true : m.tDatos = m.crono.TotalMilliseconds() : m.src = d.src
    nuevo = {} : n = 0
    for each p in d.lista
        a = m.av[p.h]
        p.t0 = m.tDatos
        if a <> invalid
            p.pts = a.pts : p.d0 = a.d
            if a.la <> p.la or a.lo <> p.lo then p.pts.push([a.la, a.lo])
            if p.pts.count() > 16 then p.pts.shift()
        else
            p.pts = [] : p.d0 = invalid
        end if
        p.d = distKm(m.ref.la, m.ref.lo, p.la, p.lo)
        if (p.al = invalid or p.al >= 0) and p.fuera <> true then n = n + 1
        nuevo[p.h] = p
    end for
    ' uno que falta en una lectura no desaparece de golpe: aguanta 25 s
    for each h in m.av
        if nuevo[h] = invalid and m.tDatos - m.av[h].t0 < 25000 then nuevo[h] = m.av[h]
    end for
    m.av = nuevo : m.nAire = n
    m.giro.control = "start"
    pideRutas()
    radarPinta() : radarCerca() : radarElegido() : radarPie()
    if m.tablero <> invalid then llenaTablero()
end sub

sub pideRutas()
    ahoraMs = m.crono.TotalMilliseconds()
    if ahoraMs - m.tRutas < 15000 then return
    l = []
    for each h in m.av
        p = m.av[h]
        if esLinea(p.c)
            r = m.rutas[p.c]
            if r = invalid or (r.nada = true and ahoraMs - r.t0 > 1800000) then l.push({ callsign: p.c, lat: p.la, lng: p.lo, d: p.d })
        end if
    end for
    if l.count() = 0 then return
    l.SortBy("d")
    while l.count() > 40 : l.pop() : end while
    for each q in l : q.Delete("d") : end for
    m.tRutas = ahoraMs
    m.rf.pideRutas = l
end sub

sub alRutas()
    d = m.rf.rutas
    if not d.ok then return
    for each k in d.r
        v = d.r[k] : v.t0 = m.crono.TotalMilliseconds()
        m.rutas[k] = v
    end for
    radarCerca() : radarElegido()
    if m.tablero <> invalid then llenaTablero()
    if m.paso <> invalid then llenaPaso(false)
end sub

function rutaDe(p as object) as dynamic
    if p.c = "" then return invalid
    r = m.rutas[p.c]
    if r = invalid or r.nada = true then return invalid
    if r.o = invalid or r.d = invalid then return invalid
    if not rutaCreible(p, r) then return invalid
    return r
end function

sub alClima()
    d = m.rf.clima
    if d.ok then m.clima = d.r
    radarClima()
    if m.tablero <> invalid then llenaTablero()
end sub

sub alFicha()
    d = m.rf.ficha
    m.fichas[d.hex] = d
    if d.ruta <> invalid and (m.rutas[d.cs] = invalid or m.rutas[d.cs].nada = true)
        d.ruta.t0 = m.crono.TotalMilliseconds() : m.rutas[d.cs] = d.ruta
    end if
    if m.paso <> invalid and m.pasoHex = d.hex then llenaPaso(false)
end sub

sub pideFicha(p as object)
    if m.fichas[p.h] <> invalid then return
    m.fichas[p.h] = { hex: p.h, espera: true }
    m.rf.pideFicha = { hex: p.h, cs: p.c, reg: p.r }
end sub

' ---------- tu vuelo del iPhone ----------
sub alVuelo()
    r = m.rm.vuelo
    if r = invalid or r.v = invalid or txt(r.v.id) = "" then return
    hace = 0
    if esNum(r.hace) then hace = r.hace
    m.vueD = r.v : m.vueT = m.crono.TotalMilliseconds() - hace * 1000
    if m.vuelo <> invalid
        if r.v.fin <> invalid and m.vueloFin <> true
            m.vueloFin = true : m.enVista = 0
        else if r.v.fin = invalid
            m.vueloFin = false
        end if
        m.vuelo.datos = r.v : m.vuelo.callado = 0
    else if m.vueNo <> r.v.id and m.vista <> "zona"
        abreVuelo()
    end if
end sub

sub abreVuelo()
    if m.vista <> "radar" and m.vista <> "tablero" then cierraTodo()
    cierraPaso()
    if m.vista = "tablero" then vaRadar()
    m.vuelo = CreateObject("roSGNode", "Vuelo")
    ponCapa(m.vuelo)
    m.vuelo.datos = m.vueD : m.vueloFin = m.vueD.fin <> invalid
    m.vista = "vuelo" : m.enVista = 0
end sub

' mano: lo cerraste tú, así que ese vuelo ya no se abre solo
sub cierraVuelo(mano as boolean)
    if m.vuelo = invalid then return
    if mano then m.vueNo = m.vueD.id
    quitaCapa(m.vuelo) : m.vuelo = invalid
    vaRadar()
end sub

' ---------- el tiempo ----------
sub alTic()
    if m.vista = "radar" or m.vista = "zona" then radarMueve()
end sub

sub alMapa()
    if m.top.findNode("cambiaMapa").state = "stopped" then radarMapaListo()
end sub

sub alSeg()
    m.nSeg = m.nSeg + 1 : m.quieto = m.quieto + 1 : m.enVista = m.enVista + 1
    if m.vista = "radar" then radarPie()
    if m.nSeg mod 5 = 0
        radarReloj()
        for each h in m.av
            q = ahora(m.av[h]) : m.av[h].d = distKm(m.ref.la, m.ref.lo, q[0], q[1])
        end for
    end if
    if m.nSeg mod 60 = 0 and m.oficio = "auto" and temaDeHora() <> m.t.k then aplicaTema()
    if m.nSeg mod 600 = 0 then m.rf.pideClima = true
    if m.nSeg mod 3600 = 0 then m.fichas = {}
    if m.vuelo <> invalid
        s = Int((m.crono.TotalMilliseconds() - m.vueT) / 1000)
        m.vuelo.callado = s
        if (m.vueloFin <> true and s > 60) or (m.vueloFin = true and m.enVista > 150) then cierraVuelo(m.vueloFin = true)
        return
    end if
    if m.paso <> invalid
        if m.nSeg mod 2 = 0 then llenaPaso(false)
        p = m.av[m.pasoHex]
        fin = m.pasoDura
        if p <> invalid and m.origenPaso = "solo" and m.enVista > 14 and p.d > m.avisaKm * 1.6 then fin = 0
        if m.enVista > fin or (p = invalid and m.enVista > 6) then cierraPaso()
        return
    end if
    if m.vista = "radar" or m.vista = "tablero"
        if m.quieto > 12 then buscaPaso()
        ' sola: radar 75 s, tablero 24 s por aeropuerto
        if m.solo and m.quieto > 60 and m.paso = invalid
            if m.vista = "radar" and m.enVista > 75 and m.llego then abreTablero("MMMX", true)
            if m.vista = "tablero" and m.enVista > 24 then siguienteTablero()
        end if
    end if
end sub

' ¿Quién va pasando? El más cercano dentro de tu distancia, en el aire y que no haya salido hace poco.
sub buscaPaso()
    if not m.llego or m.crono.TotalMilliseconds() - m.tDatos > 30000 then return
    ms = m.crono.TotalMilliseconds() : mejor = invalid : dm = 9999
    for each h in m.av
        p = m.av[h]
        if p.al <> invalid and p.al >= 0 and p.fuera <> true and p.d < m.avisaKm * 2.5
            if p.d < m.avisaKm * 2 then pideFicha(p)
            v = m.vistos[h]
            if p.d <= m.avisaKm and p.d < dm and (v = invalid or ms - v > 1200000)
                mejor = p : dm = p.d
            end if
        end if
    end for
    if mejor <> invalid and ms - m.tPaso > 40000
        abrePaso(mejor.h, "solo", 26)
    end if
end sub

' ---------- pantallas ----------
sub ponCapa(n as object)
    n.tema = m.t
    m.capas.appendChild(n)
end sub

sub quitaCapa(n as dynamic)
    if n <> invalid then m.capas.removeChild(n)
    m.top.setFocus(true)
end sub

sub vaRadar()
    if m.tablero <> invalid
        m.tablero.visible = false : quitaCapa(m.tablero) : m.tablero = invalid
    end if
    m.vista = "radar" : m.enVista = 0
    radarPinta() : radarCerca() : radarElegido() : radarPie()
end sub

sub abrePaso(hex as string, origen as string, dura as integer)
    p = m.av[hex]
    if p = invalid then return
    if m.paso <> invalid then quitaCapa(m.paso)
    m.pasoHex = hex : m.origenPaso = origen : m.pasoDura = dura : m.enVista = 0
    m.vistos[hex] = m.crono.TotalMilliseconds()
    m.vistaAntes = m.vista
    m.paso = CreateObject("roSGNode", "Paso")
    ponCapa(m.paso)
    pideFicha(p)
    llenaPaso(true)
end sub

sub llenaPaso(primera as boolean)
    p = m.av[m.pasoHex]
    if p = invalid then return
    q = ahora(p) : d = distKm(m.ref.la, m.ref.lo, q[0], q[1])
    f = m.fichas[m.pasoHex]
    u = rutaDe(p)
    o = {
        primera: primera, hex: p.h, c: nombreVuelo(p), al: p.al, gs: p.gs, vs: p.vs, tr: p.tr, s: p.s, d: d, em: p.em
        aerolinea: aerolinea(m.tb, p.c), tipo: tipoNombre(m.tb, p.t, p.des), reg: p.r, op: p.op
        color: m.tb.co[Left(p.c, 3)], fase: faseTxt(p), rumbo: rumbo(m.ref.la, m.ref.lo, q[0], q[1]), zona: m.zona, origen: m.origenPaso, linea: esLinea(p.c)
        ang: 0
    }
    ' para la vista desde arriba: el mapa más cercano donde cabe
    ni = m.nivel
    for i = 0 to 2
        m.nivel = i : xy = aPantalla(q[0], q[1])
        if xy[0] > 291 and xy[0] < 1629 and xy[1] > 194 and xy[1] < 886
            o.mapa = { id: m.niv[i].id, x: xy[0], y: xy[1] }
            exit for
        end if
    end for
    m.nivel = ni
    if esNum(p.al) and d > 0.05 then o.ang = Atn((p.al * 0.0003048 - 2.24) / d) / 0.017453292519943
    if u <> invalid
        o.ruta = { oa: codigoAp(u.o), oc: ciudadAp(u.o), da: codigoAp(u.d), dc: ciudadAp(u.d), f: -1.0 }
        if esNum(u.o.la) and esNum(u.d.la)
            a = distKm(u.o.la, u.o.lo, q[0], q[1]) : b = distKm(q[0], q[1], u.d.la, u.d.lo)
            o.ruta.f = a / (a + b + 0.001) : o.ruta.falta = b
        end if
    end if
    if f <> invalid and f.espera <> true
        o.listo = true : o.foto = f.foto : o.hecho = f.hecho
        if o.reg = "" and f.reg <> invalid then o.reg = f.reg
        if o.op = "" and f.duenio <> invalid then o.op = f.duenio
    end if
    m.paso.datos = o
end sub

sub cierraPaso()
    if m.paso = invalid then return
    m.tPaso = m.crono.TotalMilliseconds()
    m.paso.cierra = true
    quitaCapa(m.paso) : m.paso = invalid
    m.enVista = 0
    if m.vista = "radar" then vaRadar()
end sub

sub abreTablero(ap as string, solita = false as boolean)
    if m.tablero = invalid
        m.tablero = CreateObject("roSGNode", "Tablero")
        ponCapa(m.tablero)
    end if
    m.vista = "tablero" : m.enVista = 0 : m.apT = ap
    llenaTablero()
end sub

sub siguienteTablero()
    l = ["MMMX", "MMSM", "MMTO"]
    for i = 0 to 2
        if l[i] = m.apT
            if i = 2 then vaRadar() else abreTablero(l[i + 1], true)
            return
        end if
    end for
end sub

' Llegadas y salidas que se alcanzan a ver en el radar. No es el horario oficial.
sub llenaTablero()
    ap = m.tb.ap[m.apT] : lle = [] : sal = []
    for each h in m.av
        p = m.av[h] : dA = distKm(ap.la, ap.lo, p.la, p.lo)
        u = rutaDe(p) : fin = invalid
        if p.al <> invalid and p.al >= 0 and dA < 40 then fin = enFinal(m.tb.ap, p)
        vs = 0
        if esNum(p.vs) then vs = p.vs
        aleja = false
        if esNum(p.tr) and dA > 3 then aleja = Abs(adiff(p.tr, rumbo(p.la, p.lo, ap.la, ap.lo))) > 100
        x = { v: p.c, t: p.t, d: dA, l: "", e: "", k: "" }
        if x.v = "" then x.v = p.r
        if x.v <> "" and dA < 330 and p.fuera <> true
            tierra = p.al <> invalid and p.al < 0
            esL = false : esS = false
            if u <> invalid
                if txt(u.d.i) = m.apT then esL = true
                if txt(u.o.i) = m.apT then esS = true
            end if
            ' el mismo número va y vuelve: si sube y se aleja, ya salió
            if esL and not tierra and dA < 60 and vs > 500 and aleja then esL = false
            if fin <> invalid
                if fin.ap = m.apT
                    esL = true : esS = false
                else
                    esL = false
                end if
            end if
            if not esL and not esS and not tierra and p.al <> invalid
                if vs > 600 and dA < 28 and p.al < ap.e + 9000 and aleja then esS = true
            end if
            if esS and not tierra and (vs < -500 and not aleja) then esS = false
            if tierra and dA > 6 then
                esL = false
                esS = false
            end if
            if esL
                if u <> invalid then x.l = ciudadAp(u.o)
                if tierra
                    x.e = "EN TIERRA" : x.k = "tierra" : x.min = 0
                else if fin <> invalid
                    x.e = "FINAL " + fin.pista : x.k = "baja" : x.min = fin.d / 4.2
                else
                    v = 420
                    if esNum(p.gs) and p.gs > 120 then v = p.gs * 1.852
                    ' de lejos viene más rápido; cerca del campo hay que contar las vueltas
                    x.min = dA * 1.18 / (v * 0.82) * 60 + 3
                    if vs < -300
                        x.e = "BAJANDO"
                    else
                        x.e = "A " + Int(dA + 0.5).toStr() + " KM"
                    end if
                    x.k = "crucero"
                end if
                lle.push(x)
            else if esS
                if u <> invalid then x.l = ciudadAp(u.d)
                x.min = dA
                if tierra
                    x.e = "EN TIERRA" : x.k = "tierra"
                else if dA < 12 and p.al <> invalid and p.al < ap.e + 4000
                    x.e = "DESPEGANDO" : x.k = "sube"
                else
                    x.e = "A " + Int(dA + 0.5).toStr() + " KM" : x.k = "sube"
                end if
                if dA < 260 then sal.push(x)
            end if
        end if
    end for
    lle.SortBy("min") : sal.SortBy("min")
    for each x in lle
        x.h = ""
        if x.k <> "tierra" then x.h = horaTxt(x.min, true)
    end for
    w = invalid
    if m.clima <> invalid then w = m.clima[m.apT]
    m.tablero.datos = { ap: m.apT, lle: lle, sal: sal, clima: w, hora: horaTxt(0, true) }
end sub

' ---------- órdenes del iPhone ----------
sub alEnlazado()
    if m.enlace <> invalid then m.enlace.enlazado = m.rm.enlazado
    if m.rm.enlazado and m.enlace <> invalid then dice("Listo: tu iPhone ya maneja esta tele")
end sub

sub alCodigo()
    if m.enlace <> invalid then m.enlace.codigo = m.rm.codigo
end sub

sub alOrden()
    o = m.rm.orden
    if o = invalid then return
    m.quieto = 0
    cierraVuelo(true)
    if m.vista <> "radar" and m.vista <> "tablero" then cierraTodo()
    k = txt(o.k)
    if k = "avion"
        h = LCase(txt(o.hex))
        m.ra.extra = h
        if m.av[h] <> invalid
            abrePaso(h, "iphone", 60)
        else
            m.pend = h : m.pendN = 0
            dice("Buscando " + txt(o.cs) + " en el radar…")
            m.av.Delete(h)
            m.seg.observeField("fire", "alPend")
        end if
    else if k = "tablero"
        cierraPaso() : abreTablero("MMMX")
    else if k = "radar"
        cierraPaso() : vaRadar()
    end if
end sub

sub alPend()
    m.seg.unobserveField("fire") : m.seg.observeField("fire", "alSeg")
    if m.pend = invalid then return
    m.pendN = m.pendN + 1
    if m.av[m.pend] <> invalid
        h = m.pend : m.pend = invalid
        abrePaso(h, "iphone", 60)
    else if m.pendN > 24
        m.pend = invalid : dice("Ese avión ya no manda señal")
    else
        m.seg.observeField("fire", "alPend")
    end if
end sub

sub cierraTodo()
    if m.menu <> invalid then
        quitaCapa(m.menu)
        m.menu = invalid
    end if
    if m.pzona <> invalid then cierraZona()
    if m.enlace <> invalid then
        quitaCapa(m.enlace)
        m.enlace = invalid
    end if
    if m.cred <> invalid then
        quitaCapa(m.cred)
        m.cred = invalid
    end if
    m.vista = "radar"
end sub

' ---------- menú, zona, enlace ----------
sub abreMenu()
    m.menu = CreateObject("roSGNode", "Menu")
    ponCapa(m.menu)
    m.menu.lista = opciones()
    m.menu.observeField("escoge", "alMenu")
    m.vistaM = m.vista : m.vista = "menu"
    m.menu.setFocus(true)
end sub

function opciones() as object
    z = "Sin poner: uso el AICM"
    if m.zona then z = "Puesta, solo en esta tele"
    e = "Sin enlazar"
    if m.rm <> invalid and m.rm.enlazado then e = "Enlazado"
    c = { auto: "Automático por hora", dia: "Día", noche: "Noche" }
    s = "Sí, radar y tableros"
    if not m.solo then s = "No"
    v = "Vuela en el iPhone y aquí sale tu trayectoria"
    if hayVuelo() then v = "Verlo ahora"
    if m.rm <> invalid and not m.rm.enlazado then v = "Primero enlaza tu iPhone"
    return [
        { id: "radar", t: "Radar", s: "Mapa en vivo" }
        { id: "tablero", t: "Tablero de aeropuertos", s: "AICM, Santa Lucía y Toluca" }
        { id: "cerca", t: "El más cercano ahora", s: "Verlo en grande" }
        { id: "vuelo", t: "Tu vuelo en vivo", s: v }
        { id: "zona", t: "Mi zona", s: z }
        { id: "aviso", t: "Avisar si pasa a menos de", s: m.avisaKm.toStr() + " km" }
        { id: "enlace", t: "Manejar con mi iPhone", s: e }
        { id: "tema", t: "Color", s: c[m.oficio] }
        { id: "solo", t: "Cambiar de pantalla sola", s: s }
        { id: "creditos", t: "De dónde salen los datos", s: "" }
    ]
end function

function hayVuelo() as boolean
    if m.vueD = invalid then return false
    lim = 45000
    if m.vueD.fin <> invalid then lim = 180000
    return m.crono.TotalMilliseconds() - m.vueT < lim
end function

sub alMenu()
    k = m.menu.escoge
    if k = "aviso"
        n = { "4": 8, "8": 15, "15": 25, "25": 4 } : m.avisaKm = n[m.avisaKm.toStr()] : guarda("aviso", m.avisaKm.toStr())
        m.menu.lista = opciones() : return
    else if k = "tema"
        n = { auto: "dia", dia: "noche", noche: "auto" } : m.oficio = n[m.oficio] : guarda("tema", m.oficio)
        aplicaTema() : m.menu.lista = opciones() : return
    else if k = "solo"
        m.solo = not m.solo
        if m.solo then guarda("solo", "si") else guarda("solo", "no")
        m.menu.lista = opciones() : return
    end if
    quitaCapa(m.menu) : m.menu = invalid : m.vista = m.vistaM
    if k = "radar"
        vaRadar()
    else if k = "tablero"
        abreTablero("MMMX")
    else if k = "cerca"
        if m.orden5.count() > 0 then abrePaso(m.orden5[0].h, "mano", 90) else dice("Ningún avión en el aire por aquí")
    else if k = "vuelo"
        if hayVuelo() then abreVuelo() else dice("No hay ningún vuelo ahora. Despega en el iPhone y se abre solo")
    else if k = "zona"
        vaRadar() : abreZona(false)
    else if k = "enlace"
        m.enlace = CreateObject("roSGNode", "Enlace") : ponCapa(m.enlace)
        m.enlace.enlazado = m.rm.enlazado
        m.vistaM = m.vista : m.vista = "enlace"
        m.rm.abre = true
    else if k = "creditos"
        m.cred = CreateObject("roSGNode", "Creditos") : ponCapa(m.cred)
        m.vistaM = m.vista : m.vista = "creditos"
    end if
end sub

sub abreZona(primera as boolean)
    m.nivel = 0 : m.nA.uri = "pkg:/images/mapa_z1_" + m.t.k + ".jpg" : m.nB.opacity = 0
    radarDisco() : radarPinta()
    m.top.findNode("tapas").visible = false : m.disco.visible = false : m.mira.visible = false
    m.pzona = CreateObject("roSGNode", "Zona") : ponCapa(m.pzona)
    m.pzona.primera = primera
    m.pzona.punto = aPantalla(m.ref.la, m.ref.lo)
    if not m.zona then m.pzona.punto = aPantalla(19.4326, -99.1332)
    m.pzona.observeField("listo", "alZona")
    m.vista = "zona"
    m.pzona.setFocus(true)
end sub

sub alZona()
    r = m.pzona.listo
    if r = "ok"
        q = m.pzona.punto : g = aTierra(q[0], q[1])
        m.zona = true : m.ref = g
        guarda("zona", g.la.toStr() + "," + g.lo.toStr())
        dice("Listo. Te enseño lo que pase a menos de " + m.avisaKm.toStr() + " km")
    else if r = "borra"
        m.zona = false : m.ref = { la: 19.4358, lo: -99.0703 } : guarda("zona", "")
        dice("Zona borrada. Uso el AICM")
    end if
    guarda("bienvenida", "si")
    cierraZona()
end sub

sub cierraZona()
    quitaCapa(m.pzona) : m.pzona = invalid
    m.top.findNode("tapas").visible = true : m.disco.visible = true
    m.vistos = {}
    for each h in m.av
        p = m.av[h] : p.d = distKm(m.ref.la, m.ref.lo, p.la, p.lo)
    end for
    radarDisco()
    vaRadar()
end sub

' ---------- control remoto ----------
function onKeyEvent(k as string, baja as boolean) as boolean
    if not baja then return false
    m.quieto = 0
    if m.modo = "protector" then return false
    if m.paso <> invalid
        cierraPaso()
        if k = "options" then abreMenu()
        return true
    end if
    if m.vista = "menu"
        if k = "back" or k = "options" or k = "left"
            quitaCapa(m.menu) : m.menu = invalid : m.vista = m.vistaM : m.enVista = 0
        end if
        return true
    end if
    if m.vista = "enlace"
        if k = "options" and m.rm.enlazado
            m.rm.suelta = true : dice("Tu iPhone ya no maneja esta tele")
        end if
        if k = "back" or k = "OK" or k = "options"
            quitaCapa(m.enlace) : m.enlace = invalid : m.vista = m.vistaM : m.enVista = 0
        end if
        return true
    end if
    if m.vista = "vuelo"
        if k = "OK"
            m.vuelo.lejos = not m.vuelo.lejos
        else if k = "back" or k = "options"
            cierraVuelo(true)
            if k = "options" then abreMenu()
        end if
        return true
    end if
    if m.vista = "creditos"
        quitaCapa(m.cred) : m.cred = invalid : m.vista = m.vistaM : m.enVista = 0
        return true
    end if
    if k = "options"
        abreMenu() : return true
    end if
    if k = "play"
        if m.vista = "tablero" then vaRadar() else abreTablero("MMMX")
        return true
    end if
    if m.vista = "tablero"
        if k = "back" or k = "OK"
            vaRadar()
        else if k = "right" or k = "down"
            siguienteTablero()
        else if k = "left" or k = "up"
            a = { MMMX: "MMTO", MMSM: "MMMX", MMTO: "MMSM" }
            abreTablero(a[m.apT])
        end if
        return true
    end if
    if m.vista = "radar"
        m.enVista = 0
        if k = "up"
            radarNivel(-1)
        else if k = "down"
            radarNivel(1)
        else if k = "left" or k = "right"
            escoge(k = "right")
        else if k = "OK"
            if m.sel <> "" and m.av[m.sel] <> invalid
                abrePaso(m.sel, "mano", 90)
            else if m.orden5.count() > 0
                abrePaso(m.orden5[0].h, "mano", 90)
            end if
        else if k = "back"
            if m.sel <> ""
                m.sel = "" : radarElegido() : radarPinta()
            else
                m.top.salir = true
            end if
        end if
        return true
    end if
    return false
end function

' Izquierda y derecha recorren los aviones que se ven, del más cercano al más lejano.
sub escoge(sigue as boolean)
    l = []
    for each v in m.orden5
        p = m.av[v.h]
        if p <> invalid and p.x <> invalid and p.x > 0 and p.x < 1920 and p.y > 0 and p.y < 1080 then l.push(v.h)
    end for
    if l.count() = 0 then return
    i = -1
    for j = 0 to l.count() - 1
        if l[j] = m.sel then i = j
    end for
    if sigue then i = i + 1 else i = i - 1
    if i < 0 then i = l.count() - 1
    if i >= l.count() then i = 0
    m.sel = l[i]
    radarElegido() : radarPinta()
end sub
