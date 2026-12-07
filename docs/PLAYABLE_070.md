# Wildverse v0.7 · Campaña del Bosque encantado

Forma el grupo, entra en la Aldea del Umbral y elige fase y dificultad en el portal. Las flechas o la cruceta y el botón de confirmación recorren los controles. Cada fase es un mapa explorable con tres zonas, cámara compartida, patrullas por proximidad, puertas, cofres y sus propios puntos de control. La Expedición clásica sigue disponible en el selector. La arena y el Bosque Alpha conservan sus accesos anteriores.

En cada dificultad, todos los perfiles del grupo tienen que haber completado las fases anteriores. Veterano, Heroico y Legendario requieren completar las cinco fases del nivel anterior. La victoria acredita una sola vez el desbloqueo a cada perfil y guarda XP, oro y piezas pendientes en la misma transacción. Al elegir **Siguiente fase** o regresar a la aldea, las piezas permanecen asociadas a su mapa, dificultad y equipo. Repetir tras una victoria inicia una vuelta nueva y mueve las piezas pendientes de ese mapa a su entrada. Las partidas que continúan desde el portal conservan posición y recursos absolutos.

## Dificultad y recompensas

| Dificultad | Vida | Daño | XP | Peso de raro, épico y legendario |
| --- | ---: | ---: | ---: | ---: |
| Aventurero | ×1 | ×1 | ×1 | ×1 |
| Veterano | ×1,25 | ×1,15 | ×1,25 | ×1,5 |
| Heroico | ×1,6 | ×1,35 | ×1,5 | ×2,25 |
| Legendario | ×2 | ×1,6 | ×2 | ×3 |

La vida del jefe usa su multiplicador de dificultad una vez, junto al escalado cooperativo existente. Se normalizan los pesos de rareza después de ajustarlos. La probabilidad base de obtener una pieza y el oro se mantienen. El botín usa el intervalo de nivel de su fase y queda limitado por el nivel del personaje.

## Maestría

Los desafíos se abren al completar Aventurero con todos los perfiles participantes. Usan Heroico y personajes temporales de nivel 8 sin equipo, con atributos fijos y las habilidades elegidas que sean de nivel 1 o 5. El tiempo mide la simulación activa, con la carga y la pausa fuera de la cuenta.

- **Intocable.** Completa el santuario sin daño recibido por el grupo.
- **Equipo unido.** Con 2–3 participantes, completa la hondonada, abre sus dos cofres y termina sin caídas.
- **Veloz como el viento.** Completa los senderos antes de cinco minutos activos.

Abandonar o recargar termina el intento. Los desafíos no escriben puntos de control ni conceden XP, oro o botín. Una victoria que cumple el objetivo acredita una estrella por perfil. Tres estrellas conceden +5 % de vida máxima a todos sus personajes dentro del límite global. El aumento conserva la vida absoluta, incluida la de sus partidas guardadas.

## Compatibilidad y alcance

El guardado v9 conserva la partición de IndexedDB. Lee v8 y anteriores, mantiene economía, equipo y la expedición clásica, e inicializa el progreso de campaña sin victorias ni estrellas retroactivas. Los nombres, mapas, sprites y animaciones preparados se reutilizan.

La suite verifica las 20 variantes y la navegación de un trío automatizado durante las cinco fases en Aventurero con ataques reales y progresión entre mapas. El recorrido del portal con mandos simulados comprueba una victoria desde un punto de control, desbloqueo, fase siguiente, regreso y aislamiento de un desafío. Las reglas de maestría y su bonificación se verifican con casos deterministas. Quedan pendientes el balance familiar de duración y dificultad, los recorridos humanos de los desafíos y la validación con GPU y mandos físicos.

Una pasada determinista del trío registró **32, 44, 52, 66 y 94 segundos activos** en las cinco fases de Aventurero, **70 s** en El nido de seda en Veterano y **46 s** en Veloz como el viento, con el grupo normalizado. El bot conocía la ruta y atacó de forma continua. Estas cifras miden la simulación y dejan abierta la duración objetivo de 10–20 minutos por fase con jugadores.
