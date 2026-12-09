# PR #23: validación del cambio de alcance

## Causa y corrección

Reproducción en Chromium 158, con el mismo paso fijo de 60 Hz y la semilla existente (169). Con el código inmediatamente anterior al aumento (`96e79de`) pasaron ambas pruebas; con la punta inicial de la PR (`6135367`), la campaña de Agua obtuvo un solo cofre y Dominio del Desierto terminó con una caída. El primero de los dos fallos no era una pérdida de guardado: el grupo podía terminar el combate antes de viajar al cofre. El golpe fatal del arquero lo dio la IA de enemigos ordinarios durante el avance (126,5 s de simulación, antes del Faraón), no un ataque del jefe.

El probe usaba el alcance de ataque para decidir movimiento: en cuanto un enemigo entraba en ese radio, reemplazaba el objetivo de marcha por su posición. Con más alcance, la decisión se toma antes y puede desviar al grupo del cofre o hacer que el arquero cargue hacia una patrulla que podría combatir desde su sitio.

- Agua: se prioriza el itinerario de cofre cuando está disponible; no se inician ataques nuevos durante esa aproximación. Si un seguidor se aleja demasiado, vuelve con el líder respetando el trazado y las colisiones. La reagrupación actúa antes del límite real de separación para evitar que el grupo se atasque a ambos lados de un obstáculo.
- Desafíos del Desierto: los seguidores a distancia apuntan y sostienen una posición a alcance medio en vez de correr hasta el enemigo; se reagrupan si se separan. Dominio sigue sin ordenar ataques especiales durante el jefe. La victoria en la prueba aislada conserva los tres avisos del Faraón y el arquero pasa de una caída a cero.
- Las pruebas de Agua mantienen el recuento de dos cofres y además comprueban los IDs exactos; Dominio exige victoria, [0, 0, 0] caídas, cero especiales durante el jefe y los tres avisos reales.

Para resolver las dos pruebas, solo cambian el jugador automatizado y sus aserciones. No cambian rotaciones, daño, alcance, geometría, número de rivales, puntos de control, semilla, tiempos de prueba ni validación del dominio. No hay teletransporte ni vida artificial en las rutas de combate normal. Se conservan las comprobaciones separadas de colisión, pared y expiración para los doce proyectiles.

## Inmunidad y apuntado antes de activar (corrección separada)

El sondeo del Faraón reveló un hueco distinto: la precarga podía crear un actor residente, con física deshabilitada pero incluido en los candidatos de combate. Con colisión real, Flecha espectral pudo fijarlo y dañarlo antes de que el encuentro pasase a activo. El jefe precargado se excluye ahora del apuntado, de la lista de colisiones de ataques y del daño directo. Se conserva la precarga, la activación original y la posibilidad de impactar desde el mismo lugar una vez que el jefe está activo. Los residentes ordinarios mantienen su lógica de despertar al recibir daño.

## Límites y decisiones pendientes

El fallo verificado de respuesta de jefes activos desde el nuevo alcance es distinto de los dos fallos de CI. No se oculta en el probe ni se retocan los jefes para aprobarlo. Ver los informes de [rendimiento, memoria y retirada tras activación](AUDIT_091_REACH_PERFORMANCE.md) y [los 12 legendarios contra jefes](AUDIT_091_BOSS_BALANCE.md). Mantener intacta la distancia de activación no resuelve por sí solo la respuesta del jefe ya activo; requiere una decisión de combate, sin recortar el alcance de los héroes.

Pruebas automatizadas en Chromium cloud. No equivalen a validar hardware Windows, mandos físicos, fluidez en GPU real ni la sensación de los combates humanos.
