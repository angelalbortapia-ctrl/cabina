' El avión que va pasando, a pantalla completa.
sub init()
    m.x = m.top.findNode("textos")
    g = m.x
    m.o1 = eti(g, 96, 72, 1000, letra("Inter-600", 40))
    m.o2 = eti(g, 96, 126, 1000, letra("Inter-400", 30))
    m.fle = g.createChild("Poster") : m.fle.uri = "pkg:/images/flecha.png" : m.fle.width = 84 : m.fle.height = 84 : m.fle.scaleRotateCenter = [42, 42] : m.fle.translation = [932, 82]
    m.vuelo = eti(g, 1090, 70, 740, letra("JBM-Bold", 92))
    m.cua = g.createChild("Rectangle") : m.cua.width = 26 : m.cua.height = 26 : m.cua.translation = [1092, 200]
    m.aer = eti(g, 1134, 188, 700, letra("Inter-600", 40))
    ' ruta
    fb = letra("JBM-Bold", 84) : fi = letra("Inter-400", 28)
    m.oa = eti(g, 1090, 272, 230, fb) : m.da = eti(g, 1594, 272, 230, fb) : m.da.horizAlign = "right"
    m.oc = eti(g, 1090, 374, 360, fi) : m.dc = eti(g, 1464, 374, 360, fi) : m.dc.horizAlign = "right"
    m.via = g.createChild("Rectangle") : m.via.width = 230 : m.via.height = 4 : m.via.translation = [1342, 322]
    m.via2 = g.createChild("Rectangle") : m.via2.width = 0 : m.via2.height = 4 : m.via2.translation = [1342, 322]
    m.avc = g.createChild("Poster") : m.avc.uri = "pkg:/images/av_jet.png" : m.avc.width = 60 : m.avc.height = 60 : m.avc.scaleRotateCenter = [30, 30] : m.avc.rotation = -1.5708
    m.nota = eti(g, 1090, 418, 734, letra("Inter-400", 26)) : m.nota.wrap = true
    ' números
    m.l1 = g.createChild("Rectangle") : m.l1.width = 734 : m.l1.height = 2 : m.l1.translation = [1090, 500]
    fn = letra("JBM-Bold", 62) : fe = letra("Inter-400", 28) : f3 = letra("Inter-600", 32)
    m.n = []
    for i = 0 to 1
        x = 1090 + i * 380
        q = { e: eti(g, x, 520, 350, fe), v: eti(g, x, 558, 370, fn), s: eti(g, x, 644, 350, fe), va: 0.0, me: 0.0 }
        m.n.push(q)
    end for
    m.n[0].e.text = "Altura" : m.n[1].e.text = "Velocidad"
    m.l2 = g.createChild("Rectangle") : m.l2.width = 734 : m.l2.height = 2 : m.l2.translation = [1090, 706]
    m.fa = g.createChild("Poster") : m.fa.uri = "pkg:/images/pastilla.9.png" : m.fa.translation = [1090, 728] : m.fa.height = 48
    m.fat = eti(g, 1090, 728, 0, f3) : m.fat.height = 48 : m.fat.vertAlign = "center" : m.fat.horizAlign = "center"
    m.tip = eti(g, 1090, 796, 734, letra("Inter-600", 40))
    m.reg = eti(g, 1090, 850, 734, letra("Inter-400", 30)) : m.reg.wrap = true : m.reg.numLines = 2
    m.cre = eti(g, 96, 832, 930, letra("Inter-400", 26))
    m.pie = eti(g, 96, 984, 1728, letra("Inter-400", 26))
    m.foto = m.top.findNode("foto") : m.bor = m.top.findNode("borrosa") : m.sil = m.top.findNode("silueta") : m.siH = m.top.findNode("siluetaH")
    ag = CreateObject("roHttpAgent")
    ag.SetCertificatesFile("common:/certs/ca-bundle.crt")
    m.foto.setHttpAgent(ag) : m.bor.setHttpAgent(ag)
    m.foto.observeField("loadStatus", "alFoto")
    m.cu = m.top.findNode("cuenta") : m.cu.observeField("fire", "alCuenta")
    m.url = ""
end sub

