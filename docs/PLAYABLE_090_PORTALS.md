# Wildverse v0.9 · Plaza de seis portales

## Entrega

La Aldea del Umbral incorpora seis estaciones en dos filas. El marco, el nombre, el rango, la iluminación y la placa indican el estado y la selección. Los portales completados mantienen su energía y muestran una marca de victoria. Las tres estrellas también se muestran en la placa cuando todos los perfiles participantes tienen la maestría. El panel detalla victorias de Aventurero, estrellas y máxima dificultad completada por perfil. El grupo mixto ve los nombres de quienes todavía deben completar el Bosque.

El catálogo ejecutable sigue ofreciendo Bosque y Agua. Desierto, Dulces, Prehistoria y Planeta se pueden seleccionar para consultar su estado Próximamente. En los mundos abiertos, seleccionar el marco cambia el panel y el botón del panel confirma la entrada. Se conservan las cinco fases, las cuatro dificultades, los desafíos, la repetición, continuar y recuperar botín pendiente. Al regresar de la última victoria del Bosque se anuncia la apertura de Agua. El regreso desde el Kraken muestra el siguiente destino como próximo.

El paquete original de Wildverse procede de `art@ba62a7f`. Se verificaron 4 051 878 bytes, CRC, todas las entradas de `SHA256SUMS.txt` y el SHA-256 `ad8793b9e5623cafe2469b35efbb3c54ac1e844f24637a2e773032aa21fbd783`. Se copió solo `public/art/village-portals/`. El fondo 960 × 600 incorpora las dos tiendas del arte original. Los seis marcos son originales y las tiras de energía fueron generadas para este paquete. Se solicita una tira solo cuando el portal se puede usar. La animación CSS muestra ocho celdas de 125 ms y respeta movimiento reducido. [Handoff](PORTALS_HANDOFF_090.md) · [Contrato](WORLD_PORTALS_DIFFICULTY.md) · [Evidencia visual](evidence/portals-090/README.md)

## Calibración

La costa enseña las corrientes con una reducción del 9,9–10,4 % en la vida de patrulla y del 9,5–10 % en su daño. Se mantienen los roles, las rutas, los avisos, el resto de fases, los patrones de jefe y los multiplicadores de dificultad y cooperación. La comparación toma como referencia a los mismos roles, con el nivel recomendado, puntos distribuidos y tres piezas por personaje. El arma es poco común y la armadura y las botas son comunes. Los jugadores de prueba recorren el mapa, apuntan y ejecutan habilidades con Phaser. Animar un ataque, sanar o resucitar sigue las reglas normales del motor.

La comparación mide tiempo con una patrulla despierta, tiempo restante de recorrido, vida recibida en múltiplos de la vida al entrar, DPS efectivo, caídas, resurrecciones, básicos y especiales ejecutados, permanencia dentro de peligros activos, avisos de los que sale el jugador, XP y botín calculado a partir del combate. Las patrullas pueden solaparse en el tiempo. Los segundos de combate por enemigo son un indicador de carga y no un tiempo de muerte individual. Las diferencias de geometría, número de patrullas y movimientos de jefes forman parte de la dificultad.

En Aventurero, la XP de cada victoria pasa de 240/340/440/540/640 a 740/990/1 240/1 490/1 740. Cada perfil que entra al nivel 8 con 0 XP llega al 16 con **11 281 XP** al completar las cinco fases sin cofres. Con los diez cofres suma 12 481 XP y sigue en nivel 16. Desde un perfil nuevo, completar primero las cinco fases del Bosque sin abrir cofres aporta 2 535 XP y deja al personaje en nivel 8 con 125 XP. Completar Agua en la misma vuelta sin cofres lo deja en nivel 16 con 166 XP. El ajuste conserva las recompensas de zona y cofre y el registro de los hitos de progreso. Las victorias antiguas conservan los saldos que ya se guardaron. Los desafíos siguen sin entregar XP.

