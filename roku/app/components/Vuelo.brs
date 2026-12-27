' Tu vuelo del iPhone en la tele: mapa con tu trayectoria, los números y, al aterrizar, la nota y la final vista de lado.
' Los datos los deja vuela/js/entele.js cada dos segundos; entre uno y otro el avión avanza con su velocidad y su rumbo.
sub init()
    m.crono = CreateObject("roTimespan")
    m.niv = niveles()
    for each n in m.niv : n.m0 = merc(n.la) : end for
    m.zs = [2.0, 2.6, 3.0] : m.nivel = 0 : m.z = 2.0 : m.d = invalid : m.ox = 0.0 : m.oy = 0.0 : m.brinca = true
    m.mundo = m.top.findNode("mundo") : m.mapa = m.top.findNode("mapa") : m.avion = m.top.findNode("avion")
    m.dib = m.top.findNode("dibujo") : m.halo = m.top.findNode("halo")
    f = { i24: letra("Inter-400", 24), i28: letra("Inter-400", 28), s28: letra("Inter-600", 28), s40: letra("Inter-600", 40), m34: letra("JBM-Bold", 34), m64: letra("JBM-Bold", 60), m120: letra("JBM-Bold", 120) }
    ' nodos fijos: el rastro, los aros y el corte
    m.seg = [] : g = m.top.findNode("rastro")
    for i = 0 to 119
        r = g.createChild("Rectangle") : r.height = 6 : r.scaleRotateCenter = [0, 3] : r.visible = false
        m.seg.push(r)
    end for
    g = m.top.findNode("cosas") : m.pis = g.createChild("Rectangle") : m.pis.height = 10 : m.pis.scaleRotateCenter = [0, 5] : m.pis.visible = false
    m.ar = []
    for i = 0 to 13
        p = g.createChild("Poster") : p.uri = "pkg:/images/punto.png" : p.width = 22 : p.height = 22 : p.visible = false
        m.ar.push(p)
    end for
    ' panel
    g = m.top.findNode("panel")
    m.p = { f: caja(g, 0, 0, 436, 984), l: [] }
    m.p.t = eti(g, 28, 18, 380, f.s40) : m.p.t.wrap = true : m.p.t.numLines = 2
    m.p.s = eti(g, 28, 130, 380, f.i28)
    m.vivo = g.createChild("Group") : m.res = g.createChild("Group") : m.res.visible = false
    m.n = []
    for i = 0 to 2
        y = 196 + i * 178
        li = m.vivo.createChild("Rectangle") : li.width = 380 : li.height = 2 : li.translation = [28, y] : m.p.l.push(li)
        m.n.push({ e: eti(m.vivo, 28, y + 18, 380, f.i28), v: eti(m.vivo, 28, y + 52, 380, f.m64), s: eti(m.vivo, 28, y + 128, 380, f.i24) })
    end for
    li = m.vivo.createChild("Rectangle") : li.width = 380 : li.height = 2 : li.translation = [28, 730] : m.p.l.push(li)
    m.q1 = eti(m.vivo, 28, 750, 380, f.s28) : m.q1.wrap = true : m.q1.numLines = 2
    m.q2 = eti(m.vivo, 28, 830, 380, f.i28)
    ' resultado
    m.nota = eti(m.res, 28, 190, 250, f.m120) : m.de = eti(m.res, 28, 330, 380, f.i28)
    m.fil = []
    for i = 0 to 4
        y = 396 + i * 98
        li = m.res.createChild("Rectangle") : li.width = 380 : li.height = 2 : li.translation = [28, y] : m.p.l.push(li)
        m.fil.push({ l: li, a: eti(m.res, 28, y + 12, 380, f.i24), b: eti(m.res, 28, y + 44, 380, f.m34) })
    end for
    m.pie = eti(g, 28, 904, 380, f.i24) : m.pie.wrap = true : m.pie.numLines = 2
    ' corte: altura del vuelo o la final de lado
    g = m.top.findNode("corte")
    m.c = { f: caja(g, 0, 0, 1330, 232), b: [], id: [] }
    m.c.t = eti(g, 24, 14, 800, f.s28) : m.c.u = eti(g, 800, 16, 506, f.i24) : m.c.u.horizAlign = "right"
    for i = 0 to 23
        r = g.createChild("Rectangle") : r.width = 26 : r.height = 4 : r.visible = false : r.scaleRotateCenter = [0, 2]
        m.c.id.push(r)
    end for
    for i = 0 to 109
        r = g.createChild("Rectangle") : r.visible = false
        m.c.b.push(r)
    end for
    m.c.p = g.createChild("Rectangle") : m.c.p.width = 70 : m.c.p.height = 8 : m.c.p.translation = [1236, 206] : m.c.p.visible = false
    m.tic = m.top.findNode("tic") : m.tic.observeField("fire", "alTic") : m.tic.control = "start"
