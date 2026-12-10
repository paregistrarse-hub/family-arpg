# Dulces 0.9.2 — revisión de animaciones E02

Paquete externo Wildverse-v0.9.2-animaciones-E02.zip, 2 924 702 bytes, SHA-256 af33b7de342789a5916b4b1b96a069e4ead552d67121f72fc2ad3206cde8d9ef. [Índice E02](animation-e02-index.json). Añade marcha de gominola: seis poses con movimiento de piernas y brazos sin armas ni armadura nueva. Escala común, alfa limpio, celdas 128×128, pivote (64,100), 110 ms por fotograma. Diferencias en ojos, acabado y perspectiva frente a B02: candidato de revisión, no reemplaza el modelo. Se recuperan los tres clips E01 y el reposo del rey C01 byte a byte; cinco clips/30 fotogramas candidatos en total, no cinco nuevos. Los seis modelos estáticos B02 se mantienen byte a byte.

## Preparación para el cargador real

El lector de manifiestos de enemigos actual (enemy-manifest.ts) exige orientación east, seis fotogramas por estado y orden idle, move, attack, death; EnemyView refleja oeste y calcula fotograma con duración uniforme. Se preparan dos hojas parciales de revisión con 6 columnas y 4 filas: marcha de gominola en índices 6–11, reposo del unicornio en 0–5. Faltan 22 de 24 estados base en ese formato (dos candidatos estructuralmente compatibles, ninguno aprobado); otros tres clips siguen separados. No renombrar las vistas frontal/sureste a este ni tratar la embestida de tiempos variables como ataque uniforme. No completar filas con duplicados ni declarar set terminado; huecos transparentes, fuera de public.

## Revisión

El paquete incluye HTML autónomo para comparar B02 con cada candidato, velocidad, pausa y avance manual. Prueba local en Chromium mediante carga de contenido HTML: cinco clips, selector, pausa, avance manual, distinción de bucle/una vez, sin errores de página. El acceso file:// estaba bloqueado por la política del entorno de prueba, por lo que la apertura desde el disco del usuario no se ha verificado. Comprobados hashes, CRC ZIP, seis poses distintas y correspondencia de celdas, alfa y pivote. Las láminas de catálogo generadas para ataque de gominola y mago se descartan; los indicadores de finalización impresos en esas láminas son incorrectos.

Los PNG siguen fuera de GitHub, no hay integración en Phaser ni pruebas de rendimiento de estas animaciones en combate. Cero sets completos. Recomendación de producción: edición por personaje partiendo de la imagen B02, o rig de piezas sobre el arte original si se valida visualmente; no continuar produciendo catálogos ni rebajar el criterio. PR #25 permanece en borrador, sin cambios en main ni Codex.
