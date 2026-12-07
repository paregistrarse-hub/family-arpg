# Arquitectura — objetivos técnicos

Esta es una arquitectura objetivo; el código actual no ha sido inspeccionado al redactarla. Adaptar los nombres y estructuras a la implementación existente en vez de imponer una reescritura.

## Capas y responsabilidades
- Plataforma: Phaser, TypeScript, Vite, npm. Sitio estático GitHub Pages, sin backend.
- Entrada: asignación de dispositivos por jugador, normalización, calibración, hotplug y teclado. Acción abstracta (movimiento, básico, especial, interacción, menú), no índices de botón repartidos por escenas.
- Sesión local: 1–3 participantes, selección de perfil/personaje/dispositivo, cámara compartida y transición de escenas; evitar referencias cruzadas innecesarias.
- Dominio: combate, estadísticas, progresión, inventario, economía, misiones y estrellas; reglas testeables fuera de Phaser cuando sea razonable.
- Contenido: catálogos tipados e IDs estables para especies, clases, habilidades, enemigos, objetos, mundos y desafíos. JSON o TypeScript según convenga; validación de referencias y rangos. Comportamientos especiales mediante estrategias explícitas; no intentar representar toda la lógica en JSON.
- Presentación: escenas, HUD, menús, sprites, audio, feedback. Recursos con fallback; separar visuales de hitboxes/reglas.
- Persistencia: repositorio de datos IndexedDB con esquema versionado, migraciones, export/import validado y copia anterior válida. No ejecutar código de partidas importadas. Materiales compartidos registrados una sola vez. Mantener compatibilidad con datos v0.1 en lo posible; inspeccionar formato real y documentar migración.
- Pruebas: unidades para reglas y catálogos; integración de persistencia e input simulado; smoke test navegador y prueba física manual de mandos. Proteger flujos existentes.

## Publicación
Conservar pipeline existente, instalación reproducible vía lockfile, compilación y publicación estática en `family-arpg` mediante Actions. Verificar base de Vite/rutas relativas y carga de assets en GitHub Pages. Integración en main solo después de revisión y comprobaciones. Sin datos personales en repositorio o fixtures.

## Decisiones pendientes
Detalles de algoritmos de selección de objetivo, sincronización de nivel, generación de mapas, fórmulas de balance y estructura concreta del código se documentarán al implementarlos. No introducir frameworks o infraestructura sin beneficio demostrado.

## Implementación en v0.2

| Área | Módulo | Responsabilidad |
| --- | --- | --- |
| Contenido | `src/content/` | IDs estables para especies y clases, paleta y retratos originales en píxeles. |
| Dominio | `src/domain/` | Catálogo de perfiles y personajes, límite de ocho, selección y unicidad de participantes. |
| Entrada | `src/input/` | Inventario de dispositivos, lectura por participante y calibración reutilizada en menús y arena. |
| Presentación | `src/ui/` | Menú, perfiles, equipo, copias, diagnóstico, teclado en pantalla y HUD. |
| Arena | `src/game/` | Montaje y pausa de Phaser, combate y colisiones v0.1, apariencia de personajes y guardado de rondas. |
| Persistencia | `src/persistence/` | Validación, compatibilidad v0.1, repositorio IndexedDB y transacciones de guardado. |

Cada personaje tiene espacios tipados para progresión, atributos, habilidades equipadas y equipo. La creación inicializa nivel 1, XP 0 y colecciones vacías. La arena usa los controles y parámetros de combate del prototipo para las 16 combinaciones.

### Guardado y compatibilidad

IndexedDB usa la base `wildverse` y el almacén `saves` (versión estructural 1). El documento exportable tiene `format: "wildverse.save"` y `version: 2`, que versiona el contenido de forma independiente. Contiene perfiles, calibraciones para dos canales, rondas por lista ordenada de IDs de personaje y una posible ronda heredada. El identificador de navegador del último dispositivo se conserva como preferencia del personaje; se resuelve de nuevo entre los dispositivos conectados. Los índices de mando solo son válidos durante la sesión. Las calibraciones son compartidas por dispositivo y canal para que se puedan usar antes de elegir perfil.

Las transacciones rotan la copia válida anterior y archivan un registro dañado si se tiene que sustituir. Si la copia principal falla al validar, se restaura la anterior o se intentan recuperar los datos de v0.1. Si una pestaña abierta con anterioridad intenta escribir sobre cambios hechos en otra, se rechaza la escritura y se puede exportar la copia en memoria. Una versión futura del guardado se conserva y se desactiva la escritura para esa sesión.

