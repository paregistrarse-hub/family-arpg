# Dulces: revisión de calidad tras la partida familiar

Rama independiente de development/v0.9.3.a; no incluye la PR del Desierto.

- I01 tiene proporciones de reposo/marcha/daño generalmente coherentes; J01 usa celdas mayores con cuerpos de tamaño similar. En vez de escalar la celda completa a la misma medida, se conserva la relación de píxel del cuerpo I01 para todas las poses. Gominola no cambia. Los fotogramas de muerte originales se mantienen (donut, chamán y unicornio muestran la misma silueta y ornamentos que en reposo).
- Unicornio: 96 → 116 unidades de tamaño gráfico, sin variar la colisión ni daño de carga. Rey: 150 → 240; radio de colisión 43 → 60, comprobado por el nuevo escenario de navegación; no cambia vida ni daño.
- Gólems: chocolate negro (primer minijefe) y chocolate blanco (Fortaleza); se conservan IDs, perfiles, patrones y recompensas. Se remapea la paleta de los atlas una vez por textura, incluyendo ataques, sin modificar imágenes originales ni alfa.
- Los tres jefes se desplazan tras activarse durante reposo y recuperación, conservan origen fijo durante aviso e impacto, respetan radio de colisión, navegación y ralentizaciones. Velocidades: negro 65, blanco 76, Rey 82/108 en fase 2. El blanco puede aproximarse al alcance de su anillo.
- Puertas: nuevo dibujo cenital repetido, orientado al corredor, centrado en el rectángulo físico. Al abrir solo quedan postes laterales y desaparece la barrera. Sin cambiar colisiones de mapa, efectos ni lógica de desbloqueo.
- Pruebas: escala efectiva y contraste de los siete cuerpos en Canvas/Phaser, movilidad de tres jefes con y sin pared, geometría de todas las puertas. Pendientes CI y una partida cooperativa real en portátil. Las medidas de escala son tamaños de celda de presentación, no alturas exactas de silueta.
