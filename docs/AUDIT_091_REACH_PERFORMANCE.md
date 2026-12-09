# Alcance ampliado: rendimiento, memoria y respuesta de jefes

Comparación de **96e79de** (inmediatamente antes) con **1e278a3** (solo la ampliación de alcance y sus pruebas/documentación). No se incluyen los cambios de portada posteriores. Node 24, Chromium 158.0.8127.0 sin interfaz, Phaser Canvas 2D (960×480), ordenador cloud. No se han modificado los alcances ni el comportamiento de juego para realizar las mediciones.

## Carga de combate

`PLAYWRIGHT_CHROMIUM_EXECUTABLE=… WILDVERSE_BENCHMARK_RENDERER=canvas npm run benchmark:arena` en los dos commits, orden antes/después/después/antes. Tres jugadores (arquero, mago e invocador), recursos gráficos finales, 12 y 60 enemigos, 3 s de calentamiento y 15 s de muestreo por caso. El banco mantiene vivos los actores para sostener la carga; no pretende medir dificultad. Sin audio activo.

| Revisión | Enemigos | FPS | Fotograma p50 (ms) | p95 (ms) | p99 (ms) | Lógica p95 (ms) | Dibujo p95 (ms) | Heap tras destruir (MiB) | Pico proyectiles |
| --- | ---: | --- | --- | --- | --- | --- | --- | --- | --- |
| Antes | 12 | 58,94 / 58,54 | 16,7 / 16,7 | 16,8 / 16,8 | 33,3 / 33,3 | 1 / 1,2 | 1 / 1,1 | 7,8 / 7,81 | 6 / 6 |
| Después | 12 | 58 / 56,67 | 16,7 / 16,7 | 16,8 / 16,8 | 33,3 / 66,5 | 1,3 / 2,1 | 1,3 / 1,8 | 7,86 / 7,84 | 8 / 8 |
| Antes | 60 | 56,07 / 59,53 | 16,7 / 16,7 | 16,8 / 16,7 | 50 / 16,8 | 2,5 / 1,7 | 2,6 / 1,7 | 8,04 / 8,01 | 5 / 6 |
| Después | 60 | 59,07 / 58,11 | 16,7 / 16,7 | 16,8 / 16,8 | 16,8 / 33,3 | 1,6 / 1,9 | 2,2 / 1,9 | 8,01 / 8,03 | 7 / 7 |

El p95 del fotograma quedó entre **16,7 y 16,8 ms** en todas las series. El pico de proyectiles aumentó con el alcance, como se esperaba. Con 12 enemigos, la lógica p95 subió en estas dos ejecuciones; con 60, los FPS y los picos aislados variaron entre ejecuciones y no muestran una caída estable atribuible al cambio. No es una validación de rendimiento real: el banco mantiene vivos los actores y mueve entradas con el reloj —el combate no recorre exactamente los mismos estados— y compartió CPU con otras comprobaciones del entorno cloud. Hace falta repetir en el equipo objetivo con WebGL/GPU real y los dos mandos conectados antes de certificar fluidez.

La duración máxima de los proyectiles que no chocan crece como distancia/velocidad, sin aumentar la velocidad de vuelo ni la frecuencia de disparo. Por ejemplo, el Orbe arcano amplía su vuelo libre, tras los 10 px de salida, de ~0,87 s a ~1,40 s. Por tanto, en espacios abiertos cabe esperar más proyectiles simultáneos y más comprobaciones por fotograma. `Skills.moveProjectile` conserva la liberación al impactar, chocar con un muro o agotar el recorrido.

## Memoria tras repetir zonas

`WILDVERSE_AUDIT_SUITES=world WILDVERSE_AUDIT_MAP=desierto-fase-5 WILDVERSE_AUDIT_CYCLES=5 npm run benchmark:audit`, mismo Chromium y Canvas. Tres jugadores, 15 reinicios por revisión (60 segundos simulados por muestra; 15 minutos simulados en total), midiendo heap JS tras GC vía CDP. La tabla compara **la misma zona** en cada vuelta; no mezcla perfiles de recursos de zonas distintas.

