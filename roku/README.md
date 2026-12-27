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
`tele.js` en la web y `supabase/tele.sql`. La tele pide un código de seis letras que dura diez minutos; el iPhone lo escribe o lee el QR. Viaja qué avión se tocó y, si vuelas en el simulador, la posición del avión del juego. Para quitarlo: `drop schema tele cascade` y las siete funciones `public.tele_*`.

## Tu vuelo en vivo
`components/Vuelo.*` pinta lo que manda `vuela/js/entele.js`. Con un vuelo en pantalla la tele pregunta cada 1.7 segundos; sin vuelo, cada 4. Prueba: `node arma/prueba/vuelo.mjs` hace un vuelo de mentira y `manda-vuelo.js` se lo pasa al simulador.


## Límites
El tablero es lo que alcanza a ver el radar, no el horario oficial. Las posiciones vienen de redes de aficionados y pueden ir unos segundos atrás.
