' El iPhone manda desde Cabina: deja una orden en Supabase y la tele la recoge. No viaja ninguna ubicación.
sub init()
    m.top.functionName = "corre"
end sub

function rpc(nom as string, d as object) as object
    return trae(m.f.rpc + nom, 9000, FormatJson(d), m.f.clave)
end function

sub corre()
    m.f = fuentes()
    tv = guardado("tv")
    if tv = ""
        tv = LCase(CreateObject("roDeviceInfo").GetRandomUUID())
        guarda("tv", tv)
    end if
    hay = guardado("enlace") = "si"
    m.top.enlazado = hay
    p = CreateObject("roMessagePort")
    m.top.observeField("abre", p)
    m.top.observeField("suelta", p)
    desde = -1 : esperando = 0 : fallas = 0
    while true
        cada = 0
        if hay then cada = 4000
        if esperando > 0 then cada = 2500
        if fallas > 2 then cada = 20000
        msg = wait(cada, p)
        if type(msg) = "roSGNodeEvent"
            if msg.getField() = "abre"
                r = rpc("tele_abre", { p_tv: tv })
                if r.ok and txt(r.j.codigo) <> ""
                    m.top.codigo = { ok: true, codigo: r.j.codigo }
                    esperando = 260
                else
                    m.top.codigo = { ok: false }
                end if
            else
                rpc("tele_suelta", { p_tv: tv })
                guarda("enlace", "") : hay = false : esperando = 0
                m.top.enlazado = false
            end if
        else
            if esperando > 0 then esperando = esperando - 1
            r = rpc("tele_lee", { p_tv: tv, p_desde: desde })
            if r.ok
                fallas = 0
                if r.j.enlazada = true and not hay
                    hay = true : guarda("enlace", "si")
                    m.top.enlazado = true
                end if
                if r.j.enlazada = true and esperando > 0 and r.j.nueva = true
                    esperando = 0
                    m.top.enlazado = true
                end if
                if r.j.n <> invalid
                    ' la primera lectura solo dice en qué orden va: no repite lo de ayer
                    if desde >= 0 and r.j.n > desde and r.j.o <> invalid then m.top.orden = r.j.o
                    desde = r.j.n
                end if
            else
                fallas = fallas + 1
            end if
        end if
    end while
end sub
