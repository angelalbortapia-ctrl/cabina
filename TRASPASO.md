# Traspaso de Cabina

Estado al 27 de diciembre de 2026. Lo publicado es la **v48** (`main`, commit `6b09b15`). Esta rama, `traspaso-cabina`, trae encima la **v49 a medias**: no está publicada y `version.json` sigue en 48.

La cabina (`vuela/`) está explicada módulo por módulo en `README.md`. Léelo antes de cambiar algo.

## 1. Hecho y sin publicar (v49)

- `vuela/js/misiones.js`: cuatro misiones y el grupo «Misiones» en `casa.js`.
  - `m-corazon`: King Air, de noche y con lluvia, a Puebla con reloj de 10 minutos.
  - `m-nevado`: buscar un destello en el Nevado, marcarlo y soltar una caja.
  - `m-medicinas`: tres cajas en paracaídas sobre tres cruces, con viento.
  - `m-fotos`: cuatro fotos de la ciudad con encuadre; se guardan en el teléfono.
- En `app.js`: botón de la misión (`K.accion`), visor y foto (`K.visor`, `K.enVisor`, `K.foto`, `sacaFoto`, `guardaFoto`) y cosas en el mundo (`K.cosas`).
- `vuela/js/monumentos.js`: Ángel, Zócalo, Catedral, Palacio, las dos basílicas, Estadio Azteca, Castillo de Chapultepec y Monumento a la Revolución. Son modelos sencillos, a tamaño aproximado. `enMonumento` quita las cajas del mapa que se encimaban.
- **Torres corregidas.** Desde la v18 las torres de la ciudad salían flacas como postes: el largo y el ancho se guardaron con desborde de un byte (`l*l` en `uint8`). Se volvieron a medir con los datos de Overture; las 7,312 medidas viejas cuadran con ese error, y quedaron 7,297 (se quitaron las de menos de 4 m de ancho). El archivo ahora es `vuela/datos/torres2.bin`. **El nombre nuevo es a propósito:** la app guarda `datos/` en el teléfono, y con el mismo nombre se quedaría el viejo. Cambiado en `vuela/js/ciudad.js` y `motor/src/ciudad.ts`; `vuela/motor/motor.js` ya está rearmado.

### Qué se probó y qué no

- 82 de 82 pruebas pasan (`node --test tests/*.test.js`). Las misiones todavía **no tienen pruebas propias**.
- Volado por un piloto de prueba: `m-corazon` hasta aterrizar (después se le bajó la velocidad de inicio y el tiempo, y no se repitió), `m-nevado` dos veces (cajas a 78 y 87 m), `m-medicinas` completa (202, 84 y 25 m).
- `m-fotos`: se probó tomar una foto y la hoja final; **no se voló completa**.
- Torres y monumentos se vieron en el motor de respaldo (WebGL). **No se han visto en el motor nuevo (WebGPU)**, que es el que usa un iPhone con iOS 26.
- Nada de la v35 a la v49 está confirmado en un iPhone real: ni fluidez, ni calor, ni sonido.

## 2. Lo que falta, en este orden

1. **Terminar y publicar la v49.**
   - Hacer las imágenes de tarjeta `vuela/img/v-m-corazon.webp`, `v-m-nevado.webp`, `v-m-medicinas.webp` y `v-m-fotos.webp` (480 x 300). Sin ellas las tarjetas salen con la imagen rota.
   - Ver torres, monumentos, humo, cruces y cajas en WebGPU (`ng.sh` y luego `ng2.sh`).
   - Volar `m-fotos` completa y repetir `m-corazon`.
   - Pruebas de `caeCaja`, `adelanta` y `califFoto`; revisar que las torres con su tamaño real no bajen la fluidez.
   - Sección en `README.md`, subir a 49 y publicar.
2. **Todo México:** terreno y aeropuertos reales del país.
3. **Carrera de piloto:** horas, licencias y aviones. `bitacora.js` ya guarda las horas de cada vuelo en `mem.libro`.
4. **El cielo de ahorita:** clima, viento y hora reales de donde está. La ubicación, solo con permiso.

El punto 1 va primero, y que lo que ya hay corra bien en su iPhone va antes que los puntos 2 a 4.

## 3. Cómo se arma

