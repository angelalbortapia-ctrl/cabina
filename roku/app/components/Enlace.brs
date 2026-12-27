' Une el iPhone con esta tele con un código que dura diez minutos.
sub init()
    g = m.top.findNode("hoja")
    m.ti = eti(g, 96, 84, 1000, letra("Inter-600", 60)) : m.ti.text = "Maneja la tele con tu iPhone"
    m.p = []
    f = letra("Inter-400", 36)
    x = ["Apunta la cámara del iPhone al código y abre la liga.", "O en Cabina entra a Ajustes, Tu tele, y escribe:", "Toca un avión en Cabina y sale aquí."]
    ys = [230, 330, 660]
    fn = letra("JBM-Bold", 36)
    for i = 0 to 2
        m.p.push({ n: eti(g, 96, ys[i], 50, fn), t: eti(g, 156, ys[i], 900, f) })
        m.p[i].n.text = (i + 1).toStr() : m.p[i].t.text = x[i]
    end for
    m.co = eti(g, 150, 410, 1000, letra("JBM-Bold", 150))
    m.es = eti(g, 156, 590, 900, letra("Inter-400", 28))
    m.pie = eti(g, 96, 960, 1600, letra("Inter-400", 28))
    m.co.text = "······"
    m.qr = m.top.findNode("qr")
end sub

sub alTema()
    t = m.top.tema : m.t = t
    m.top.findNode("fondo").color = t.fondo : m.top.findNode("mapa").uri = "pkg:/images/mapa_fondo_" + t.k + ".jpg"
    m.ti.color = t.tinta : m.co.color = t.tinta : m.pie.color = t.tinta2 : m.es.color = t.tinta2
    for each q in m.p
        q.n.color = t.acc : q.t.color = t.tinta
    end for
    alEnlazado()
end sub

sub alEnlazado()
    if m.top.enlazado
        m.pie.text = "Ya hay un iPhone enlazado. Atrás regresa, * lo desenlaza. Por aquí solo viaja qué avión tocaste."
    else
        m.pie.text = "Por aquí solo viaja qué avión tocaste, nunca tu ubicación. Atrás regresa."
    end if
end sub

sub alCodigo()
    c = m.top.codigo
    if c = invalid or not c.ok
        m.co.text = "––––––" : m.es.text = "No pude pedir el código. Revisa el internet de la tele e intenta otra vez."
        return
    end if
    m.co.text = Left(c.codigo, 3) + " " + Mid(c.codigo, 4)
    m.es.text = "Dura diez minutos."
    b = qrMatriz(fuentes().web + "?tele=" + c.codigo)
    n = b.count() : u = 13
    m.qr.removeChildrenIndex(m.qr.getChildCount(), 0)
    f = m.qr.createChild("Rectangle") : f.width = (n + 8) * u : f.height = f.width : f.color = "#FFFFFF" : f.translation = [-4 * u, -4 * u]
    for y = 0 to n - 1
        x = 0
        while x < n
            if b[y][x] = 1
                x0 = x
                while x < n
                    if b[y][x] <> 1 then exit while
                    x = x + 1
                end while
                r = m.qr.createChild("Rectangle") : r.color = "#0E1217" : r.translation = [x0 * u, y * u] : r.width = (x - x0) * u : r.height = u
            else
                x = x + 1
            end if
        end while
    end for
end sub
