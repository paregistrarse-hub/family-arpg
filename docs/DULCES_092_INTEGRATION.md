# Dulces 0.9.2: rama de integración

Base: a3b44e5 de development/v0.9.2. Esta rama ejecuta el cuarto mundo en el motor real. No publica ni pretende sustituir la aprobación artística de sus recursos.

- Portal y acceso: ningún perfil del equipo puede saltarse Desierto en Aventurero. Cinco fases en cuatro dificultades, recursos, puntos de control, cofres, fauna y peligros. El mapa y los avisos no dependen de la animación.
- Combate: patrullas con los arquetipos previstos, minijefes fundido y caramelizado y Rey en dos fases. El jefe dormido no recibe daño ni se apunta. Los avisos se deciden con el reloj de combate, se bloquean por geometría y cada ataque aplica daño como máximo una vez por personaje. Se registran los ataques normales del Rey al llegar a la fase activa, no solo al empezar el aviso. I01 usa tiempos por fotograma y estados; J01 conecta ataques, efectos y la variante del gólem. Los estados de G01 se aplican en cofres, puertas y puntos de control. D01/F01 aportan un primer terreno y decoración, no la ambientación definitiva.
- Progresión: cuatro legendarios (uno por clase), Corte de azúcar, tres desafíos, progresión y guardado v14 con lectura de v13. No se asigna un bonus numérico nuevo por las tres estrellas sin decisión aprobada. Véase [DULCES_092_PROGRESSION.md](DULCES_092_PROGRESSION.md).
- Audio: se usa el mezclador existente y los ocho temas disponibles; suenan las señales principales de ataques, peligros e interactivos. Algunos efectos de ambiente/variaciones requerirán mezcla junto al arte final. No se descargan todas las pistas al entrar al menú.

Validaciones disponibles:

1. `npm run typecheck`, `npm run test:coverage`, `npm run build`.
2. `npm run test:integration`: acceso por dos perfiles, regreso y reanudación, cinco rutas reales con tres héroes y verificación de botín/legendarios. El recorrido rápido prueba puertas, cofres, puntos de control y guardado con vida reducida de rivales, **no** equilibrio.
3. Recorrido de diagnóstico en Chromium, en un trío nivel 24 y semilla fija: victorias de las cinco fases en Aventurero sin reducir HP. Caídas por fase 0/1/2/0/4. Se observaron los siete avisos normales entre minijefes y Rey. Esto no cubre todas las composiciones, Heroico ni mandos físicos.
4. La comparación de arena genérica no representa el rendimiento del nuevo mundo. Falta repetir con recursos definitivos: recorridos, rendimiento, limpieza de texturas, mezcla de audio, comprobación visual en combate y prueba corta con mandos físicos. Falta el índice final de entrega (handoff) y no se debe quitar «borrador» para simular que está listo.

No cambiar main ni activar publicación hasta que los recursos restantes estén integrados y se satisfagan los controles de [validación](DULCES_092_VALIDATION.md).
