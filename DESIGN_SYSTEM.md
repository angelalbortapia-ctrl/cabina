# Sistema de diseño de Cabina

Desde la v73 el estilo sale de los letreros de un aeropuerto: fondo claro, tinta azul noche y **amarillo de señal**. Tres reglas:

- **Amarillo (`--ama`)**: lo que se toca para avanzar (un botón por pantalla) y dónde estás en las pestañas. Nunca de adorno.
- **Magenta (`--mag`, solo en vuelo)**: por dónde ir, como en los equipos de navegación. Verde: vas bien. Rojo: peligro.
- Títulos en **B612** 700, la letra hecha para tableros de avión. Texto en Inter. Radios de 10 a 14 px.

La app abre en Inicio (`inicio.js`, `#v-inicio`): foto del simulador según la hora, Volar y el directorio. El modo noche del radar sigue apagado de fábrica. Los tokens viven en `style.css` (la app) y al principio de `vuela/estilo.css` (el simulador). La tabla de abajo es de antes; donde no coincida, manda esto.

## Superficies y tinta

| Token | Día (predeterminado) | Noche | Uso |
|---|---|---|---|
| `--bg` | `oklch(96.8% .006 85)` hueso | `#0E1217` carbón | fondo de pantalla |
| `--surface` | `oklch(99.4% .003 85)` | `#151B23` | tarjetas, barras, hojas |
| `--sunk` | `oklch(93.6% .006 85)` | `#1C232D` | campos, chips, código |
| `--line` / `--line2` | `oklch(87%…)` / `oklch(79%…)` | `#27303B` / `#3A4552` | divisiones / bordes de lo que flota sobre el mapa |
| `--ink` / `--ink2` / `--ink3` | `oklch(21% / 42% / 49%)` | `#E6EDF3` / `#A9B4C0` / `#8F9AA7` | texto principal, secundario, terciario |
| `--acc` | pizarra `oklch(40% .07 255)` | `oklch(80% .07 255)` | enlaces y la acción principal |

Separación por brillo, nunca por sombra: `--bg` → `--surface` → `--sunk`. Lo que flota sobre el mapa lleva una línea de 1 px (`--line2`). Prohibido: `box-shadow` decorativo, `backdrop-filter`, degradados de adorno, mayúsculas con espaciado ("eyebrows").

## Color con significado (y solo aquí)

- **Categorías de vuelo**: `--vfr` verde, `--mvfr` azul, `--ifr` rojo, `--lifr` magenta. Texto encima con `--on-cat`.
- **Alertas y estado**: `--good`, `--bad`, `--warn` con sus fondos `--good-bg`, `--bad-bg`, `--warn-bg`.
- **Fase del vuelo** (franja de 3 px del pase y arco recorrido): `--climb` verde azulado al subir, `--appr` ámbar al bajar o en aproximación, `--gnd` gris en tierra. Clases `.ph-sube`, `.ph-baja`, `.ph-tierra`, `.ph-crucero`; la fase sale de `Nucleo.fase()`.
- **Altitud en el mapa**: escala de ámbar a azul marino (día) o de ámbar a azul claro (noche); es una leyenda de datos, no adorno.
- **Aerolínea**: un cuadro de color de 10 px y el código OACI (AMX, VIV, VOI). Nunca logos ni colas.

## Forma

- Radios: `--r1` 4 px (chips de dato), `--r2` 8 px (campos, botones chicos), `--r3` 12 px (tarjetas, hojas). Círculos solo para puntos, interruptores e instrumentos.
- Espaciado en rejilla de 4: `--s1` 4 · `--s2` 8 · `--s3` 12 · `--s4` 16 · `--s5` 24 · `--s6` 32.

## Letra

- **Inter** (400 y 600) para todo el texto. Escala: `--t1` 12 · `--t2` 14 · `--t3` 17 · `--t4` 22 · `--t5` 32.
- **JetBrains Mono** (`.mono`, `.b6`) para telemetría: números tabulares y cero cruzado. Número grande, unidad chica (`<b>17,000</b><em>ft</em>`).
- Horas: local primero y Zulu debajo en mono de 11 px (`small.z`). Se calculan siempre en UTC (`Nucleo.cuando`).
- Las dos letras van en `fonts/` con su licencia OFL.

## Movimiento

| Token | Valor | Uso |
|---|---|---|
| `--d1` | 150 ms | cambios de color, botones |
| `--d2` | 220 ms | aparecer y desaparecer |
| `--d3` | 300 ms | hojas y paneles |
| `--e-out` | `cubic-bezier(.2,.8,.2,1)` | entradas, sin rebote |
| `--e-in` | `cubic-bezier(.4,0,1,1)` | salidas |
| `--e-std` | `cubic-bezier(.4,0,.2,1)` | cambios de estado |

