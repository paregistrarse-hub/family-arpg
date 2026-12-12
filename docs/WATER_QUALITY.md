# Agua: revisión de calidad gráfica y jugable

Rama development/v0.9.3.b, puesta al día con Dulces y Desierto publicados en `main` (`9271625`). No incorpora la rama de Prehistoria.

## Arte

Inspección visual de los ocho atlas y sus cuatro secuencias (192 celdas). Se conservan las dimensiones, escalas, pivotes, FPS, IDs y PNG originales. Al cargar Agua se genera, una sola vez por atlas afectado, una textura reparada a partir de poses completas existentes. El recorte alfa se calcula en un lienzo de trabajo mayor y se conserva un margen mínimo de dos píxeles. El PNG original queda como respaldo. Si la reparación se instala correctamente, se libera la textura original para no duplicar memoria.

- Ajolote: lanza y cuerpo completos durante los golpes y caída con armadura.
- Pez arquero: caída derivada del cuerpo de natación, sin sustituir el pez.
- Medusa hechicera: bastón, corona de coral y tentáculos conservados.
- Cangrejo acorazado y Capitán: poses completas, evitando pinzas cortadas; el Capitán conserva su corona durante la caída.
- Medusita: caída con campana y tentáculos, no un charco de forma ajena.
- Tiburón: reparación del segundo fotograma de caída; se conservan las otras poses.
- Kraken: atlas original conservado. Las transformaciones reparadas son adaptaciones de arte existente, no poses nuevas dibujadas a mano.

## Juego

Capitán y Tiburón conservan embestidas, se aproximan mediante navegación y ralentizaciones; el Capitán usa la carga cuando el barrido no alcanza. Kraken se mueve entre ataques a 48 px/s (65 en segunda fase), con distancia de parada de 230 y alcance de aproximación visible de 435. Conserva represalia a distancia, aviso inmóvil, rayo y remolino. Las cargas del Capitán y Tiburón solo causan daño cuando el cuerpo alcanza al objetivo, mediante el tramo recorrido entre fotogramas (sin daño anticipado al final del aviso). No se modifican vida, valor de daño, botín, progreso ni radios existentes.

Puertas: paneles 92:91 sin estiramiento, centrados y orientados en la huella de colisión, extremos abiertos proporcionados. Colisiones y desbloqueo intactos.

## Validación

Pruebas nuevas para las 192 celdas (margen de las reparadas, dimensiones y conservación de las restantes), 40 puertas, navegación por radio, alcance del Capitán y movilidad real con/sin muro de los tres jefes y contacto temporal de ambas embestidas. Pendiente resultado de CI, revisión visual en el portátil y prueba cooperativa real. No se declara mejora de rendimiento sin medirla.

## Comprobación acumulativa

- En Chromium se comprobó la carga real de ocho modelos, 192 celdas y 384 selecciones contando ambos sentidos; hubo siete atlas reparados, el Kraken mantuvo el PNG original y solo quedó una textura por modelo.
- Cinco fases completas en trío, ambos cofres por fase, cuatro dificultades con casos representativos y las tres maestrías. Guardados válidos. Movilidad con y sin pared, estabilidad durante el aviso y daño de embestida en el momento del contacto.
- Se conservan las puertas y el arte del Desierto, el inventario de pausa y la maestría del Rey móvil de Dulces. El Kraken tampoco puede ser empujado por los héroes; si una posición guardada cabe en el mapa, conserva ubicación y vida al reanudar.