end sub

sub alTema()
    t = m.top.tema : m.t = t
    m.top.findNode("fondo").color = t.fondo
    pintaCaja(m.p.f, t, 255) : pintaCaja(m.c.f, t, 255)
    for each l in m.p.l : l.color = t.linea : end for
    for each l in [m.p.t, m.nota, m.q1, m.c.t] : l.color = t.tinta : end for
    for each l in [m.p.s, m.q2, m.de, m.pie, m.c.u] : l.color = t.tinta2 : end for
    for each q in m.n : q.e.color = t.tinta2 : q.v.color = t.tinta : q.s.color = t.tinta2 : end for
    for each q in m.fil : q.a.color = t.tinta2 : q.b.color = t.tinta : end for
    m.pis.color = t.tinta : m.c.p.color = t.tinta : m.halo.blendColor = t.halo
    if m.d <> invalid
        m.brinca = true : pinta()
    end if
end sub

' de tierra al mapa, ya con el acercamiento
function xy(la as float, lo as float) as object
    q = aPantalla(la, lo)
    return [q[0] * m.z, q[1] * m.z]
end function

' ¿el avión se vería sin quedar tapado por las tarjetas? (el mapa no se despega de la orilla)
function cabe(i as integer, d as object, g as float) as boolean
    a = m.nivel : m.nivel = i : q = aPantalla(d.a[0], d.a[1]) : m.nivel = a : z = m.zs[i]
    return q[0] * z > 60 - g and q[1] * z > 60 - g and (q[0] - 1920) * z + 1920 < 1340 + g and (q[1] - 1080) * z + 1080 < 700 + g
end function

' qué mapa y qué tanto se acerca: siguiendo al avión, o con todo el vuelo
sub enfoca()
    d = m.d : an = [m.nivel, m.z]
    if m.top.lejos or d.fin <> invalid
        for i = 0 to 2
            m.nivel = i : x0 = 1e6 : x1 = -1e6 : y0 = 1e6 : y1 = -1e6
            pts = [[d.a[0], d.a[1]]]
            j = 0
            while j + 2 < d.p.count()
                pts.push([d.p[j], d.p[j + 1]]) : j = j + 3
            end while
            if d.pi <> invalid then pts.push([d.pi[0], d.pi[1]])
            for each p in pts
                q = aPantalla(p[0], p[1])
                if q[0] < x0 then x0 = q[0]
                if q[0] > x1 then x1 = q[0]
                if q[1] < y0 then y0 = q[1]
                if q[1] > y1 then y1 = q[1]
            end for
            if (x0 > 0 and x1 < 1920 and y0 > 0 and y1 < 1080) or i = 2
                zx = 1180 / (x1 - x0 + 1) : zy = 600 / (y1 - y0 + 1) : m.z = zx
                if zy < zx then m.z = zy
                if m.z > 3 then m.z = 3.0
                if m.z < 1 then m.z = 1.0
                m.cx = (x0 + x1) / 2 : m.cy = (y0 + y1) / 2
                exit for
            end if
        end for
        m.fijo = true
    else
        ' se queda en el mapa que trae mientras quepa, para no brincar en la orilla
        if m.brinca or m.nivel > 0 or not cabe(0, d, 50)
            v = m.nivel : m.nivel = 2
            if cabe(1, d, 0) or (v = 1 and not m.brinca and cabe(1, d, 50)) then m.nivel = 1
            if cabe(0, d, 0) then m.nivel = 0
        end if
        m.z = m.zs[m.nivel]
        m.fijo = false
    end if
    m.cambio = an[0] <> m.nivel or an[1] <> m.z
end sub

' Los mismos colores del radar, pero repartidos entre lo más bajo y lo más alto de este vuelo.
function tono(h as float) as string
    return colorAlt(m.t, (h - m.lo) / (m.hi - m.lo) * 34000)
end function

sub alturas()
    d = m.d : m.lo = d.a[2] : m.hi = d.a[2] : i = 2
    while i < d.p.count()
        if d.p[i] < m.lo then m.lo = d.p[i]
        if d.p[i] > m.hi then m.hi = d.p[i]
        i = i + 3
    end while
    if m.hi - m.lo < 400 then m.hi = m.lo + 400
end sub

sub linea(r as object, a as object, b as object, col as string)
    dx = b[0] - a[0] : dy = b[1] - a[1]
    r.translation = [a[0], a[1] - r.height / 2] : r.width = Sqr(dx * dx + dy * dy) + 2 : r.rotation = -atan2(dy, dx) : r.color = col : r.visible = true
end sub

