' Pide una dirección y regresa { ok, code, j }. Solo se usa dentro de tareas, nunca en la pantalla.
function trae(url as string, espera = 9000 as integer, cuerpo = "" as string, clave = "" as string) as object
    x = CreateObject("roUrlTransfer")
    p = CreateObject("roMessagePort")
    x.SetMessagePort(p)
    x.SetUrl(url)
    if Left(url, 5) = "https" then x.SetCertificatesFile("common:/certs/ca-bundle.crt")
    x.EnableEncodings(true)
    x.AddHeader("User-Agent", "Cabina/1.0 (app personal; datos abiertos)")
    x.AddHeader("Accept", "application/json")
    if clave <> ""
        x.AddHeader("apikey", clave)
        x.AddHeader("Authorization", "Bearer " + clave)
    end if
    if cuerpo <> ""
        x.AddHeader("Content-Type", "application/json")
        va = x.AsyncPostFromString(cuerpo)
    else
        va = x.AsyncGetToString()
    end if
    if not va then return { ok: false, code: -1, j: invalid }
    msg = wait(espera, p)
    if type(msg) <> "roUrlEvent"
        x.AsyncCancel()
        return { ok: false, code: 0, j: invalid }
    end if
    c = msg.GetResponseCode()
    if c < 200 or c > 299 then return { ok: false, code: c, j: invalid }
    s = msg.GetString()
    j = invalid
    if s <> invalid and s <> "" then j = ParseJson(s)
    return { ok: j <> invalid, code: c, j: j }
end function
