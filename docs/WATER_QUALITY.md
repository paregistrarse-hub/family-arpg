# Agua: revisión de calidad gráfica y jugable

Rama development/v0.9.3.b, independiente de Dulces. Base development/v0.9.3.a.

## Arte

Inspección visual de los ocho atlas y sus cuatro secuencias (192 celdas). Se conservan las dimensiones, escalas, pivotes, FPS, IDs y PNG originales. Al cargar Agua se genera, una sola vez por atlas afectado, una textura reparada a partir de poses completas existentes. El recorte alfa se calcula en un lienzo de trabajo mayor y se conserva un margen mínimo de dos píxeles. La textura original queda como respaldo.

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
