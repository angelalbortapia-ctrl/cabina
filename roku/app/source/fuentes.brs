' De dónde salen los datos. Las pruebas cambian solo este archivo.
function fuentes() as object
    sb = "https://amloxigjxnyhikfyoqae.supabase.co"
    return {
        trafico: [
            { n: "airplanes.live", u: "https://api.airplanes.live/v2/point/{la}/{lo}/{r}", h: "https://api.airplanes.live/v2/hex/{hex}" }
            { n: "adsb.fi", u: "https://opendata.adsb.fi/api/v3/lat/{la}/lon/{lo}/dist/{r}", h: "https://opendata.adsb.fi/api/v2/hex/{hex}" }
            { n: "adsb.lol", u: "https://api.adsb.lol/v2/point/{la}/{lo}/{r}", h: "https://api.adsb.lol/v2/hex/{hex}" }
        ]
        clima: "https://aviationweather.gov/api/data/metar?ids=MMMX,MMTO,MMSM&format=json"
        cabina: sb + "/functions/v1/cabina"
        rpc: sb + "/rest/v1/rpc/"
        ' Clave pública de la app, la misma que ya trae Cabina en la web: solo deja llamar funciones abiertas.
        clave: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFtbG94aWdqeG55aGlrZnlvcWFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5NTE3NzAsImV4cCI6MjExMjUyNzc3MH0.0a5SRoJ99h-7galmSHGHQqHOPWeQ6vbYG79bgz723JQ"
        web: "https://angelalbortapia-ctrl.github.io/cabina/"
    }
end function
