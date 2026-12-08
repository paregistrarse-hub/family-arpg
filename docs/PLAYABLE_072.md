# Wildverse v0.7.2 · Revisión visual y de controles

La Aldea del Umbral tiene un escenario ilustrado en pixel art con edificios diferenciados, toldo de mercado, fragua, portal de piedra, arroyo, puente y faroles. El punto de entrada, las compras, ventas, mejoras y la composición del grupo conservan las rutas existentes. Inicio, perfiles, selección y aldea usan el ancho y la altura del viewport. Inventario, pausa, comercio y resultados abren superficies de pantalla completa. El combate conserva el encuadre compartido 2:1, con espacio alrededor del lienzo a 16:9 para mantener la escala uniforme.

El Bosque usa cinco motivos en el mismo catálogo de mapas. Los claros tienen flores y copas caducas. El sendero gana helechos y rocas. La hondonada incorpora setas. El nido combina coníferas y seda. El santuario tiene cristales y reflejos rúnicos. Las capas se pintan una vez por bloque al cargar y el ciclo de residencia y liberación de texturas sigue vigente. La decoración visual queda fuera de las colisiones. Los santuarios del musgo usan una runa luminosa cuando se activan. El cofre conserva su posición y alcance de interacción, con tapa articulada y destello al abrir. Los aliados invocados muestran conejos con salto y acometida en una sola textura de 120×20 px por partida. Los nuevos gráficos de entorno y aliados son originales del proyecto.

## Cómo navegar al terminar

Victoria, derrota, punto de control de la aventura clásica y confirmaciones de reinicio abren con el foco en el panel. Soltad movimiento, disparo e interacción antes de elegir. En teclado, pulsad **Tab** o **Mayús+Tab** para elegir y **Enter** para confirmar. En mando, pulsad **cruceta** para elegir y **Start** o la pausa calibrada para confirmar. El joystick y los botones de ataque no ejecutan acciones del resultado. En un mando sin cruceta calibrada se puede usar el teclado. También se puede elegir directamente con el ratón cuando el equipo ha soltado los controles.

El resultado de victoria presenta zonas, cofres, tiempo, XP, progreso de campaña y estadísticas de cada participante y del equipo. Las acciones conservan el botín pendiente, la siguiente fase disponible y el regreso a la aldea. La configuración de mandos sigue visible en el flujo normal. La arena y el laboratorio requieren `?diagnostico=1`; ese acceso conserva también la recuperación de una ronda antigua de arena.

## Arte canónico de protagonistas

Se compararon visualmente las celdas frontales y traseras de tigre, mono, panda y dragón con las tiras provisionales y el GIF de marcha vertical. Las tiras provisionales cambian silueta, cara, detalle y proporciones. Se retiraron del manifiesto de ejecución y se conservaron como material histórico. Perfiles, selección, inventario y aldea recortan la misma pose frontal aprobada. El combate conserva todos los píxeles de los laterales y usa las poses aprobadas frontal y trasera para norte/sur con una traslación pequeña, señalada como provisional en el laboratorio.

**Pendiente de arte.** Faltan fotogramas de marcha norte y sur aprobados para las cuatro especies. La traslación conserva la identidad y no constituye una animación de pasos definitiva. Los clips compartidos de daño, caída y resurrección conservan su orientación de origen.

## Capturas y validación

Comparativas reales del build de `580c136` y de v0.7.2 en Chromium, con los mismos perfiles, posiciones y resoluciones de viewport, a 1366×768 y 1920×1080. La captura de resultado usa un punto de control completado con estadísticas de ejemplo. Las pruebas de navegador también completan fases con combate y guardado reales. [Capturas](../art-reference/playtest-072/)

Queda pendiente probar mandos físicos, GPU física y la aceptación del acabado en otra partida familiar.
