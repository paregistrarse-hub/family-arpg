# Wildverse v0.7.1 — Cierre de campaña y validación familiar

Base: v0.7 integrada en main (e3cab886). La rama no implica aprobación de cambios de balance. No rehacer los cinco mapas, gráficos, economía o persistencia antes de medir. No añadir mundo nuevo ni exigir otra auditoría completa.

## Evidencia de partida
La CI de PR #15 pasó 66 unitarias, compilación y Chromium. Un trío automatizado terminó las cinco fases en 32, 44, 52, 66 y 94 s activos (288 s total); Veterano fase 4 en 70 s; contrarreloj Heroico en 46 s, con límite 300 s. El bot conocía la ruta y atacó continuamente. El reloj actual mide tiempo de simulación (delta limitado por fotograma), no necesariamente tiempo real si hay bajo FPS. El GDD aspira a 10–20 min por fase. No extrapolar estos datos a una sesión humana.

## P0: una sesión familiar de prueba
Abrir la versión publicada v0.7 en Windows/Chrome o Edge, teclado y dos mandos PS3. Exportar una copia antes. Usar partida existente o perfiles nuevos, sin alterar los guardados desde depuración. Registrar:
- Equipo de tres, nivel y clase inicial, dispositivo asignado, resolución y renderer. Comprobar movimiento, ataque básico/especial, interacción y pausa independiente por dispositivo; desconectar/reconectar un mando en la aldea.
- Desde aldea, elegir fase 1 Aventurero. Cronometrar tiempo de reloj desde control efectivo hasta victoria, descontando pausas; anotar también tiempo mostrado, caídas, reintentos, cofres, FPS si disponible, nivel inicial/final y oro/botín. Mantener el mismo criterio en las fases 2–5. No obligar a completarlas en una única sesión.
- Comparar un objeto, equiparlo, transferir uno, vender otro, mejorar una pieza y volver al bosque. Recoger las piezas pendientes al regresar a una fase ganada. Verificar que cambiar mapa/dificultad no elimina el botín pendiente de la anterior.
- En una fase, guardar y regresar antes de victoria, recargar navegador y reanudar. Verificar posición, salud/maná, XP, oro y objetos; no perder progreso ni duplicar premios.
- Verificar desbloqueo por perfil y que un jugador nuevo puede completar fases con veteranos. Confirmar que Veterano solo se abre tras Aventurero. Verificar una derrota con recuperación desde checkpoint.
- Cuando sea posible, intentar los tres retos. Registrar número de intentos, tiempo activo y real, daño/caídas, cofres. No alterar los personajes persistidos. Confirmar que la estrella solo se acredita al cumplir condiciones, que no hay recompensas normales y que el bono se conserva al recargar.
- Registrar en una escala 1–5: diversión, dificultad, legibilidad de enemigos y efectos, comodidad de mandos, variedad de objetivos. Añadir descripción breve de bloqueos o confusiones y captura si existe.

| Fase | Jugadores | Tiempo real activo | Tiempo juego | Nivel antes/después | Caídas/reintentos | Cofres | Diversión/dificultad 1–5 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | | |
| 2 | | | | | | | |
| 3 | | | | | | | |
| 4 | | | | | | | |
| 5 | | | | | | | |

## P1: cambios después de evidencia
- Si los mandos físicos fallan, corregir entrada y foco antes de balance o arte.
- Si hay pérdida/duplicación de recursos, fallo de migración, bloqueo de puerta o checkpoint, reproducir con fixture mínimo, añadir regresión y corregir primero.
- Si las fases resultan demasiado cortas o repetitivas, ampliar rutas opcionales y objetivos de exploración, rescate/defensa o pequeñas emboscadas; mantener IDs y guardados o diseñar migración compatible. No aumentar vida de forma lineal para rellenar tiempo. Ajustar XP y botín con evidencia de recorrido completo y objetivo inicial de nivel 8; no cambiar curva global de niveles.
- Si el contrarreloj se trivializa, calibrar el umbral con los tiempos de varios intentos humanos por tamaño de grupo y el tiempo del bot como referencia inferior. Revisar diferencia entre tiempo real activo y reloj de simulación antes de alterar el límite. No penalizar pausa/carga. No cambiar estrellas obtenidas.
- Si se observan menús confusos, priorizar indicar fase recomendada, estado de las cinco fases por dificultad, ruta pendiente y cantidad de piezas por recuperar. Conservar acceso a Expedición clásica.
- Medir GPU física, 1080p, trío en una fase con varios enemigos/efectos. Comparar con v0.6 en el mismo equipo solo si es reproducible. Separar rendimiento de balance. No declarar 60 FPS sin medición.

## Criterios de cierre
CI en verde, cinco fases reales transitables, mandos y teclado funcionales, sin pérdida de guardado, reglas de campaña y recompensas preservadas. Duración, dificultad y economía aceptables para la familia, aunque la duración final pueda apartarse del GDD si resulta más divertida. Registrar cambios y valores revisados. El arte direccional, equipo visible, sonido, materiales/almacén y mundos adicionales siguen fuera de esta revisión salvo bloqueo comprobado. No consumir cuota en pruebas generales repetidas ni implementar cambios especulativos. Si no existen observaciones de juego humano, dejar los valores como provisionales y no afirmar cierre de balance.
