# Revisión del Desierto tras la partida familiar

Rama fix/v0.9.3.a-desierto-calidad. Base publicada caabcb0; se conserva el commit 86ef635 de ajuste de portátil.

- Arte: 8 hojas existentes, 4 clips de 6 fotogramas, 192 celdas. Se conservaron reposos y ataque del Faraón. Las marchas, otros ataques y caídas se derivaron de la pose completa mediante deformación/rotación y anclaje por alfa; no son animaciones dibujadas a mano. Sin cambiar manifiesto, escala, FPS o hitbox. [Mediciones de píxeles](evidence/desert-quality/asset-validation.json). Comparar las siluetas y la continuidad en juego real antes de fusionar.
- Puertas: centro lógico del rectángulo, paneles con relación 82:100 repetidos a lo largo del corredor, huella bloqueada delimitada, destrucción del contenedor al abrir. Colisiones originales intactas.
- Minijefes: Guardián 74 px/s y Reina 92 px/s, sólo una vez activos y durante recuperación/descanso. Distancia de parada 135/115, radio real, navegación por revisión, trayectoria recortada a paredes. Faraón móvil: 84 px/s (110 en fase 2), distancia de parada 155; conserva el origen fijo durante avisos e impactos. Sello solar decorativo cambia de color y velocidad en fase 2. Aviso e impacto con origen capturado. Sin cambios de daño, vida, botín, patrones o guardado.
- Terreno: se quita la sombra cuadrada bajo obstáculos interiores; capas de ruta sobrias y relieves de los atlas existentes en Necrópolis, Hormiguero y Templo. Se respeta la huella de peligros. Dunes/Oasis comparten sus mejoras entre dificultades. Sin nuevos atlas ni resolución.

## Validación de cierre

1. CI completa y pruebas de regresión de puertas/movilidad. Comparar dos resoluciones (1366×768 y 1920×1080), una partida cooperativa de tres, apertura de las dos puertas en cada fase y reinicio/guardado. Confirmar que no se dibuja fuera de colisión y que se mantiene la señal de peligro.
2. Ver las cuatro poses de los ocho enemigos y ambos sentidos. No aprobar por un fotograma aislado. Comprobar muerte y escala de marcha y ataque.
3. Guardián/Reina: acercarse, alejarse tras activación, comprobar movimiento, obstáculos, aviso inmóvil, daño sólo en activo, invocaciones y ausencia de bloqueos. Faraón con los mismos criterios de movilidad y cobertura; otros mundos sin regresión.
4. Benchmark de arena con tres jugadores frente a caabcb0. Pendiente de ejecutar CI y partida real; no se presupone una mejora medida de FPS.


## Faraón eterno: revisión adicional

- Hoja de arte propia compuesta una vez en Canvas (24 celdas de 224 × 224), con nemes, uraeus, collar, cetro articulado, capa, marcha con piernas independientes y caída de la misma silueta. Se conservan pivote, escala y PNG original como respaldo. No se modifica la hoja binaria original ni su evidencia histórica.
- Se amplían las pruebas de navegación de dos a tres jefes y se añade una prueba de dimensiones, márgenes y diversidad de fotogramas. Pendiente comprobar CI y apariencia en partida real.
## Comprobación de integración

- DQ01 se conserva intacto en `art-reference/desierto-calidad/DQ01/`; las ocho hojas del ZIP coinciden píxel a píxel con sus PNG en la rama. Antes del rediseño adicional del Faraón, en Chromium se comprobaron los 192 fotogramas en ambos sentidos (384 selecciones), incluidos los clips de caída. La anchura y altura de los fotogramas vivos respecto al primer reposo pasaron de un intervalo 54–105 % a 92–110 %.
- Las diez puertas de Aventurero se comprobaron cargando el atlas real: centradas, sin estirar los paneles y bloqueando hasta vencer al grupo. Al abrirse desaparecen tanto la representación como la colisión, y se puede activar el siguiente punto de control. La geometría de las cuatro dificultades se comprueba por separado.
- La prueba de campaña detectó que Arcade podía empujar a un minijefe circular incluso con `immovable`, hasta dejarlo dentro de un muro y provocar guardados rechazados. El Guardián, la Reina y el Faraón ya no ceden al contacto, pero conservan su persecución y el aviso inmóvil. Al reanudar, conservan posición y vida si el cuerpo cabe; una posición antigua inválida vuelve a la posición del encuentro. La revisión del arte del Faraón va en cambios independientes; DQ01 conserva su hoja de respaldo.
- El inventario de pausa se comprobó en ventana y pantalla completa con tres héroes y mochila de 30 piezas (1366×768, 1920×1080 y 1093×614); los controles se mantienen accesibles y la comparación larga tiene desplazamiento propio. No se comprobó el portátil ni los mandos físicos de la familia.
