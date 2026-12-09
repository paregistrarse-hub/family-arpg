# Piloto Praderas de azúcar · v0.9.2

Abrir pilot.html en un navegador de escritorio. Archivo autónomo de 15 985 bytes, sin red ni dependencias. SHA-256: abed742d996c25001cff153bda1ec09f392fd22467e8e333aebc74dfd1f6cc83. El botón de exportar genera PNG RGBA 768 × 128 con 6 celdas de 128 × 128, pivote propuesto (64,96). No se distribuye en dist ni se carga desde Phaser. Fuente original creada para esta preproducción, sin activos externos.

## Verificado

Chromium local, viewport 1366 × 768, prueba con contenido HTML cargado directamente en la página (el entorno bloquea navegación file://). Sin excepciones JS observadas en los recorridos probados. Embestida con aviso y retorno a reposo; caída sostenida y recuperación; control de audio y silencio; descarga PNG. Las seis celdas son distintas y su alfa no toca los límites. Se inspeccionó la composición preliminar. Audio WebAudio de 16 compases (104 BPM, ~36,9 s), tres señales sintetizadas (aviso, impacto, recuperación); no es la mezcla ni la banda sonora Ogg final. El control de audio se verificó por estado y ausencia de errores, no mediante escucha humana.

## No aprobado todavía

El escenario procedural es un boceto de materiales y composición, no un atlas modular definitivo. El unicornio es candidato lateral, no un modelo aprobado; requiere mejor anatomía, silueta, continuidad de marcha, orientaciones necesarias y poses dibujadas individualmente. No confundir la exportación válida con una animación de calidad definitiva. El ritmo del aviso es únicamente ilustrativo, no cambia parámetros de combate. No hay integración de héroes, colisiones, cámara, IA, guardado ni controles de mandos en el prototipo. No se han medido FPS comparativos ni memoria de la campaña ni ejecutado la CI completa. Falta instrumentar la música, preparar Ogg, mezclar, escuchar y validar el sonido real. Antes de producir los restantes biomas, elevar la riqueza de terreno, variedad de props, profundidad, animaciones y acabado de audio según docs/DULCES_092_PREPRODUCTION.md.

No modificar main ni maintenance/v091-audit por este piloto. Sin uso de Codex.