- Solo `transform` y `opacity`. Nada en bucle permanente: el pulso del dato (`#beat`) corre cuando llega un paquete y el barrido del radar 2D cuando hay lectura nueva.
- Agujas de los 4 instrumentos de la ficha: resorte amortiguado al 0.9 del crítico (`INS` en `app.js`), el compás gira por el camino corto y se detiene solo con la app oculta.
- Hoja inferior: arrastre con el dedo; la velocidad del gesto decide si crece, se achica o se cierra.
- `prefers-reduced-motion`: todo salta a su valor final.

## Sonido

Cuatro sonidos sintetizados con Web Audio: tope (interruptores), tic (elegir avión), campana (aviso) y ruido de radio (abrir un ATIS). Apagados por defecto, en Ajustes > Apariencia. Sesión de audio en modo ambiente para respetar el silencio del iPhone.

## Modo noche

Apagado por defecto. Se enciende con la luna del buscador o en Ajustes. Cambia tokens, recolorea el mapa base en vivo (`tint()` y `ownColors()`), la escala de altitud, el radar 2D y el color de la barra del sistema. Se guarda en `localStorage` (`cabina-tema`) y se aplica en el `<head>` antes de pintar.

## Pantallas

- Una acción principal por pantalla (`.btn` en tinta); las demás en contorno (`.btn.gray`).
- Estados vacíos con `.empty`: qué pasa y qué hacer, sin ilustraciones.
- Cargas con esqueletos (`.sk`, `.skl`, `.skb`).
- Zona del pulgar: pestañas abajo; en pantalla ancha, barra lateral.
- Revisión visual a 360 y 390 px de ancho, de día y de noche, con auditoría de contraste (4.5:1 texto, 3:1 grande) en `tests` del arnés.

## Hoja del avión en el teléfono (v16)

- El avión elegido (`sel`) es un dato y la hoja es una vista. Esconder la hoja nunca suelta el avión: ruta, estela, línea de rumbo y datos siguen en vivo.
- Estados: `chip` (píldora arriba, ~95 % de mapa), `peek` (tira de 88 px, ~88 %), `mid` (45 %), `full` (88 %). Pantalla limpia (`zen`) deja solo el mapa y el botón Salir.
- Con avión elegido se ocultan buscador, fila de estado, leyenda y barra inferior; quedan Capas y Pantalla limpia.
- La hoja solo se mueve con `transform: translate3d`; el alto nunca se anima. Arrastre con Pointer Events escuchados en el documento; el contenido toma el gesto solo si está hasta arriba.
- El mapa usa `padding` igual a lo que tapa la hoja; el avión elegido cae en el centro del área libre.
- Tocar el cielo vacío: full/mid → tira → chip → pantalla limpia → chip. Jalón rápido hacia abajo: directo a chip.
- Capas y la hoja nunca se enciman: abrir Capas baja la hoja a la tira; subir la hoja cierra Capas.
- Nombres de clase nuevos con prefijo propio (`.tira`, `.chipav`, `.st-*`) porque `.strip` y `.chip` ya existían.

## Vista de cámara y webcams (v16.1)

- Una sola geometría (`geocielo.js`) para cámara, domo y predictor de webcams: acimut verdadero, caída por curvatura d²/(2·R·4/3), elevación, proyección estenopeica y orientación del teléfono como vectores (sin saltos en 359° → 0°). Pruebas en `tests/geocielo.test.js` (también en GitHub Actions).
- Brújula: iOS usa `webkitCompassHeading` tras `requestPermission()` dentro del toque; Android usa `deviceorientationabsolute`. Se corrige con la declinación WMM2025 del aeropuerto más cercano y con el ajuste manual (±30°, deslizando de lado).
- Degradación: cámara + brújula → cámara con rumbo a mano → domo de cielo (fondo carbón) → desde MMMX con aviso si no hay ubicación.
- En el lente: el elegido y hasta 6 más cercanos (≥ 2°, ≤ 60 km); los demás, flechas en el borde. Más de 12 s sin dato o posición MLAT/TIS-B: retícula punteada y "pos. estimada".
- Al cerrar o al salir de la app se apagan cámara, sensores y el bucle de dibujo.
- Webcams: la llave de Windy la pega el usuario en Ajustes; vive solo en localStorage (`cabina-windy`) y no entra en los respaldos. Una imagen caducada pide los datos una sola vez. La geometría de cada cámara (rumbo, campo, inclinación) se guarda en IndexedDB.
