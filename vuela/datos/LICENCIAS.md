# De dónde salen estos datos

- `suelo.webp`, `s/`: contienen datos Copernicus Sentinel-2 modificados (6 de diciembre de 2026; huecos del 1 de diciembre y otras fechas). Uso libre con crédito.
- `relieve.webp`: Terrain Tiles (Mapzen, alojado por AWS Open Data), con datos de SRTM, GMTED2010 e INEGI, entre otros.
- `mx/`, `lejos.png`, `lejos.webp`: relieve de «Global Map - Global version - Version 2», Geospatial Information Authority of Japan e ISCGM (github.com/globalmaps); color de Blue Marble: Next Generation, NASA Earth Observatory (R. Stöckli), dominio público, aclarado y con la costa retocada. Los hace `traspaso/datos/mexico.py`.
- `mx/urbe.json`: mancha urbana de Natural Earth 1:10m (dominio público), simplificada. Pistas y frecuencias: OurAirports (dominio público).
- `e/`, `torres2.bin`, `n/`, `aero/`, `aero.json`, `capas.webp`: derivados de Overture Maps Foundation (diciembre de 2026), con datos de © colaboradores de OpenStreetMap, Microsoft y Google. Base de datos bajo la licencia abierta ODbL 1.0: https://opendatacommons.org/licenses/odbl/1-0/
- `nubes-*.webp`: hechas para esta app.
- `voz2/`: voces sintéticas hechas para esta app con Supertonic 3 de Supertone (pesos con licencia OpenRAIL-M, que deja publicar los audios; código MIT). No son de personas ni de controladores reales.
- `voz2/avion.bin`: los avisos del avión en inglés, sintéticos, hechos con Kokoro 82M v1.0 (Apache 2.0). No son grabaciones del equipo real.
- `son1/lycoming.bin`: a partir de «Helicopter interior of a Robinson», de geoffvt (freesound.org, sonido 862786), CC0 1.0.

## Texturas de la cabina (`vuela/img/telas.webp`)

Piel, telas y metal: Leather05, Fabric02, Fabric03 y Metal07 de cc0textures.com (hoy ambientCG), CC0 1.0. Se tomaron de la copia que trae github.com/yuki-koyama/blender-cli-rendering; de ese repositorio no se usa código. Plástico y alfombra: mapas 0018 y 0028 del paquete `@pmndrs/assets`, CC0 1.0.

## Frases del viaje con historia (`vuela/datos/voz2/viaje.bin`)

Hechas con el mismo modelo y la misma licencia que el resto de `voz2` (Supertonic 3). Son voces simuladas.
- `campo.json`: derivado de lo mismo (calles, orillas y plantas); la forma de las terminales y los puestos son hechos para esta app.