sub alDatos()
    d = m.top.datos
    if d = invalid or m.t = invalid then return
    if d.a = invalid or d.p = invalid or d.a.count() < 8 then return
    otro = m.d = invalid
    if not otro then otro = m.d.id <> d.id
    if otro then m.brinca = true
    m.d = d : m.t0 = m.crono.TotalMilliseconds()
    pinta()
end sub

sub alLejos()
    if m.d <> invalid
        m.brinca = true : pinta()
    end if
end sub

sub alCallado()
    if m.d <> invalid then pie()
end sub

sub pinta()
    d = m.d : t = m.t
    enfoca() : alturas()
    u = "pkg:/images/mapa_" + m.niv[m.nivel].id + "_" + t.k + ".jpg"
    if m.mapa.uri <> u then m.mapa.uri = u
    m.mapa.width = 1920 * m.z : m.mapa.height = 1080 * m.z
    ' rastro
    n = Int(d.p.count() / 3) : ult = invalid : k = 0
    for i = 0 to n - 1
        q = xy(d.p[i * 3], d.p[i * 3 + 1])
        if ult <> invalid and k < 119
            linea(m.seg[k], ult, q, tono(d.p[i * 3 + 2])) : k = k + 1
        end if
        ult = q
    end for
    m.ult = ult : m.kU = k
    for i = k to 119 : m.seg[i].visible = false : end for
    ' pista y aros
    m.pis.visible = d.pi <> invalid
    if d.pi <> invalid then linea(m.pis, xy(d.pi[0], d.pi[1]), xy(d.pi[2], d.pi[3]), t.tinta)
    sig = true
    for i = 0 to 13
        m.ar[i].visible = false
        if d.ar <> invalid and i < d.ar.count() and d.fin = invalid
            q = xy(d.ar[i][0], d.ar[i][1])
            m.ar[i].translation = [q[0] - 11, q[1] - 11] : m.ar[i].visible = true
            if d.ar[i][2] = 1
                m.ar[i].blendColor = t.vfr
            else if sig
                m.ar[i].blendColor = t.baja : sig = false
            else
                m.ar[i].blendColor = t.tinta3
            end if
        end if
    end for
    ' avión
    s = "ligera"
    if d.k = "k" then s = "helice"
    m.dib.uri = "pkg:/images/av_" + s + "_g.png" : m.halo.uri = "pkg:/images/av_" + s + "_h.png"
    m.dib.blendColor = t.tinta : m.dib.rotation = -rad(d.a[6]) : m.halo.rotation = -rad(d.a[6])
    alTic()
    ' números
    m.p.t.text = txt(d.t)
    av = "Cessna 172"
    if d.k = "k" then av = "King Air"
    m.p.s.text = av + " · " + txt(d.m)
    fin = d.fin <> invalid
    m.vivo.visible = not fin : m.res.visible = fin
    if fin
        m.p.t.text = txt(d.fin.t)
        if esNum(d.fin.n)
            m.nota.text = Int(d.fin.n).toStr() : m.de.text = "de 100"
        else
            m.nota.text = "–" : m.de.text = txt(d.t)
        end if
        for i = 0 to 4
            q = m.fil[i] : hay = false
            if d.fin.m <> invalid then hay = i < d.fin.m.count()
            q.l.visible = hay : q.a.visible = hay : q.b.visible = hay
            if hay
                q.a.text = txt(d.fin.m[i][0]) : q.b.text = txt(d.fin.m[i][1])
            end if
        end for
    else
        m.n[0].e.text = "Altura" : m.n[0].v.text = miles(d.a[2]) + " ft" : m.n[0].s.text = miles(d.a[7]) + " ft sobre el suelo"
        m.n[1].e.text = "Velocidad" : m.n[1].v.text = miles(d.a[4]) + " kt" : m.n[1].s.text = miles(d.a[3]) + " kt sobre el suelo"
        v = d.a[5]
        m.n[2].e.text = "Nivelado" : m.n[2].v.color = t.tinta
        if v > 150
            m.n[2].e.text = "Sube" : m.n[2].v.color = t.sube
        end if
        if v < -150
            m.n[2].e.text = "Baja" : m.n[2].v.color = t.baja
        end if
        m.n[2].v.text = miles(Abs(v)) : m.n[2].s.text = "pies por minuto"
        if d.pi <> invalid
            m.q1.text = "Pista " + txt(d.pi[4]) + ", " + txt(d.pi[5])
            m.q2.text = "A " + km(distKm(d.a[0], d.a[1], d.pi[0], d.pi[1])) + " · " + tiempo(d.s)
        else
            m.q1.text = "Vuelo libre" : m.q2.text = tiempo(d.s)
        end if
    end if
    corte() : pie()
    m.brinca = false
end sub