Los guardados siguen en v11. El estado de portal se deriva de la campaña y del equipo activo. Conserva una exportación v10 para volver a v0.8 y una exportación v11 para retomar el avance acuático. La versión v0.8 no admite el esquema v11. [Copias y recuperación](PLAYABLE_090.md#integración-y-guardados)

## Resultados

### Combate

Se completaron los 22 casos normalizados en ambas revisiones. Las cinco parejas de Aventurero usan Guerrero, Arquero e Invocador. El catálogo del Bosque produjo la misma simulación antes y después.

| Fase | Combate Bosque / Agua | Recorrido Bosque / Agua | Combate por enemigo Bosque / Agua | Daño acumulado por vida inicial Bosque / Agua |
| --- | ---: | ---: | ---: | ---: |
| 1 | 23 / 57 s | 12 / 27 s | 0,88 / 1,24 s | 0,19× / 0,80× |
| 2 | 35 / 63 s | 16 / 31 s | 1,11 / 1,34 s | 0,31× / 0,98× |
| 3 | 42 / 97 s | 20 / 24 s | 1,19 / 2,10 s | 0,58× / 1,04× |
| 4 | 53 / 114 s | 21 / 34 s | 1,65 / 2,44 s | 0,91× / 1,15× |
| 5 | 73 / 139 s | 23 / 32 s | 2,42 / 3,32 s | 2,03× / 1,03× |

La costa pasó de 1,32 a 1,24 s de combate por enemigo y del 104 % al 80 % de vida inicial recibida por participante. En solitario, las cuatro clases vencieron sin caídas. El daño acumulado del Arquero bajó del 160 % al 103 % y el del Mago del 168 % al 119 %. El cambio de mundo después del Guardián reduce la presión inicial. Frente a la primera fase del propio Bosque, la costa sigue siendo un 41 % más larga por enemigo. El +10–20 % orientativo quedó cerca en la segunda fase y se superó en otros tramos. La dificultad no crece uniformemente en todas las métricas. El Kraken requirió 83 s activos frente a los 33 s del Guardián y produjo menos daño relativo con este trío. El dúo Arquero y Mago venció en el puerto y en la hondonada del Bosque. Los tríos también vencieron en Veterano, Heroico y Legendario en la primera fase de cada mundo. [Resultados por caso, equipo y jefe](evidence/portals-090/mediciones.json)

### Renderizado y carga

Mismo Chromium 156.0.8078.79 en el entorno cloud. La aldea se midió con renderizado software, una espera de 1 s y 3 s de muestras tras decodificar el fondo y los portales. La arena usó tres jugadores, 60 enemigos, audio activo, 3 s de calentamiento y 15 s de muestreo.

| Escenario | FPS antes → después | p95 antes → después |
| --- | ---: | ---: |
| Aldea con Agua bloqueado a 1366 × 768 | 58,01 → 58,68 | 16,7 → 16,8 ms |
| Aldea con Agua abierto a 1366 × 768 | 60,00 → 60,00 | 16,7 → 16,8 ms |
| Aldea con Agua bloqueado a 1920 × 1080 | 60,00 → 58,68 | 16,7 → 16,8 ms |
| Aldea con Agua abierto a 1920 × 1080 | 57,68 → 60,00 | 16,8 → 16,7 ms |
| Arena 3 / 60 en Canvas | 59,07 → 57,00 | 16,8 → 16,8 ms |

La plaza solicita siete imágenes. Solo se animan uno o dos portales, según el equipo. El RGBA teórico de la plaza sube de 1,76 MiB a 4,03 MiB con Agua bloqueado y 5,01 MiB con ambos portales disponibles. En frío y con el navegador local, el tiempo desde pulsar Entrar en la aldea hasta decodificar el arte pasó de 379–405 ms a 475–547 ms. El heap JS al destruir la arena se mantuvo en 21,57 → 21,55 MiB. La variación de FPS de una pasada de arena no aísla una regresión. Las métricas RGBA no son memoria nativa medida.

```sh
node scripts/measure-portals-balance.mjs
npm run build
node scripts/measure-portals-ui.mjs
WILDVERSE_BENCHMARK_AUDIO=on WILDVERSE_BENCHMARK_RENDERER=canvas npm run benchmark:arena
```

Para comparar con la revisión de referencia, usa el mismo Chromium y los mismos scripts sobre un checkout separado de `ed13668`, con su propio build y la sonda de métricas de mazmorra de esta revisión. Los datos se publican junto a las capturas. [Galería](evidence/portals-090/README.md)

### Pruebas y pendientes

Se validó la animación hasta la octava celda, movimiento reducido, foco con teclado y mando simulado, los dos tamaños de escritorio, reflujo en móvil, acceso por perfil y por ruta, maestría, recuperación de expediciones e inventario, mercader y herrero. El recorrido del trío prueba las cinco victorias, los dos minijefes y el Kraken. La regresión de XP verifica una vuelta de nivel 8 a nivel 16 sin abrir cofres, con exportación e importación entre hitos.

El bot venció al Tiburón en Danzarín de las mareas con daño recibido y la estrella se denegó. Está pendiente una victoria sin daño. La prueba familiar, los mandos físicos y las mediciones de GPU y memoria nativa también quedan pendientes.
