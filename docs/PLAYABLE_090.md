# Wildverse v0.9 · Reino de las mareas

Esta entrega inicial se amplió en la misma PR con seis portales y una curva de XP que apunta al nivel 16. Las cifras de esta página corresponden a la integración anterior a ese ajuste. [Complemento y mediciones](PLAYABLE_090_PORTALS.md)

## Contenido y progresión

El portal de la Aldea del Umbral abre el segundo mundo cuando todos los perfiles del equipo han superado en Aventurero las cinco fases del Bosque. Con el mismo equipo se puede volver al Bosque o continuar la partida del Agua. Cada dificultad guarda por separado su avance y sus puntos de control. La campaña admite de uno a tres jugadores.

| Fase | Entorno y combate |
| --- | --- |
| La costa de los ajolotes | Corrientes visibles en la costa y el jardín de coral |
| El arrecife luminoso | Algas que cambian la inercia, peces arqueros y medusas hechiceras |
| El puerto naufragado | Géiseres de presión y Capitán del arrecife, con barrido y carga |
| La fosa del tiburón | Medusas y remolinos, embestida de marea y tridente |
| El templo del Kraken | Tentáculos, rayo e introducción del remolino abisal por debajo del 45 % de vida |

Las cuatro dificultades ofrecen multiplicadores de combate y recompensas. Hay 45 encuentros, diez cofres y 16 zonas ambientales. El cazador de botín puede conseguir la Espada de la marea, el Arco de coral, el Grimorio abisal y el Cetro de corrientes. Sus efectos se aplican al básico o a las criaturas aliadas según el arma. Las cinco piezas del Arrecife ancestral dan los bonos de conjunto a dos, tres y cinco piezas. Las piezas del Guardián ancestral se siguen contando por separado.

Tras las cinco victorias acuáticas en Aventurero se habilitan los retos Heroicos. **Danzarín de las mareas** exige vencer al Tiburón sin recibir daño. **Tripulación invencible** exige dos o tres jugadores, ambos cofres y cero caídas en el puerto. **Dominio abisal** exige vencer al Kraken en menos de cinco minutos activos y con cero caídas. Se juega al nivel 16 con una carga temporal, sin botín, XP, oro ni punto de control. La propuesta inicial de dos capitanes simultáneos se concretó en el reto contrarreloj del Kraken, según el contrato de integración. Las tres estrellas dan +5 % de velocidad de ataque al perfil y se acumulan con el +5 % de vida del Bosque.

## Integración y guardados

El ZIP corresponde a `art@8871dea`. Se verificaron los 24 657 451 bytes, el CRC, todos los hashes de `SHA256SUMS.txt` y el SHA-256 `9aa067790b8f877016184a6d4c88e8d56db3410132ae04de7033370f3021196a`. Se integraron seis atlas con 127 fotogramas, ocho hojas con 192 celdas animadas y las seis pistas y 21 efectos Ogg. El ZIP y las fuentes de producción quedan fuera del repositorio de entrega y de `dist`. [Contrato de integración](WATER_INTEGRATION.md) · [Mediciones de origen](QA_WATER.json)

El catálogo en `src/content/worlds.ts` identifica la fase, dificultad, estrellas y campos de avance de cada mundo. Dungeon comparte exploración, puertas, residentes, recuperación, recompensas y streaming de bloques de 5 × 5. El bioma determina el compositor de suelo, los recursos de patrulla, la música y los elementos interactivos. Los jefes reutilizan el daño, la navegación y el HUD con un controlador de patrones acuático. Los 20 IDs de ruta acuática son explícitos y las partidas se conservan por ID de mapa y equipo ordenado.

El guardado v11 migra los perfiles y victorias anteriores, conserva el Bosque, añade victorias y estrellas independientes y mantiene la rotación transaccional. En **Copias de partidas**, exporta el JSON de v0.8 antes de actualizar y guarda también una copia separada del progreso v0.9. Para volver a v0.8 usa el commit estable `e6bfb5e53dbed70f2fe4fcd8a7185c1426da261e` y restaura la copia v10 en un perfil de navegador aparte. El lector de v0.8 no admite el esquema v11. El progreso acuático sigue disponible al volver a v0.9 con su propia copia.

## Pruebas y evidencias

- Recorrido de combate con tres jugadores desde el nivel 8, las cinco victorias, los diez cofres, los tres puntos de control de cada fase y los siete avisos de jefe. Los tiempos activos automatizados fueron 90, 110, 142, 170 y 196 segundos y los niveles al salir fueron 9, 10, 12, 13 y 14. La costa se completó además en solitario y el puerto en dúo. Son tiempos de simulación, útiles para comparar ejecuciones.
- Las pruebas de dominio cubren las 20 variantes, la geometría y puertas, las condiciones de maestría y su asignación, los límites del daño ambiental, la migración y el equipo exclusivo. Las pruebas del motor comprueban los cuatro efectos legendarios. La prueba del portal cambia de mundo con mando simulado, entra con teclado y recarga el punto de control acuático. También se exportó desde el build real de v0.8, se importó el JSON en v0.9 y se reanudó la misma partida del Bosque con el perfil y personaje intactos.
- Hubo victorias en la costa en Veterano, Heroico y Legendario en 93, 95 y 103 segundos activos. Con la carga de maestría, se cumplieron las condiciones de Tripulación invencible en 170 s y Dominio abisal en 220 s. El trío venció al Tiburón en 213 s con daño recibido y Danzarín de las mareas denegó la estrella correctamente.
- **24 capturas reales** a 1366 × 768 y 1920 × 1080 muestran el portal, las cinco fases, un aviso y una erupción, los tres jefes y los resultados. La secuencia de diez fotogramas muestra el combate contra el Kraken. [Galería](evidence/water-090/README.md)

