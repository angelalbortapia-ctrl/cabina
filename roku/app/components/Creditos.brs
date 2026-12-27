sub init()
    g = m.top.findNode("hoja")
    m.ti = eti(g, 96, 72, 1500, letra("Inter-600", 56)) : m.ti.text = "De dónde salen los datos"
    m.l = []
    f1 = letra("Inter-600", 30) : f2 = letra("Inter-400", 30)
    x = [
        ["Aviones", "airplanes.live, adsb.fi y adsb.lol: antenas de aficionados. Uso personal, no comercial."]
        ["Rutas", "adsb.lol y adsbdb, por número de vuelo. Son estimadas: un vuelo puede cambiar de destino."]
        ["Fotos", "planespotters.net, con el nombre de quien la tomó."]
        ["Clima", "Reporte METAR de aviationweather.gov (NOAA)."]
        ["Mapa", "Calles y agua de Overture Maps, © colaboradores de OpenStreetMap (ODbL). Relieve de Terrain Tiles (Mapzen en AWS). Costa y carreteras lejanas de Natural Earth."]
        ["Aeropuertos", "OurAirports, dominio público."]
        ["Letra", "Inter y JetBrains Mono, licencia OFL."]
    ]
    y = 188
    for each q in x
        a = eti(g, 96, y, 300, f1) : a.text = q[0]
        b = eti(g, 400, y, 1400, f2) : b.wrap = true : b.text = q[1]
        m.l.push({ a: a, b: b })
        y = y + 84
        if Len(q[1]) > 95 then y = y + 44
    end for
    m.pie = eti(g, 96, 960, 1700, f2) : m.pie.text = "No sirve para navegar ni para saber si tu vuelo va a tiempo. Cualquier botón regresa."
end sub

sub alTema()
    t = m.top.tema
    m.top.findNode("fondo").color = t.fondo : m.ti.color = t.tinta : m.pie.color = t.tinta2
    for each q in m.l
        q.a.color = t.tinta : q.b.color = t.tinta2
    end for
end sub
