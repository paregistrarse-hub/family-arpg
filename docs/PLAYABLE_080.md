# Wildverse v0.8 · Identidad chibi y pulido del Bosque

La referencia de los cuatro protagonistas es la silueta chibi visible en `idle-east.png` y `idle-west.png`. Ambos reposos laterales, los ataques laterales derivados y los clips originales de daño, caída, resurrección y celebración se conservaron. Los cuerpos estilizados de `lateral.png` se conservan como [referencia histórica](../art-reference/legacy-heroes/) fuera del catálogo y del build.

## Decisiones de arte

| Estado o superficie | Recurso en ejecución |
| --- | --- |
| Reposo y ataques laterales | Chibi originales de cada especie. Se mantienen los fotogramas, las capas, los tiempos y las señales de ataque. |
| Marcha este y oeste | Seis fotogramas por dirección procedentes del paquete candidato. El oeste es el espejo del cuerpo sin arma. Los agarres se midieron de nuevo y el arma de clase conserva su capa direccional. |
| Reposo y marcha norte y sur | Reposos del paquete y seis fotogramas por dirección. El ciclo sur se construyó con articulación local de pies. Se usa a escala 0,5 con el eje en el suelo. |
| Ataques norte y sur | Mismo chibi que en reposo, con la animación del arma y el efecto que correspondan. Sigue pendiente un ciclo corporal vertical dedicado. |
| Daño, caída, resurrección y victoria | Se conservan las hojas chibi compartidas. Hacia el oeste se espejan, manteniendo el pivote. Norte y sur todavía comparten las siluetas de reacción originales. |
| Perfiles, selección, inventario y aldea | Recorte alfa de la celda frontal de la misma hoja usada en el juego. |
| Error al cargar | Reposo chibi disponible de la misma especie o marcador de jugador. El laboratorio identifica el respaldo y permite reintentar en la siguiente entrada. |

El paquete candidato contiene pixel art original de Wildverse generado para el proyecto mediante ChatGPT/ImageGen. Se integraron 96 fotogramas de marcha y 8 celdas de reposo en cuatro hojas compactas. Las celdas se recortaron al mismo rectángulo de 92 × 86 por especie, preservando los píxeles y el pivote equivalente a `[64,96]` en la celda fuente. El ZIP, la plancha de candidatos y los archivos fuente del paquete permanecen en la rama `art`. Las variantes compuestas chibi de los ataques laterales se mantienen en el laboratorio para comparación.

Se reutilizó el atlas del Bosque para raíces, helechos, flores, hongos, rocas y cristales. El suelo y las franjas orgánicas se pintan al crear cada bloque estático. Los senderos conservan su trazado, con una mezcla de suelo y hojarasca. Las barreras cerradas usan raíces entrelazadas y las zonas bloqueadas mantienen vegetación densa. Umbral, senderos, hondonada, nido y santuario usan combinaciones distintas de paleta y follaje. La aldea conserva sus edificios y estaciones. El HUD y los resultados comparten iconografía y las marcas visuales del Bosque.

## Evidencia en navegador

Las comparativas usan el mismo equipo de tres, partida de referencia, cámara y viewport para ambas revisiones. Las secuencias animadas pasan señales por `CharacterView` y el controlador real de animación, en las 16 combinaciones a la vez. La prueba adicional recorre los estados individualmente con comprobación de fotogramas, anclajes y caída terminal.

- [Capturas comparativas y secuencias chibi](../art-reference/playtest-080/)
- [Dirección artística permanente](ART_DIRECTION.md)
- [Auditoría, rendimiento y límites de validación](TECHNICAL_AUDIT_080.md)

## Guardados y rollback

El documento exportable sigue en v10 y conserva perfiles, equipo, oro, progreso y mazmorras. Para volver al build anterior, exporta la partida, publica el build de `7d90945` en la misma ruta y abre el juego con el mismo origen. La sesión anterior puede leer el mismo IndexedDB. Si cambias de origen o navegador, importa el JSON desde los ajustes. Conserva el archivo exportado hasta verificar el punto de control y el inventario.