function tiempo(s as dynamic) as string
    if not esNum(s) then return ""
    return Int(s / 60).toStr() + ":" + dos(Int(s) mod 60) + " de vuelo"
end function

sub pie()
    if m.top.callado > 11 and m.d.fin = invalid
        m.pie.text = "En pausa o sin señal del iPhone desde hace " + m.top.callado.toStr() + " s"
    else if m.d.fin <> invalid
        m.pie.text = "Atrás: regresar al radar"
    else if m.top.lejos
        m.pie.text = "OK: seguir al avión" + Chr(10) + "Atrás: radar"
    else
        m.pie.text = "OK: ver todo el vuelo" + Chr(10) + "Atrás: radar"
    end if
end sub

' abajo: la altura de todo el vuelo; al aterrizar, tu final contra la senda de 3 grados
sub corte()
    d = m.d : t = m.t : L = m.c.b
    for each r in m.c.id : r.visible = false : end for
    for each r in L : r.visible = false : end for
    m.c.p.visible = false
    if d.fin <> invalid and d.pf <> invalid and d.pf.count() > 5
        dm = d.pf[0][0] : hm = 1.0
        for each q in d.pf
            if q[1] > hm then hm = q[1]
        end for
        if dm * 0.17194 + 50 > hm then hm = dm * 0.17194 + 50
        fx = 1200 / dm : fy = 140 / hm
        ' senda ideal: 3 grados a 50 pies sobre la cabecera
        for i = 0 to 23
            a = dm * (1 - i / 24) : b = dm * (1 - (i + 0.55) / 24) : m.c.id[i].height = 4
            linea(m.c.id[i], [1236 - a * fx, 206 - (a * 0.17194 + 50) * fy], [1236 - b * fx, 206 - (b * 0.17194 + 50) * fy], t.tinta3)
        end for
        i = 0
        for each q in d.pf
            if i < 110
                x = 1236 - q[0] * fx : h = q[1]
                if h < 0 then h = 0
                des = Abs(h - (q[0] * 0.17194 + 50)) : lim = 60 + q[0] * 0.035
                if x < 1300
                    L[i].width = 9 : L[i].height = 9 : L[i].translation = [x - 4, 206 - h * fy - 9]
                    L[i].color = t.vfr
                    if des > lim then L[i].color = t.baja
                    if des > lim * 2 then L[i].color = t.mal
                    L[i].visible = true
                end if
            end if
            i = i + 1
        end for
        m.c.p.visible = true
        m.c.t.text = "Tu final, de lado" : m.c.u.text = "Línea: 3 grados. Verde: en la senda"
        return
    end if
    n = Int(d.p.count() / 3) : m.c.t.text = "Altura" : m.c.u.text = ""
    if n < 2 then return
    lo = m.lo : hi = m.hi
    m.c.u.text = "de " + miles(lo) + " a " + miles(hi) + " ft"
    w = 1282 / n
    for i = 0 to n - 1
        if i > 109 then exit for
        h = 14 + (d.p[i * 3 + 2] - lo) / (hi - lo) * 130
        L[i].width = w + 0.5 : L[i].height = h : L[i].translation = [24 + i * w, 210 - h] : L[i].color = tono(d.p[i * 3 + 2]) : L[i].visible = true
    end for
end sub

' el avión avanza entre lecturas y el mapa lo sigue
sub alTic()
    if m.d = invalid or not m.top.visible then return
    d = m.d : s = (m.crono.TotalMilliseconds() - m.t0) / 1000
    if s > 4 then s = 4
    if d.fin <> invalid or d.a[7] < 8 or m.top.callado > 11 then s = 0
    v = d.a[3] * 0.000514444 * s / 6371 / 0.017453292519943
    q = xy(d.a[0] + v * Cos(rad(d.a[6])), d.a[1] + v * Sin(rad(d.a[6])) / Cos(rad(d.a[0])))
    if m.fijo
        tx = 714 - m.cx * m.z : ty = 400 - m.cy * m.z
    else
        tx = 714 - q[0] : ty = 430 - q[1]
    end if
    if tx > 0 then tx = 0
    if ty > 0 then ty = 0
    if tx < 1920 - 1920 * m.z then tx = 1920 - 1920 * m.z
    if ty < 1080 - 1080 * m.z then ty = 1080 - 1080 * m.z
    if m.brinca or m.cambio = true
        m.ox = tx : m.oy = ty : m.cambio = false
    else
        m.ox = m.ox + (tx - m.ox) * 0.25 : m.oy = m.oy + (ty - m.oy) * 0.25
    end if
    m.mundo.translation = [m.ox, m.oy]
    m.avion.translation = [q[0] + m.ox, q[1] + m.oy]
    if m.ult <> invalid then linea(m.seg[m.kU], m.ult, q, tono(d.a[2]))
end sub