Al cargar IndexedDB o importar JSON de una copia temprana de v0.2, los IDs de especie `wolf` y `fox` se convierten a `tiger` y `monkey`. El resto de los datos del personaje y las referencias de las rondas se conservan. El documento se escribe con los IDs nuevos en el siguiente guardado, con la misma versión de esquema.

La primera apertura copia las claves válidas `family-arpg.round.v1` y `family-arpg.controls.v1` sin modificar los originales. La ronda queda asociada a la arena heredada. Los mapeos se mantienen por canal e identificador. Se guarda al crear perfiles o personajes, cambiar calibraciones, entrar o salir de la arena, terminar una ronda y cada tres segundos de juego. El evento de salida es un intento adicional; cerrar la pestaña puede interrumpir una escritura asíncrona.

Importación valida estructura, versión, IDs, límites, referencias, coordenadas y recursos. En v0.2, los archivos JSON tenían un límite de 4 MiB. Sus datos se muestran como texto. La revisión de una copia v0.2 permite sustituir de forma explícita la partida activa. La copia inmediatamente anterior a la última importación se puede exportar aparte. Una ronda v0.1 exportada desde su clave se puede importar por separado.

### Diferencias encontradas y resolución en v0.2

- **Botón especial.** El GDD indica círculo y el README/código v0.1 indicaban cuadrado. Círculo es la asignación principal para el mapeo estándar. Cuadrado sigue siendo un alias para la arena y las calibraciones previas conservan su asignación.
- **Jugadores.** La v0.1 fijaba tres personajes con asignaciones de entrada predefinidas. El GDD y el roadmap indican de uno a tres y asignación libre. La arena de un equipo nuevo sigue esta regla y la arena heredada conserva los tres puestos originales.
- **Secuencia de pantallas.** El GDD sitúa la selección antes de la aldea. La aldea está prevista para la v0.6. En v0.2 el equipo entra directamente en la arena del prototipo.
- **Clases, especies y HUD.** El GDD describe pasivas, clases diferenciadas y experiencia. El roadmap las sitúa a partir de v0.3 y v0.4. Esta versión incorpora identidad y datos de personajes y conserva el combate y los medidores de vida y maná.

## Implementación en v0.3

- `src/content/combat.ts` contiene estadísticas iniciales, habilidades, niveles reservados, arquetipos y escalado. El dominio puro de `src/domain/combat.ts` resuelve selección, daño, maná, intersecciones y progreso de resurrección.
- `Skills` ejecuta arcos, proyectiles que recorren distancia real, zonas con retardo y aliados temporales. Los impactos comparan el recorrido con los cuerpos y recortan la trayectoria en las paredes. El registro de cada ejecución de habilidad aplica la recuperación por impacto una sola vez. Los ataques de aliados repiten el cálculo especial contra cada objetivo con la especie de su dueño.
- `EnemyAI` combina navegación de cuadrícula y línea de visión, con estados de aviso, ataque, carga y recarga. El tirador fija una línea, el tanque y el explosivo marcan áreas, el embestidor recorre una trayectoria y el sanador busca aliados heridos. Los enemigos invocados expiran y el encuentro termina al derrotar a sus enemigos iniciales.
- `ArenaScene` conserva la cámara compartida y la arena v0.1 como modo heredado. Para equipos modernos aplica un límite de separación, resurrección interrumpible y un único punto de control al entrar. El laboratorio reutiliza los mismos sistemas con una sesión separada, selección de encuentro y críticos controlados.
- El documento exportable usa la versión 3 y acepta la versión 2. Cada ronda moderna usa la versión interna 2, con ID de arquetipo por enemigo inicial y vida/maná normalizados a las escalas antiguas. Al reanudar una ronda moderna de v0.2 se conservan posiciones y proporciones, se convierte cada ranura por orden y se colocan los refuerzos del escalado si la ronda sigue abierta. Los temporizadores, proyectiles, invocaciones y acumuladores de ataques se reinician al cargar. El formato interno de la arena v0.1 se mantiene.

## Implementación en v0.4

