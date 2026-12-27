' Cuentas y formatos que comparten todas las pantallas.
function rad(g as float) as float
    return g * 0.017453292519943
end function

function atan2(y as float, x as float) as float
    if x > 0 then return Atn(y / x)
    if x < 0
        if y >= 0 then return Atn(y / x) + 3.14159265
        return Atn(y / x) - 3.14159265
    end if
    if y > 0 then return 1.57079633
    if y < 0 then return -1.57079633
    return 0
end function

function norm360(h as float) as float
    while h < 0 : h = h + 360 : end while
    while h >= 360 : h = h - 360 : end while
    return h
end function

function adiff(a as float, b as float) as float
    d = norm360(a - b)
    if d > 180 then d = d - 360
    return d
end function

' Distancia en km. Con distancias cortas basta el plano local; en rutas largas, la esfera.
function distKm(la1 as float, lo1 as float, la2 as float, lo2 as float) as float
    dp = rad(la2 - la1) : dl = rad(lo2 - lo1)
    if Abs(la2 - la1) < 3 and Abs(lo2 - lo1) < 3
        x = dl * Cos(rad((la1 + la2) / 2))
        return 6371 * Sqr(x * x + dp * dp)
    end if
    h = Sin(dp / 2) ^ 2 + Cos(rad(la1)) * Cos(rad(la2)) * Sin(dl / 2) ^ 2
    if h > 1 then h = 1
    s = Sqr(h)
    if s >= 1 then return 6371 * 3.14159265
    return 2 * 6371 * Atn(s / Sqr(1 - h))
end function

function rumbo(la1 as float, lo1 as float, la2 as float, lo2 as float) as float
    dl = rad(lo2 - lo1)
    y = Sin(dl) * Cos(rad(la2))
    x = Cos(rad(la1)) * Sin(rad(la2)) - Sin(rad(la1)) * Cos(rad(la2)) * Cos(dl)
    return norm360(atan2(y, x) / 0.017453292519943)
end function

function esNum(v as dynamic) as boolean
    if v = invalid then return false
    t = LCase(type(v))
    return t = "integer" or t = "roint" or t = "rointeger" or t = "float" or t = "rofloat" or t = "double" or t = "rodouble" or t = "longinteger" or t = "rolonginteger"
end function

function txt(v as dynamic) as string
    if v = invalid then return ""
    t = LCase(type(v))
    if t = "string" or t = "rostring" then return v
    if esNum(v) then return v.toStr()
    return ""
end function

function miles(n as dynamic) as string
    if not esNum(n) then return "–"
    i% = Int(n + 0.5)
    if i% < 0 then i% = -i%
    s = i%.toStr()
    o = ""
    while Len(s) > 3
        o = "," + Right(s, 3) + o
        s = Left(s, Len(s) - 3)
    end while
    if n < 0 then return "-" + s + o
    return s + o
end function

function km(d as float) as string
    if d < 9.95
        e = Int(d * 10 + 0.5)
        if e mod 10 = 0 then return Int(e / 10).toStr() + " km"
        return Int(e / 10).toStr() + "." + (e mod 10).toStr() + " km"
    end if
    return miles(d) + " km"
end function

function dos(n as integer) as string
    if n < 10 then return "0" + n.toStr()
    return n.toStr()
end function

function rumboTxt(g as float) as string
    r = ["norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste"]
    return r[Int((norm360(g) + 22.5) / 45) mod 8]
end function

' "9:41 p.m." en la hora de la tele. mas: minutos que se le suman.
function horaTxt(mas = 0 as float, h24 = false as boolean) as string
    d = CreateObject("roDateTime")
    d.FromSeconds(d.AsSeconds() + Int(mas * 60))
    d.ToLocalTime()
    h = d.GetHours() : mi = dos(d.GetMinutes())
    if h24 then return dos(h) + ":" + mi
    ap = " a.m."
    if h >= 12 then ap = " p.m."
    h = h mod 12
    if h = 0 then h = 12
    return h.toStr() + ":" + mi + ap
end function

function fechaTxt() as string
    d = CreateObject("roDateTime") : d.ToLocalTime()
    ds = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]
    ms = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
    return ds[d.GetDayOfWeek()] + " " + d.GetDayOfMonth().toStr() + " de " + ms[d.GetMonth() - 1]
end function

function letra(quien as string, tam as integer) as object
    f = CreateObject("roSGNode", "Font")
    f.uri = "pkg:/fonts/" + quien + ".ttf"
    f.size = tam
    return f
