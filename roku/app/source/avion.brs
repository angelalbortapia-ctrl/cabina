' Lo que Cabina sabe de un avión: nombre, familia, fase, pista a la que va y a qué aeropuerto pertenece.
function tablas() as object
    return { al: lee("datos_aerolineas.json"), ti: lee("datos_tipos.json"), co: lee("datos_colores.json"), ap: lee("datos_aeropuertos.json") }
end function

function esLinea(cs as string) as boolean
    if Len(cs) < 4 then return false
    for i = 1 to 3
        c = Asc(Mid(cs, i, 1))
        if c < 65 or c > 90 then return false
    end for
    d = Asc(Mid(cs, 4, 1))
    return d >= 48 and d <= 57
end function

function aerolinea(tb as object, cs as string) as string
    if not esLinea(cs) then return ""
    v = tb.al[Left(cs, 3)]
    if v = invalid then return ""
    return v
end function

function tipoNombre(tb as object, t as string, des = "" as string) as string
    v = tb.ti[t]
    if v <> invalid then return v
    if des <> "" then return bonito(des)
    if t <> "" then return t
    return "Tipo sin dato"
end function

' "AIRBUS A-320" -> "Airbus A-320"
function bonito(s as string) as string
    o = "" : ini = true
    for i = 1 to Len(s)
        c = Mid(s, i, 1)
        if c = " " or c = "-" or c = "/"
            ini = true : o = o + c
        else if ini
            o = o + UCase(c) : ini = false
        else
            o = o + LCase(c)
        end if
    end for
    return o
end function

function empieza(t as string, lista as object) as boolean
    for each x in lista
        if Left(t, Len(x)) = x then return true
    end for
    return false
end function

' Misma tabla que siluetas.js
function familia(t as string, cat as string) as string
    if empieza(t, ["A38"]) then return "a380"
    if empieza(t, ["B74", "A34", "A124", "AN12", "AN22", "K35R", "C5M"]) then return "cuatri"
    if empieza(t, ["A33", "A35", "B76", "B77", "B78", "A30", "A31", "MD11", "DC10", "IL96", "KC10", "KC46"]) and not empieza(t, ["A318", "A319"]) then return "pesado"
    if t = "C17" then return "pesado"
    if empieza(t, ["B75"]) then return "b757"
    if empieza(t, ["F15", "F16", "F18", "FA18", "F22", "F35", "EUFI", "RFAL", "T38", "AV8", "L39", "M346", "T50"]) or t = "F5" then return "caza"
    if cat = "A7" or empieza(t, ["B06", "B407", "B412", "B429", "B505", "EC", "AS3", "AS5", "AS6", "S76", "S92", "UH", "R44", "R22", "R66", "A109", "A119", "A139", "A169", "H60", "H47", "MI"]) then return "heli"
    if empieza(t, ["CRJ", "E135", "E145", "E45X", "F100", "F70", "MD8", "MD9", "DC9", "B712"]) then return "rjet"
    if empieza(t, ["E17", "E19", "E75", "E29", "BCS", "A22"]) then return "ejet"
    if empieza(t, ["C25", "C50", "C51", "C52", "C55", "C56", "C6", "C70", "C75", "LJ", "GLF", "GL5", "GL7", "GLEX", "GALX", "CL3", "CL6", "F2T", "F90", "FA", "E35", "E5", "HDJ", "H25", "PC24", "SF50", "PRM", "G150", "G280"]) then return "ejecutivo"
    if empieza(t, ["AT4", "AT7", "DH8", "SF34", "B190", "JS3", "C130", "C30J", "C295", "CN35", "D228", "BE20", "BE30", "B350", "BE9", "SW4", "E120", "L410", "P180"]) then return "helice"
    if cat = "A1" or empieza(t, ["C15", "C17", "C18", "C20", "C21", "C31", "C34", "C42", "PC12", "PC6", "BE3", "BE5", "BE6", "P28", "PA", "SR2", "DA4", "DA6", "TBM", "P46", "M20", "AA5", "GA8"]) then return "ligera"
    if cat = "A5" then return "pesado"
    if cat = "A2" then return "ejecutivo"
    return "jet"
end function

' Va en final a una pista: { ap, pista, d } o invalid. Igual que aproximacion() de nucleo.js.
function enFinal(aps as object, p as object) as dynamic
    if not esNum(p.al) or p.al < 0 or not esNum(p.gs) or not esNum(p.tr) then return invalid
    if p.gs < 60 then return invalid
    if esNum(p.vs) and p.vs > 400 then return invalid
    mejor = invalid : ms = 999
    for each k in aps
        a = aps[k]
        if Abs(a.la - p.la) < 0.35 and Abs(a.lo - p.lo) < 0.4
            for each w in a.w
                for e = 0 to 1
                    cla = w[3 + e * 2] : clo = w[4 + e * 2] : h = norm360(w[7] + 180 * e)
                    d = distKm(cla, clo, p.la, p.lo)
                    alt = p.al - a.e
                    if d < 28 and d > 0.3 and alt < 6500 and alt > -400
                        dv = Abs(adiff(rumbo(cla, clo, p.la, p.lo), h + 180))
                        tk = Abs(adiff(p.tr, h))
                        if dv <= 9 and tk <= 40 and dv + tk / 6 < ms
                            ms = dv + tk / 6
                            mejor = { ap: k, pista: w[e], d: d }
                        end if
                    end if
                end for
            end for
        end if
    end for
    return mejor
end function

function faseTxt(p as object, elev = 7316 as integer) as object
    if p.al = invalid then return { t: "Sin altitud", k: "crucero" }
    if p.al < 0 then return { t: "En tierra", k: "tierra" }
    ag = p.al - elev
    v = 0
    if esNum(p.vs) then v = p.vs
    if v >= 300
        if ag < 3000 then return { t: "Despegando", k: "sube" }
        return { t: "Subiendo", k: "sube" }
    end if
    if v <= -300
        if ag < 4000 then return { t: "En aproximación", k: "baja" }
        return { t: "Bajando", k: "baja" }
    end if
    if ag < 4000 then return { t: "Nivelado, bajo", k: "crucero" }
    return { t: "En crucero", k: "crucero" }
end function

' La ruta sale del número de vuelo, no del avión: se descarta si no cuadra con dónde va (rutaCreible de nucleo.js).
function rutaCreible(p as object, r as object) as boolean
    o = r.o : d = r.d
    if not esNum(o.la) or not esNum(d.la) then return true
    tot = distKm(o.la, o.lo, d.la, d.lo) : a = distKm(o.la, o.lo, p.la, p.lo) : b = distKm(p.la, p.lo, d.la, d.lo)
    if tot < 2 then return true
    if a < 74 or b < 74 then return true
    if tot > 110 and (a + b) / tot > 1.35 then return false
    if esNum(p.tr) and esNum(p.gs) and p.gs > 120
        if Abs(adiff(p.tr, rumbo(p.la, p.lo, d.la, d.lo))) > 120 and b > 280 then return false
    end if
    return true
end function

function codigoAp(a as object) as string
    if txt(a.a) <> "" then return a.a
    return txt(a.i)
end function

function ciudadAp(a as object) as string
    c = txt(a.c)
    k = codigoAp(a)
    if k = "MEX" or k = "NLU" or c = "Mexico City" or c = "Ciudad de Mexico" then c = "Ciudad de México"
    if k = "TLC" then c = "Toluca"
    if c = "Cancun" then c = "Cancún"
    if c = "Queretaro" then c = "Querétaro"
    if c = "Merida" then c = "Mérida"
    if c = "" then c = txt(a.n)
    return c
end function
