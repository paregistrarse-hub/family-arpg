# Wildverse · Selección del paquete gráfico v1

Origen `art@1ab8ccc`, archivo `Wildverse_paquete_grafico_v1.zip` con SHA-256 `a432d425fdf5410a8aba0d78f57b06d60047c722d08e258f2feb9b79056bb394`. Arte original del proyecto generado con ChatGPT/ImageGen. La entrega original no declara exclusividad legal.

- El bosque combina árboles, rocas, flores, helechos, raíces y cristales según el ambiente. La composición se pinta en bloques estáticos deterministas. La decoración respeta geometría y colisiones existentes.
- Mercader, herrería y portal se componen con el terreno de la aldea. Se añaden detalles de mercado, iluminación y vegetación. Los botones conservan sus posiciones y acciones.
- Santuarios y cofres comparten un atlas de 400×320 con el bosque. El cofre muestra cuatro fotogramas y termina en el estado guardado. El conejo usa cinco fotogramas seleccionados en una hoja separada de 200×36, cargada para equipos con invocador.
- Se incorporan el emblema y el divisor vegetal. Los textos, el foco, la navegación y los botones continúan siendo HTML.
- Se excluyen el ratón, los iconos que sugerían recompensas distintas, los componentes de interfaz redundantes, la mancha de camino no repetible y las referencias de héroes. La marcha vertical definitiva sigue pendiente de fotogramas aprobados. Se conservan las mecánicas, el guardado y la IA existente.

La arena de diagnóstico reutiliza una textura estática para suelo y obstáculos. Los cadáveres e invocaciones fuera del encuadre omiten su actualización gráfica. Los bloques de campaña se liberan como hasta ahora. El ZIP, las referencias de revisión y el audio quedan fuera del build.

## Rendimiento con 60 enemigos

Se alternaron dos pasadas de la base `cbb3e39` y dos de la entrega. Mismo Chromium 156, ANGLE/SwiftShader, semilla, arena, 1366×768, tres jugadores y 60 enemigos. El banco usó 3 s de calentamiento y 15 s de simulación. El p95 histórico de 383,3 ms variaba entre pasadas. La mejora se repitió frente a las dos muestras nuevas de la base.

| Pasada | FPS | Fotograma p50 / p95 / p99 en ms | CPU p95 actualización / renderizado en ms | Heap activo / tras cerrar en MiB |
| --- | ---: | ---: | ---: | ---: |
| Base 1 | 4,56 | 200,0 / 349,9 / 416,7 | 8,5 / 18,2 | 23,02 / 21,19 |
| Entrega 1 | 7,22 | 116,7 / 216,6 / 266,6 | 8,9 / 6,0 | 23,70 / 21,23 |
| Base 2 | 4,35 | 216,6 / 349,9 / 416,7 | 9,3 / 31,4 | 22,41 / 21,18 |
| Entrega 2 | 7,85 | 116,7 / 183,3 / 183,4 | 6,2 / 7,0 | 22,76 / 21,22 |

La mayor diferencia está en el coste de renderizado de la escena. El banco mide la arena por software y no estima el rendimiento del bosque en GPU física.

## Comparativas en Chromium

Cada par usa la misma resolución, equipo de tres y posición. Para distinguir el cofre del grupo, se capturaron sus estados desde una posición que permite abrirlo y deja visible la tapa. Las imágenes son del juego ejecutado, no de las planchas del ZIP.

| Vista | 1366×768 | 1920×1080 |
| --- | --- | --- |
| Bosque, aliados, cofre y nido | [Comparativa](../art-reference/enrichment-playtest/bosque-1366.webp) | [Comparativa](../art-reference/enrichment-playtest/bosque-1920.webp) |
| Aldea, comercio, herrería, pausa y resultados | [Comparativa](../art-reference/enrichment-playtest/aldea-menus-1366.webp) | [Comparativa](../art-reference/enrichment-playtest/aldea-menus-1920.webp) |

Quedan pendientes la aprobación artística en una partida familiar y la comprobación en GPU y mandos físicos.
