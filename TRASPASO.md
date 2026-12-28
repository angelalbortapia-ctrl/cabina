# Traspaso de Cabina

Estado al 28 de diciembre de 2026. Publicado: **v85** (gas arreglado y estilo de vuelo nuevo: cámara libre, vista de nariz `nariz.js`, barra de datos abajo; pruebas `camara.js` y `gas.js`, ojo: con `?listo` corren la versión armada, no la fuente). La **v84** (aerolínea Landorisco: diseño 6 en `pintura.js`, `marca.js`, `modelo/marca.py` —va después de `luz.py`— y `flota.bin`; hangar nuevo a medida real en `hangar.js`). La **v83** (cabinas del 737 y del King rehechas con fotos de referencia; pantallas paradas del King en `vidrio.js` con `ver`; tela 10 = borrega en `pintura.js`; la luz se hornea a 192 rayos y tarda unos 12 min por avión). La **v82** (pistas: marcas, hule, desgaste y balizas en 3D; `vuela/js/balizas.js`). La **v81** (aproximación derecha y física corregida). La **v80** (737 a la medida de los planos de Boeing, por fuera y en la cabina). La **v79** (nitidez en vuelo: el avión y la cabina ya no bajan de resolución en ninguno de los dos motores; ajuste Nitidez y texto con el motor que va). La **v78** (737 rehecho contra foto, avión y tablero más nítidos, código depurado). La **v77** (botón del tren y cambio de avión en el hangar). La **v76** (auditoría y limpieza del código). La **v75** (737 MAX 8: por fuera, cabina, física, sistemas y nueve vuelos). La **v74** (asientos de piel armados pieza por pieza, cinturones, cabina de pasajeros del King, motores con detalle). La **v73** (inicio nuevo y estilo de letrero de aeropuerto). La **v72** (los datos y a dónde ir, grandes y en todas las vistas; camino en el cielo). La **v71** (rodar a tu lugar y apagar, la cabeza se mueve al frenar, las pantallas alumbran de noche). La **v70** (los cinco de fuera al mismo nivel y el tráfico con el avión nuevo). La **v69** (AICM y Toluca armados: terminales, hangares, rayas y aviones de línea nuevos). La **v68** (la física contra la ficha). La **v67** (aviones con lámina de verdad). La **v66** (el instructor aterriza suave). La **v65** (cabina con luz y materiales de verdad, viajes con historia). La **v64** (la pantalla no se apaga al volar). La **v63** (carga y peso). La **v62** (sonido y alarmas). La **v61** (el King por dentro, arriba). La **v60** (la Cessna por dentro: techo, molduras, viseras, consola). La **v59** (siete aeropuertos para escoger, terminal y ciudad de Los Cabos, clima real en cada uno). La **v58** (botones con dos usos, piloto automático a mano, gas solo, ajustes juntos). La **v57** (aviones de ahora: 172S de pantallas, King Air 260, visión sintética, manos). La **v56** (Los Cabos con suelo aparte y vigilante; instructor con sonido de diadema). La **v55** (reflejos en pintura y vidrios, forro de la cabina). La **v54** trajo Los Cabos y México completo. La **v53** (el mando, ráfagas, cámara y «Con tu música»). Antes, la **v52** (`main`; voces nuevas y «Tu vuelo en vivo» en Roku). La v51 (`9bc6e86`) arregló el botón del asiento. La v49 (misiones) es `6e85303` y la v50 (asiento, radio, interfono, sonido y vidrio) está explicada en `README.md`.

**Rumbo nuevo (28 dic 2026): la app se pasa a Unity para la App Store. Lee `unity/LEEME.md`.** Primer objetivo: un vuelo completo AICM a Cancún en el 737, con torre, copiloto y cabina de alta calidad. La web queda como está.


La cabina (`vuela/`) está explicada módulo por módulo en `README.md`. Léelo antes de cambiar algo.

## 1. Sin confirmar

- Nada de la v35 a la v85 se ha visto por quien la programó en un iPhone real: ni fluidez, ni calor, ni sonido.
- Las voces se revisaron con un reconocedor de voz, no de oído.
- Junto al Zócalo casi no hay casas: los datos de Overture vienen sin altura ahí. Se arregla al volver a bajar edificios.

## 2. Lo que falta, en este orden

