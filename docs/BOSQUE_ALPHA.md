# Bosque encantado · v0.4.2 Alpha

## Jugar y validar

En **Jugar**, asigna un personaje y un dispositivo por participante y elige **Bosque encantado**. El modo tiene cinco encuentros de dificultad creciente. Las oleadas son fijas y aparecen en los flancos según el encuentro. La Araña gigante usa la embestida del arquetipo existente. El Guardián alterna un pisotón centrado en el jefe, una línea de espinas dirigida y zonas de raíces que fijan su posición durante el aviso. La segunda fase comienza al 50 % de vida, añade marcas de raíces y amplía y acelera los ataques.

Prueba el paso entre encuentros y vuelve al menú desde un punto de control. Confirma la reanudación con el mismo equipo y que un reintento conserva la XP. Después de la Araña, los personajes que empezaron en nivel 1 pueden pasar por **Perfiles y personajes → Progresión** y equipar las habilidades de nivel 5 antes de entrar al claro. En una victoria, revisa las estadísticas, reinicia la aventura y verifica que las habilidades y el nivel siguen disponibles.

## Recursos

Las cinco placas fijas de `src/game/art/` y las figuras provisionales de ambos jefes en `src/game/forest-art.ts` son arte original creado para Wildverse y se distribuyen con el proyecto. El suelo usa texturas a píxel entero con filtrado nearest. Árboles, rocas y matorrales cubren la misma geometría que usan los cuerpos y los proyectiles. Los recursos de aventura se cargan por encuentro. Si falla una textura sigue visible la geometría sólida.

## Cruces con la v0.4.1

El desarrollo empezó desde `006244d`. Mientras avanzaba la aventura se integró la revisión gráfica `883bedd` en `main` mediante el merge `608a256`. La rama de aventura se rebasó sobre ese merge y resolvió estos cruces. [PR gráfica #5](https://github.com/paregistrarse-hub/family-arpg/pull/5)

- **Escena y runtime.** Se conservaron las vistas de personaje, sus ciclos de vida y el laboratorio de v0.4.1. El paisaje del Bosque tiene su propia carga y la animación de celebración se dispara al terminar la aventura.
- **Jugador y habilidades.** Las señales visuales de v0.4.1 se conservan. Los observadores de estadísticas cuentan una vez el daño efectivo, las caídas y las resurrecciones.
- **Menús y recursos.** El laboratorio gráfico y el indicador del Bosque siguen accesibles en sus modos. Las placas del Bosque usan sus propias claves de textura. Los retratos, cuerpos, atlas y armas siguen las rutas de v0.4.1.
- **Guardado y publicación.** La v0.4.1 conserva el esquema v4. El esquema v5 lee v4 y mantiene la transacción de XP, progreso y encuentro. Se verifican ambos modos bajo `/family-arpg/`.

## Regresión y rendimiento

Node 24.22.3. Pasaron instalación reproducible, TypeScript, 37 pruebas unitarias, compilación, auditoría de npm (0 avisos) y `actionlint`. Los módulos ejecutados por Node alcanzaron 97,41 % de líneas y 90,51 % de ramas. Vite conserva el aviso del tamaño del bloque principal. Pasaron 17 integraciones en Chromium con el renderizador Canvas, incluidas las partidas heredadas, el laboratorio gráfico, las copias de Bosque y la escritura fallida entre encuentro y recompensa. La comprobación de arte de v0.4.1 también pasó con 143 PNG y 64 variantes.

Se ejecutó `npm run benchmark:arena` sobre el merge gráfico `608a256` y la rama de aventura con tres participantes, arte definitivo, calentamiento de 3 s y muestra de 15 s. Chromium 156.0.8078.79, ANGLE sobre SwiftShader Vulkan. Hubo 48 PNG de personajes en ambos casos.

| Revisión y carga | Fotograma p50 / p95 / p99 (ms) | Update p95 (ms) | Heap activo / tras destruir (MiB) |
| --- | ---: | ---: | ---: |
| Base, 12 enemigos | 150 / 216,6 / 300 | 3,7 | 22,72 / 20,13 |
| Aventura, 12 enemigos | 150 / 249,9 / 266,6 | 3,0 | 22,08 / 20,19 |
| Base, 60 enemigos | 216,6 / 333,2 / 449,9 | 8,3 | 23,04 / 20,41 |
| Aventura, 60 enemigos | 183,4 / 400,1 / 500 | 6,8 | 22,50 / 20,51 |

En estas muestras el p95 de fotograma subió, el p95 del bucle de actualización bajó y el heap tras destruir se mantuvo a 0,10 MiB de la base. Queda por repetir la medición en GPU a 1080p y validar el balance con personas y mandos físicos.

## Comprobación de jugabilidad

La regresión con un dúo recorrió las 24 oleadas y llegó a nivel 6 mediante ataques del motor de Phaser. La prueba reduce la vida de los enemigos para verificar rápidamente todas las transiciones y la persistencia.

En una simulación aparte con estadísticas de combate normales, un dúo de Guerrero y Mago ganó tras un reintento en 6 min 11 s, con 5 min 13 s de combate activo. El Arquero en solitario y el trío de Guerrero, Mago y Arquero llegaron al Guardián y cayeron en los dos intentos de esa simulación. El control de los personajes era automatizado y usaba las habilidades iniciales. La duración de 10–15 minutos y la dificultad del Guardián con personas siguen siendo objetivos de prueba de la Alpha.