sub alTema()
    t = m.top.tema : m.t = t
    m.top.findNode("fondo").color = t.fondo : m.top.findNode("velo").color = aa(t.fondo, 205)
    m.top.findNode("hueco").color = t.hund
    for each l in [m.o1, m.vuelo, m.aer, m.oa, m.da, m.tip, m.n[0].v, m.n[1].v] : l.color = t.tinta : end for
    for each l in [m.o2, m.oc, m.dc, m.nota, m.reg, m.cre, m.pie, m.n[0].e, m.n[0].s, m.n[1].e, m.n[1].s] : l.color = t.tinta2 : end for
    m.fle.blendColor = t.acc : m.via.color = t.linea : m.via2.color = t.tinta : m.avc.blendColor = t.tinta
    m.l1.color = t.linea : m.l2.color = t.linea
    m.fat.color = t.sobre
    if m.top.datos <> invalid then alDatos()
end sub

sub alDatos()
    d = m.top.datos : t = m.t
    if d = invalid or t = invalid then return
    ' arriba: dónde mirar
    if d.zona
        if d.d < 1.2
            m.o1.text = "Pasa justo arriba de ti"
        else if d.origen = "solo"
            m.o1.text = "Pasa cerca: mira al " + rumboTxt(d.rumbo)
        else
            m.o1.text = "Va al " + rumboTxt(d.rumbo) + " de ti"
        end if
        s = "A " + km(d.d)
        if d.ang > 3 and esNum(d.al) then s = s + ", a " + Int(d.ang + 0.5).toStr() + "° sobre el horizonte"
        m.o2.text = s
    else
        m.o1.text = "A " + km(d.d) + " del AICM"
        m.o2.text = "Pon tu zona con * y te digo hacia dónde mirar"
    end if
    m.fle.rotation = -rad(d.rumbo)
    m.vuelo.text = d.c
    x = d.aerolinea
    if x = "" then x = bonitoOp(d.op)
    if x = "" and d.linea then x = "Aerolínea sin dato"
    if x = "" and (Left(d.reg, 2) = "XC" or Left(d.c, 2) = "XC") then x = "Aeronave del gobierno"
    if x = "" then x = "Vuelo particular"
    m.aer.text = x
    m.cua.visible = d.color <> invalid
    if d.color <> invalid
        m.cua.color = "#" + UCase(Mid(d.color, 2)) : m.aer.translation = [1134, 188]
    else
        m.aer.translation = [1090, 188]
    end if
    ' ruta
    hay = d.ruta <> invalid
    for each n in [m.oa, m.da, m.oc, m.dc, m.via, m.via2, m.avc] : n.visible = hay : end for
    if hay
        m.oa.text = d.ruta.oa : m.da.text = d.ruta.da : m.oc.text = d.ruta.oc : m.dc.text = d.ruta.dc
        f = d.ruta.f
        m.via2.visible = f >= 0 : m.avc.visible = f >= 0
        if f >= 0
            if f > 1 then f = 1
            m.via2.width = 230 * f
            m.avc.translation = [1342 + 230 * f - 30, 294]
        end if
        m.nota.translation = [1090, 422]
        s = "Ruta estimada por su número de vuelo"
        if d.ruta.falta <> invalid then s = s + ". Le faltan " + miles(d.ruta.falta) + " km"
        m.nota.text = s
    else
        m.nota.translation = [1090, 300]
        if d.linea
            if d.listo = true then m.nota.text = "No encontré de dónde viene ni a dónde va: las bases abiertas no tienen este número de vuelo." else m.nota.text = "Buscando su ruta…"
        else
            m.nota.text = "Vuela con su matrícula, sin número de aerolínea. Esos vuelos no publican su ruta."
        end if
    end if
    ' números: suben contando la primera vez
    pon(0, d.al, d.primera) : pon(1, d.gs, d.primera)
    if esNum(d.al) and d.al >= 0 then m.n[0].s.text = miles(d.al * 0.3048) + " m sobre el mar" else m.n[0].s.text = ""
    if esNum(d.gs) then m.n[1].s.text = miles(d.gs * 1.852) + " km/h" else m.n[1].s.text = ""
    s = d.fase.t
    if esNum(d.vs) and Abs(d.vs) >= 300 and d.al <> invalid and d.al >= 0
        s = s + "  " + miles(Abs(d.vs)) + " ft/min"
    end if
    if d.em then s = "EMERGENCIA declarada"
    m.fat.text = s
    w = m.fat.boundingRect().width + 36
    m.fa.width = w : m.fat.translation = [1108, 728]
    c = t.tinta2
    if d.fase.k = "sube" then c = t.sube
    if d.fase.k = "baja" then c = t.baja
    if d.em then c = t.mal
    m.fa.blendColor = c
    m.tip.text = d.tipo
    s = ""
    if d.reg <> "" then s = "Matrícula " + d.reg
    if d.hecho <> invalid and Len(txt(d.hecho)) = 4
        if s <> "" then s = s + " · "
        s = s + "hecho en " + d.hecho
    end if
    m.reg.text = s
    if d.origen = "iphone"
        m.pie.text = "Lo mandaste desde tu iPhone. Cualquier botón regresa al radar"
    else if d.origen = "mano"
        m.pie.text = "Cualquier botón regresa al radar"
    else
        m.pie.text = "Posición de redes abiertas de aficionados. Puede ir unos segundos atrás"
    end if
    ' foto o, si no hay, su silueta
    m.sil.uri = "pkg:/images/av_" + d.s + "_g.png" : m.sil.blendColor = colorAlt(t, d.al)
    m.siH.uri = "pkg:/images/av_" + d.s + "_h.png" : m.siH.blendColor = t.halo
    if esNum(d.tr)
        m.sil.rotation = -rad(d.tr) : m.siH.rotation = -rad(d.tr)
    end if
    if d.mapa <> invalid
        ' sin foto se ve desde arriba, volando sobre el mapa
        mf = m.top.findNode("mapaF")
        u = "pkg:/images/mapa_" + d.mapa.id + "_" + t.k + ".jpg"
        a = [465 - d.mapa.x * 1.6, 310 - d.mapa.y * 1.6]
        if mf.uri <> u
            mf.uri = u : mf.translation = a
        else if a[0] <> mf.translation[0] or a[1] <> mf.translation[1]
            m.top.findNode("avI").keyValue = [mf.translation, a]
            m.top.findNode("avanza").control = "start"
        end if
        mf.visible = true
    end if
    if d.foto <> invalid and d.foto.src <> m.url
        m.url = d.foto.src
        m.por = txt(d.foto.por)
        if m.por = "" then m.por = "sin nombre"
        m.bor.uri = m.url : m.foto.uri = m.url
    end if
    if d.foto = invalid
        if d.listo = true then m.cre.text = "Sin foto pública de este avión" else m.cre.text = "Buscando su foto…"
    end if
    if d.primera
        so = m.top.findNode("sombra") : so.uri = m.sil.uri : so.blendColor = aa(t.tinta, 235)
        m.top.findNode("entra").control = "start"
        m.top.findNode("cruza").control = "start"
        m.cu.control = "start"
    end if
end sub

sub alFoto()
    if m.foto.loadStatus = "ready"
        m.cre.text = "Foto: " + m.por + " / planespotters.net"
        m.top.findNode("vive").control = "start"
    else if m.foto.loadStatus = "failed"
        m.cre.text = "No abrió la foto de este avión"
    end if
end sub

function bonitoOp(s as string) as string
    if s = "" or s = "invalid" then return ""
    if Len(s) > 34 then s = Left(s, 33) + "…"
    return s
end function

sub pon(i as integer, v as dynamic, primera as boolean)
    q = m.n[i]
    if not esNum(v)
        q.v.text = "–" : q.me = -1 : return
    end if
    if v < 0
        q.v.text = "Tierra" : q.me = -1 : return
    end if
    q.me = v
    if primera then q.va = v * 0.35
    m.cu.control = "start"
end sub

sub alCuenta()
    listo = true
    u = [" ft", " kt"]
    for i = 0 to 1
        q = m.n[i]
        if q.me >= 0
            q.va = q.va + (q.me - q.va) * 0.2
            if Abs(q.me - q.va) < 3 then q.va = q.me else listo = false
            q.v.text = miles(q.va) + u[i]
        end if
    end for
    if listo then m.cu.control = "stop"
end sub
