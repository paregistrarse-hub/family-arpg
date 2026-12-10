# Dulces 0.9.2: rama de integración

Base: b80ad20 de development/v0.9.2. Esta rama ejecuta el cuarto mundo en el motor real. No publica ni pretende sustituir la aprobación artística de sus recursos.

- Portal y acceso: ningún perfil del equipo puede saltarse Desierto en Aventurero. Cinco fases en cuatro dificultades, recursos, puntos de control, cofres, fauna y peligros. El mapa y los avisos no dependen de la animación.
- Combate: patrullas con los arquetipos previstos, minijefes fundido y caramelizado y Rey en dos fases. El jefe dormido no recibe daño ni se apunta. Los avisos se deciden con el reloj de combate, se bloquean por geometría y cada ataque aplica daño como máximo una vez por personaje. Se registran los ataques normales del Rey al llegar a la fase activa, no solo al empezar el aviso. I01 usa tiempos por fotograma y estados; J01 conecta ataques, efectos y la variante del gólem. K01 aporta los cinco atlas y composiciones vinculadas a la geometría existente, hitos y decoración ordenados en profundidad, animaciones de combate y peligros, y estados con efectos en cofres, puertas, puntos de control y entrada. Los terrenos se cargan uno por fase; los avisos conservan su contraste y no dependen de los sprites.
- Progresión: cuatro legendarios (uno por clase), Corte de azúcar, tres desafíos, progresión y guardado v14 con lectura de v13. Las tres estrellas de Dulces otorgan +5 % de velocidad de movimiento por perfil, sin aplicarse en las pruebas normalizadas. Véase [DULCES_092_PROGRESSION.md](DULCES_092_PROGRESSION.md).
- Audio: se usa el mezclador existente y los ocho temas disponibles; suenan las señales principales de ataques, peligros e interactivos. Algunos efectos de ambiente/variaciones requerirán mezcla junto al arte final. No se descargan todas las pistas al entrar al menú.

Validaciones disponibles:

1. `npm run typecheck`, `npm run test:coverage`, `npm run build`.
2. `npm run test:integration`: acceso por dos perfiles, regreso y reanudación, cinco rutas reales con tres héroes y verificación de botín/legendarios. El recorrido rápido prueba puertas, cofres, puntos de control y guardado con vida reducida de rivales, **no** equilibrio.
3. Recorrido de diagnóstico en Chromium, en un trío nivel 24 y semilla fija: victorias de las cinco fases en Aventurero sin reducir HP. Se observaron los siete avisos normales entre minijefes y Rey. Un solo jugador y un dúo también completaron Praderas y Palacio en la revisión anterior a K01. Esto no cubre todas las composiciones, Heroico ni mandos físicos.
4. La comparación de arena genérica no representa el rendimiento del nuevo mundo. El índice de [entrega](../art-reference/candy-092/handoff.json) verifica archivos y registro de las 20 rutas en modo estricto. Falta aprobación de arte/mezcla y una prueba breve con el hardware familiar. Un diagnóstico Canvas no certifica WebGL, hardware o equilibrio de todas las dificultades.

No cambiar main ni activar publicación hasta que se satisfagan los controles de [validación](DULCES_092_VALIDATION.md).
