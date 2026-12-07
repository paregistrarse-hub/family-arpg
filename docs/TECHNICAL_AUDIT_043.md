# Auditoría técnica de Wildverse v0.4.3

Base de comparación `55c6fa3`, que integra la [mazmorra de v0.4.3](https://github.com/paregistrarse-hub/family-arpg/pull/7). El alcance cubre el Bosque, la arena y el laboratorio, el ciclo de recursos y el guardado. Se conservaron el arte aprobado, el balance, los controles y el formato v6 de partidas.

## Hallazgos y correcciones

| Hallazgo | Corrección y cobertura |
| --- | --- |
| El Bosque pintaba y conservaba los 60 bloques de terreno al abrirlo. Un mapa mayor multiplicaría las texturas y objetos de Phaser aunque el grupo solo recorriese una zona. | La escena carga los bloques de la vista, prepara un bloque vecino por actualización y elimina los que quedan fuera del margen. Cada bloque se sube a WebGL una vez, después de pintarlo. El cierre y los reinicios liberan las texturas propias del mapa. El recorrido automatizado comprueba que los bloques iniciales se descartan al llegar al santuario y que quedan cero al detener la escena. |
| Phaser retenía el JSON de carga después de normalizar el catálogo y los metadatos de atlas. | Se libera el JSON al consumirlo. Los clips preparados, sus frames y las texturas activas conservan el caché del juego. El laboratorio sigue eligiendo sus hojas y atlas, y el recorrido verifica que queda vacío el caché JSON del Bosque. |
| La navegación poblaba toda la cuadrícula cada vez que cambiaba una celda destino, incluso cuando todos los actores tenían línea directa. Las comprobaciones de línea evaluaban divisiones para obstáculos fuera del segmento. | El campo de navegación crece hasta la celda solicitada y comparte la frontera entre peticiones. Cambiar destinos o abrir una puerta invalida el campo. Una prueba verifica actores a distintas distancias y otra cubre los casos de borde, tangencia y puerta. |
| El juego recalculaba la XP de toda la mazmorra cada fotograma. La activación ordenaba las patrullas cercanas y repetía cálculos de distancia. La IA construía copias temporales de los señuelos y del conjunto de objetivos de habilidades. | La XP de combate se actualiza al cambiar el estado de la expedición. La selección de patrulla recorre una vez los candidatos y conserva prioridad por distancia y orden del catálogo en empates, con línea de visión obligatoria. Las habilidades comparten sus objetivos del mismo fotograma y los señuelos se evalúan con su alcance vigente. El recorrido del dúo y el trío alcanza los cinco puntos de control, vence a ambos jefes y acredita XP a todo el grupo. |
| IndexedDB leía y validaba `previous` incluso con una copia vigente sana. | Se consulta `previous` solo cuando se necesita recuperar. La transacción de lectura conserva una vista consistente entre `current` y la copia exportable `before-import`. Se verificaron ambos caminos de recuperación, restauración de una exportación propia y preservación de la revisión futura. |

## Medición comparativa

Chromium 156.0.8078.79 en Linux, Intel Xeon Platinum 8370C, tres vCPU visibles y cuota equivalente a dos. La vista del escenario del Bosque era de 1920 × 1080 y el canvas lógico de 960 × 480. Se midió Canvas 2D por separado de WebGL con ANGLE/SwiftShader Vulkan, ambos en software. El entorno carecía de un dispositivo GPU accesible. Las cifras de memoria de texturas son equivalentes RGBA de sus dimensiones, y el heap de JavaScript se tomó con GC explícito mediante CDP. La memoria nativa del proceso, el tiempo de GPU y la VRAM quedan pendientes.

### Bosque con tres personajes

Arquero, mago e invocador de nivel 8, entradas automatizadas y semilla reproducible. Se muestreó el reloj de Phaser tras 3 s de calentamiento y durante 7 s nominales de tiempo de juego. El tiempo de `update` es CPU de la escena. El tiempo de `render` abarca los eventos de prerenderizado y posrenderizado de Phaser. El banco carga la escena y sus recursos. La interfaz DOM y las escrituras reales de IndexedDB se verifican en otras pruebas.

| Renderizador y revisión | FPS (muestras) | Fotograma p50 / p95 / p99 | CPU p95 update / render | Inicio de escena |
| --- | ---: | --- | --- | ---: |
| Canvas · base | 58,86 (412) | 16,7 / 16,8 / 16,8 ms | 1,8 / 3,5 ms | 1.130 ms |
| Canvas · auditada | 59,86 (419) | 16,7 / 16,8 / 16,8 ms | 2,1 / 2,4 ms | 617 ms |
| WebGL SwiftShader · base | 10,28 (73) | 100 / 133,3 / 166,6 ms | 5,3 / 8,7 ms | 1.274 ms |
| WebGL SwiftShader · repetición base | 9,68 (70) | 100 / 166,7 / 216,6 ms | 6,0 / 8,2 ms | 1.938 ms |
| WebGL SwiftShader · auditada | 9,35 (65) | 100 / 166,7 / 200 ms | 9,1 / 21,5 ms | 1.313 ms |

En Canvas, las texturas del mapa pasaron de 60 (16,73 MiB) a 16 (4,39 MiB) al final de la muestra de fotogramas, un 74 % menos de memoria RGBA estimada. En diez reinicios se simularon otros diez minutos, un minuto en cada uno de los cinco puntos de control, dos veces. Las muestras auditadas al final de cada minuto tuvieron 9–16 texturas y 2,27–5,49 MiB. La base conservó 60 texturas y 16,73 MiB. El p95 de `update` de Canvas subió 0,3 ms con parte de la preparación de terreno en el ciclo de juego. El p95 de fotograma se mantuvo en 16,8 ms.

En SwiftShader, la primera implementación de la carga por bloques dio 7,28 FPS y 233,4 ms p95. Se eliminó la subida redundante de una textura vacía y la lectura de píxeles al registrar cada bloque. La revisión final mejoró esa muestra, con 9,35 FPS y 166,7 ms p95. La base osciló entre 9,68 y 10,28 FPS y entre 133,3 y 166,7 ms p95. El coste de renderizado de la escena aumentó en esta muestra final de software. Queda pendiente comprobar el efecto en una GPU física.

| Ciclo de vida (MiB de heap JS) | Canvas base → auditada | SwiftShader base repetida → auditada |
| --- | ---: | ---: |
| Partida inicial tras calentamiento | 21,16 → 20,97 | 21,29 → 21,03 |
| Máximo observado tras reinicio | 22,98 → 22,90 | 23,41 → 23,21 |
| Último reinicio, de nuevo en la primera zona | 22,29 → 22,19 | 22,75 → 22,56 |
| Después de destruir el juego | 21,23 → 21,35 | 21,66 → 21,66 |

La comparación respalda una reducción en texturas residentes. El heap de JS continuó en el mismo rango y registró descensos al volver a zonas con menos objetos. Se revisó la limpieza de colisionadores, cuerpos, efectos con duración, temporizadores de interfaz y escuchas de escena. La muestra detecta retención persistente de bloques y permite observar el heap después de destruir, con cobertura limitada para sesiones de varias horas o fugas nativas.

### Arena de estrés

`npm run benchmark:arena` usa el mismo trío, arte definitivo, nivel 50 y vida restablecida durante el diagnóstico. El viewport es de 1366 × 768. Muestrea 15 s nominales tras 3 s de calentamiento. Ambas revisiones cargaron 48 PNG (17,63 MiB RGBA estimados).

| Enemigos iniciales y revisión | FPS (muestras) | Fotograma p50 / p95 / p99 | CPU p95 update / render | Heap activo / tras destruir |
| --- | ---: | --- | --- | --- |
| 12 · base | 5,22 (92) | 183,3 / 316,7 / 450 ms | 3,6 / 35,7 ms | 22,30 / 20,34 MiB |
| 12 · auditada | 5,66 (90) | 166,7 / 266,6 / 316,6 ms | 3,4 / 16,0 ms | 21,76 / 20,37 MiB |
| 60 · base | 4,01 (82) | 216,7 / 400 / 450 ms | 10,1 / 33,8 ms | 22,75 / 20,70 MiB |
| 60 · auditada | 4,21 (84) | 200,1 / 416,7 / 500 ms | 9,5 / 37,7 ms | 22,24 / 20,68 MiB |

La muestra de estrés mantuvo el orden de magnitud de FPS y del heap. Con 12 enemigos bajó el p95 de fotograma. Con 60 subieron el p95 y el p99. La arena produjo cantidades distintas de impactos y efectos entre tomas. Las cifras de SwiftShader describen el entorno de software.

### Geometría y navegación

Mediana de seis repeticiones tras dos de calentamiento. Las 1.200 actualizaciones de objetivos con 172 peticiones de ruta bajaron de **121,6 a 6,4 ms** (95 %). Las 120.000 comprobaciones de línea de visión bajaron de **56,6 a 16,45 ms** (71 %). Ambas revisiones devolvieron la misma suma de coordenadas de rutas (957.420) y el mismo número de líneas libres (12.928). Son pruebas de CPU con los bloqueos del Bosque y complementan los tiempos de fotograma.

### IndexedDB antes del inventario

Siete muestras después de dos de calentamiento, usando la apertura y la escritura reales de la sesión. Cada escenario contiene un punto de control de arena y otro del Bosque por equipo, con 300 casillas exploradas por partida. Se siembran tres copias por escenario para medir también un equipo que ya restauró partidas. Las 30 entradas sintéticas por personaje ejercitan clonación y escritura. El esquema actual interpreta las mismas partidas v6 y descarta los campos ajenos al esquema al validar.

| Personajes / equipos / objetos por personaje | JSON de una copia | Apertura p50 / p95 base → auditada | Escritura p50 / p95 base → auditada |
| --- | ---: | --- | --- |
| 8 / 12 / 0 | 32.713 B | 4,1 / 7,6 → 3,7 / 5,3 ms | 3,7 / 6,0 → 3,2 / 3,6 ms |
| 24 / 48 / 30 | 246.821 B | 16,8 / 21,6 → 12,6 / 17,9 ms | 16,4 / 20,0 → 9,7 / 17,7 ms |
| 24 / 1.000 / 30 | 2.720.521 B | 185,5 / 241,4 → 137,8 / 220,0 ms | 135,2 / 215,4 → 115,4 / 193,1 ms |

La apertura grande omitió una lectura y bajó 47,7 ms en la mediana. Una ejecución previa dio 164,0 ms para la misma apertura y un p95 de 223,1 ms en escritura. La ruta de escritura sigue validando y rotando documentos completos para conservar la atomicidad entre XP y punto de control. Chromium reportó aproximadamente 10 GiB de cuota para este perfil efímero. `navigator.storage.estimate()` devolvió entre 84 y 152 KiB de uso en estas muestras, sensible a compresión y contabilización asíncrona. El tamaño JSON de la tabla permite comparar el crecimiento del documento. Los 193–223 ms de p95 de escritura del caso grande justifican una decisión sobre granularidad antes de multiplicar las partidas por mundo y añadir objetos.

## Arquitectura y riesgos abiertos

- **Seis mundos.** Geometría, paletas, trazados, encuentros y objetivos se declaran en `DungeonMap`. El catálogo identifica cada mapa y el guardado combina su ID con el equipo ordenado. Los arquetipos y la mayoría de sus comportamientos son comunes a arena y Bosque. Las estrategias de jefe se seleccionan desde el catálogo. Las patrullas de proximidad exigen alcance y visibilidad, con un máximo de dos activas. Su IA y colisiones siguen simulándose si una patrulla ya activada sale de cámara. Un segundo mundo debe verificar el selector, ID, guardado simultáneo por equipo y recuperación. Si crece mucho un mapa individual, siguen escalando la geometría estática, las búsquedas de colisión, la pintura del minimapa por casillas descubiertas y el catálogo de patrullas elegibles.
- **Arte y memoria.** Las capas, anclajes y tiempos del arte aprobado se conservan. Se cargan atuendos y efectos necesarios para cada partida o vista de laboratorio. Un atlas futuro con más capas debe medirse con GPU real, incluyendo cola de fotogramas, cambios de textura, memoria nativa y recorridos largos por los límites de bloques. El entorno actual sirve para comparar software.
- **Persistencia.** IndexedDB aún escribe documentos completos con perfiles y puntos de control. El inventario debe definir su modelo y decidir si separar registros cuando se conozca el volumen normal y extremo. Cualquier migración debe preservar las recompensas atómicas, las partidas por mapa y equipo, los conflictos de revisión y las copias recuperables.
- **Mantenimiento y compatibilidad.** El grafo estático de ejecución tiene 57 módulos TypeScript, 179 referencias locales y ningún ciclo detectado. Phaser es la única dependencia de ejecución declarada. Vite, TypeScript y Playwright se usan en compilación y pruebas. Sigue existiendo código de compatibilidad para la Arena v0.1 y el Bosque Alpha. La matriz automatizada cubre Chromium y dispositivos simulados. Permanecen pendientes Firefox, Safari/WebKit, Windows con dos mandos físicos y teclado, y una sesión real de tres personas.

Consulta el [registro de deuda técnica](TECHNICAL_DEBT.md) para criterios de cierre.

## Controles de calidad

Node 24.22.3. Instalación con `npm ci`, TypeScript estricto, 42 pruebas unitarias, compilación, `actionlint` y `npm audit --audit-level=high` con cero avisos. En los módulos ejercitados por Node, la cobertura fue de 97,33 % de líneas, 91,94 % de ramas y 97,33 % de funciones. Vite mantiene el aviso del bloque principal (1.353,40 kB, 374,13 kB gzip). Las pruebas de navegador cubren el prefijo `/family-arpg/`, el arte aprobado, la migración de partidas antiguas, IndexedDB y los controles cooperativos.

## Reproducir

Instala el lockfile con Node 24 en la rama auditada y en un árbol limpio en `55c6fa3`. Ejecuta desde la rama auditada con el mismo Chromium y sin otros benchmarks concurrentes.

```sh
export PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium
WILDVERSE_AUDIT_ROOT=/ruta/a/la/base npm run benchmark:audit
npm run benchmark:audit
WILDVERSE_AUDIT_ROOT=/ruta/a/la/base WILDVERSE_AUDIT_SUITES=world WILDVERSE_AUDIT_RENDERER=webgl npm run benchmark:audit
WILDVERSE_AUDIT_SUITES=world WILDVERSE_AUDIT_RENDERER=webgl npm run benchmark:audit
npm run benchmark:arena
```

Ejecuta `npm run benchmark:arena` también desde el árbol base. Cada ejecución devuelve JSON por escenario, incluido el nombre que informa el controlador. Para repetir con GPU real, usa Chromium con WebGL acelerado y comprueba que el nombre informa una GPU física. Registra el sistema y controlador con las cifras.
