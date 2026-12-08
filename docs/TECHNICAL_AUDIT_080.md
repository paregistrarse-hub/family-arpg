# Auditoría técnica de Wildverse v0.8

Base `7d90945`, posterior a la integración gráfica y sonora de v0.7.2. La revisión combina inspección del código, trazas de Chromium, pruebas de componentes y recorrido de campaña. Alta indica un requisito de salida o un fallo de integridad observado. Media indica un efecto sobre carga, presentación o escalado. El coste estima el trabajo de cierre pendiente.

| Hallazgo | Gravedad | Evidencia e impacto | Estado y coste |
| --- | --- | --- | --- |
| Dos siluetas para un mismo héroe | Alta | El manifiesto cargaba `lateral.png` para marcha y ataques verticales. Perfiles, equipo, inventario y aldea leían la misma hoja estilizada. | Corregido. Catálogo, retrato compartido y prueba visual de 4 especies × 4 clases × 4 direcciones. |
| Fallo de imagen persistía al reiniciar | Media | `CharacterResources` marcaba como solicitadas las texturas antes de conocer el resultado. Una carga perdida quedaba fuera de los siguientes lotes. La caché se asociaba al clip, incluso si se sustituía la textura. | Corregido. Reintento al volver a precargar, validación por textura concreta, regresión con una petición abortada y respaldo chibi. |
| Un efecto podía sonar al reactivar volumen | Media | `WildverseAudio.play` esperaba una descarga/decodificación. Bajar y restaurar el bus conservaba el evento en vuelo. | Corregido. La transición a volumen cero invalida la generación del efecto y corta voces. Regresión con solicitud retenida. |
| Colisiones de patrullas en espera | Media | `Dungeon.addPack` registraba un colisionador por residente aunque la patrulla no se movía. `populate` también creaba copias de candidatos fuera del alcance. | Corregido. Los residentes conservan su posición, imagen y capacidad de recibir impactos. Se activa la física al despertar. Prueba de patrullas dormidas y activas en las rutas. |
| Ordenación de objetivos cercanos bajo carga | Baja | `nearest` calculaba una raíz para cada candidato antes de descartar por alcance/visibilidad. | Corregido. Se comparan distancias al cuadrado y se preservan el primer objetivo en empate, la línea de visión y el límite de alcance. |
| Dependencia circular de campaña y progresión | Media | El grafo estático detectó que progresión importaba la campaña para leer el multiplicador de vida y la campaña importaba progresión para normalizar los desafíos. Acoplaba la inicialización de catálogos con el cálculo general de estadísticas. | Corregido. El multiplicador de +5 % vive en el catálogo de progresión. La prueba existente de maestría cubre el mismo total. |
| Banco de auditoría obsoleto | Media | La prueba de mundo carecía de la interfaz de recogida automática y podía quedarse esperando tras una excepción de Phaser. Los objetos artificiales de almacenamiento usaban el campo de una versión anterior. | Corregido. El banco indica errores de escena, acota la espera y confirma que se abren los puntos de control y los objetos de inventario actuales. |
| Recursos de terreno al cruzar el encuadre | Media | La cámara mantiene bloques visibles y un anillo de precarga. Un desplazamiento grande puede preparar varios bloques visibles en el mismo fotograma. El coste de la subida y la memoria nativa dependen del controlador. | El terreno sigue horneado y se libera al salir; los caminos se construyen una vez por bloque. Abierto medir GPU real y cruzar límites de bloques. Coste medio. |
| Límites del catálogo y del bestiario | Media | `DungeonMap` separa geometría, regiones, caminos, encuentros y objetivos; `Dungeon`, el portal y la música aún conocen la campaña del Bosque. Los jefes reutilizan arquetipos y la estrategia del Guardián tiene implementación propia. | Abierto al incorporar el segundo mundo. Parametrizar selección de campaña, arte y banda sonora sobre IDs estables; testear dos catálogos y puntos de control simultáneos. Coste medio. |
| Tamaño de mapa, población y minimapa | Media | Las paredes fusionadas se instancian para toda la sesión. La navegación indexa bloqueos, se activa por distancia y línea de visión, y el minimapa repinta al cambiar la exploración. El guardado reúne las casillas exploradas en el punto de control. | Abierto. Medir un mapa mayor antes de añadir indexación adicional, presupuestar física y texturas por escena. Coste medio. |
| Importación, concurrencia y recuperación | Media | IndexedDB rota actual/anterior con una revisión optimista. Conserva la copia previa a importar y permite exportar una sesión obsoleta. La lectura de archivos, validación y exportación JSON completas ocupan memoria proporcional al tamaño. | Se conserva el formato v10. Quedan pendientes la retención de archivos dañados y el estrés de cuota con docenas de equipos. Coste medio. |
| Navegación cooperativa y accesibilidad | Media | Teclado, dos mandos simulados, controles mantenidos al terminar, reanudación, comercio, inventario y configuración de audio se cubren en navegador. La selección de diálogos y los avisos necesitan revisión con lector de pantalla. | Quedan pendientes los mandos físicos, Firefox/WebKit y la accesibilidad asistida en la plataforma familiar. Coste medio. |
| JavaScript inicial, duplicación y legado | Baja | Phaser es la única dependencia de ejecución declarada. Vite señala el bloque mayor de 500 kB. Arena y Bosque Alpha siguen siendo rutas de diagnóstico y compatibilidad con partidas previas. | Se archivaron los cuerpos rechazados fuera de `public`. Medir arranque frío de menú antes de separar Phaser en otro bloque. Coste medio. |
| Límites del lector de copias | Baja | La UI trata los datos importados como texto y el esquema comprueba referencias, límites y versiones antes de escribir. Una copia muy grande puede bloquear el hilo durante el análisis JSON. | Pendiente medir en la plataforma objetivo antes de elegir streaming, un trabajador o un límite de producto. Coste medio. |

