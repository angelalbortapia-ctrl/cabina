' Piezas que repiten las pantallas: etiqueta y tarjeta.
function eti(g as object, x as float, y as float, w as float, f as object) as object
    l = g.createChild("Label")
    l.translation = [x, y] : l.font = f
    if w > 0 then l.width = w
    return l
end function

function caja(g as object, x as float, y as float, w as float, h as float) as object
    a = g.createChild("Poster") : a.uri = "pkg:/images/tarjeta.9.png" : a.translation = [x, y] : a.width = w : a.height = h
    b = g.createChild("Poster") : b.uri = "pkg:/images/marco.9.png" : b.translation = [x, y] : b.width = w : b.height = h
    return { a: a, b: b }
end function

sub pintaCaja(c as object, t as object, alfa = 248 as integer)
    c.a.blendColor = aa(t.sup, alfa)
    c.b.blendColor = t.linea
end sub
