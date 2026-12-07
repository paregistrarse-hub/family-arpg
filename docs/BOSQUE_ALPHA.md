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