## Rutas revisadas

- `src/content/maps`, `domain/map-geometry`, `game/dungeon`, `game/navigation` y `game/dungeon-art` comparten la geometría declarativa. Obstáculos, puertas, objetivos y checkpoints retienen sus IDs y coordenadas.
- `Player`, `EnemyAI`, `Guardian` y `Skills` conservan escalado cooperativo, daño, resurrección, ataques y botín. El arte consume señales de esos sistemas. Se revisó activación y liberación de residentes, retirada de proyectiles y transiciones.
- `SaveSession`, `partition`, `schema` y los flujos de importación preservan revisión y transacciones de progreso. Inventario y economía usan confirmaciones atómicas para recogida, intercambio, compras y herrero. Los tests conservan juegos migrados y rechazan revisiones de escritura obsoletas.
- El audio conserva la reproducción bajo gesto, las tres pistas, los 40 efectos, la caché acotada y el presupuesto de 14 voces. La prueba cubre silencio, volumen, foco y cancelación de voz pendiente.
- Se revisaron las dependencias del lockfile y los workflows, la cobertura de dominio y las pruebas de navegador del flujo cooperativo, HUD, resultados e importación.
- Axe Core 4.14.1 no detectó infracciones en las comprobaciones automatizables WCAG 2 A/AA y 2.1 A/AA de inicio, audio, perfiles, equipo, inventario y aldea a 1366 × 768. Queda la revisión con lector de pantalla y mandos físicos.
- La prueba de rollback abrió el build v0.7.2, sembró un punto de control y 89 de oro, creó un personaje en v0.8 y volvió a v0.7.2 en el mismo origen. El build anterior leyó la nueva revisión de IndexedDB y reanudó el punto de control.

## Comparación antes y después

Se usó Chromium 156.0.8078.79 en el mismo entorno Linux. Arena usa un viewport de 1366 × 768 y un lienzo lógico de 960 × 480. Cada toma pasa 3 s de calentamiento y 15 s nominales de muestra con audio, tres jugadores y 60 enemigos. Se alternaron dos tomas de cada versión por renderizador. El banco mantiene vivos los 63 actores para medir carga sostenida. Las cifras de memoria RGBA provienen de las dimensiones decodificadas de los PNG.

| Arena con 60 enemigos | v0.7.2 | v0.8 |
| --- | ---: | ---: |
| Canvas 2D · FPS, intervalo de dos tomas | 56,67–57,20 | 56,17–58,34 |
| Canvas 2D · p95 de fotograma | 16,8 ms | 16,8 ms |
| Canvas 2D · mediana de p95 de CPU, lógica / renderizado | 3,60 / 3,70 ms | 2,85 / 3,25 ms |
| WebGL SwiftShader · FPS, intervalo de dos tomas | 5,83–7,00 | 6,40–7,76 |
| WebGL SwiftShader · p95 de fotograma | 216,7–283,3 ms | 200,0–283,2 ms |
| WebGL SwiftShader · mediana de p95 de CPU, lógica / renderizado | 12,00 / 10,20 ms | 9,45 / 10,80 ms |
| PNG de héroes y efectos cargados | 42 | 42 |
| Texturas de héroes y efectos, bytes RGBA estimados | 15,38 MiB | 14,73 MiB |

