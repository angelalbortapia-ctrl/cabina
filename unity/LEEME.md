# Landorisco (Unity)

La app para iPhone. La versión web sigue en `../vuela` y no depende de esto.

- `Assets/Nucleo`: física del 737, piloto automático, torre y copiloto en C# puro, sin nada de Unity.
- `Assets/Juego`, `Assets/Editor`: la unión con Unity. **Escrito sin abrir Unity: falta compilarlo ahí.**
- `Arte/`: de dónde sale lo visual. `python3 pintura.py` (pintura y emblema), `python3 techo.py dibuja` y `python3.11 techo.py x 1 todo exporta` (tablero del techo; pide `pip install bpy`), `python3.11 avion_ver.py 737.fbx exporta`.
- Probar el núcleo: `node Pruebas/igual.mjs > /tmp/ref.txt; cd Pruebas; dotnet run -- /tmp/ref.txt`. Con `VR=1` imprime todo lo que se dice en el vuelo.

Abrir: Unity Hub → Add → esta carpeta, con Unity 6.3 LTS e iOS Build Support. Luego el menú Landorisco, 1 y 2.

Es dato publicado: coordenadas de pistas, frecuencias del AICM y torre de Cancún. Es aproximado: la ruta, las demás frecuencias, las velocidades V y el acomodo del tablero del techo. No sirve para volar de verdad.
La cola lleva las curvas de nivel del Popocatépetl, del mismo relieve que usa la app web (ver `../vuela/datos/LICENCIAS.md`).