## Rendimiento

Chromium 156.0.8078.79 en el mismo entorno cloud. Arena a 1366 × 768, tres jugadores y 60 enemigos, audio activo, dos pasadas de 3 s de calentamiento y 15 s de muestreo. La carga de estrés mantiene la población y el comportamiento mediante el mismo guion. El p95 de fotograma mide el tiempo entre fotogramas, en ms.

| Renderizador | FPS v0.8, dos pasadas | FPS v0.9, dos pasadas | p95 v0.8 | p95 v0.9 | Heap JS tras destruir v0.8 → v0.9 |
| --- | ---: | ---: | ---: | ---: | --- |
| Canvas 2D | 58,87 / 58,20 | 57,00 / 57,47 | 16,7 / 16,8 | 16,8 / 16,8 | 21,19–21,20 → 21,57–21,59 MiB |
| WebGL SwiftShader | 7,40 / 6,05 | 6,86 / 5,68 | 200,0 / 266,7 | 216,7 / 383,3 | 21,31–21,33 → 21,71–21,72 MiB |

La media de Canvas bajó un 2,2 % en arena y el p95 se mantuvo en 16,8 ms. En las dos pasadas de cada renderizador y versión se mantuvieron las 42 texturas de arte de arena y los 14,73 MiB RGBA estimados. SwiftShader mostró dispersión alta entre pasadas y un p95 superior en v0.9. Queda por medir la magnitud en una GPU física.

El puerto se midió en un viewport de 1920 × 1080, lienzo de 960 × 480 y tres jugadores. La escena no tiene equivalente en v0.8. Las mediciones con y sin audio emplean la misma configuración.

| Renderizador | Audio | FPS | p95 fotograma | p95 actualización / render | Pico de voces |
| --- | --- | ---: | ---: | ---: | ---: |
| Canvas 2D | Sí | 59,29 | 16,8 ms | 2,1 / 2,3 ms | 7 |
| Canvas 2D | Silenciado | 59,14 | 16,8 ms | 1,9 / 2,1 ms | 0 |
| WebGL SwiftShader | Sí | 7,45 | 183,3 ms | 11,3 / 4,5 ms | 5 |
| WebGL SwiftShader | Silenciado | 3,53 | 450,0 ms | 21,2 / 41,2 ms | 0 |

La diferencia de 0,15 FPS en Canvas está dentro de la variabilidad esperable de la muestra. Las dos muestras SwiftShader son demasiado dispersas para atribuir un efecto causal al audio. Al entrar en el puerto se observaron 12 bloques de terreno (4,12 MiB RGBA), cinco atlas Phaser acuáticos (4,08 MiB RGBA), cinco hojas de enemigos (6,84 MiB RGBA) y cero hojas del Bosque. Aparece una sexta hoja al acercarse al minijefe. La interfaz usa su atlas por separado. Estas cifras son estimaciones de píxeles expandidos, independientes del heap JS y de la memoria nativa del renderizador y del audio.

En cinco entradas y salidas desde la aldea desapareció el lienzo cada vez. Tras GC, el heap JS en la aldea fue 6,78 / 7,05 / 7,21 / 7,33 / 7,57 MiB. En seis reinicios con 60 s de simulación por ciclo, el heap activo osciló entre 23,14 y 24,16 MiB y el terreno entre 9 y 12 bloques. La prueba de cada fase confirmó la retirada del terreno al parar la escena y del bestiario al destruir el juego. La tendencia de +0,79 MiB en la sesión de aldea requiere una traza más larga para distinguir calentamiento, caché y retención.

```sh
# Repetir dos veces en e6bfb5e y en v0.9, con canvas y webgl.
WILDVERSE_BENCHMARK_AUDIO=on WILDVERSE_BENCHMARK_RENDERER=canvas npm run benchmark:arena

# Cambiar renderer y audio para comparar el puerto. CYCLES=2 añade seis reinicios.
WILDVERSE_AUDIT_SUITES=world WILDVERSE_AUDIT_MAP=agua-fase-3 \
WILDVERSE_AUDIT_CYCLES=0 WILDVERSE_AUDIT_RENDERER=canvas \
WILDVERSE_AUDIT_AUDIO=on npm run benchmark:audit
```

[Datos de las mediciones](evidence/water-090/performance.json)

## Prueba familiar pendiente

Probar la campaña con teclado y mandos físicos, escuchar las transiciones y avisos en altavoces reales y revisar el tiempo de juego, la legibilidad y el balance de las últimas fases. El recorrido automatizado completo se hizo en Aventurero. Quedan pendientes un recorrido sin daño de Danzarín de las mareas, recorridos de principio a fin en las dificultades altas, trazas de memoria nativa tras sesiones largas y una comparación equivalente en GPU física.