- `src/content/progression.ts` y `src/content/skills.ts` definen parámetros y catálogo tipados. `src/domain/progression.ts` resuelve el avance, la asignación y redistribución, la validación del equipo activo y las estadísticas derivadas. Los modificadores de atributos son una entrada pura para futuras fuentes. La arena y el editor usan las mismas reglas.
- Cada encuentro moderno conserva un identificador y un registro de enemigos iniciales acreditados por posición, además del objetivo de victoria. La transacción de IndexedDB guarda las recompensas y las rondas juntas. La XP se concede a todos los participantes. Los reintentos heredan el registro y las partidas antiguas dan por acreditadas las bajas ya presentes. Una nueva ronda después de ganar inicia otro registro.
- El documento exportable usa la versión 4. Se aceptan las versiones 2 y 3. La migración calcula los puntos a partir del nivel y las asignaciones válidas. Las asignaciones antiguas fuera de los límites se redistribuyen y las habilidades desconocidas o bloqueadas pasan al básico o especial inicial de ese personaje. Al cargar v4 se validan XP, puntos, pertenencia y nivel de las habilidades y consistencia del registro de recompensas.
- El laboratorio trabaja con copias locales de los personajes y aplica ajustes de nivel, especie, clase, atributos y equipo al reiniciar el escenario. El nivel y las asignaciones de prueba no entran en la ruta de guardado.
- El motor de habilidades reutiliza los efectos de área, proyectil e invocación junto con ráfagas, perforaciones, control de movimiento, saltos, enlaces y refuerzos defensivos. Las listas de impactos por proyectil y de recuperación por ejecución evitan impactos repetidos por fotograma y dobles reembolsos de maná.
- La auditoría mantiene el formato v4 y las claves de IndexedDB. El límite de 4 MiB se aplica al texto pegado. El selector de archivos permite revisar cualquier copia que se pueda leer y validar con los recursos del navegador. La restauración bloquea las ediciones de la sesión hasta resolver la transacción. Si fallan las copias actual y anterior, se intenta recuperar la que precedía a la última importación.

## Implementación en v0.4.1

- `Player` mantiene el cuerpo Arcade, vida, maná y progresión. Publica señales de lanzamiento aceptado, daño, caída y resurrección. `ArenaScene` publica la celebración al resolver la victoria y pasa posiciones y estado lógico a `CharacterView`. La vista calcula orientación, tiempos, pivotes y capas. Ninguna de sus salidas se usa para la física, XP o guardados.
- `CharacterAnimation` resuelve prioridad y duración en TypeScript puro. `CharacterResources` carga y valida el paquete antes de crear la arena, filtra texturas con nearest-neighbor y comparte los clips de Phaser y los retratos provisionales durante la vida de un juego. Las texturas se cargan una vez aunque se reinicie la escena. La escena elimina sus vistas y el juego libera las texturas al salir de la arena.
- El laboratorio usa la misma vista y recursos para una previsualización aislada. El modo de comparación usa el monitor v0.4 y conserva una ventana local por carga y modo. El formato de guardado continúa en v4.
- La ubicación y las convenciones del paquete están en el [contrato técnico de recursos gráficos](GRAPHICS_ASSET_CONTRACT.md).

### Paquete gráfico definitivo de v0.4.1

El gestor calcula las texturas activas a partir del equipo. Las variantes compuestas de combate se cargan únicamente para la inspección lateral seleccionada en el laboratorio. La arena usa capas modulares y conserva la física y el guardado. `projectile-art.ts` usa las imágenes aprobadas para los proyectiles iniciales compatibles y el dibujo procedural para las demás habilidades. [Informe](ART_INTEGRATION_REPORT.md)

## Implementación en v0.4.2 Alpha

- El modo Bosque reutiliza `ArenaScene`, la navegación, las colisiones y los sistemas de entrada, combate, resurrección y progresión. La lógica de oleadas y de puntos de control consume el catálogo fijo de `src/content/forest.ts`. Las placas pixel art de `src/game/art/` comparten la geometría probada de la arena. Se carga la placa de cada encuentro al entrar y se reutiliza su textura en las oleadas posteriores de la misma sesión.
- El esquema exportable v5 usa el mismo almacén y las mismas revisiones de IndexedDB. El equipo ordenado puede tener una entrada clásica y otra con metadatos de Bosque. Los metadatos guardan el ID de la aventura, encuentro, oleada, último punto de control acreditado, tiempo de combate y estadísticas por posición de equipo. La XP acreditada se calcula desde ese progreso y se escribe con los perfiles en la misma transacción. Las partidas v2–v4 se leen sin cambiar sus rondas. La arena v0.1 conserva su punto de entrada y formato interno.
- Al recargar el Bosque se restauran participantes, enemigos y proporciones de vida/maná de la oleada guardada. Los avisos y temporizadores de ataques transitorios vuelven a empezar. La derrota vuelve a la primera oleada del encuentro sin restar XP. Al superar la última oleada de cada encuentro se acredita la recompensa y se habilita el siguiente punto de control. Repetir tras la victoria genera otro ID y reinicia las estadísticas de aventura.
- Consulta el [balance, la verificación y los cruces con v0.4.1](BOSQUE_ALPHA.md).


