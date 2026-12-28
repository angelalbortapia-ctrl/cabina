# Cabina

Radar de vuelos en vivo y escuela de piloto privado (AFAC), como app web para iPhone.

- **Radar:** aviones cercanos con ruta, altitud, velocidad, foto y trayectoria. Avisos por tipo de avión, vuelos que sigues, emergencias, militares, helicópteros o cercanía. Bitácora de avistamientos con exportación a CSV.
- **Escuela:** 9 materias del temario de piloto privado, tarjetas con repaso espaciado, quizzes, simulacro de 50 preguntas, METAR y TAF en vivo con decodificación, y calculadoras (viento cruzado, altitud densidad, triángulo de viento, conversiones).

La ubicación solo se usa si la activas y mientras la app está abierta. Nunca se guarda ni se envía a ningún servidor propio: solo se usa para pedir los aviones cercanos.

## Fuentes y créditos
- Datos ADS-B: [airplanes.live](https://airplanes.live), [adsb.fi](https://adsb.fi) y [adsb.lol](https://adsb.lol) (uso personal, no comercial).
- Aeronaves y rutas: [adsbdb](https://www.adsbdb.com) y la API de rutas de adsb.lol.
- Fotos: [Planespotters.net](https://www.planespotters.net), con el crédito de cada fotógrafo.
- Clima: [aviationweather.gov](https://aviationweather.gov) (NOAA).
- Mapa: [MapLibre GL JS](https://maplibre.org) (BSD-3, ver `vendor/MAPLIBRE-LICENSE.txt`), mosaicos de [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://openmaptiles.org) y © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright).
- Temario: Reglamento para la expedición de permisos, licencias y certificados de capacidad del personal técnico aeronáutico (DOF, 30-08-2023), contrastado con OACI Anexo 1 y FAA PHAK.

No sirve para navegación real ni para planear vuelos.

`supabase/cabina/index.ts` es el código de la función que lee las fuentes de datos (solo lectura, no guarda nada).

## Vuela

`vuela/` es un simulador de una Cessna 172S sobre el Valle de México, en su propia página. Modelo de vuelo propio (`js/vuelo.js`), dibujado con three.js (MIT, en `lib187/`), foto de satélite Sentinel-2 del 6 de diciembre de 2026 (contiene datos Copernicus Sentinel modificados, 2026), relieve de Terrain Tiles (Mapzen en AWS), lejanía © DLR/ESA Copernicus DEM GLO-90 y edificios, calles y plataformas de Overture Maps (© colaboradores de OpenStreetMap, Microsoft y Google; ODbL, ver `vuela/datos/LICENCIAS.md`). Los aviones y el viento salen de la misma función que usa el radar; si no hay señal, usa vuelos grabados. Los aterrizajes se guardan en `localStorage` (`cabina-vuela`) y entran en el respaldo. Pruebas del modelo contra el manual: `node vuela/pruebas/manual.mjs`. El avión está en `js/cessna.js` y el tablero en `js/tablero.js`; hay cinco cámaras (tecla V) y siete vuelos, con circuito completo y recuperación de pérdida.

## Tu vuelo de hoy

`#esc-hoy` junta todo en un vuelo: reporte real de Toluca, Puebla o Cuernavaca (se turnan por día), pista, decisión de salir, carga, radio, un circuito en Vuela y el repaso con la lección que toca. La lógica va sin pantalla en `plan.js` (pruebas en `tests/plan.test.js`), las pantallas en `hoy.js` y el vuelo en `vuela/?v=hoy`, que lee el plan de `localStorage` (`cabina-hoy`) y deja ahí el resultado. La carrera y el ascenso salen de `vuela/js/rinde.js`, que despega el mismo modelo de vuelo sin dibujarlo.

## Lecciones que se vuelan

Seis lecciones terminan en un vuelo (tabla `VUELA` en `escuela.js`). La escuela abre `vuela/?v=<vuelo>&l=<lección>`, Vuela guarda el resultado en `cabina-lecvuelo` y regresa a la lección. El de viento cruzado es el único con pedales (`apo.ped`): el pie pide cuánto atravesar el avión y las alas ya no se nivelan solas. La lección «Viento cruzado» sale del *Airplane Flying Handbook* de la FAA (FAA-H-8083-3C, cap. 9) y del manual del 172S.

## Súbete a un avión

`vuela/?ir=<hex>` pone la cámara en la cabina de un avión del radar (`vuela/js/ir.js`). Posición, altitud, velocidad, trayectoria y ascenso son los que manda el avión, con unos segundos de atraso para ir siempre entre dos lecturas. El alabeo y el cabeceo no los manda nadie: se calculan con el viraje y la subida, y el tablero los marca «estimado». Solo funciona dentro de la caja con ciudad y relieve de detalle (18.02 a 19.98 N, 97.52 a 100.48 O); fuera de ahí la ficha del radar lo dice.

## La Escuela en tres partes

`home()` en `escuela.js` tiene Hoy (el vuelo del día y lo que toca), Lecciones (materias) y Examen (simulacro, oral, errores, competencias y ruta). Las herramientas sueltas viven en la tabla `UTIL`: cada una sale en su materia, al final de las lecciones donde se usa y en «Herramientas», al pie de Lecciones. El botón de regreso vuelve a la materia o lección desde la que se abrió (`VOLVER`).

## v24: el hangar y volar desde adentro
- **Hangar** (`vuela/js/hangar.js`, `casa.js`): Cabina abre en `vuela/` una vez por sesión (guion al inicio de `index.html`; `cabina-abre = radar` lo apaga, y se apaga solo si el aparato no puede con el 3D). El clima es el METAR de Toluca; las nubes se dibujan según cuánto cielo tapan. Fotos en `vuela/img/`, sacadas del mismo simulador.
- **Cabina acostada**: en un teléfono parado la pantalla del vuelo se gira con CSS (`html.giro`); `L2()` y `caja()` traducen los toques. `html.acostado` hace las veces de la media query.
- **Repetición** (`repite.js`): graba a 5 Hz. La trayectoria ideal la vuela `Piloto` en segundo plano con el mismo avión y viento, sin ráfagas (`nuevaSombra`).
- **Instructor** (`instructor.js`, `piloto.js`): enseña, suelta y toma los mandos; 8 puntos por vez. Se apaga en Ajustes del vuelo.
- **Destinos** (`rutas.js`): puntos elegidos buscando el paso más bajo sobre el relieve. El piloto automático va a 8x.
- **Carrera** (`carrera.js`): cuatro pasos, guardados en `cabina-vuela.carrera`.

## v85 (28 dic 2026): Gas arreglado, cámara libre y vista de nariz

- El gas: si volaba el automático o el instructor, moverlo no hacía nada. Ahora tomas el mando y te lo dice.
- Junto a la palanca de gas sale lo que da el motor: rpm, par o N1.
- El paseo sobre la ciudad arranca parejo, con el gas justo para su velocidad. La Cessna ya no marca 620 rpm sin gas en el aire.
- Cámara libre: gira con un dedo y ahí se queda, con dos te acercas o te recorres, y Centrar vista la regresa.
- Vista de nariz: el paisaje completo con velocidad, altura, cabeceo, hacia dónde vas y mapa encima.
- Datos en una barra delgada abajo y botones con dibujo a un lado; se marcan en naranja mientras algo se mueve.

## v84 (28 dic 2026): Landorisco y hangar nuevo

- Landorisco: los tres aviones traen la pintura de la aerolínea, con cola de facetas, nombre y emblema. Se puede cambiar en Pintura.
- Hangar nuevo en Toluca, donde cabe un 737 completo. Se ven los tres aviones juntos y nada cambia de tamaño al escoger otro.
- Medidas contra ficha: al King Air 260 le faltaba medio metro de ala. Los botones traen las siluetas a escala.

## v83 (28 dic 2026): Cabinas del 737 y del King

- Cabina del 737 MAX 8 con los colores y el acomodo de las fotos: gris azulado, capelo negro, tablero del techo más adelante, asas, brújula en el poste, asientos con borrega y radios con números.
- Cabina del King Air como la Pro Line 21: tres pantallas paradas, avisos rojos en el capelo, radio al centro, relojes redondos, volante de cuernos con reloj y piel miel.
- La luz de adentro se volvió a calcular en los dos aviones.

## v82 (28 dic 2026): Pistas más reales

- Pistas repintadas en los dos motores: hule negro por donde ruedan los aviones, juntas, sellos y pintura gastada; las rayas ya no se borran de lejos.
- Marcas en su lugar: doce franjas de umbral, número con la letra del lado del umbral, visada a 300 m y zona de toque a los dos lados.
- Balizas en 3D en todos los aeropuertos: luces de orilla, umbral y final, postes de aproximación y cajas del PAPI. El tamaño va a ojo.

## v81 (28 dic 2026): aproximación derecha y física

- Aproximación: la cámara de la cabina miraba 7 a 10 grados a la derecha y por eso la pista salía chueca; ya mira al frente. El túnel se tendía desde el avión; ahora está clavado sobre el eje de la pista a 3 grados (`Senda` y `senda3` en `hud.js`) y en la final reemplaza a los aros.
- Las finales empiezan hechas (`finalYa`): en el eje, bajando a 3 grados, con flaps, a su velocidad, compensado y ya atravesado si hay viento cruzado. `Avion.asienta()` resuelve el equilibrio.
- 737: a fondo a 35,000 pies pasaba de 600 nudos; ya hay resistencia por Mach y el empuje cae más con la altura. `ficha.mjs` ya lo revisa contra los datos de SKYbrary del 737-800.
- Mandos: se ponen duros con la velocidad (`vA`) y cada avión gira a su ritmo (`lim`): el 737 levanta la nariz a unos 3.5 grados por segundo y tarda en ladearse.
- Suelto, el avión guarda su velocidad compensada: si quitas gas baja, si metes sube (`comp`).
- El redondeo del instructor en el 737 flotaba y caía; de 12 aterrizajes de prueba el peor pasó de 645 a 433 pies por minuto. `aterriza.mjs` ya incluye el 737; `recorta.mjs` mide cómo contesta cada avión.
- Sin comprobar: cómo se siente en un iPhone real.

## v80 (28 dic 2026): 737 con los planos de Boeing

- 737 medido sobre los dibujos del 737-8 en el manual de Boeing para aeropuertos (D6-38A004 rev. K, hojas 2-10 y 2-14; el propio manual da +/- 15 cm). La v78 estaba medida sobre una foto y salía corta de atrás y ancha de nariz.
- Nariz: 25 a 30 cm más angosta de cada lado a la altura de los pilotos, parabrisas 30 cm más adelante y frente más alta.
- Motores 70 cm más atrás, punta del ala 80 cm más atrás, cola y puerta trasera 70 a 90 cm más atrás, fuselaje de 39.1 m. Faltan dos ventanillas por lado, donde van los ductos de aire.
- Cabina de vuelo 17 cm más adelante y tablero más angosto, con las pantallas pegadas en pares; capelo que llega hasta el parabrisas. El ojo del piloto queda a 2.65 m de la punta; Boeing da 2.49 para el 737-800.
- `MOD` 3 en `max.js` y `tablerom.js`.
- Sin comprobar: en un iPhone real.

## v79 (28 dic 2026): nitidez en vuelo

- Motor de respaldo: el paisaje se dibuja con menos puntos en una esquina del lienzo y se estira; el avión y la cabina van encima a 2 puntos por pixel siempre. Antes todo bajaba junto, hasta 0.5. Piso del paisaje: 0.92.
- La app solo se queda con menos puntos si de veras corrió mejor. En ahorro de batería el iPhone va fijo a 30 cuadros y ahí bajar la nitidez no servía de nada.
- Motor completo: el avión por fuera también va en la pasada nítida arriba de 60 m, con orillas de 4 muestras y sin el suavizado que emborronaba letras. El paisaje no baja de 1 punto por pixel.
- El motor completo se vuelve a intentar una vez en los teléfonos donde se había apagado, tarda más en rendirse y cerrar la app ya no cuenta como falla.
- Ajustes, Más, Gráficos: «Nitidez» (Automática o Siempre alta) y un texto que dice qué motor va, el detalle y los puntos por pixel.
- Respaldo: las luces lejanas ya son redondas, no cuadritos.
- Sin comprobar: cuánto cuesta en un iPhone real.

## v78 (28 dic 2026): 737 rehecho y más nitidez

- El avión y el tablero se dibujan aparte y con más puntos que el paisaje: las letras ya no se ven borrosas cuando el teléfono baja la calidad.
- 737 por fuera, medido contra una foto: nariz, parabrisas, puertas, ventanillas, boca de los motores, puntas de ala y cola.
- 737 por dentro: volante de cuernos con su lista, capelo recto, paneles de pantallas y piloto automático, tableta, rueda de la nariz, manijas de fuego, asientos grises y horizonte de respaldo a la vista.
- Fuera 53 variables y funciones que nadie usaba. `poda.mjs` y `tren.js` son nuevas.

## v77 (28 dic 2026): Botón del tren y cambio de avión

- El botón del tren fallaba al tocarlo en el King Air y en el 737: ya sube y baja.
- Con el 737 o el King guardado, el hangar abría con el Cessna y no dejaba escoger el otro. Ya abre con el que escogiste.
- `traspaso/pruebas/tren.js` toca los botones de verdad, no con el instructor.

## v76 (27 dic 2026): Auditoría y limpieza

- Fuera 20 archivos del motor que no se empacaban, 42 reglas de estilo sin uso e importaciones sobrantes.
- `traspaso/pruebas/sobra.py` lista lo que nadie usa y `humo.js` empieza todos los vuelos con los tres aviones en las cuatro vistas.

## v75 (27 dic 2026): 737 MAX 8

- Tercer avión: `modelo/max.py` y `arma_max.py` (por fuera y cabina), `tablero_max.py` (tablero, techo, pedestal), `vuela/js/max.js` y `tablerom.js`. Salen `max.z` y `mtab.z`; si cambian, sube `MOD` en esos dos archivos. Orden para rearmar: `arma_max.py`, `tablero_max.py`, `luz.py m`, `silueta.py`.
- Pintura `maxPinta` en `pintura.js`, códigos 26 a 29. Sin logotipos ni colores de aerolínea.
- Física `B738` en `vuelo.js`: turbofán con sus tiempos (`abanicos`), aerofrenos, reversa, cuatro posiciones de flaps y tren de nueve segundos. Pesos y combustible de la hoja EASA IM.A.120; alturas al piso del manual de Boeing D6-38A004. Los coeficientes son de libro, ajustados; los límites de flaps, tren y Vmo son los de uso común, sin fuente oficial abierta.
- `SisMax` en `sistemas.js`; piloto automático de avión pesado en `piloto.js` (`_lleva`, `_pesado`): la nariz lleva la senda y el gas la velocidad.
- La cabeza se mueve para ver de frente cada zona del tablero (`v` en `REGM`).
- Prueba: `tests/max.test.js`. En la app voló solo Toluca, AICM, Toluca de noche, Toluca a Guadalajara, Cancún a Monterrey y Vallarta al AICM.
- El acomodo de la cabina es simplificado: muchos interruptores del techo son de adorno. En los vuelos con mapa pasa de 24,000 pies solo si lo subes tú.

## v74 (27 dic 2026): Asientos, motores y cabina de pasajeros

- Asientos nuevos en los dos aviones: canales, vivos, costuras, cabecera, concha trasera y rieles (`modelo/asientos.py`).
- Cinturones con su anclaje, por delante del respaldo.
- King: cabina de pasajeros con descansabrazos, repisa de madera, portavasos, mesa plegada y luces de lectura. El ala ya no atraviesa el piso.
- Motores (`modelo/motores.py`): Cessna con cilindros y cableado visibles en la toma, tapa de aceite, filtro y tornillería; King con escapes tostados y soldados, broches, persianas y drenes.
- Las medidas de estas piezas son estimadas a ojo sobre la forma del avión, no salen de planos.

## v73 (27 dic 2026): Inicio nuevo

La app abre en un inicio con foto del AICM según la hora, un botón grande para volar y el directorio: radar, escuela, aeropuertos y ajustes. Colores y letra nuevos en toda la app: fondo claro, amarillo de letrero para lo que se toca y la letra de los tableros de avión. En el hangar quedó una sola tarjeta con tu avión, el vuelo que sigue y cinco accesos.

## v72 (27 dic 2026): Los datos, a la vista

Velocidad, altura, rumbo y subida salen en grande también dentro de la cabina, y abajo de cada uno dice cuánto quieres llevar. Lo magenta es por dónde ir: una flecha con la distancia, marcos en el cielo para pasar por en medio, y un aviso a la orilla cuando el punto queda fuera de vista. Sonido, inclinación y asiento quedaron juntos en el botón de tres puntos. Los marcos se quitan en Ajustes.

## v71 (27 dic 2026): Hasta apagar el motor

Después de aterrizar puedes rodar a tu lugar: una raya verde te lleva por las calles hasta un hangar, y ahí pones el freno y se apaga el motor. La cabeza se va para adelante al frenar y para atrás al meter gas, y se sienten las juntas del concreto. De noche las pantallas alumbran la mano y los mandos. El instructor toca más suave con el King. Las ventanas de los edificios ya no salen manchadas.

## v70 (27 dic 2026): Los otros aeropuertos

Los Cabos, Cancún, Guadalajara, Monterrey y Puerto Vallarta usan las mismas piezas que el AICM: terminal con muelles, pasillos, posiciones, hangares, rayas y letreros. Solo las pistas son de plano; lo demás va a ojo. El tráfico que ves pasar ya es el avión nuevo, con las ruedas adentro cuando va rápido. "Aterriza en el AICM" ya no falla cuando están prendidos los aviones en vivo.

## v69 (27 dic 2026): Aeropuertos

AICM y Toluca se levantan con su plano real: terminales con cristales y pasillos, hangares de lámina, rayas de rodaje, dobles rayas y letreros antes de cada pista, luces azules y reflectores de noche. Cuernavaca, Puebla y Santa Lucía llevan rayas, letreros y hangares. Los aviones de línea estacionados son nuevos. La forma de las terminales y los lugares de estacionamiento van a ojo.

## v68 (27 dic 2026): la física contra la ficha

- `traspaso/pruebas/ficha.mjs` (y `tests/ficha.test.js`) vuela los dos aviones a peso máximo y los compara con el manual de la 172S y la hoja de Textron: subida, crucero, despegue, frenada, planeo y pérdida. Falla si algo se aleja.
- Se ajustó `vuelo.js`: la hélice de paso fijo rinde poco parada (`heli`), resistencia, frenos (`fre`) y sustentación con flaps del King. La Cessna ya no despega en la mitad de pista.
- Suelo (`piso` en app.js): pista mojada agarra poco más de la mitad; lejos de un aeropuerto el terreno frena y brinca.
- `arbitro.py` compara la respuesta con la c172p de JSBSim, solo como referencia: el alabeo quedaba lento y se subió el alerón. JSBSim no logró compensar esa Cessna, así que la comparación es aproximada.
- El instructor dice las velocidades del King cuando vuela el King.
- `traspaso/pruebas/todos.sh c|k`: el instructor vuela cada vuelo del menú.
- No comparable: la frenada del King (la app usa reversa y la hoja no dice).

## v67 (27 dic 2026): aviones con lámina de verdad

- `cabLamina`, `cabTono` y `cabRe` en `pintura.js`: la lámina se hunde en las costillas y ondula entre remaches, cada panel tiene su tono y su mugre en la junta, y las filas de remaches ya no desaparecen de lejos.
- Letreros en español, matrícula legible y bandera: `letreros()` en `modelo/c172.py` y `letreros_k()` en `king.py` ponen los pañitos; el texto está en `vuela/js/letreros.js`.
- King: ventanas con marco limpio (la cáscara va más fina) y sin manchas de sombra alrededor.
- Sombra en el suelo sacada del modelo (`modelo/silueta.py`, después de `luz.py`) y contacto oscuro bajo cada llanta.
- Pista de cerca con piedra, grietas selladas y pintura gastada (solo en el motor nuevo).
- Hélice girando con orillas suaves.

## v66 (27 dic 2026): el instructor aterriza suave

- `vuela/js/piloto.js`: el redondeo ahora persigue una bajada que se va acabando con la altura. Antes flotaba, volvía a subir y caía. En rutas largas del King pasó de 650-750 pies por minuto al tocar a entre 180 y 400.
- En ruta cambia de actitud despacio: al nivelar ya no llega a cero g (ahora 0.6 o más).
- `traspaso/pruebas/aterriza.mjs` y `tests/aterriza.test.js`: 24 aterrizajes sin gráficos, dos aviones, tres alturas y cuatro vientos.
- Pendiente: en «Vuelo completo» con el King, el instructor sigue diciendo las velocidades de la Cessna.

## v65 (27 dic 2026): la cabina con luz y materiales de verdad, y viajes con historia

**Cabina (los dos aviones, los dos motores)**

- `modelo/luz.py` y `luz.c`: se tiran rayos desde cada punto de la cabina y se guarda cuánta luz de afuera le llega, ya con cinco rebotes, y de qué lado (cuatro bytes por vértice, `aL`). `vuela/js/luzcab.js` la junta en cada cuadro con el cielo, el suelo y el sol vistos desde el avión: cambia al virar. Sustituye a la sombra horneada adentro; afuera sigue la de antes.
- `vuela/img/telas.webp` (`modelo/telas.py`): fotos CC0 de piel, tela, plástico, metal rayado y alfombra, en un arreglo de texturas. Qué lleva cada código y a qué tamaño: `cabTela` en `pintura.js`.
- Marcos de ventana planos de plástico claro, con hule y tornillos (`marco` en `interior.py`). Se quitó la moldura gruesa.
- La mano del piloto tenía las caras volteadas hacia adentro: corregido en `funde` (`mano.py`). Instructor nuevo en `gente.py`, con formas fundidas y aligeradas en Blender.
- Orden para rearmar: `arma.py`, `tablero.py`, `luz.py c`; o `arma_king.py`, `tablero_king.py`, `luz.py k`. Si se mueve una pieza, sacar otra vez `modelo/lugar_*.json` con `traspaso/pruebas/lugar.sh`.
- Costo medido en la terminal, sin tarjeta gráfica: 5% más por cuadro. Los modelos pesan más: la Cessna pasa de 1.4 a 2.4 MB y el King de 0.9 a 1.9 MB.

**Vuelo**

- «Viaje con historia» (`historia.js`): ocho viajes con torre, centro, lugares por la ventana e imprevistos (tormenta, generador, cambio de nivel, pasajero, tráfico lento). Se apagan en Ajustes. Voces simuladas.
- Aire movido por zonas, y «Para la próxima» al terminar.

## v64 (27 dic 2026): la pantalla ya no se apaga al volar

- Al volar inclinando el teléfono nadie toca la pantalla y el iPhone la apagaba. `vuela/js/despierta.js` pide que siga prendida mientras hay vuelo, vuelo en vivo o repetición, y la suelta en el menú y en pausa.
- iOS quita el permiso al salir de la app: se vuelve a pedir al regresar y, si lo niega, en el siguiente toque.
- En la app puesta en la pantalla de inicio hace falta iOS 18.4 o más nuevo; en Safari, 16.4.
- Probado con `tests/despierta.test.js` y `traspaso/pruebas/despierta.js` (permiso simulado). Falta verlo en un iPhone real.

## v63 (27 dic 2026): pantalla de carga nueva y entrada más rápida

- La pantalla de carga es tu hangar: la primera vez una foto del avión nuevo a la hora de México, y después la última vista de tu hangar, con tu pintura (`guardaCartel`, en `localStorage`). El avance va en el mismo lugar que el botón «Subirme».
- `traspaso/motor/listo.mjs` junta `vuela/js`, el motor y three en `vuela/listo/`. En la compu de pruebas se usan los archivos sueltos; `?listo` abre los juntos. **Hay que correrlo antes de publicar** (lo hace el guion de publicar).
- Modelos en `.z` en vez de `.bin`: 12.2 MB pasan a 2.6 sin perder un dígito (`aprieta` en `base.py`, `desaprieta` en `cessna.js`; hay prueba). Los `.bin` ya no se suben.
- `sw.js` guarda los modelos y pedazos con huella y ya no los pide de nuevo. Sin red también abre (`sinred.js`).
- Corregido: el clima de Toluca en el hangar no se pintaba (variable equivocada). Fuera imágenes, listas y estilos sin uso.

## v62 (27 dic 2026): sonido: radio que no se cae, alarmas y cabina viva

- La torre se callaba para siempre al pasar por la vista «De paso»: el efecto Doppler guardaba un número en `this.vr`, que era la entrada de la radio. Hay una prueba que cuida que ningún nodo se pise.
- iPhone: la sesión de audio va en `playback` (suena con el botón de silencio puesto) y en `ambient` con tu música. Al volver de otra app se reanuda, y si no quiere, `renueva()` arma el audio otra vez. Botón «Probar sonido» en Ajustes, Sonido.
- `vuela/js/alarmas.js` decide los avisos: caída excesiva, terreno, muy bajo, tren y flaps del King, no perder altura al despegar, quinientos, mínimos (solo con poca visibilidad o en viajes), tráfico, velocidad, banqueo, automático que se suelta, altura y luz maestra. Los límites tienen la forma de la TSO-C151, con números aproximados. Las voces salen de `traspaso/voz/avion.py`.
- Las alarmas van por su propio canal, sin el filtro de los audífonos, y bajan el motor y la radio mientras suenan.
- Cabina: ventilador y giróscopos con la aviónica prendida, aire, crujidos con las sacudidas e interruptores con sonido de pieza.
- Las voces ya no bajan una tras otra: primero los avisos, luego torre y pilotos.

## v61 (27 dic 2026): el King Air por dentro, de la mitad para arriba

- `modelo/interior_king.py`: molduras en todas las ventanas, cielo de paneles, repisa, paneles de piel, bocinas, aire, luces de lectura y agarraderas. El forro usa el código 19 (dos tonos con el corte más alto).
- Tablero de luces del techo con 14 perillas. El acomodo de letreros sale del manual del B200; el lugar exacto de cada perilla es aproximado. Tocar la izquierda sube la luz del tablero y tocar la derecha prende la de cabina; las demás son de adorno.
- Viseras que bajan al tocarlas, igual que en la Cessna (`techo` se comparte entre los dos tableros).

## v60 (27 dic 2026): la Cessna por dentro, de la mitad para arriba

- `modelo/interior.py` arma lo de arriba de la 172S desde la misma cáscara del avión: cielo de paneles, molduras con reborde en parabrisas y ventanas, repisa, paneles de piel en las puertas, consola con bocina y luces, y ventilas de aire. Postes más delgados: el parabrisas se recorrió 3 cm hacia atrás en las orillas.
- Las viseras son de mica ahumada y bajan al tocarlas (`Tablero.techo`, `tocaTecho`). La luz del techo prende al tocar la consola. Las dos se mueven sin acercar la vista (`deTecho` en `app.js`).
- Códigos nuevos de pintura: 16 tela lisa, 17 piel, 18 plástico moldeado. El 8 quedó en dos tonos sin costuras. La sombra horneada ahora también oscurece el color en los códigos 8 a 19, en los dos motores.
- `saca()` en `c172.py` quita del ala lo que se metía a la cabina. La esquina del capelo ya no se asoma por el cofre.

## v59 (27 dic 2026): de cualquier aeropuerto a cualquier otro

- **Escoge salida y destino** (`x-via`, `aeromx.js`, `largo.js`): Toluca, AICM, Los Cabos, Cancún, Guadalajara, Monterrey y Puerto Vallarta, en King Air. `planViaje` prueba todas las pistas contra el relieve y se queda la ruta más corta que libra los cerros con margen. Las 42 combinaciones se revisaron; Los Cabos a Cancún no se deja porque no alcanza el combustible con reserva.
- **Pistas que cambian:** los lugares 6 y 7 de los sombreadores son del aeropuerto de fuera más cercano (`mundo.ponMx`). En WebGPU van en uniformes (`suelo.ts` `alDia`). Plataforma y calle de rodaje: `uPlat`.
- **Terminales y ciudades:** `campos.mx` hace terminal, torre, hangares y aviones. `casasMx` inventa las casas sobre la mancha urbana de Natural Earth. El lugar de las terminales está estimado.
- **Clima real por aeropuerto** (`climaReal`, `llegaClima`): el METAR de salida al empezar y el de llegada al acercarte; el viento cambia poco a poco.
- La app revisa si hay versión nueva al volver a ella y dice su número en Ajustes > Más.
- Para deshacer: `git revert` del commit de esta versión.

## v58 (27 dic 2026): botones con más funciones y ajustes en cuatro apartados

- **Botones de la pantalla** (`dosUsos` en `app.js`): un toque sigue igual; dejarlo apretado hace otra cosa. AP: panel del piloto automático (rumbo, altura, seguir la ruta y, en el King Air, velocidad). Flaps: los sube un punto. Vista: voltea hacia atrás. Sonido: quita o pone los audífonos. Freno: dos toques seguidos ponen el de estacionamiento.
- **Tablero:** pantalla de vuelo, quita o pone los cerros; columna del motor, cambia el mapa por la lista de la ruta; panel de audio, audífonos; transpondedor, IDENT; computadora del King, seguir la ruta; panel de presión del King, gas solo.
- **Gas solo** (`sistemas.js` `gasSolo`): guarda la velocidad entre 95 y 250 nudos. Probado a 170 y 200 nudos subiendo y nivelado: varía unos 4 nudos. Se quita al mover el gas o tocar la pista.
- **Ajustes:** Volar, Cielo, Sonido y Más. Se quitó escoger los gráficos «De antes»; quedan de respaldo y solo entran si los completos fallan.
- Para deshacer: `git revert` del commit de esta versión.

## v57 (27 dic 2026): los aviones de ahora, y una cabina completa

- **Cessna:** pasa a la 172S de hoy: dos pantallas, un solo respaldo de vidrio (el GI 275 va en lugar de los tres relojes, según el folleto de Textron), cargadores USB, viseras recogidas y pintura nueva. Los relojes redondos quedan solo en las lecciones que los enseñan.
- **King Air:** pasa a 260, que en el certificado es el mismo B200GT: aletas en la punta del ala, respaldo integrado y panel digital de presión de cabina. La presión se calcula con una diferencia máxima de 6.5 psi; es estimada.
- **Visión sintética** (`vidrio.js` `Sintetico`): la pantalla principal dibuja el terreno y las pistas de `mundo.altura`, cuatro veces por segundo. Ámbar a menos de 300 m de altura sobre el cerro, rojo a menos de 30 m. **Respaldo** es la clase del instrumento chico.
- **Cabina más grande:** el asiento de fábrica va 13 cm más atrás y más abierto (`ASI`); se borra una vez lo que tenías guardado (`mem.camV`). Mano en el volante, antebrazo con reloj y piernas (`modelo/mano.py`, cápsulas fundidas; no lleva modelos de nadie). Forro liso claro arriba y oscuro abajo. El ala ya no se mete por el parabrisas.
- **Botones** más chicos y transparentes dentro de la cabina.
- **Arreglo:** con el motor nuevo, tocar el tablero no hacía nada. `aPant` no descontaba el corrimiento de la escena.
- Modelos: `python3 modelo/arma.py`, `arma_king.py`, `tablero.py`, `tablero_king.py` (piden `scikit-image`). Prueba: `traspaso/pruebas/cabinas.sh`.
- Para deshacer: `git revert` del commit de esta versión.

## v56 (27 dic 2026): Los Cabos carga y el instructor suena a diadema

- **Suelo de México aparte** (`motor/src/terreno.ts`, `suelo.ts`): fuera del Valle el motor nuevo usa otra malla con su propio material y menos imágenes. Se arma antes de despegar.
- **Vigilante** (`grafico.js` `revisa`, `motor.ts` `suelo`): al empezar en tierra dibuja un cuadro con suelo y otro sin suelo. Si dos veces no hay diferencia, cambia solo al motor de respaldo y guarda el motivo en Ajustes > Gráficos.
- **Mapa lejano con versión** (`lejos.*?m=2`, `DATOS = 'vuela-datos-2'`): los iPhone que ya tenían la app usaban el mapa viejo guardado.
- **`Ventana.pon`** vuelve a prender el mapa al repetir el vuelo, y los vuelos largos esperan a que el mapa esté listo (12 s como máximo).
- **Instructor** (`sonido.js`, `this.vi`): banda de diadema de 230 a 4,700 Hz, voz apretada, eco corto de cabina y temblor del motor.
- Para deshacer: `git revert` del commit de esta versión.

## v55 (27 dic 2026): los aviones se ven de lámina y vidrio

- **Pintura** (`cabCielo`, `cabOnda` en `pintura.js`; `refleja` en `viste.ts` y `vestir` en `cessna.js`): la laca refleja el cielo de ese momento, las nubes, la raya del horizonte y la tierra. La lámina de la Cessna trae ondas leves entre remaches; la del King Air casi no. Antes era blanco parejo, tipo plástico.
- **Vidrios**: se oscurecen y reflejan por fuera; desde adentro quedan igual.
- **Interior**: el forro pasó de blanco liso a vinil con grano, uniones hundidas y costura a la vista.
- Las formas no cambiaron. Vale para los dos aviones y los dos motores, de día, atardecer y noche.
- Deshacer: `git revert` hasta 6b29ef7 (v54).

## v54 (27 dic 2026): de Los Cabos al AICM y el resto de México

- **El mapa ya es todo México** (`Ventana` en `mundo.js`, `datos/mx/`): 112 cuadros de 2 grados con relieve, foto, mar y lagunas a unos 460 m por punto (13 MB en total; solo baja los que tocan). Se juntan en una ventana que se mueve contigo; adentro del Valle sigue mandando el mapa fino de siempre. Funciona en los dos motores. En WebGPU la foto y las normales del Valle y de la ventana se turnan el mismo lugar (`uFue`), porque la tarjeta deja 16 imágenes por sombreador.
- **`r-cab`** (`largo.js`): Los Cabos pista 16 a AICM 05R, 690 millas en King Air a 24,000 pies. En los tramos largos el piloto automático adelanta 32 veces. Volado completo de principio a fin por el piloto automático en la prueba.
- El mar tiene olas, reventazón y playa según los metros a la orilla.
- `lejos.*` se rehizo con la misma fuente y ahora va de -118 a -86 y de 33 a 13. El de antes tenía el mar a 1,200 m de altura.
- Los Cabos trae su pista y sus luces, sin terminal ni plataforma: no hay plano libre a la mano y no se inventó.
- Deshacer: `git revert` hasta e472bfb (v53).

## v53 (27 dic 2026): el avión obedece a la mano y tu música

- **Mando** (`Apoyo` en `vuelo.js`, solo cuando vuelas tú; el instructor y el piloto automático no cambian): a los 5 grados de ladeo llegaba en 0.57 s y ahora en 0.2; al soltar se queda donde va en vez de seguirse 18 grados. Puedes ladear hasta 60. Suelto, la nariz sigue a la velocidad como un avión compensado: sin gas baja sola y planea a unos 60 nudos. En un viraje fuerte hay que jalar o pierdes altura. `tests/mano.test.js`.
- **Aire** (`giro` en `app.js`): las ráfagas ahora también tuercen el avión, no solo lo empujan.
- **Cámara**: por fuera se ladea contigo, se queda atrás cuando aceleras y se acerca cuando frenas; por dentro la cabeza se asoma al viraje, se hace para atrás al despegar y vibra al pasarte de velocidad.
- **Con tu música** (Ajustes, Audífonos): pide al iPhone la sesión de audio `ambient`, que deja sonar otra app al mismo tiempo, y baja el motor. Al volver de otra app el sonido se reanuda.
- Deshacer: `git revert` hasta 21b6e56 (v52).

## v52 (27 dic 2026): voces nuevas y tu vuelo en la tele

- **Voces** (`datos/voz2/`): todas se volvieron a grabar con Supertonic 3, cuatro voces de hombre, una por papel. El reclamo era que el instructor sonaba a robot: era una voz de 8 kHz. Ahora el instructor va a 24 kHz y la radio a 16, con un codificador que busca el menor ruido (`adpcm.c`), uniones más suaves y frases más largas de un solo aliento (vientos, autorizaciones, alturas y tráfico completos), y los filtros de radio e interfono (`_voz` en `sonido.js`) aprietan menos. Se arman igual que antes; se rehacen con `lista.mjs`, `graba.py` y `adpcm.c`, que están en la rama de trabajo.
- **Tu vuelo en vivo** (`vuela/js/entele.js` y `roku/app/components/Vuelo.*`): si la tele está enlazada, el juego manda cada dos segundos posición, altura, velocidad y rastro del avión del simulador. La tele abre sola el mapa con la trayectoria pintada por altura; al aterrizar enseña la nota y la final vista de lado contra la senda de 3 grados. OK cambia entre seguir al avión y ver todo el vuelo. Se apaga en Ajustes, Tu tele. Viaja solo el avión del juego, nunca tu ubicación. Hay que instalar otra vez `roku/Cabina-Roku.zip` (versión 1.1).
- Servidor: `tele_vuela`, `tele_vuelo` y la tabla `tele.vuelo` (al final de `supabase/tele.sql`). Lo que ya existía no se tocó.
- Deshacer: `git revert` hasta 9bc6e86 (v51). En Supabase: `drop function public.tele_vuela(uuid, jsonb), public.tele_vuelo(text, bigint); drop table tele.vuelo;`

## v51 (27 dic 2026): el botón del asiento

El panel del asiento se abría pero no recibía toques (`#vuelo` los deja pasar y a `#asiento` le faltaba `pointer-events`), así que el vuelo se quedaba detenido. Prueba: `toca.js` lo opera con toques en cuatro tamaños de pantalla, parado y acostado. Deshacer: `git revert` hasta 2a0b3e3 (v50).

## v50 (27 dic 2026): el asiento, la radio y el vidrio

- **Asiento** (`ASI`, `abreAsi` en `app.js`): en la cabina, el botón de la silla abre acercamiento, altura, distancia e inclinación, con tres posiciones hechas. Con dos dedos también se acerca. Se guarda aparte para parado y acostado en `mem.cam`. De fábrica la vista ahora enseña más ventana.
- **Voces** (`vuela/js/voces.js`): la voz del teléfono no se puede pasar por un filtro, así que las frases van grabadas por pedazos (784, unos 3 MB) y se arman como los avisos automáticos: matrículas, números y rumbos se juntan al momento. Si falta una palabra, habla la voz del teléfono. Son sintéticas (Kokoro y Piper, ver `datos/LICENCIAS.md`); no son grabaciones de controladores.
- **Radio e interfono** (`sonido.js`): la torre, el centro y los demás pasan por banda de VHF (300 a 2,700 Hz), volumen emparejado, saturación y estática que crece con la distancia. El instructor va por el interfono, más limpio. El motor baja cuando alguien habla y, con los audífonos puestos (Ajustes), pierde lo agudo. Lo que contestas bien también se oye salir.
- **Motor**: se suma el zumbido real de un Lycoming grabado dentro de una cabina (CC0) que sigue tus RPM. Es de un helicóptero Robinson; el motor es de la misma marca que el de la 172S, no el mismo. Las turbinas del King Air siguen generadas.
- **Vidrio**: polvo, rayitas y resplandor en el parabrisas cuando vas contra el sol (`cabVidrio` en `pintura.js`, los dos motores).
- Relieve: se quitó un bloque falso de 800 m de alto cerca de Milpa Alta que traían los datos (`parcha` en `mundo.js`).
- Se comparó con el modelo libre de Cessna 172 más completo que hay en GitHub (NLM, CC BY): por dentro trae menos instrumentos y pantallas fijas, así que se quedan los propios.

Rehacer las voces: `traspaso/voz/` en la rama de trabajo (`lista.mjs` y `graba.py`). Pruebas: `tests/voces.test.js` revisa que cada frase de la torre, los pilotos y el instructor esté completa; el audio se pasó a texto con un reconocedor, con el motor encima. Nadie lo ha oído en un iPhone real. Deshacer: `git revert` hasta 6e85303 (v49).

## v49 (27 dic 2026): misiones

- `vuela/js/misiones.js`, grupo «Misiones» en `casa.js`: `m-corazon` (King Air, de noche y con lluvia, a Puebla con reloj), `m-nevado` (buscar un destello, marcarlo y soltar una caja), `m-medicinas` (tres cajas en paracaídas sobre tres cruces) y `m-fotos` (cuatro fotos de la ciudad que se guardan en el teléfono). Lo que pasa es inventado; los lugares y lo que aguanta cada avión, no.
- `m-fotos` usa su propia cámara (`S.camF` en `app.js`): va bajo el ala, no se ladea con el avión y mira 20 grados hacia abajo, porque desde el asiento el motor tapa lo que está al frente y abajo. El botón del ojo cambia entre cámara y cabina.
- `vuela/js/monumentos.js`: Ángel, Zócalo, Catedral, Palacio, las dos basílicas, Estadio Azteca, Castillo de Chapultepec y Monumento a la Revolución. Modelos sencillos, a tamaño aproximado.
- Torres: desde la v18 salían flacas por un desborde de un byte. Se midieron otra vez con Overture (7,297). El archivo es `vuela/datos/torres2.bin`; el nombre nuevo evita que el teléfono se quede con el viejo.
- Si girabas el teléfono mientras abría Vuela, marcaba error. Corregido en `mide()`.

Pruebas: `tests/misiones.test.js`; las cuatro misiones voladas completas por el piloto de prueba; torres, monumentos, humo, cruces, cajas y destello vistos en los dos motores en Chromium sin tarjeta gráfica. No en un iPhone real. Deshacer: `git revert` hasta 6b09b15 (v48).

## v47 (27 dic 2026): el instructor en vivo

- `vuela/js/corrige.js`: `mira(x)` dice qué está mal en este instante según la parte del vuelo (carrera, subida, ruta, final, tocar, frenar) y `Corrige` decide cuándo decirlo: espera a que el error dure, no habla si ya lo estás arreglando, urge lo que urge, no repite encima y dice «eso» cuando queda. `mem.err` guarda lo que más te falla y con eso empieza el siguiente vuelo. No quita puntos.
- `vuela/js/fallas.js`: las emergencias. `LISTAS` son las listas (pasos, pieza del tablero y cómo se sabe que ya); `Lista` es la tarjeta que se palomea sola y acerca la pieza al tocar un renglón; `emergencias(K)` da los vuelos `e-motor`, `e-fuego`, `e-luz`, `e-vacio` y `e-uno` (King Air); `sorpresa(K)` mete una falla en un vuelo cualquiera si está prendida en Ajustes (apagada de fábrica); `Lumbre` es el fuego y el humo. Orden y velocidades: lista de emergencia de la 172S. Lo del vacío es de práctica general, no de esa lista.
- `vuela/js/bitacora.js`: apunta solo cada vuelo de más de un minuto en el aire en `mem.libro` (800 vuelos; lo más viejo se suma en `mem.libroS`), totales, hoja y CSV. Vive solo en el teléfono.
- Habla con la voz del teléfono, sin ruido de radio (`Frecuencia.junto`). En Ajustes del vuelo > Instructor: hablando, por escrito o no.
- `enVivo()` en `app.js` arma lo que mira. No se mete en la pérdida, la barrena ni mientras vuela el instructor o el automático.

Deshacer: `git revert` hasta c53d7ac (v46).

## v46 (27 dic 2026): la noche

- `vuela/js/faroles.js`: un farol por cada tramo de calle real. Salen de las mismas losas `datos/n` (red de calles de Overture), hasta 6,500 por losa en teléfono y nueve losas alrededor; de lejos se pinta una muestra. También arma las luces de las pistas y las azules de rodaje (del plano `datos/aero`). Las pintan los dos motores: `PuntosGL` y `motor/src/luces.ts`.
- La luz de aterrizaje es un cono que sale del avión (`uFaroP`, `uFaroD`) y alumbra según su interruptor: si se funde o se queda sin corriente, la pista queda oscura.
- `vuela/js/noche.js`: «Aterriza de noche» (Toluca, 15), «El hoyo negro» (Cuernavaca, 03) y «La ciudad prendida». Sin aros: PAPI con sus ángulos, y a veces se funde tu luz. El hoyo negro es ahí porque en los datos es la final con menos calles de las cinco pistas. Lo que se enseña sale del Airplane Flying Handbook de la FAA, capítulo 11 (FAA-H-8083-3C).

Deshacer: `git revert` hasta 3601d32 (v45).

## v45 (27 dic 2026): arma tu ruta

- `vuela/js/ruta.js`: de Toluca a Cuernavaca, Puebla o Santa Lucía por los VOR que toques en el mapa. `planea()` busca el cerro más alto en una franja de 1.2 km a cada lado, deja 1,000 pies arriba, respeta lo que el avión alcanza a subir (la Cessna topa en 13,000 pies) y pone el punto de bajada. En rojo, donde el cerro te queda encima: volada con el instructor, esa ruta choca; las verdes llegan.
- Los VOR (nombre, frecuencia y lugar) son de OurAirports, dominio público, del 27 dic 2026. No es una carta oficial.
- `navRuta()` en `app.js`: en ruta la aguja, el DME y el GPS del tablero van al punto que sigue (antes iban siempre al destino), en las tres rutas. Con GPS mide millas fuera de la línea; con VOR, grados.

Deshacer: `git revert` hasta 5c78200 (v44).

## v44 (27 dic 2026): el clima de ahora y la frecuencia

- Clima: los vuelos que salen de Toluca (`com`, `tol`, `r-cue`, `r-pue`) usan el METAR de MMTO: viento, ráfagas, temperatura, presión, nubes, lluvia y visibilidad (`climaReal` en `app.js`). Si el viento pasa de lo demostrado de lado (15 nudos la Cessna, 25 el King Air) o de 10 de cola, se recorta y se avisa. Con «Lluvia y viento» o «Grabados» en Ajustes no se usa.
- `vuela/js/frecuencia.js`: lo que dicen la torre, el centro y los demás. Los textos salen de lo que pasa: los que ruedan, despegan y aterrizan en `vida.js` (`vida.oye`) y los aviones del radar a menos de 6 millas. Es simulado y lo dice en Ajustes; la voz es la del teléfono (`speechSynthesis`), se quita en Ajustes > Radio. Las matrículas de los demás son inventadas.
- `vida.patron(true)`: una avioneta en el circuito de Toluca que toca y se va; guarda distancia contigo y se va al aire si la pista está ocupada.

Deshacer: `git revert` hasta 5789636 (v43).

## v43 (27 dic 2026): viento de montaña y revisión antes de volar

- `vuela/js/montana.js`: con más de unos 6 nudos, el aire sube por la ladera que le da de frente y baja y revuelve del otro lado. La forma sale del terreno real (`mundo.altura`) y de tu viento; las cantidades son un modelo sencillo, no un pronóstico. Criterio de cuidado: AIM de la FAA, 7-6-7. El instructor lo dice cuando ya te está bajando. El Paso de Cortés ahora trae 20 nudos del oeste.
- `vuela/js/revision.js`: ocho lugares por avión, con 0 a 3 fallas al azar que se ven en el modelo. Lo que se te pasa (`rev.toma` → `S.pas`, `pasaFallas` en `app.js`) sale en el siguiente vuelo que empiece en tierra: la cuerda, las calzas, el seguro o la correa te detienen; la funda deja la velocidad en cero; el agua hace toser el motor; el aceite bajo lo amarra; la toma tapada quita fuerza; el tapón vacía el tanque. Resta 8 puntos por cada una.

Deshacer: `git revert` hasta 9f8d042 (v42).

## v42 (27 dic 2026): tu avión, peso y gasolina

- `vuela/js/mio.js`: dos hojas que se abren en el hangar sin tapar el avión. **Pintura**: tres diseños, color, franja, filo y matrícula, uno por avión (`mem.pinta`), por fuera, en la placa del tablero, en la radio y en la repetición. **Peso y gasolina** (`mem.carga`): la Cessna con la envolvente y los brazos de la sección 6 del manual (los mismos de `plan.js`); el King Air solo peso total y peso sin combustible, porque sus brazos no están verificados.
- El peso cambia el vuelo: `carg` en `app.js` pone la masa y la baja con lo que se quema; `av.dx` corre el centro de gravedad en el momento de cabeceo (`vuelo.js`). Con la carga de siempre `dx` es cero y las lecciones no cambian. «Tu vuelo de hoy» usa su propia carga.
- La carrera y la subida de la hoja salen de volar el modelo (`corta` y `rinde` en `rinde.js`), no de una tabla.
- `tests/mio.test.js`.

Deshacer: `git revert` hasta 334d677 (v41).

## v41 (27 dic 2026): vuelo completo y más sonido
- `vuela/js/completo.js`, vuelo `com`, en la Cessna y en el King Air: ruedas por la calle real de Toluca siguiendo la raya verde, te detienes en la doble raya, esperas a que aterrice otro (`vida.final`), contestas a la torre, despegas, das la vuelta por la izquierda, aterrizas y sales por la primera calle que te quede bien (`salidas` en `vida.json`). La nota suma aterrizaje, rodaje, despegue, altura, velocidad en final, aros, torre y salida. Mientras dura, los demás aviones no usan la calle (`vida.solo`). El instructor también lo vuela completo («Enséñame primero», solo en la Cessna). La torre es escrita e inventada con las frases de la escuela.
- `vuela/js/sonido.js`: marcha, motor del tren y sus topes, bocina de tren arriba con poco gas, reversa, motor de flaps que se esfuerza con la velocidad, juntas del concreto y los aviones que pasan cerca, con distancia, lado y Doppler. Todo se genera en el teléfono; no son grabaciones.

## v40 (27 dic 2026): el aeropuerto vivo
- `vuela/js/vida.js` (clase `Vida`): solo vive el campo más cercano. Cuatro aviones salen de su lugar, ruedan por las calles de rodaje reales, esperan su turno, despegan, aterrizan y regresan; si vuelas cerca o estás en la pista, se esperan o se van al aire (`libre`). En el AICM nada más ruedan, porque ahí ya vuela el tráfico grabado. Pipa, remolcador con carritos y camioneta guía dan su vuelta y se paran junto a los aviones; te ceden el paso. Gente que camina, uno con señales para quien llega, mangas de viento con el viento del vuelo, faro blanco y verde, umbral, final de pista y luces de aproximación de noche. Los caminos son reales; los movimientos y los lugares de la gente son inventados.
- `modelo/vida_rutas.py` saca `vuela/datos/vida.json` de las calles de rodaje de Overture. `modelo/vida.py` hace `vuela/modelo/vida.bin` (sin marcas). `vuela/pruebas/visor-vida.html` enseña las piezas.
- Las luces de aproximación son un dibujo genérico de 420 m en las pistas con ILS, no el sistema exacto de cada una.

## v38 y v39 (27 dic 2026): el King Air

- En el hangar se escoge Cessna 172 o King Air (`mem.avion`, `escoge` y `ponAv` en `app.js`, `Casa.cual2`). En el King Air se vuelan Toluca, AICM, las rutas a Cuernavaca y Puebla, y la ciudad (`REY`); lecciones, maniobras y carrera siguen en la Cessna, y sus récords se guardan aparte (`id-k`). Los modelos se bajan la primera vez que lo escoges (1.3 MB comprimidos).
- Modelo propio hecho en Blender con las medidas publicadas: `modelo/king.py` y `arma_king.py` (por fuera), `modelo/tablero_king.py` (cabina). Salen `king.bin` y `ktab.bin`; si cambian, sube `MOD` en `king.js` o `tablerok.js`. Pintura `reyPinta` en `pintura.js` (códigos 21 a 25). Sin marcas ni modelos de otros.
- `vuelo.js` separa los números por avión: `C172` y `B200` (`Avion.avion`, `turbinas`). Peso, alas, potencia, límites y velocidades de tren y flaps vienen de la hoja de datos EASA IM.A.277; lo demás está ajustado para pegarle a lo publicado. `A.vk` pasa las velocidades de la Cessna a las del King Air.
- `SisKing` en `sistemas.js`: batería, dos generadores, marcha y corte de cada motor, combustible por ala. `tablerok.js`: tres pantallas, relojes de respaldo, piloto automático con perillas, palancas y tren. Sonido de turbina en `sonido.js`.
- Pruebas nuevas: `vuela/pruebas/king.mjs` (contra lo publicado), `king-sistemas.mjs` (arranque, un motor, piloto automático), `king-aterriza.mjs` y `visor.html`.

Se maneja parecido al de verdad, no igual: no es un simulador certificado. Pruebas: 66 unitarias, 9 de física de la Cessna sin cambio, 6 del King Air, 16 de sistemas, y despegue, AICM y ruta a Cuernavaca completos. Visto en los dos motores en Chromium, no en un iPhone real. Deshacer: volver a 865f8af (v37).

## v37 (27 dic 2026): el tablero de dos pantallas

- Ajustes del vuelo > Tablero de tu Cessna: Relojes o Dos pantallas (`mem.tab`, `panel.vidrio()`). Las piezas `rel` y `vid` de `tab.bin` son las dos láminas; interruptores, mandos y pedestal son los mismos.
- `vuela/js/vidrio.js`: `Principal` (horizonte en cada cuadro moviendo la textura; cintas, rosa, senda, piloto automático y frecuencias a 15 por segundo) y `Navegador` (motor y mapa, 4 por segundo). Diseño propio, sin marcas. Sirven para otro avión cambiando velocidades y columna de motor.
- El mapa trae el relieve real de Vuela (`relieve` en `app.js`, por renglones para no trabar): en el aire, amarillo es terreno a menos de 1,000 pies debajo y rojo a tu altura o más alto. Es de escuela, no un equipo certificado.

Pruebas: 66 unitarias, 9 de física, despegue completo con pantallas, los dos motores en Chromium; no en un iPhone real. Deshacer: volver a 4f1a549 (v36).

## v36 (27 dic 2026): el tablero y el interior

- `modelo/tablero.py`: el tablero de relojes del 172S hecho en Blender (lámina con tornillos, aros, radios, interruptores, fusibles, mandos, volantes, pedales, capelo cosido y brújula) y el interior (viseras, manijas, descansabrazos, bolsas, cinturones, ventilas). Sale `vuela/modelo/tab.bin` y `tab.json`; si cambia, sube `MOD` en `tablero.js`. Modelo propio, sin marcas.
- `vuela/js/tablero.js`: carátulas dibujadas, agujas con sombra, horizonte de esfera, radios de siete segmentos, GPS y luz de noche. `zonas` son las piezas que se tocan y `REGION` los grupos que acercan la vista (`acerca`, `tocaTab` y `acciona` en `app.js`). Acostado y parado.
- `vuela/js/sistemas.js`: llave de magnetos, matriz, alternador, bomba, luces, pitot, aviónica, mezcla, selector de tanques, cebado, vacío, aceite, luces de aviso y piloto automático de rumbo y altura. Los números son de escuela, no de un avión en particular.
- Un motor que apaga el ejercicio no vuelve a prender con la llave; uno que apagaste tú, sí.

Pruebas: 66 unitarias, 9 de física, seis lecciones voladas completas por los pilotos de prueba, y encendido, magnetos, mezcla, batería y piloto automático. Visto en los dos motores en Chromium sin tarjeta gráfica, no en un iPhone real. Deshacer: volver a 8f446d5 (v35).

## v35 (27 dic 2026): el control de inclinar, rehecho
- **Qué fallaba:** el cero se ponía solo con la primera postura quieta (la de tocar el menú), así que el avión se la pasaba jalando o empujando; la inclinación pedía velocidad de cabeceo y unos grados de más se iban acumulando hasta la picada; y si empujabas de más, una corrección automática volteaba los dos ejes.
- **`js/inclina.js`:** el cero lo pone él («Agárralo como vas a volar» → Listo, o Centrar en vuelo) y nunca cambia solo. Zona quieta en grados, cinco pasos de respuesta y filtro del temblor. Usa solo la gravedad, sin integrar, así que no se corre con el tiempo.
- **`js/vuelo.js`, `Apoyo.dirY`:** inclinar pide un ángulo, no un tiempo: derecho es volar nivelado y soltarse regresa a nivelado. Cerca de la velocidad de pérdida baja la nariz, salvo en las prácticas de pérdida.
- Inclinando, la pantalla ya no es palanca: el dedo sirve para ver alrededor. En pausa, «Cómo lo vuelas» cambia a palanca en pantalla.

## v34 (27 dic 2026): el avión nuevo por fuera

- `modelo/`: la 172S armada desde cero con Python y Blender (`pip install bpy`), a sus medidas publicadas: 8.28 m de largo, 11.0 de envergadura, hélice de 1.93, entre ejes 1.63. `base.py` son las herramientas (superficies, recortes, normales, sombra horneada con 64 rayos por punto, archivo de salida), `c172.py` las piezas, `gente.py` piloto e instructor, `arma.py` escribe `vuela/modelo/c172.bin` (1.9 MB, 0.9 comprimido) y `c172.json` (ejes y luces). La forma salió de medir fotos y planos; no se copió ningún modelo.
- `vuela/js/pintura.js`: pintura, remaches, juntas, mugre, telas y el disco de la hélice, por posición en el avión. Se escribe una sola vez en GLSL sencillo y `aWgsl()` la pasa a WGSL para el motor nuevo. Tres dibujos y colores ya listos (`gala()` en `cessna.js`); falta la pantalla para escogerlos.
- `vuela/js/cessna.js` carga el modelo y mueve alerones, flaps, elevador, timón, puertas (`abre`), rueda de nariz y hélice. El disco de la hélice sale de cuánto barre la pala en un sesentavo de segundo.
- Motor nuevo: el reflejo del cielo tiene horizonte definido, y lo transparente (vidrios, luces, hélice) ya no se pierde contra las nubes.
- Si cambias el modelo, sube `MOD` en `cessna.js`.

Pruebas: 61 de unidad, los dos motores de día, atardecer y noche, las cinco vistas, el paso de un motor al otro en vuelo. Sin ver en un iPhone real: fluidez y calor. Deshacer: volver a d9fafcb (v33).

## v33 (27 dic 2026): Cabina en la tele

- `roku/`: la app para Roku, con radar, avión que pasa cerca y tablero. Se instala a mano; cómo se arma y de dónde salen los datos, en `roku/README.md`.
- `tele.js`: Ajustes > «Tu tele». El iPhone se enlaza con el código de seis letras (o el QR) de la tele y, al tocar un avión, sale en la tele. Se apaga con un interruptor o se desenlaza. Solo viaja qué avión se tocó.
- `supabase/tele.sql`: esquema aparte `tele` y cinco funciones `public.tele_*`. Las tablas no se pueden leer desde fuera.
- `siluetas.js`: `C17` también atrapaba `C172`, y las Cessna 172 salían dibujadas como avión de fuselaje ancho.

Pruebas: en el simulador de `roku/arma/prueba/`, no en un Roku real. Deshacer: volver a d239961 (v32); el servidor, con lo que dice `roku/README.md`.

## v32 (27 dic 2026): pérdida y barrena

- `vuela/js/vuelo.js`: pasada la pérdida, el ala se calcula en diez pedazos (cinco por lado), cada uno con su ángulo, su torcido (3 grados menos en la punta) y su propio despegue del aire. Un pedazo despegado no se recupera hasta bajar unos 4 grados (histéresis). De ahí salen solas la caída de un ala, el alerón que empeora la pérdida y la barrena. Antes de la pérdida todo sigue igual: `node vuela/pruebas/manual.mjs` cumple los mismos nueve números del manual.
- Lección «Barrena» (`bar`): a mano y con pedales. Pide el orden del manual: gas fuera, alerones al centro, pedal contrario a fondo, palanca adelante. Califica orden, altura perdida, velocidad y fuerza al recoger. Las vueltas y la altura son del modelo, no medidas en un avión.
- Ajustes > Cómo se porta el avión: «Fácil» regresa a la física de antes (`av.facil`). Las ayudas (`Apoyo`) sueltan el alerón y frenan el giro con el pie dentro de la pérdida.
- Ideas de JSBSim (histéresis) y Aircraft-Physics (ala por secciones); el código es propio.

Deshacer: volver a 85f409f (v31).

## v31 (27 dic 2026): el hangar de noche

Con el motor nuevo el hangar salía a oscuras de noche: vuelven sus lámparas (`viste.ts`) y la luz del piso (`faro` en `terreno.ts`). Deshacer: volver a b7cfd61 (v30).

## v30 (27 dic 2026): oído de torre

- `oido.js`, en Escuela con Telecomunicaciones: 24 grabaciones reales de la torre de Praga. Se escucha (normal o lento), se toca qué pidió, la pista y el viento o la frecuencia, y luego se oye lo que contestó el piloto.
- Audio y texto: «Air Traffic Control Communication», Universidad de Bohemia Occidental, CC BY-NC-SA 4.0, copia `Jzuluaga/uwb_atcc` en Hugging Face. El audio se pide de allá al momento y no se guarda en el repositorio; la tabla de `oido.js` va con esa misma licencia. No son de México: no se encontró un archivo mexicano que se pueda publicar. LiveATC no se usa.

Pruebas: `tests/oido.test.js` compara cada respuesta con el texto de la grabación. Deshacer: volver a ec31f74 (v29).

## v29 (26 dic 2026): motor nuevo de vuelo

- Vuela dibuja con WebGPU cuando el aparato puede (iPhone con iOS 26 o más reciente). Cielo, nubes con volumen, sombra de nubes, aire, lluvia en el parabrisas y sombreado del terreno son piezas de un motor MIT (ver `vuela/motor/LICENCIAS.txt`) adaptadas en `motor/tailfin/`; no se usa su marca, ni sus textos, ni su avión.
- El código propio está en `motor/src/`: `suelo.ts` (el mismo relieve que usa la física y la foto en tres anillos), `terreno.ts` (pistas, plataformas, calles, pasto de cerca), `ciudad.ts` (casas, torres y árboles), `luces.ts` (luces de pista), `viste.ts` (cambia los sombreadores del avión, la hélice y la repetición por sus iguales de WebGPU). Se arma con `motor/arma/arma.mjs` hacia `vuela/motor/motor.js`; three.js 0.187 va aparte en `vuela/lib187/` (`motor/arma/libs.mjs`).
- `vuela/js/grafico.js` une los dos: clima, calidad y regreso. La calidad baja sola (resolución, nubes, casas y árboles). El motor de antes sigue completo y entra solo si no hay WebGPU, si no abre, si se cierra a medio vuelo, si va lento o si la página se cerró dos veces al abrirlo. Se escoge en Ajustes > Gráficos.
- `vuela/datos/m/`: la foto Sentinel-2 a 30 m para media distancia (`motor/arma/media.py`).
- Se quitaron los edificios que el mapa traía encima de las pistas (Toluca, AICM y Santa Lucía), en los dos motores. La nieve del Nevado es la que tenía el 6 de diciembre de 2026.

Pruebas: `motor/arma/prueba.html`; los pilotos de prueba completan los vuelos con el motor nuevo. Se probó en Chromium sin tarjeta gráfica y con las mismas funciones que da un iPhone, no en un iPhone real. Deshacer: volver a 8f17100 (v28).

## v28 (26 dic 2026): parado o acostado

- Cabina entera se acomoda a como tengas el iPhone. Acostado, la barra pasa a la izquierda (`style.css`, bloque «teléfono acostado», alto menor a 561 px) y la hoja del avión se abre a un lado. El diseño de computadora pide además 561 px de alto.
- Vuela ya no gira el dibujo a la fuerza: se quitaron `giro` y `vuelta`. Parado se vuela con mensajes arriba e instrumentos y mandos abajo (`.parado`). Al girar sigue el mismo vuelo, y si inclinas, el centro se toma de nuevo (`inc.recentra`).
- `queja.js` y `queja.css`: «Esto no me gusta», al final de cada pantalla, en las capas del radar, en la pausa y en los ajustes de Vuela. Manda app, pantalla, texto y versión al buzón de Albor. Sin red se guarda en `cabina-quejas` y sale después.

Pruebas: `rota.js` (diez pantallas), `girav.js` (vuelo, resultado, repetición, hangar y hojas a medio giro), `rs.js`, `quejas.js` (buzón simulado). Deshacer: volver a 52cb831 (v27).

## v27 (26 dic 2026): inclinar para volar y sentir el avión

- `vuela/js/inclina.js`: el iPhone como volante. Usa `deviceorientation` convertido a la dirección de «arriba», así vale parado o casi acostado y en los dos sentidos (si lo acuestas al revés, el dibujo se voltea: `vuelta`). El ladeo pide alabeo directo (`apo.dir`), acercar la orilla de arriba sube la nariz. Se centra solo cuando lo tienes quieto y con **Centrar**. Sensibilidad e inversión en Ajustes. La palanca sigue y manda mientras la tocas. El permiso se pide en un toque; si dice que no, se queda la palanca.
- `vuela/js/sentir.js`: cabeza con masa y resorte movida por las ráfagas, gotas en los vidrios que corren con el aire, lluvia afuera y humo de llantas. Llueve si lo dice el METAR (hangar y Tu vuelo de hoy), en rutas con sierra movida, o con Ajustes > Clima > Lluvia y viento.
- Sonido: cada llanta rechina por su lado al tocar (`av.toques`), lluvia en la lámina y frenos.
- «Ver tu aterrizaje»: tres cámaras junto a la pista con cámara lenta en el toque (`Repite.filma`). El vuelo se graba 20 veces por segundo cerca del suelo.
- Safari no deja vibrar el iPhone, así que no hay vibración.

Pruebas: `tests/inclina.test.js` y `inc.py` (inclinación simulada). Deshacer: volver a la v26.

## v26 (26 dic 2026): el menú

Cabina ya no abre en el hangar: siempre abre en el menú principal, y al hangar se entra por su pestaña. El hangar tiene arriba a la izquierda **Menú**. En pleno vuelo la X detiene el vuelo (`S.pausa`) y abre «En pausa»: seguir, empezar de nuevo, al hangar (o a la escuela si vino de una lección) y menú principal. El resultado del vuelo y el del avión del radar también llevan Menú. Se quitó el ajuste «Al abrir Cabina».

Deshacer: `git revert` hasta 298c099 (v25).

## v25: lo que se veía básico
- Cabina del avión del radar (`ir.js`): poste, sello, visera, limpiador y consola dibujados; las perillas son adorno, porque el radar no dice qué lleva seleccionado el piloto.
- Azoteas (`Azoteas` en `ciudad.js`): tinacos y cuartos en las casas a menos de 650 m, inventados sobre edificios reales. Se apagan en calidad 1.
- Con la hora en «Ahora», los vuelos de noche se hacen de día; quien quiera noche la escoge en Ajustes del vuelo.
- `tests/carrera.test.js`: el orden y los mínimos de la carrera.