Cada hoja de marcha chibi ocupa 0,78 MiB RGBA frente a 1 MiB de la hoja anterior. El PNG comprimido de la marcha es mayor porque contiene 26 celdas frente a 16. Las texturas se cargan por equipo y las variantes de referencia se reservan al laboratorio. SwiftShader ejecuta WebGL por software. El entorno no expone una GPU física. Los intervalos se solapan y el p95 de renderizado de SwiftShader subió en la comparación.

### Exploración y ciclo de vida

Se midió el Bosque con tres personajes, Canvas y un viewport de 1920 × 1080. La primera toma tomó muestras durante movimiento y combate y simuló 600 s en diez reinicios. Dos tomas adicionales de fotogramas por versión repitieron el mismo recorrido corto.

| Bosque Canvas 2D | v0.7.2 | v0.8 |
| --- | ---: | ---: |
| FPS, dos repeticiones de fotogramas | 54,56 / 59,43 | 56,00 / 58,86 |
| p95 de fotograma en esas repeticiones | 33,3 / 16,8 ms | 16,8 / 16,8 ms |
| p95 de CPU de renderizado en esas repeticiones | 5,4 / 3,0 ms | 6,4 / 4,5 ms |
| Colisionadores al final de las muestras iniciales | 53 | 37 |
| Mediana de colisionadores tras diez reinicios | 23 | 5 |
| Texturas de terreno residentes tras los reinicios | 9–16 | 9–16 |
| RGBA estimada de terreno tras los reinicios | 2,27–5,49 MiB | 2,27–5,49 MiB |
| Pico de heap JS tras los reinicios | 23,78 MiB | 24,27 MiB |
| Heap JS tras destruir el juego al terminar el ciclo | 22,88 MiB | 22,84 MiB |

La toma con ciclo de vida dio 54,57 → 41,15 FPS y 16,8 → 66,7 ms de p95. La caída no se repitió en las dos muestras posteriores. El p95 de CPU de renderizado siguió por encima de la base en las dos repeticiones. Conviene medir la preparación de bloques y la memoria nativa en un equipo físico durante una partida larga. El ensayo simulado mide el heap JS y el límite de texturas residentes.

### Persistencia y navegación

IndexedDB se midió con tres copias de documento completo para observar la apertura y la primera escritura tras restaurar datos. Los 30 objetos por personaje son válidos en el esquema v10. Se muestran milisegundos como p50 / p95 de siete tomas. Las cifras fluctúan en el almacenamiento compartido del entorno. Ambas versiones usan el mismo código de persistencia.

| Personajes / equipos / objetos por personaje | Tamaño | Apertura anterior → actual | Primera escritura anterior → actual |
| --- | ---: | ---: | ---: |
| 8 / 12 / 0 | 32.714 B | 11,2 / 68,2 → 4,1 / 6,0 ms | 12,5 / 28,3 → 6,1 / 8,2 ms |
| 24 / 48 / 30 | 202.110 B | 30,0 / 170,1 → 16,7 / 33,0 ms | 44,3 / 168,2 → 23,2 / 30,6 ms |
| 24 / 1.000 / 30 | 2.675.810 B | 285,2 / 605,0 → 159,6 / 260,0 ms | 603,6 / 936,3 → 455,8 / 1.166,2 ms |

Las 1.200 actualizaciones de rutas y las 120.000 comprobaciones de visibilidad devolvieron los mismos resultados en ambas revisiones, con suma de rutas 957.420 y 12.928 líneas libres. El resultado valida equivalencia de geometría en ese recorrido. El caso de 1.000 equipos muestra por qué conviene medir las copias grandes en los dispositivos de destino antes de ampliar el catálogo.

## Validación reproducible

```sh
npm ci
npm audit --audit-level=high
npm run typecheck
npm run test:coverage
npm run build
npm run test:integration
npm run test:visual
```

Para repetir los bancos con el mismo Chromium, configura `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. Usa `WILDVERSE_AUDIT_ROOT` para apuntar al árbol base e instala su lockfile. Ejecuta `npm run benchmark:audit` en ambos árboles. `WILDVERSE_AUDIT_CYCLES=0 WILDVERSE_AUDIT_SUITES=world` repite solo los tiempos de fotograma del mundo. En la arena usa el mismo `scripts/arena-benchmark.mjs` en ambos árboles con `WILDVERSE_BENCHMARK_AUDIO=on` y `WILDVERSE_BENCHMARK_RENDERER=canvas` o `webgl`.

[Deuda técnica priorizada](TECHNICAL_DEBT.md) · [Entrega visual y rollback](PLAYABLE_080.md)
