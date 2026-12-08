# Capturas de Wildverse v0.9.1

Chromium 156, Canvas 2D por software. Las comparativas usan la revisión base `1727d49` y v0.9.1 bajo `/family-arpg/`, con el mismo equipo, punto de partida y zoom. El guardado de prueba fija por separado la vida llena y parcial de cada jefe. Los WebP fijos conservan la resolución de captura.

| Escena | 1366 × 768 | 1920 × 1080 |
| --- | --- | --- |
| Bosque, fase 3 | [v0.9](bosque-1366-base.webp) · [v0.9.1](bosque-1366-091.webp) | [v0.9](bosque-1920-base.webp) · [v0.9.1](bosque-1920-091.webp) |
| Agua, fase 1 | [v0.9](agua-1366-base.webp) · [v0.9.1](agua-1366-091.webp) | [v0.9](agua-1920-base.webp) · [v0.9.1](agua-1920-091.webp) |
| Tiburón | [v0.9 lleno](tiburon-1366-base-lleno.webp) · [v0.9.1 lleno](tiburon-1366-091-lleno.webp) · [63 %](tiburon-1366-091-parcial.webp) | [v0.9 lleno](tiburon-1920-base-lleno.webp) · [v0.9.1 lleno](tiburon-1920-091-lleno.webp) · [63 %](tiburon-1920-091-parcial.webp) |
| Kraken | [v0.9 lleno](kraken-1366-base-lleno.webp) · [v0.9.1 lleno](kraken-1366-091-lleno.webp) · [63 %](kraken-1366-091-parcial.webp) | [v0.9 lleno](kraken-1920-base-lleno.webp) · [v0.9.1 lleno](kraken-1920-091-lleno.webp) · [63 %](kraken-1920-091-parcial.webp) |

Las hojas animadas de héroes se capturaron en Phaser con el mismo `CharacterView` que usa combate. Cada una muestra las cuatro especies en las cuatro clases, con reposo, marcha, ataques y reacciones. La marcha sur se puede comparar con la revisión de partida. [Sur v0.9](heroes-south-base.webp) · [Sur v0.9.1](heroes-south-091.webp) · [Norte](heroes-north-091.webp) · [Este](heroes-east-091.webp) · [Oeste](heroes-west-091.webp)

El combate se capturó en la aplicación a 1366 × 768 y se redujo a 980 px de ancho para reproducir la secuencia. Se usó un trío con Guerrero, Arquero y Mago. [Tiburón en combate](tiburon-combate.webp) · [Kraken en combate](kraken-combate.webp)

La prueba física de proximidad, la vida real de los cinco jefes y los doce casos de disparo se ejecutan con los actores de Phaser. Los bancos de rendimiento conservan las muestras crudas. [Pruebas](../../../tests/fixtures/transversal-091-probe.mjs) · [Mediciones](performance.json) · [Informe técnico](../../PLAYABLE_091.md)
