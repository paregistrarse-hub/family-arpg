# Wildverse v0.7.1 · Revisión de jugabilidad del Bosque

La partida ocupa el viewport con controles y HUD superpuestos. Mantiene el lienzo lógico de 960×480, la cámara compartida y el escalado proporcional. Pausa ofrece el inventario, las habilidades del grupo, el diagnóstico de mandos, la pantalla completa y el regreso. El laboratorio conserva sus paneles.

| Resolución | Lienzo v0.7 | Lienzo v0.7.1 | Área visible antes → después |
| --- | ---: | ---: | ---: |
| 1366×768 | 870×435 | 1366×683 | 36,1 % → 88,9 % |
| 1920×1080 | 1088×544 | 1920×960 | 28,5 % → 88,9 % |

Las capturas usan el mismo equipo, punto de entrada, fase y resoluciones con Chromium Canvas. [1920 antes](../art-reference/playtest-071/antes-juego-1920.webp) · [1920 después](../art-reference/playtest-071/despues-juego-1920.webp) · [1366 antes](../art-reference/playtest-071/antes-juego-1366.webp) · [1366 después](../art-reference/playtest-071/despues-juego-1366.webp)

## Bosque habitado y combate

La disposición determinista distribuye las unidades de cada grupo publicado por las superficies transitables. La franja de carga sigue el encuadre compartido y materializa residentes que se ven antes de entrar en combate. La detección por distancia y línea de visión, o un impacto, despierta el grupo. La lógica de combate se limita a los actores cercanos y se omite el dibujo fuera de la franja visible. Los grupos conservan sus IDs, índices, arquetipos, máscaras y posiciones activas al cargar. Máscaras completas antiguas se reconcilian al volver a la zona. Se mantienen los prerrequisitos, avisos y estrategias de los jefes. Los desafíos normalizados conservan su activación anterior.

Los lobos se acercan por diferentes direcciones y retroceden en recuperación. Las plantas mantienen distancia de tiro, los chamanes buscan distancia de apoyo y los ents avanzan con su embestida. La retención del objetivo, el reparto suave y la separación local reducen la concentración. El cuello de botella de la prueba de Phaser deja cruzar a los siete atacantes de primera línea.

| Escenario de 12 enemigos | Pares por debajo de 30 px antes → después | Reparto final antes → después |
| --- | ---: | --- |
| 1 participante | 33,1 → 5,4 | 12 → 12 |
| 3 participantes | 33,1 → 1,1 | 12/0/0 → 5/4/3 |

La media del tiempo de actualización de IA del escenario con tres jugadores fue de 0,08 a 0,14 ms en la muestra local. Las cifras del banco de arena por software se registran en la PR. Se volvieron a recorrer las cinco fases en Chromium con ataques reales y progresión normal.

## Arte y legibilidad

Los retratos usan la misma hoja lateral que el combate. La marcha vertical toma las celdas canónicas norte y sur y aplica una oscilación pequeña de posición con anclajes estables. El laboratorio la identifica como provisional. Se conservaron las hojas laterales y los clips compartidos de daño, caída y resurrección, que aún muestran el cuerpo de perfil. El terreno usa bordes y senderos más legibles, sombras de contacto y orden por altura para los actores. [Aldea con el equipo](../art-reference/playtest-071/seleccion-aldea.webp) · [Plancha direccional de la ejecución](../art-reference/playtest-071/identidad-direccional.webp)

## Botín e inventario

La recogida personal es automática por defecto a 132 unidades con línea de visión. En pausa se puede volver al modo manual, con recogida incluso en movimiento y prioridad para cofres y resurrección. La mochila llena conserva el botín y evita intentar escrituras sin espacio. Las pilas muestran propietario, cantidad y la rareza más alta. Tras la victoria se pueden recoger desde el resumen las piezas propias que quepan.

Ordenar alterna recientes, ranura, rareza, nivel y mejora orientativa. Este último criterio cuenta cuántas estadísticas suben o bajan y resta prioridad a la pérdida de un legendario o de una pieza de conjunto. La comparación muestra ambos objetos, la diferencia real por estadística y las pérdidas de efectos o conjunto. La cruceta se mueve por filas y columnas y enfocar una pieza abre su comparación. Desde la pausa se puede destruir una pieza de mochila mediante confirmación. Las equipadas y favoritas quedan protegidas, y la destrucción solo se anuncia cuando termina el guardado. [Inventario antes](../art-reference/playtest-071/antes-inventario.webp) · [Inventario después](../art-reference/playtest-071/despues-inventario.webp)

El formato v10 conserva la partición de IndexedDB. Acepta v9 y copias anteriores con el progreso, oro, equipo y botín intactos. Se amplía la validación del número de grupos guardados hasta el número de grupos del mapa, para conservar los activos sin truncar.

## Pendiente de validación

La marcha norte/sur definitiva sigue pendiente de revisión artística. La legibilidad visual, el ritmo, el radio de recogida y el comportamiento táctico quedan pendientes de la segunda sesión familiar. Las mediciones y capturas usan navegador automatizado y mandos simulados. Falta validar en GPU y mandos físicos.