## Implementación en v0.4.3

- El contrato `DungeonMap` separa la geometría transitable y las puertas, las paletas y caminos visuales, las patrullas con identificadores estables y los objetivos de zona. Las puertas se abren al cumplir objetivos y actualizan la física y el campo de navegación compartido.
- `Dungeon` administra activación, interacción con cofres, cámara, exploración y puntos de control dentro de la misma escena. `ArenaScene` conserva la entrada, los actores, los gráficos aprobados, el combate y la progresión. Apuntado, invocaciones, proyectiles, resurrección y jefe usan la geometría de su sesión.
- El esquema v6 agrega registros por mapa y equipo ordenado. El progreso de mazmorra y su XP se confirman juntos. Las rondas de Arena y Bosque Alpha conservan su propio registro. Consulta el [contrato de mapas y la verificación](MAZMORRAS.md).

## Auditoría de v0.4.3

- `DungeonTerrain` es propietario de las texturas de terreno de la escena. La cámara determina qué bloques permanecen residentes. El terreno ya pintado se registra como textura inmutable, con una sola subida a WebGL y sin lectura de píxeles desde Phaser. Los cuerpos estáticos y los objetivos permanecen independientes de esas texturas.
- `Navigation` usa una frontera compartida entre actores para cada conjunto de objetivos y revisión de colisiones. Las rutas que requieren rodear una barrera amplían ese campo según demanda. Abrir una puerta invalida sus celdas transitables.
- `SaveSession` lee la revisión activa y la copia anterior a la importación en una transacción de lectura. Solo consulta `previous` si la revisión activa falla la validación. Las revisiones futuras desactivan la escritura antes de leer copias de recuperación.

Los perfiles de rendimiento, el alcance automatizado y los riesgos pendientes figuran en la [auditoría de v0.4.3](TECHNICAL_AUDIT_043.md).

## Implementación en v0.4.4

- El mapa del Bosque selecciona perfiles de enemigo. `EnemyAI` usa las mismas rutinas de aviso, resolución, navegación y colisión con parámetros de proyectil, curación, invocación o embestida. Los IDs y tipos históricos se conservan en las rutas de arena y en las patrullas recuperadas.
- `EnemyResources` normaliza el manifiesto del Bosque, descarga por escena y reutiliza hojas, sin conservar el JSON crudo. `EnemyView` toma posición y tiempo del combate. `EnemyEffects` reutiliza imágenes y recibe eventos resueltos de la IA y el jefe. La presentación puede fallar sin cambiar física ni daño.
- `Dungeon` conserva la apariencia de un derrotado durante su animación breve y retira su colisionador al cerrar la patrulla. Prepara el arte de jefes en la zona anterior. El laboratorio inspecciona el mismo arte con una sesión de solo visualización.

Consulta el [contrato, pruebas y métricas del bestiario](BESTIARY_044.md).

## Implementación en v0.5.1

- El inventario y los sorteos usan reglas puras. `deriveStats` aplica los objetos equipados con caps comunes al combate y a la interfaz. `equipmentLook` proyecta modelos visuales estables para que el retrato y la vista de combate consuman la misma selección.
- El documento v7 exporta perfiles y puntos de control completos. En disco, sus revisiones comparten filas inmutables de perfiles y mapa/equipo. Un guardado confirma las filas nuevas y su cabecera con las copias de recuperación en una transacción. Se mantiene la comprobación de revisión entre pestañas.
- Las bajas, cofres y victoria acreditados generan instancias personales. Recoger una instancia confirma el retiro del punto de control y la entrada a mochila juntos. Las operaciones de inventario durante la pausa se aplican también a los actores activos al confirmar.

[Modelo, mediciones y validación](INVENTORY_051.md)