1. **Todo México:** el terreno ya está (v54, `traspaso/datos/mexico.py`, sin usar los sitios bloqueados). Falta: más aeropuertos (hoy solo Los Cabos; las pistas van fijas en los sombreadores, máximo 8), plataformas y ciudades fuera del Valle, y foto de 10 m, que sí pide `sentinel-cogs.s3...`.
2. **Carrera de piloto:** horas, licencias y aviones. `bitacora.js` ya guarda las horas de cada vuelo en `mem.libro`.
3. **El cielo de ahorita:** clima, viento y hora reales de donde está. La ubicación, solo con permiso.

## 3. Cómo se arma

- La app es JavaScript sin armador: se edita y ya.
- Solo el motor WebGPU se arma: fuente en `motor/src/*.ts`, salida en `vuela/motor/motor.js`. El armador está en `traspaso/motor/`: `npm install` y `node arma.mjs --min`. Las rutas ya son relativas.
- Los modelos se hacen con Python y Blender (`modelo/`, ver README).
- Datos del mundo: `traspaso/datos/`. `torres2.py` corrige las torres y necesita antes `ov.py` y `casas.py` (bajan de Overture los edificios de la zona, unos 2 minutos). **No vuelvas a correr `torres.py` tal cual: trae el error.** Hay que pasar `l` y `w` a entero grande antes de elevarlos al cuadrado, y escribe sobre las losas de `datos/e/`.

## 4. Cómo se prueba

- Pruebas: `node --test tests/*.test.js`.
- En navegador: sirve la raíz del repo en el puerto 8126 (`python3 -m http.server 8126`), `npm install` en `traspaso/pruebas/` y `reinicia.sh`, que abre tres navegadores en 9001 a 9003. **Hay que correrlo después de cada cambio.** Las rutas de `pruebas/` y `motor/` ya son relativas; las de `datos/` no. `reinicia.sh` solo cierra los navegadores que él abrió. Falta `pilotos.js` (lo pide `leccion.sh`).

| Guion | Para qué |
|---|---|
| `nov.sh`, `tres.sh`, `jun.sh` | Capturas de un vuelo en un segundo dado |
| `mis.sh PUERTO vuelo azar segundos` | Vuela una misión |
| `toca.js` | El asiento con toques reales |
| `fo.sh`, `fo2.sh`, `mon.sh` | Fotos de la misión y monumentos de cerca |
| `emg.sh`, `emg2.sh`, `sor.sh` | Emergencias (Cessna y King Air) y fallas sorpresa |
| `cor.sh`, `leccion.sh`, `cesv.sh`, `comv.sh` | Instructor en vivo, lecciones, rutas y vuelo completo |
| `ngp.sh`, `ngm.sh`, `tarj.sh` | Motor WebGPU: un lugar, una misión y fotos de tarjeta |
| `apg.sh`, `ng.sh`, `ng2.sh` | Motor WebGPU en el puerto 9021 (se reinicia con `apg.sh 9021 844 390`, no con `reinicia.sh`); antes cierra los otros navegadores |

Con tres tomas grandes a la vez se traba: usa 640 x 400 o menos, o dos a la vez.

## 5. Cómo se publica

1. `bash traspaso/pruebas/sube.sh 48 49` (cambia la versión en `sw.js`, `index.html`, `app.js`, `vuela/js/app.js` y `version.json`; revisa su ruta).
2. Que pasen todas las pruebas.
3. `git commit` en esta rama y `bash traspaso/publica.sh "mensaje"`: corre las pruebas y pasa a `main` sin `TRASPASO.md` ni `traspaso/`. GitHub Pages tarda unos minutos; se confirma en `version.json`.
4. Apuntar el commit anterior para poder deshacer: para quitar la v50, `6e85303`; la v49, `6b09b15`.

`TRASPASO.md` y `traspaso/` son para seguir el trabajo. Quítalos antes de pasar a `main`.

## 6. Supabase: lo que no se toca

La base se comparte con otras apps del mismo dueño.

- No tocar tablas, funciones ni tareas de las otras apps.
- No tocar el esquema `tele` ni las funciones `tele_*` (la app de la tele).
- La función `cabina` y la tarea `cabina-rec` deben seguir funcionando igual.
- Ni la v49 ni la v50 cambiaron nada en Supabase. La v52 agregó `tele.vuelo`, `tele_vuela` y `tele_vuelo` con permiso de Angel; lo demás de `tele` quedó igual.
- La app de Roku 1.1 solo se ha visto en el simulador `brs-node`, no en la tele. Angel la instala a mano desde `roku/Cabina-Roku.zip`.
- Voces: `node traspaso/voz/lista.mjs > /tmp/lista.json` y `python3 traspaso/voz/graba.py /tmp/lista.json` (unos 20 minutos).