| Zona | Heap antes, vueltas 1–5 (MiB) | Heap después, vueltas 1–5 (MiB) |
| --- | --- | --- |
| 1 | 10,47 / 10,71 / 11,13 / 11,00 / 11,00 | 10,40 / 10,62 / 11,33 / 11,27 / 10,64 |
| 2 | 10,43 / 10,92 / 11,25 / 11,29 / 11,38 | 10,23 / 10,55 / 10,92 / 11,15 / 11,25 |
| 3 | 9,59 / 10,02 / 10,33 / 10,46 / 10,62 | 9,59 / 10,03 / 10,23 / 10,50 / 10,57 |

El heap inicial con escena activa era **8,48 MiB** en ambas revisiones y tras destruir el juego quedó en **9,62 → 9,55 MiB** con los módulos aún cargados. El crecimiento residual durante las vueltas existe en ambas variantes; por ejemplo, zona 3: **+1,03 → +0,98 MiB**. Las texturas de terreno se mantuvieron en 10–12 y las de bestiario en 5–6, según zona. **No se detectó crecimiento adicional atribuible al alcance** en esta muestra. No implica ausencia de fugas: cinco vueltas no demuestran una meseta en todas las zonas, ni se ha medido la memoria nativa de GPU, Canvas o audio real.

## Problema de jugabilidad separado: jefes del Desierto

En Chromium se probó cada jefe de las fases 3, 4 y 5 con los actores reales de `Dungeon` y `Skills`, semilla 169 y paso de 60 Hz. Se prepara el punto de control con los requisitos de acceso ya completados, se activa a 260 px, se deja iniciar el primer aviso y se retrocede con el movimiento normal del jugador por un tramo libre hasta **455,5 px**. Desde ahí se usa solo **Flecha espectral** (arquero de nivel 40 sin equipo ni atributos invertidos), con línea de visión, sin aliados, durante un máximo de 65 s de disparos. Se aísla el duelo: no es una pasada completa ni se ejecuta la IA normal de las patrullas.

| Jefe, Aventurero | Antes: alcance 295 px | Después: alcance 500 px | Tras retirarse |
| --- | --- | --- | --- |
| Guardián del templo (`desierto-fase-3`) | 0 daño | 2.900 de 2.900, derrota a ~22 s | 0 recibido; solo se observó Lanza de piedra, iniciada antes de retirarse |
| Reina gigante de las hormigas (`desierto-fase-4`) | 0 daño | 4.100 de 4.100, derrota a ~28 s | 0 recibido; solo Mandíbulas reales, iniciada antes de retirarse |
| Faraón eterno (`desierto-fase-5`) | 0 daño | 8.100 de 8.100, derrota a ~56 s | 0 recibido; solo Rayos solares, iniciados antes de retirarse |

Los tiempos incluyen aproximadamente un segundo de retirada; se midieron desde el comienzo de la simulación del duelo. Esto confirma una regresión que no es del jugador automatizado: **con la geometría disponible y una habilidad de largo alcance, la retirada puede anular la respuesta del jefe activo**.

El rango de preactivación sigue siendo 325 px y los requisitos de encuentro no han cambiado. El problema ocurre **después de activar**: los jefes del Desierto son inmóviles y no eligen un ataque nuevo si ningún jugador visible queda dentro de 435 px. El alcance nuevo puede cruzar ese umbral. Esta observación no explica por sí sola el fallo de supervivencia de la prueba de dominio, cuyo equipo sigue entrando en la zona peligrosa. No conviene corregirlo reduciendo el alcance aprobado: si se quiere cerrar este comportamiento, hace falta una respuesta telegrafiada a distancia una vez activado el jefe, sin alterar los requisitos para activarlo, y una prueba de retirada con línea de visión, otra con muro y otra de respuesta cercana. Las geometrías de cada ataque también deben comprobarse: aumentar solo la distancia de selección de objetivo no garantiza que el ataque pueda alcanzar al jugador.
