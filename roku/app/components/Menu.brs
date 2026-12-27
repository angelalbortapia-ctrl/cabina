' Menú del botón *.
sub init()
    g = m.top.findNode("hoja") : m.g = g
    m.f = g.createChild("Rectangle") : m.f.width = 740 : m.f.height = 1080
    m.b = g.createChild("Rectangle") : m.b.width = 2 : m.b.height = 1080 : m.b.translation = [740, 0]
    m.ti = eti(g, 96, 58, 560, letra("Inter-600", 52)) : m.ti.text = "Cabina"
    m.foc = g.createChild("Poster") : m.foc.uri = "pkg:/images/tarjeta.9.png" : m.foc.width = 628 : m.foc.height = 88
    m.r = [] : m.i = 0
    f1 = letra("Inter-600", 32) : f2 = letra("Inter-400", 26)
    for i = 0 to 9
        m.r.push({ t: eti(g, 96, 158 + i * 94, 580, f1), s: eti(g, 96, 200 + i * 94, 580, f2) })
    end for
end sub

sub alTema()
    t = m.top.tema
    m.f.color = t.sup : m.b.color = t.linea : m.ti.color = t.tinta : m.foc.blendColor = t.tinta
    m.t = t
    pinta()
end sub

sub alLista()
    pinta()
    if m.ya <> true
        m.ya = true : m.top.findNode("entra").control = "start"
    end if
end sub

sub pinta()
    l = m.top.lista
    if l = invalid or m.t = invalid then return
    for i = 0 to 9
        r = m.r[i]
        if i < l.count()
            r.t.text = l[i].t : r.s.text = l[i].s
            r.t.color = m.t.tinta : r.s.color = m.t.tinta2
            if i = m.i
                r.t.color = m.t.fondo : r.s.color = m.t.fondo
            end if
            if l[i].s = "" then r.t.translation = [96, 172 + i * 94] else r.t.translation = [96, 158 + i * 94]
        else
            r.t.text = "" : r.s.text = ""
        end if
    end for
    m.foc.translation = [70, 150 + m.i * 94]
end sub

function onKeyEvent(k as string, baja as boolean) as boolean
    if not baja then return false
    n = m.top.lista.count()
    if k = "down"
        m.i = (m.i + 1) mod n : pinta() : return true
    else if k = "up"
        m.i = (m.i + n - 1) mod n : pinta() : return true
    else if k = "OK" or k = "right"
        m.top.escoge = m.top.lista[m.i].id : return true
    end if
    return false
end function
