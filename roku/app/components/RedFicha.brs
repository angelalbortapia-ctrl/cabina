' Lo que se pide poco: rutas y foto (función "cabina", la misma del iPhone) y el METAR.
sub init()
    m.top.functionName = "corre"
end sub

sub corre()
    m.f = fuentes()
    p = CreateObject("roMessagePort")
    m.top.observeField("pideFicha", p)
    m.top.observeField("pideRutas", p)
    m.top.observeField("pideClima", p)
    clima()
    while true
        msg = wait(0, p)
        if type(msg) = "roSGNodeEvent"
            k = msg.getField() : d = msg.getData()
            if k = "pideFicha" and d <> invalid then ficha(d)
            if k = "pideRutas" and d <> invalid then rutas(d)
            if k = "pideClima" then clima()
        end if
    end while
end sub

sub ficha(d as object)
    u = m.f.cabina + "?a=info&hex=" + d.hex
    if esLineaSimple(d.cs) then u = u + "&cs=" + d.cs
    if d.reg <> "" then u = u + "&reg=" + d.reg.EncodeUriComponent()
    r = trae(u, 15000, "", m.f.clave)
    o = { hex: d.hex, cs: d.cs, ok: r.ok }
    if r.ok
        j = r.j
        if j.photo <> invalid and txt(j.photo.src) <> "" then o.foto = { src: j.photo.src, por: txt(j.photo.by), w: j.photo.w, h: j.photo.h }
        if j.aircraft <> invalid
            o.duenio = txt(j.aircraft.registered_owner)
            o.reg = txt(j.aircraft.registration)
        end if
        if j.os <> invalid then o.hecho = Left(txt(j.os.built), 4)
        if j.route <> invalid and j.route.origin <> invalid and j.route.destination <> invalid
            a = j.route.origin : b = j.route.destination
            o.ruta = { o: { a: txt(a.iata_code), i: txt(a.icao_code), c: txt(a.municipality), n: txt(a.name), la: a.latitude, lo: a.longitude }, d: { a: txt(b.iata_code), i: txt(b.icao_code), c: txt(b.municipality), n: txt(b.name), la: b.latitude, lo: b.longitude } }
        end if
    end if
    m.top.ficha = o
end sub

function esLineaSimple(cs as string) as boolean
    return Len(cs) >= 2 and Len(cs) <= 8
end function

sub rutas(l as object)
    r = trae(m.f.cabina + "?a=routes", 20000, FormatJson({ planes: l }), m.f.clave)
    o = {}
    if r.ok and r.j.routes <> invalid
        for each q in l
            v = r.j.routes[q.callsign]
            if v <> invalid and v.ap <> invalid and v.ap.count() >= 2 and v.ok <> false
                o[q.callsign] = { o: v.ap[0], d: v.ap[v.ap.count() - 1] }
            else
                o[q.callsign] = { nada: true }
            end if
        end for
    end if
    m.top.rutas = { ok: r.ok, r: o, pedidas: l }
end sub

sub clima()
    r = trae(m.f.clima, 12000)
    if not r.ok
        ' respaldo: la misma lectura a través de Cabina
        r = trae(m.f.cabina + "?a=wx&ids=MMMX,MMTO,MMSM", 15000, "", m.f.clave)
        if r.ok then r.j = r.j.metar
    end if
    o = {}
    if r.ok and type(r.j) = "roArray"
        ' vienen del más nuevo al más viejo: vale el primero de cada aeropuerto
        for each x in r.j
            i = txt(x.icaoId)
            if i <> "" and o[i] = invalid
                te = 99999 : nub = "Despejado" : or2 = 0
                if type(x.clouds) = "roArray"
                    n = { SKC: 0, CLR: 0, NSC: 0, FEW: 1, SCT: 2, BKN: 3, OVC: 4, VV: 4, OVX: 4 }
                    for each c in x.clouds
                        q = n[txt(c.cover)]
                        if q = invalid then q = 0
                        if q > or2 then or2 = q
                        if q >= 3 and esNum(c.base) and c.base < te then te = c.base
                    end for
                    nub = ["Despejado", "Pocas nubes", "Medio nublado", "Nublado", "Cubierto"][or2]
                end if
                vi = 10
                if esNum(x.visib)
                    vi = x.visib
                else if txt(x.visib) <> ""
                    vi = Val(txt(x.visib))
                end if
                w = txt(x.wxString)
                if Instr(1, w, "TS") > 0
                    nub = "Tormenta"
                else if Instr(1, w, "RA") > 0 or Instr(1, w, "DZ") > 0
                    nub = "Lluvia"
                else if Instr(1, w, "FG") > 0
                    nub = "Niebla"
                else if Instr(1, w, "BR") > 0
                    nub = "Neblina"
                else if Instr(1, w, "HZ") > 0 or Instr(1, w, "FU") > 0
                    nub = "Bruma"
                end if
                cat = "VFR"
                if te < 500 or vi < 1
                    cat = "LIFR"
                else if te < 1000 or vi < 3
                    cat = "IFR"
                else if te <= 3000 or vi <= 5
                    cat = "MVFR"
                end if
                o[i] = { temp: x.temp, dir: x.wdir, vto: x.wspd, raf: x.wgst, cat: cat, cielo: nub, hora: x.obsTime, crudo: txt(x.rawOb) }
            end if
        end for
    end if
    m.top.clima = { ok: r.ok, r: o }
end sub