## 7. Reglas

- Tema claro. Textos directos, en español de México, sin nada que suene hecho con IA.
- Nada de paga ni servicios nuevos.
- Nada de ejercicios de hablar ni de pedir la voz de quien la usa.
- Al abrir la app sale el menú, no el hangar, y siempre hay un botón para regresar.
- Se acomoda parado y acostado. Al inclinar el teléfono, el avión no se mueve solo.
- No debe trabarse en el iPhone: la calidad baja sola.
- No perder el avance guardado en el teléfono (`mem`).
- La Cessna y el King Air se quedan los dos. El 27 de diciembre Angel pidió aviones más realistas por dentro y por fuera: ya se pueden rehacer.
- Publicar por partes ya probadas, y decir qué no se ha visto en un iPhone real.
- Datos de aviación revisados en su fuente. Lo estimado o simulado se dice.
- Sirve para estudiar; no reemplaza a un instructor ni la información oficial.
- Audios de torre: solo con licencia que lo permita y con su crédito. LiveATC no. Nada de audios de accidentes con víctimas. Las voces simuladas no se presentan como reales.
- No copiar modelos de paga ni GPL, ni marcas de otros. Conservar los avisos de licencia (`vuela/datos/LICENCIAS.md`, `motor/`).
- Nada de estilo miniatura ni maqueta.
- No subir llaves ni datos personales: este repositorio es público.

## Aeropuertos de cerca (v69)
- `modelo/campo.py` arma `vuela/datos/campo.json` con el pavimento y los edificios que la app ya trae (lee `modelo/planos.py` y `modelo/pistas.json`). Si cambia, subir su `?m=` en `vuela/js/aeropuerto.js`.
- `modelo/linea.py` → `vuela/modelo/campo.z`: avión de línea genérico (`lin` de cerca, `linl` de lejos). Si cambia, subir el número de `abreModelo('campo.bin', 1)`.
- `vuela/js/aeropuerto.js` levanta el aeropuerto del Valle que esté a menos de 11 km y esconde los edificios del mapa que estorban (`oculta`, vía `mundo.sinCasa`).
- Los de fuera del Valle los arma `Aeropuerto.mx(a)` con los números de `aeromx.js`; todo ahí es a ojo menos las pistas. `volando(col)` da el mismo avión para el tráfico que se mueve.
- Real: calles, orillas, pistas y plantas. A ojo: forma de las terminales, puestos, hangares y torres de luz.

## Rodar a tu lugar (v71)
- `vuela/js/estaciona.js`: junta las rayas del aeropuerto y las pistas en una red, busca un frente de hangar libre y pinta la raya verde. `ruedaA` en `app.js` lo arma como un vuelo sin calificación; el botón sale en la hoja del aterrizaje.
- `Cabeza` (`sentir.js`) recibe también lo que acelera hacia adelante y los golpes de las juntas (`salta`).
- Luz de las pantallas: `cabPant` en `pintura.js`, con el lugar de cada pantalla visto desde la cámara (`pantallas()` en `app.js`). Solo de noche.

## Datos en pantalla (v72)
- `vuela/js/hud.js`: `meta()` saca el punto que sigue y lo que deberías llevar de altura y velocidad; `Hud` pinta la barra `#tira` y la flecha `#gira`; `Senda` pinta los marcos en el cielo (`mem.senda`).
- Regla de color: magenta (`--mag`) solo para "por aquí". Verde solo para "bien". Letra de los números: B612 (OFL), en `fonts/`.

## Notas de la v78
- El avión se dibuja en su propia pasada (`motor/src/encima.ts`): `mide(w, h, dpr, fino)`; el mundo baja de puntos, el avión no.
- La nariz, puertas, ventanillas, boca de motor, punta de ala y cola del 737 salieron de medir una foto: se despeja dónde estaba la cámara y se comparan las orillas. La cabina va `DC` = .45 m adelante de sus medidas de origen.
- `poda.mjs` avisa de nombres sin declarar (así se coló la falla del tren) y quita lo que nadie usa con `--quita`. `tren.js` toca los botones de verdad. Correr los dos antes de publicar.
