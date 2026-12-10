# Prehistoria 0.9.3 · Progresión y persistencia (tarea 9)

Ruta de referencia: Aventurero, nivel 32 con 0 XP al entrar y sin repetir fases ni abrir cofres. Las 112 200 XP salen de la curva existente (no se modifica el nivel máximo ni los umbrales de habilidades). La cámara del jefe final concede su XP de zona y la victoria en la misma confirmación, no en dos cobros.

| Fase | Zona 1 | Zona 2 | Zona 3 | Victoria | Total de fase | Nivel al entrar → al terminar |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Valle de los Helechos Gigantes | 4 300 | 4 700 | 4 800 | 3 800 | 17 600 | 32 → 33 |
| Pantano del Ámbar Vivo | 4 900 | 5 300 | 5 700 | 4 300 | 20 200 | 33 → 35 |
| Cañón del Meteoro Caído | 5 500 | 6 100 | 5 900 | 4 800 | 22 300 | 35 → 36 |
| Río Magmático de la Caldera | 6 000 | 6 200 | 7 400 | 5 300 | 24 900 | 36 → 38 |
| Trono del Rey de la Prehistoria | 6 500 | 6 700 | 8 100 | 5 900 | 27 200 | 38 → 40 |
| **Total** | | | | | **112 200** | **40 con 0 XP sobrante** |

El nivel orientativo se alcanza durante el mapa si el héroe empezó una fase por debajo del recomendado (37 antes del Anquilosaurio, 39 antes del Rey). Los dos cofres conservan la XP opcional. Veterano/Heroico/Legendario conservan sus multiplicadores de XP. No se toca el equilibrio de enemigos ni el botín.

## Evidencia
- En Phaser/Chromium, tres héroes de nivel 32 (arquero, guerrero y mago; puntos repartidos, sin equipo ni loot aleatorio) completan las cinco fases **en combate normal**, sin abrir cofres ni repetir. Los tres llegan a 40 con 0 XP sobrante. El nivel y los puntos ganados dentro de la arena coinciden con la partida validada. Hubo dos caídas en Pantano; esto no acredita el equilibrio 1–3 jugadores ni las maestrías.
- El guardado v15 introducido en la tarea 8 se mantiene: las partidas v14 válidas conservan los mundos anteriores. Las pruebas verifican la ida y vuelta de un v15, reintento sin pagar otro premio, objetos ya cobrados sin duplicación, y desbloqueos por perfil. Los no participantes no ganan XP. Las maestrías no pagan XP/oro/botín de campaña, y su bonificación no se vuelve a aplicar al repetir.
- La tarea 10 sigue pendiente: una partida ganadora por cada maestría, equilibrio por grupo, legendarios frente a épicos y ajuste sonoro. No se publican cambios desde esta rama.
