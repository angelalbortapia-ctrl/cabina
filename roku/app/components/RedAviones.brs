' Lee el radar cada pocos segundos, directo de las redes abiertas (una petición a la vez, con respaldo).
' Pide siempre alrededor del AICM: tu zona no sale de la tele.
sub init()
    m.top.functionName = "corre"
end sub

sub corre()
    f = fuentes()
    cual = 0 : fallas = 0 : vueltas = 0
    pausa = CreateObject("roMessagePort")
    while true
        t0 = CreateObject("roTimespan")
        s = f.trafico[cual]
        u = s.u.Replace("{la}", "19.4363").Replace("{lo}", "-99.0721").Replace("{r}", "130")
        r = trae(u, 10000)
        lista = invalid
        if r.ok then lista = arma(r.j)
        if lista <> invalid
            fallas = 0 : vueltas = vueltas + 1
            ' el avión que mandaste del iPhone puede ir fuera del radar: se pide aparte
            x = m.top.extra
            if x <> "" and not trae1(lista, x)
                wait(1100, pausa)
                q = trae(s.h.Replace("{hex}", x), 8000)
                if q.ok
                    o = arma(q.j)
                    if o <> invalid
                        for each a in o : a.fuera = true : lista.push(a) : end for
                    end if
                end if
            end if
            m.top.datos = { ok: true, src: s.n, lista: lista }
            ' cada 10 minutos vuelve a probar la primera fuente
            if cual > 0 and vueltas > 90 then
                cual = 0
                vueltas = 0
            end if
        else
            fallas = fallas + 1 : vueltas = 0
            cual = (cual + 1) mod f.trafico.count()
            m.top.datos = { ok: false, src: s.n, code: r.code, fallas: fallas }
        end if
        cada = 6000
        if m.top.lento then cada = 12000
        if fallas > 3 then cada = 20000
        falta = cada - t0.TotalMilliseconds()
        if falta < 1200 then falta = 1200
        wait(falta, pausa)
    end while
end sub

function trae1(lista as object, hex as string) as boolean
    for each a in lista
        if a.h = hex then return true
    end for
    return false
end function

function num(v as dynamic) as dynamic
    if esNum(v) then return v
    return invalid
end function

function arma(j as object) as dynamic
    l = j.ac
    if l = invalid then l = j.aircraft
    if l = invalid or type(l) <> "roArray" then return invalid
    o = []
    for each a in l
        la = num(a.lat) : lo = num(a.lon)
        if la <> invalid and lo <> invalid
            al = invalid
            if type(a.alt_baro) = "roString" or type(a.alt_baro) = "String"
                al = -1
            else if esNum(a.alt_baro)
                al = Int(a.alt_baro)
                if al < 0 then al = 0
            else if esNum(a.alt_geom)
                al = Int(a.alt_geom)
                if al < 0 then al = 0
            end if
            tr = num(a.track)
            if tr = invalid then tr = num(a.true_heading)
            vs = num(a.baro_rate)
            if vs = invalid then vs = num(a.geom_rate)
            if vs <> invalid and Abs(vs) > 8000 then vs = invalid
            gs = num(a.gs)
            if gs <> invalid and gs > 760 then gs = invalid
            ed = num(a.seen_pos)
            if ed = invalid then ed = num(a.seen)
            if ed = invalid then ed = 0
            t = txt(a.t) : cat = txt(a.category)
            em = txt(a.squawk) = "7700" or txt(a.squawk) = "7600" or txt(a.squawk) = "7500"
            if ed < 60
                o.push({ h: LCase(txt(a.hex)), c: txt(a.flight).Trim(), la: la, lo: lo, al: al, gs: gs, tr: tr, vs: vs, t: t, r: txt(a.r), des: txt(a.desc), op: txt(a.ownOp), s: familia(t, cat), ed: ed, em: em })
            end if
        end if
    end for
    return o
end function
