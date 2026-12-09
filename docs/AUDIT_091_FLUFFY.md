# Segunda auditoría de Wildverse v0.9.1

Base de publicación: `main` en `32d4706` (PR #21). Base de esta revisión: `maintenance/v091-audit` en `4fb69e4` (PR #23). Esta rama añade los cambios siguientes, sin integrar en main. No se ha abierto una tarea de Codex.

## Hallazgos corregidos

- **Audio al recuperar el foco.** Si se esperaba la decodificación de una nueva pista y el navegador perdía el foco, al volver podía continuar la pista antigua toda la escena. El mezclador ahora recupera la pista solicitada si difiere de la activa. Si ya coincide no la reinicia. La prueba reproduce el orden de eventos con una carga retenida; falla con el comportamiento anterior y pasa con la corrección. No cambia la mezcla, narración sonora ni archivos de sonido.
- **Peso de la portada.** El logo de 1514 × 1039 pasa de PNG a WebP sin pérdida: 2 226 189 → 1 774 392 bytes (−451 797 bytes, −20,3 %). Comparación de píxeles RGBA exacta tras decodificar. No cambian diseño, encuadre, dimensiones ni posición.

## Inventario, armas y recursos

- Abrí el inventario del juego con doce armas legendarias en Chromium, a [1366 × 768](evidence/fluffy-v091/inventario-legendarios-1366.png) y [1920 × 1080](evidence/fluffy-v091/inventario-legendarios-1920.png). La prueba comprueba carga, límites del recorte, contenido opaco (no solo dimensiones) y los tres orígenes de iconos. Además equipa una Espada de la marea desde la comparativa y verifica el icono en la ranura y el respaldo de espada cuando se simula un fallo de carga de su atlas.
- Reejecuté la regla de presupuesto legendario frente a rarezas inferiores al mismo nivel y grado de mejora. No cambié potencia ni probabilidades aprobadas. Un objeto superior en nivel, un conjunto o un enfrentamiento particular pueden alterar qué conviene equipar.
- Amplié la prueba de combate de Phaser para verificar efectos de los **doce** legendarios en Bosque, Agua y Desierto, incluidos daño adicional, perforación, ralentización, duración, línea de visión, límites de invocación y el pulso del Grimorio abisal con Descarga eléctrica. Esto comprueba que los efectos actúan; no equivale a certificar equilibrio ni diversión en todas las composiciones o dificultades.
- Verificación de arte: 135 PNG, 839 celdas, 576 módulos, 1 536 transiciones, 127 fotogramas de arte acuático, 192 de enemigos de Agua y 240 del bestiario. FFmpeg decodificó los 98 OGG sin errores. No se reemplazaron los héroes ni se rediseñaron recursos.

## Alcance de las pruebas

- TypeScript, build de producción, pruebas de dominio con cobertura y auditoría npm (0 avisos de vulnerabilidad). Las pruebas de navegador cubren aldea, inventario, combate, jefes, expediciones, resultados, progresión, copias, migración, escritura atómica, dos pestañas, pausa, mandos simulados y audio.
- Banco de escritorio remoto: Chromium 158, Canvas 2D, 1920 × 1080, tres personajes, Bosque con un ciclo de 300 segundos de simulación. p95 de fotograma: 16,8 ms en main y en la rama; una pasada dio 57,11 frente a 59,43 FPS, sin base para prometer mejoras de FPS. Heap JS al destruir la escena: 9,60 MiB en ambos; no incluye memoria nativa ni de GPU. Navegación dio el mismo checksum en ambos, con tiempos variables. Prueba sintética de IndexedDB: 24 personajes × 30 objetos y 48 equipos (202 110 bytes de JSON) escribieron en 12,8 ms p95 en la rama; con 1 000 equipos subió a 248,5 ms. No se tocó el formato de guardado para estas mejoras. En cinco entradas y salidas de Agua, el heap JS tras regresar a la aldea pasó de 7,33 a 8,24 MiB. Es una señal a vigilar con una sesión más larga; ni demuestra una fuga ni mide la memoria de GPU.
- La CI verde de la PR #23 corresponde a su revisión de origen, no a esta rama. No se modificaron reglas, guardados, mandos, progresión, contenido ni jugabilidad aprobados.

## Validación física pendiente

En una copia del guardado v13: probar teclado + dos mandos USB (incluida desconexión/reconexión), recoger y equipar un legendario por nivel comparable en una partida real, contrastar su efecto contra grupo y jefe, y alternar de ventana mientras cambia la música. Medir GPU, tiempos de fotograma y estabilidad tras varias expediciones en el equipo familiar. No confundir cobertura automatizada con validación exhaustiva de hardware o del balance.