end function

' Colores de Cabina (DESIGN_SYSTEM.md). "oficio" dice cuál toca según la hora.
function tema(cual as string) as object
    if cual = "dia"
        return { k: "dia", fondo: "#F5F3EF", sup: "#FEFDFB", hund: "#E9E6E0", linea: "#B9B5AD", tinta: "#161B21", tinta2: "#454D57", tinta3: "#626A74", acc: "#2F4868", halo: "#FFFFFF", velo: "0xF5F3EFE6", ficha: "#22282F", fichaT: "#F5F3EF", junta: "#F5F3EF"
            sube: "#1F7F7D", baja: "#A96B08", vfr: "#2B7A3C", mvfr: "#3355B8", ifr: "#C23A2B", lifr: "#A02868", mal: "#C23A2B", sobre: "#FFFFFF"
            alt: [[0, 232, 147, 12], [6000, 224, 99, 29], [14000, 201, 58, 92], [22000, 142, 63, 184], [31000, 58, 91, 214], [41000, 20, 38, 90]] }
    end if
    return { k: "noche", fondo: "#0E1217", sup: "#151B23", hund: "#1C232D", linea: "#3A4552", tinta: "#E6EDF3", tinta2: "#A9B4C0", tinta3: "#8F9AA7", acc: "#A6C1EA", halo: "#0E1217", velo: "0x0E1217E0", ficha: "#1C232D", fichaT: "#E6EDF3", junta: "#0E1217"
        sube: "#5CC4C0", baja: "#EDB04C", vfr: "#6FC683", mvfr: "#93B4F5", ifr: "#F58070", lifr: "#EE86BC", mal: "#F58070", sobre: "#0E1217"
        alt: [[0, 240, 166, 64], [6000, 238, 122, 69], [14000, 226, 104, 127], [22000, 184, 132, 230], [31000, 127, 160, 242], [41000, 194, 210, 247]] }
end function

function temaDeHora() as string
    d = CreateObject("roDateTime") : d.ToLocalTime()
    h = d.GetHours()
    if h >= 7 and h < 18 then return "dia"
    return "noche"
end function

function hexa(n as integer) as string
    c = "0123456789ABCDEF"
    return Mid(c, Int(n / 16) + 1, 1) + Mid(c, (n mod 16) + 1, 1)
end function

' Color por altitud, la misma escala del mapa de Cabina.
function colorAlt(t as object, al as dynamic) as string
    if not esNum(al) or al < 0 then return t.tinta3
    e = t.alt
    for i = 1 to e.count() - 1
        if al <= e[i][0]
            a = e[i - 1] : b = e[i] : k = (al - a[0]) / (b[0] - a[0])
            return "#" + hexa(Int(a[1] + (b[1] - a[1]) * k)) + hexa(Int(a[2] + (b[2] - a[2]) * k)) + hexa(Int(a[3] + (b[3] - a[3]) * k))
        end if
    end for
    u = e[e.count() - 1]
    return "#" + hexa(u[1]) + hexa(u[2]) + hexa(u[3])
end function

function aa(hex as string, alfa as integer) as string
    return "0x" + Mid(hex, 2) + hexa(alfa)
end function

' Lo que se guarda en esta tele (nada de esto sale de aquí).
function guardado(k as string) as string
    s = CreateObject("roRegistrySection", "cabina")
    if s.Exists(k) then return s.Read(k)
    return ""
end function

sub guarda(k as string, v as string)
    s = CreateObject("roRegistrySection", "cabina")
    if v = "" then s.Delete(k) else s.Write(k, v)
    s.Flush()
end sub

function lee(archivo as string) as object
    r = ParseJson(ReadAsciiFile("pkg:/" + archivo))
    if r = invalid then return {}
    return r
end function

' Quita acentos y pasa a mayúsculas: las fichas del tablero solo tienen letras sencillas.
function plano(s as string) as string
    a = ["á", "é", "í", "ó", "ú", "ñ", "ü", "Á", "É", "Í", "Ó", "Ú", "Ñ", "Ü", "ã", "ç", "ö", "è", "à", "â", "ô"]
    b = ["A", "E", "I", "O", "U", "N", "U", "A", "E", "I", "O", "U", "N", "U", "A", "C", "O", "E", "A", "A", "O"]
    for i = 0 to a.count() - 1
        s = s.Replace(a[i], b[i])
    end for
    return UCase(s)
end function
