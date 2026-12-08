# Wildverse v0.9.1 · Desierto perdido y pulido

Integración sobre `2ea0cfb` en la PR #21. Los archivos proceden de `art` en `18cced4`. Los CRC del ZIP y todos los hashes de los manifiestos internos coinciden. SHA-256 de los ZIP recuperados:

| Paquete | SHA-256 |
| --- | --- |
| Pulido | `d300bee9f1e7f6267fad937d89e0a1d5282b902ceb6eb3547046ad292074bdfd` |
| Desierto | `cabbce2a9beda2ab83cfa326781832125b71aa69add2c0574e889d3a94c6a9fd` |

- Las cinco fases reutilizan el control de cámara, minimapa, colisiones, experiencia y guardados de mazmorra. El Desierto abre cuando cada perfil participante completa Agua en Aventurero. Todas las rutas conservan sus IDs y los tres portales posteriores quedan reservados.
- Patrullas de objetivo e individuos reproducibles a partir de las anclas del paquete. Los jefes se habilitan con sus dependencias, tienen cuerpos sólidos y anuncian sus siete patrones. Las larvas de la Reina tienen un máximo de tres. Los peligros reutilizan el reloj de simulación, avisos y enfriamiento.
- Veinte rutas con cuatro dificultades, tres maestrías normalizadas y bonus de maná por perfil. Cuatro legendarios y cinco piezas de Dinastía eterna con efectos de dos, tres y cinco piezas. Las seis composiciones y los 22 efectos originales se integran en el mezclador existente.
- El esquema v13 conserva v12 y anteriores. Antes de volver a la revisión previa, conserva una exportación v12 en un origen o perfil de navegador aparte.
- Se adoptaron los atlas de suelo/props y las tiras de proyectil. Los cuadros de marcha candidatos alteraban siluetas o recortaban las extremidades en algunas especies. Las hojas candidatas de jefes perdían las poses de caída. Se conservó la corrección canónica previa para ambos casos. Las poses de ataque del Faraón conservan la silueta de su reposo original del paquete. Se trasladó el destello al motor para eliminar el recorte oscuro que aparecía durante el ataque. Arte y audio originales de los paquetes. Los ZIP, imágenes fuente, herramientas auxiliares y candidatos descartados quedaron fuera de los recursos de producción.

## Evidencias y balance

Las capturas de exploración y combate usan el juego real a 1366 × 768 y 1920 × 1080. Los clips de héroes y jefes de las correcciones anteriores siguen disponibles. [Bosque](evidence/desert-091/bosque-1366.webp) · [Agua](evidence/desert-091/agua-1366.webp) · [Oasis](evidence/desert-091/oasis-1366.webp) · [Faraón lleno](evidence/desert-091/faraon-lleno-1366.webp) · [Faraón al 63 %](evidence/desert-091/faraon-parcial-1366.webp) · [Oasis a 1920 × 1080](evidence/desert-091/oasis-1920.webp) · [Faraón a 1920 × 1080](evidence/desert-091/faraon-parcial-1920.webp) · [Secuencia de combate del Faraón](evidence/desert-091/faraon-combate.webp) · [Galería previa](evidence/091/README.md)

Las recompensas obligatorias suman 31 550 XP. El recorrido automatizado con un trío pasó del nivel 16 al 24 sin cofres ni repeticiones. La secuencia de referencia duró aproximadamente 13 min activos, frente a los 689 s del recorrido anterior de Agua. La comparación usa niveles apropiados a cada mundo y composiciones equivalentes. Las series de daño y tiempo dependen de la estrategia y el equipo. La revisión familiar y la GPU física quedan pendientes.

Los tres retos se completaron con la carga normalizada de nivel 24. Arenas sin huella se completó en 163 s sin daño de trampas, Custodios en 205 s con ambos cofres y sin caídas, y Dueños del sol en 227 s sin caídas ni especiales durante el jefe. La normalización ajusta vida y daño para los retos. Las cuatro dificultades de campaña conservan sus propios multiplicadores.

## Rendimiento

Chromium 156.0.8078.79, Canvas 2D por software, tres jugadores y audio activo. Las muestras de mundo usaron viewport de 1920 × 1080 y lienzo de 960 × 480. La arena usó 60 enemigos, 3 s de calentamiento y 15 s de muestreo.

| Muestra | FPS | Fotograma p95 | Heap JS activo → tras destruir | Terreno RGBA estimado |
| --- | ---: | ---: | ---: | ---: |
| Agua, revisión anterior de la PR | 59,72 | 16,8 ms | 22,94 → 22,09 MiB | 5,93 MiB |
| Agua, atlas de pulido | 58,43 | 16,7 ms | 23,34 → 22,49 MiB | 16,48 MiB |
| Desierto, necrópolis | 58,72 | 16,8 ms | 23,06 → 22,26 MiB | 16,48 MiB |
| Arena de 60 enemigos | 59,00 | 16,7 ms | 23,31 → 22,02 MiB | — |

El terreno horneado pasa de 72 a 120 píxeles por celda. La muestra mantiene 12 bloques residentes y añade 10,55 MiB RGBA estimados en Agua. La carga de los atlas es por mundo. La arena queda dentro de la banda de 54,54–59,27 FPS ya medida en la auditoría. El heap JS excluye la memoria nativa de texturas y audio. [Mediciones anteriores](evidence/091/performance.json)