- La app es JavaScript sin armador: se edita y ya.
- Solo el motor WebGPU se arma: fuente en `motor/src/*.ts`, salida en `vuela/motor/motor.js`. El armador está en `traspaso/motor/`: `npm install` y `node arma.mjs --min`. **Tiene rutas fijas** (`/home/claude/cabina` y `/home/user/motor`): cámbialas.
- Los modelos se hacen con Python y Blender (`modelo/`, ver README).
- Datos del mundo: `traspaso/datos/`. `torres2.py` corrige las torres y necesita antes `ov.py` y `casas.py` (bajan de Overture los edificios de la zona, unos 2 minutos). **No vuelvas a correr `torres.py` tal cual: trae el error.** Hay que pasar `l` y `w` a entero grande antes de elevarlos al cuadrado, y escribe sobre las losas de `datos/e/`.

## 4. Cómo se prueba

- Pruebas: `node --test tests/*.test.js`.
- En navegador: sirve la raíz del repo en el puerto 8126 (`python3 -m http.server 8126`), `npm install` en `traspaso/pruebas/` y `reinicia.sh`, que abre tres navegadores en 9001 a 9003. **Hay que correrlo después de cada cambio.** Los guiones traen la ruta fija `/home/user/pw`: cámbiala. `reinicia.sh` cierra todos los procesos `chromium` de la máquina.

| Guion | Para qué |
|---|---|
| `nov.sh`, `tres.sh`, `jun.sh` | Capturas de un vuelo en un segundo dado |
| `mis.sh PUERTO vuelo azar segundos` | Vuela una misión |
| `fo.sh`, `fo2.sh`, `mon.sh` | Fotos de la misión y monumentos de cerca |
| `emg.sh`, `emg2.sh`, `sor.sh` | Emergencias (Cessna y King Air) y fallas sorpresa |
| `cor.sh`, `leccion.sh`, `cesv.sh`, `comv.sh` | Instructor en vivo, lecciones, rutas y vuelo completo |
| `apg.sh`, `ng.sh`, `ng2.sh` | Motor WebGPU en el puerto 9021; antes cierra los otros navegadores |

Con tres tomas grandes a la vez se traba: usa 640 x 400 o menos, o dos a la vez.

## 5. Cómo se publica

1. `bash traspaso/pruebas/sube.sh 48 49` (cambia la versión en `sw.js`, `index.html`, `app.js`, `vuela/js/app.js` y `version.json`; revisa su ruta).
2. Que pasen todas las pruebas.
3. Pasar a `main`. GitHub Pages publica desde ahí y tarda unos minutos; se confirma en `version.json`.
4. Apuntar el commit anterior para poder deshacer. Hoy, para quitar la v49, el punto es `6b09b15`; para quitar la v48, `fabcf91`.

`TRASPASO.md` y `traspaso/` son para seguir el trabajo. Quítalos antes de pasar a `main`.

## 6. Supabase: lo que no se toca

La base se comparte con otras apps del mismo dueño.

- No tocar tablas, funciones ni tareas de las otras apps.
- No tocar el esquema `tele` ni las funciones `tele_*` (la app de la tele).
- La función `cabina` y la tarea `cabina-rec` deben seguir funcionando igual.
- La v49 no necesita ningún cambio en Supabase.

## 7. Reglas

- Tema claro. Textos directos, en español de México, sin nada que suene hecho con IA.
- Nada de paga ni servicios nuevos.
- Nada de ejercicios de hablar ni de pedir la voz de quien la usa.
- Al abrir la app sale el menú, no el hangar, y siempre hay un botón para regresar.
- Se acomoda parado y acostado. Al inclinar el teléfono, el avión no se mueve solo.
- No debe trabarse en el iPhone: la calidad baja sola.
- No perder el avance guardado en el teléfono (`mem`).
- La Cessna y el King Air se quedan los dos. El avión por fuera ya gustó: no rehacerlo.
- Publicar por partes ya probadas, y decir qué no se ha visto en un iPhone real.
- Datos de aviación revisados en su fuente. Lo estimado o simulado se dice.
- Sirve para estudiar; no reemplaza a un instructor ni la información oficial.
- Audios de torre: solo con licencia que lo permita y con su crédito. LiveATC no. Nada de audios de accidentes con víctimas. Las voces simuladas no se presentan como reales.
- No copiar modelos de paga ni GPL, ni marcas de otros. Conservar los avisos de licencia (`vuela/datos/LICENCIAS.md`, `motor/`).
- Nada de estilo miniatura ni maqueta.
- No subir llaves ni datos personales: este repositorio es público.
