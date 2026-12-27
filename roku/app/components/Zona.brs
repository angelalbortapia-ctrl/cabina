' Pones la mira donde vives. Se guarda en esta tele y no sale de aquí.
sub init()
    g = m.top.findNode("hoja")
    m.c = caja(g, 0, 0, 780, 326)
    m.ti = eti(g, 32, 26, 700, letra("Inter-600", 44))
    m.tx = eti(g, 32, 92, 716, letra("Inter-400", 30)) : m.tx.wrap = true : m.tx.lineSpacing = 4
    m.ay = eti(g, 32, 262, 696, letra("Inter-600", 28))
    m.rep = m.top.findNode("rep") : m.rep.observeField("fire", "alRep")
    m.k = "" : m.v = 0
    m.x = 960.0 : m.y = 540.0
end sub

sub alTema()
    t = m.top.tema
    if t = invalid then return
    pintaCaja(m.c, t, 250)
    m.ti.color = t.tinta : m.tx.color = t.tinta2 : m.ay.color = t.tinta
    m.top.findNode("cruz").blendColor = t.tinta
    m.top.findNode("velo").color = aa(t.fondo, 60)
    m.ti.text = "¿Por dónde vives?"
    m.tx.text = "Lleva la mira con las flechas y te aviso cuando un avión pase cerca. Tu zona se queda guardada en esta tele: no se manda a ningún lado."
    if m.top.primera then m.ay.text = "OK guardar     Atrás, ahora no" else m.ay.text = "OK guardar     * borrar     Atrás, salir"
end sub

sub alPunto()
    q = m.top.punto
    if q <> invalid
        m.x = q[0] : m.y = q[1]
        m.top.findNode("mira").translation = q
        ' la tarjeta se quita de encima de la mira
        h = m.top.findNode("hoja")
        if q[0] < 900 and q[1] < 460 then h.translation = [54, 720]
        if q[1] > 620 then h.translation = [54, 48]
    end if
end sub

sub alRep()
    m.v = m.v + 0.45
    if m.v > 14 then m.v = 14
    mueve()
end sub

sub mueve()
    if m.k = "left" then m.x = m.x - m.v
    if m.k = "right" then m.x = m.x + m.v
    if m.k = "up" then m.y = m.y - m.v
    if m.k = "down" then m.y = m.y + m.v
    if m.x < 40 then m.x = 40
    if m.x > 1880 then m.x = 1880
    if m.y < 40 then m.y = 40
    if m.y > 1040 then m.y = 1040
    m.top.punto = [m.x, m.y]
end sub

function onKeyEvent(k as string, baja as boolean) as boolean
    if k = "left" or k = "right" or k = "up" or k = "down"
        if baja
            m.k = k : m.v = 4 : mueve() : m.v = 1 : m.rep.control = "start"
        else
            m.rep.control = "stop"
        end if
        return true
    end if
    if not baja then return true
    m.rep.control = "stop"
    if k = "OK"
        m.top.listo = "ok"
    else if k = "options" and not m.top.primera
        m.top.listo = "borra"
    else if k = "back"
        m.top.listo = "nada"
    end if
    return true
end function
