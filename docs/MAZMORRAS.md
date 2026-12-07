# Exploración y mazmorras · v0.4.3

## Recorrido

Selecciona **Jugar → Bosque encantado**. El plano continuo mide 10.440 × 3.780 px y la vista de juego mide 960 × 480 px. La cámara interpola el centro y el zoom para enmarcar al grupo. Conserva el límite de separación del cooperativo. El minimapa revela casillas en línea de visión de los participantes en pie y recuerda lo visto. Muestra jugadores, puntos de control conocidos y cofres abiertos.

Los dos ramales de los helechos vuelven a reunirse al norte. La hondonada tiene un circuito inferior y el nido se puede bordear por el sur. Hay cuatro cofres en ramales laterales. El acceso al nido lleva a la Araña gigante y el último sendero termina en el santuario del Guardián. El paisaje evoluciona con cinco paletas de pradera, bosque, hondonada, seda y luz rúnica. Las telarañas, los cristales y el círculo de runas distinguen las zonas finales. El paisaje, las piedras y los cofres son arte provisional original creado para Wildverse y se distribuyen con el proyecto. Los personajes, armas, animaciones y efectos siguen usando el paquete gráfico aprobado.

Al cruzar una piedra de control nueva, el equipo se recupera. Al caer todos, el reintento parte de esa piedra, mantiene los encuentros completos, la XP, los cofres y el minimapa y repone las patrullas que seguían activas. Al reanudar una sesión se recuperan las posiciones, vida, maná y patrullas activas. Los proyectiles, las invocaciones y los avisos transitorios vuelven a empezar como en la Arena. Tras la victoria se puede iniciar otra vuelta con un registro de recompensas nuevo.

## Contrato de mapas

`src/content/maps/types.ts` define las capas. Cada mundo puede registrar un mapa con ID estable en `src/content/maps/index.ts`.

| Capa | Datos y uso |
| --- | --- |
| Geometría y colisiones | Cuadrícula, rectángulos transitables, obstáculos y puertas. Cada puerta referencia el objetivo de zona que la abre. `map-geometry.ts` agrupa los bloqueos en rectángulos para Arcade. La misma geometría se usa para navegación, visibilidad, disparos, saltos y guardado. |
| Ambientación | Regiones con paleta y trazados de sendero. La escena mantiene texturas de píxel entero para los bloques de cinco por cinco casillas que cubren la cámara y prepara un bloque vecino por actualización. Libera bloques al alejarse y al cerrar o reiniciar la escena. El terreno visual y las colisiones tienen ciclos independientes. |
| Patrullas | ID, zona, posición, arquetipos, dependencias de activación y jefe opcional. Se generan los cuerpos cuando un jugador se acerca por una línea visible. La navegación expande el campo bajo demanda y vuelve a preparar sus celdas transitables al abrir una puerta. |
| Objetivos | ID, patrullas requeridas, punto de control, balance de zona y recompensa. Los cofres son objetivos opcionales con ubicación y XP propias. |

Para declarar otro mundo, define un plano transitable, paletas, objetivos y patrullas con referencias válidas. Las reglas de cámara, activación, navegación y recuperación son comunes. Las estrategias especiales de jefe se incorporan al motor y luego se eligen desde el catálogo del mundo. Conserva los IDs de los mapas, patrullas y cofres publicados o añade una migración.

El formato exportable v6 guarda la mazmorra por mapa y equipo ordenado. La revisión de IndexedDB confirma en una transacción los perfiles, el punto de control y las recompensas. Las copias v2 a v5 siguen siendo válidas y la clave del prototipo v0.1 se conserva. Para un equipo con partida v0.4.2, **Continuar Bosque Alpha** mantiene su recorrido por arenas y su propio registro.

## Comprobar

Prueba la entrada con teclado y mando, toma un ramal, abre un cofre y vuelve a cargar. Cruza cada puerta tras su objetivo y verifica que el grupo continúa andando. Después de una derrota, confirma el punto de control y que el cofre conserva su XP. Gana y repite desde la pantalla de estadísticas.

La regresión con un dúo recorre físicamente las cinco zonas y completa ambos jefes con ataques de Phaser. La prueba reduce la vida de las patrullas para comprobar las transiciones en poco tiempo. La duración de 10–15 minutos, la dificultad familiar y los mandos físicos requieren sesiones con jugadores.


## Regresión y rendimiento

Node 24.22.3. Pasaron instalación reproducible, TypeScript, 41 pruebas unitarias, compilación, auditoría de npm (0 avisos) y `actionlint`. Los módulos ejecutados por Node alcanzaron aproximadamente 97 % de líneas y 92 % de ramas. Se ejecutaron 19 integraciones de Chromium bajo `/family-arpg/` y la comprobación de arte aprobada. Vite conserva el aviso del tamaño del bloque principal.

Con estadísticas de combate normales y dirección automatizada, el Guerrero solo ganó en 5 min 50 s, el Arquero solo en 6 min 11 s, un dúo Guerrero/Mago ganó en 4 min 51 s y un trío Guerrero/Mago/Arquero en 6 min 40 s con un reintento. El trío abrió los cuatro cofres. Estos tiempos recogen movimiento y combate automatizados. La duración objetivo de 10–15 min y el equilibrio con jugadores siguen pendientes de medición manual.

`npm run benchmark:arena` comparó la revisión base `06050f9` con la rama de exploración, con tres jugadores, arte definitivo, calentamiento de 3 s y muestra de 15 s. Chromium 156.0.8078.79, ANGLE sobre SwiftShader Vulkan. En ambos casos se cargaron 48 PNG de personajes.

| Revisión y carga | Fotograma p50 / p95 / p99 (ms) | Update p95 (ms) | Heap activo / tras destruir (MiB) |
| --- | ---: | ---: | ---: |
| Base, 12 enemigos | 166,6 / 250 / 350,1 | 4,1 | 22,04 / 20,20 |
| Exploración, 12 enemigos | 166,6 / 250 / 383,3 | 4,8 | 22,35 / 20,35 |
| Base, 60 enemigos | 183,4 / 266,6 / 283,3 | 7,5 | 22,40 / 20,48 |
| Exploración, 60 enemigos | 199,9 / 283,4 / 316,6 | 9,9 | 22,79 / 20,69 |

El p95 de fotograma quedó igual con 12 enemigos y subió 16,8 ms con 60. Este benchmark mide la arena clásica. Queda por medir el Bosque en GPU real a 1080p.

La [auditoría posterior de v0.4.3](TECHNICAL_AUDIT_043.md) compara también el Bosque y documenta sus costes de memoria, renderizado y guardado.
