# Landorisco (Unity)

La app para iPhone. La versión web sigue en `../vuela` y no depende de esto.

- `Assets/Nucleo`: física del 737, piloto automático, torre y copiloto en C# puro, sin nada de Unity.
- `Assets/Juego`, `Assets/Editor`: la unión con Unity. `VueloVivo` lleva el juego, `Tablas` dibuja menú e instrumentos, `Adornos` pone aros y humo. **La cabina del 737 (`Arte/cabina.py`, `Arte/techo.py`, `Assets/Arte/Cabina`, su lugar en `Prepara.cs` y su luz) quedó aprobada: no se toca.**
- `Arte/`: de dónde sale lo visual. `python3 pintura.py` (pintura y emblema), `TABLA=techo|pedestal|tablero|mcp python3 techo.py dibuja` y luego `… python3.11 techo.py x 1 todo exporta` (tableros de la cabina; pide `pip install bpy`), `letras.py` (el nombre, dibujado propio), `python3.11 avion_ver.py 737.fbx exporta`.
- Vuelos: `Retos.cs` es el catálogo (escuela, emergencias, misiones), `Reto.cs` lo común (aros, listas, instructor) y `Cuaderno.cs` la carrera y bitácora. Vienen de `../vuela/js` con números de 737. `cd Pruebas; dotnet run -- retos` los vuela todos; `-- ve fue 3` con `VR=1` cuenta uno paso a paso.
- Falta pasar de la web: noche, Nevado y medicinas (son de Cessna), Cessna 172, King Air y los demás aeropuertos.
- Probar el núcleo: `node Pruebas/igual.mjs > /tmp/ref.txt; cd Pruebas; dotnet run -- /tmp/ref.txt`. Con `VR=1` imprime todo lo que se dice en el vuelo.

Abrir: Unity Hub → Add → esta carpeta, con Unity 6.7 LTS (6000.7.1f1) e iOS Build Support. Luego el menú Landorisco, 1 y 2.

Es dato publicado: coordenadas de pistas, frecuencias del AICM y torre de Cancún. Es aproximado: la ruta, las demás frecuencias, las velocidades V y el acomodo del tablero del techo. No sirve para volar de verdad.
La cola lleva las curvas de nivel del Popocatépetl, del mismo relieve que usa la app web (ver `../vuela/datos/LICENCIAS.md`).

## El paisaje

`Arte/paisaje.py` hornea en `Assets/Arte/Paisaje/` lo mismo que ve la app web: foto del suelo, calles, 1.27 millones de casas, terminales, monumentos, nubes y una tabla que iguala el color. Lo dibujan los programas de `Paisaje/Sombras` y `Assets/Juego/Paisaje.cs`; `Assets/Editor/Tierra.cs` arma el suelo y las terminales. No tocan la luz ni el cielo que alumbran la cabina. `Pruebas/mundo/ve.py` dibuja el mundo sin abrir Unity.

Créditos: contiene datos Copernicus Sentinel-2 modificados; relieve de Terrain Tiles (SRTM, GMTED2010, INEGI); casas y calles derivadas de Overture Maps Foundation con datos de © colaboradores de OpenStreetMap, Microsoft y Google, base bajo ODbL 1.0; Blue Marble de NASA. El detalle está en `../vuela/datos/LICENCIAS.md`.

## La cabina por dentro

El modelo no cambia. `Assets/Editor/Moviles.cs` aparta los triángulos del volante, los gases, los flaps, los aerofrenos y el tren, y `Palancas.cs` los mueve con el avión. `CamaraLibre.cs` tiene las cinco vistas (Tab o el botón "Ver"), acerca lo que tocas y mueve la cabeza con la aceleración y la pista. Las pantallas se dibujan al doble (`TableroVivo.cs`).
Al darle Jugar se apaga "Low Resolution Aspect Ratios" del visor de Unity, que en Retina deja todo borroso.
