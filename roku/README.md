# Cabina en la tele (Roku)

App de uso personal para Roku, hecha con BrightScript y SceneGraph. No está en la tienda: se instala con el modo de desarrollador.

- `app/`: el código que va en la tele. `arma/arma.sh` hace `Cabina-Roku.zip`. Si la tele ya tiene esa versión, hay que subir `build_version` en `app/manifest`.
- `arma/`: lo que pinta los mapas y las siluetas, y en `prueba/` el simulador con el que se probó (paquetes `brs-node`, `brs-scenegraph` y `brighterscript`).

## Qué pide y a quién
- Aviones: la tele lee sola airplanes.live; si no contesta, adsb.fi y luego adsb.lol. Cada 6 segundos y siempre con centro en el AICM.
- Clima: METAR de aviationweather.gov.
- Rutas y fotos: la función `cabina` que ya usa la app web. La foto lleva crédito de su autor en planespotters.net. La ruta sale del número de vuelo y se marca «estimada».
- Mapas: Overture Maps y OpenStreetMap (ODbL), relieve de Terrain Tiles, Natural Earth y pistas de OurAirports. Van pintados dentro del paquete.
- Letras: Inter y JetBrains Mono (licencia OFL, en `app/fonts/`).

## La zona de la casa
Se escoge en la tele y se guarda solo ahí. Ninguna petición la lleva: las distancias se calculan en la tele.

## El iPhone maneja la tele
`tele.js` en la web y `supabase/tele.sql`. La tele pide un código de seis letras que dura diez minutos; el iPhone lo escribe o lee el QR. Solo viaja qué avión se tocó. Para quitarlo: `drop schema tele cascade` y las cinco funciones `public.tele_*`.

## Límites
El tablero es lo que alcanza a ver el radar, no el horario oficial. Las posiciones vienen de redes de aficionados y pueden ir unos segundos atrás.
