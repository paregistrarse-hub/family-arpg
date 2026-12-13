# Changelog

## [0.9.4.g] · Audio del bláster espacial

- El bláster alienígena utiliza los sonidos de aviso y disparo del pulso espacial, sin peticiones a archivos inexistentes. La CI comprueba los 44 referencias de aviso e impacto resueltos por el catálogo.

## [0.9.4.f] · Auditoría transversal

- Bordes y obstáculos R03 de Espacio visibles; animaciones especiales y efectos ordinarios conectados.
- Refuerzos espaciales con identidad de dron y límites por técnico; caídas de refuerzos visibles.
- Explorador, tanque, médico y técnico ejecutan sus técnicas previstas, con avisos legibles y sin alterar su daño base.
- Navegación con enlaces físicos por radio y avisos espaciales sin segmentos anulados.
- Inventario de defectos y comprobaciones pendientes: [auditoría](docs/AUDITORIA_094_F.md).

## [0.9.4.e] · Suelos y decorado

- Relieve y transiciones de suelo propios de los seis mundos, sin alterar los atlas aprobados, los avisos de combate ni las rutas.
- Los objetos de Dulces, Prehistoria y el obelisco del Oasis conservan su opacidad al pasar por detrás, sin cambiar colisiones ni el orden de dibujo.

## [0.9.4.d] · Identidad visual de combate

- Tajos, estocadas, aludes de hielo, rayos ramificados, raíces, flechas, explosiones arcanas y sellos de invocación.
- Los jefes reutilizan sus contornos de peligro precisos, con gráficos interiores propios de cada mundo.
- Se preservan las animaciones S01, los tiempos, los daños, las áreas reales y la configuración de movimiento reducido.

## [0.9.4.c] · Revisión de los seis mundos

- La ficha de inventario muestra primero los cambios y efectos; la tabla completa se abre cuando hace falta.
- Una flecha dentro del mapa señala la siguiente patrulla obligatoria y se oculta en combate cercano, al rescatar a un compañero y cuando no quedan patrullas accesibles.
- Espacio mantiene suelo, puertas y siluetas de combate si no carga un recurso gráfico. Nuevas regresiones de recursos, guía de patrullas y progresión 40–50.

## [0.9.4.b] · Suelo del Bosque de Regaliz

- Bosque de Regaliz dibuja las losetas originales directamente, sin generar otro lienzo por tramo.
- Si no se puede componer un tramo de terreno, las mazmorras dibujan un suelo de respaldo que distingue caminos y zonas no transitables.

## [0.9.4.a] · Visibilidad y cooperativo

- Los héroes conservan una silueta visible si falla la tira de reposo; la comprobación pasa por los seis mundos.
- El Faraón usa el atlas aprobado en PNG, con respaldo local si falla la descarga. El recorte de cámara no oculta prematuramente a un jefe activo.

- La aldea recuerda el puerto confirmado tras reconectar un mando. El cruce imperial ya no alcanza al equipo desde un brazo anulado por una pared.
- El rescate identifica al caído y al compañero que puede ayudar. El minimapa amplía la zona explorada e indica el rumbo desde un superviviente.
- La comparación muestra primero las ganancias y pérdidas, incluidos Filo de iones y Égida astral, y permite leer los detalles con cruceta.
- [Pruebas, capturas y mediciones](docs/FAMILY_AUDIT_094.md). Sin cambios de guardado, equilibrio o recursos artísticos.

## [0.9.4] — Planeta desconocido

- Cinco fases espaciales, patrullas alienígenas, peligros y tres jefes con avisos y movimiento.
- El portal se abre al completar Prehistoria en Aventurero en todos los perfiles del equipo.
- Progresión hasta nivel 50, cuatro legendarios, Égida astral, tres maestrías y guardado v16 compatible con v15.

## [0.9.3.c] — Correcciones acumulativas

- La aldea se ajusta al portátil y sitúa los personajes y sus menús a la derecha, debajo de Campañas.
- En el Desierto y Agua, las derrotas que giraban una pose de pie se sustituyen por desintegraciones temáticas, sin modificar tiempos ni colisiones.
- Los jefes activos de Prehistoria se mueven entre ataques; los avisos conservan su posición. Las puertas se dibujan sobre sus colisionadores.
- Se conservan las correcciones de Agua, Desierto y Dulces y el esquema de guardado v15.

## Corrección del Desierto (rama de revisión)

- Ocho hojas de enemigos recompuestas desde sus modelos canónicos, con 192 celdas verificadas y caídas reconocibles. Se mantienen los pivotes, dimensiones y tiempos.
- Puertas centradas en sus colisionadores, con paneles proporcionados y huella visible.
- Guardián y Reina se desplazan durante el descanso con navegación ajustada a su radio; avisos e impactos conservan el origen fijo.
- Caminos y márgenes de Necrópolis, Hormiguero y Templo revisados; eliminación de sombras cuadradas interiores. Las mejoras de Dunes/Oasis se aplican también a dificultades superiores.
- Sin cambios de geometría, guardado, estadísticas ni patrones de ataque.

## [0.9.3.a] — Revisión de calidad

- El marco de los portales permanece fijo en la aldea; el interior sigue animado.
- Mejoras de terreno e iluminación en cinco fases seleccionadas, una por mundo.
- Efectos de nivel 40 más distintivos y avisos de peligro más legibles en cooperativo.
- Ajustes de HUD e inventario para pantallas de portátil y una mezcla de disparos menos estridente sin atenuar los avisos.
- Se mantiene el esquema de guardado v15.

## [0.9.3] — Tierra prehistórica

- Cinco fases desde el Valle de los Helechos Gigantes hasta el Trono del Rey de la Prehistoria, con cuatro dificultades, fauna, estampidas y peligros ambientales.
- Cuatro armas legendarias, conjunto Bastión primordial y tres maestrías. Las tres estrellas otorgan un +5 % de defensa relativa por perfil, sin aplicarlo en desafíos normalizados.
- Progresión de nivel 32 a 40 y guardado v15 compatible con las partidas v14 y anteriores. Se mantienen los mundos, el equipo y las victorias previas.
- Los avisos de peligro destacan sobre efectos aliados. La carga selecciona los atlas por mapa y las partidas liberan los manejadores de visibilidad al volver a la aldea.
- Portada: el mismo logo en JPEG XL sin pérdida cuando el navegador lo admite; el WebP original se mantiene como respaldo.
- [Integración](docs/PREHISTORIA_093_INTEGRACION.md) · [Progresión](docs/PREHISTORIA_093_PROGRESION.md) · [Equilibrio](docs/PREHISTORIA_093_CALIDAD.md) · [Rendimiento](docs/PREHISTORIA_093_RENDIMIENTO.md).

## [0.9.2] — Mundo de dulces

- Cinco fases desde Praderas de azúcar hasta el Palacio de las pesadillas dulces, con cuatro dificultades, tres jefes, trampas, cofres, animaciones y audio propios.
- Cuatro armas legendarias y conjunto Corte de azúcar. Tres maestrías normalizadas: sus tres estrellas otorgan +5 % de velocidad de movimiento por perfil durante la campaña.
- Guardado v14 con importación de partidas v13 y anteriores; progreso, estrellas y checkpoints de Dulces independientes de otros mundos.
- [Integración](docs/DULCES_092_INTEGRATION.md) · [Progresión](docs/DULCES_092_PROGRESSION.md).

## [0.9.1] — Desierto perdido y pulido transversal

- Menú principal: emblema WV, lema, icono de sonido, configuración de mandos y continuación directa tras confirmar equipo y mandos.
- Alcance ampliado de habilidades a distancia tras playtest familiar, conservando el apuntado, daño, paredes y activación de jefes.
- El Kraken y los jefes del Desierto responden a ataques lejanos con un área anunciada y esquivable, sin acortar el alcance del héroe. [Diseño y pruebas](docs/AUDIT_091_BOSS_COUNTER.md)

- Barras superiores con vida real, jefes sellados hasta activar su combate y cuerpo sólido del Kraken. Se normalizaron las hojas del Tiburón y el Kraken.
- Marcha sur articulada en las cuatro especies, libro animado en cuatro direcciones, disparos con adelanto limitado y efectos diferenciados de proyectil e impacto.
- Fauna opcional con semilla y bajas persistentes en Bosque y Agua. Bajas opcionales por expedición en los tres mundos. Guardados v13 con migración desde v12 y anteriores.
- Cinco fases del Desierto, cuatro dificultades, tres jefes, trampas, audio original, cuatro legendarios y el conjunto Dinastía eterna. Tres maestrías otorgan regeneración de maná por perfil.
- Atlas de suelo y decoración y tiras de proyectiles del paquete de pulido. [Integración y evidencias](docs/DESERT_091.md) · [Auditoría previa](docs/PLAYABLE_091.md)

### Mantenimiento pendiente de publicación

- Si se desconecta un mando asignado, Wildverse pausa la expedición y pide confirmar el mando antes de continuar.
- Si no se puede guardar, se pueden exportar los datos disponibles y salir con confirmación, sin sobrescribir el último guardado válido.
- Los retratos del creador y del listado se cargan al mostrarlos, no desde la portada.

## [0.9.0] — Reino de las mareas

- Segundo mundo prediseñado con cinco fases, cuatro dificultades, 45 encuentros, diez cofres, minimapa y puntos de control.
- Corrientes, algas, géiseres, campos de medusas y remolinos. Cuatro apariencias de patrulla y una de criatura invocada, dos minijefes y el Kraken. Atlas, animaciones y banda sonora originales.
- Cuatro armas legendarias, conjunto Arrecife ancestral y tres desafíos de maestría con +5 % de velocidad de ataque permanente.
- Nuevo catálogo compartido de campaña, selector de mundo y migración a v11 con progreso por perfil y partidas independientes del Bosque y el Agua. [Entrega y evidencias](docs/PLAYABLE_090.md)

- La Aldea del Umbral reúne seis portales temáticos con avance, maestría y acceso por perfil. La costa acuática facilita la transición desde el Bosque y la XP de las cinco victorias alcanza el nivel 16 desde el nivel 8 con una sola vuelta. [Plaza, calibración y evidencias](docs/PLAYABLE_090_PORTALS.md)

## [0.8.0] — identidad chibi y consolidación del Bosque

- Marcha direccional y retratos de los cuatro héroes chibi, con reposos, ataques laterales y estados de combate originales.
- Suelo texturizado, vegetación diferenciada por fase, límites orgánicos y ajustes de la aldea y del HUD sobre las capas estáticas existentes.
- Reintentos de carga de arte, retirada de la física de patrullas en espera y cancelación de efectos de audio pendientes al bajar el volumen a cero.
- Revisión técnica de guardados, cooperación y preparación para futuros mundos. [Entrega y evidencias](docs/PLAYABLE_080.md) · [Auditoría](docs/TECHNICAL_AUDIT_080.md)

## [0.7.2] — revisión visual del Bosque y la aldea

- Aldea ilustrada, paisaje de campaña con cinco ambientes, santuarios de control, cofres animados y conejos aliados.
- Menús adaptados al viewport, HUD unificado y resultados con progreso, estadísticas, recompensas y selección deliberada tras soltar los controles.
- Arena y laboratorio accesibles desde diagnóstico interno. Retratos y desplazamiento vinculados a los modelos canónicos. La marcha vertical definitiva sigue pendiente de fotogramas aprobados. [Capturas, controles y validación](docs/PLAYABLE_072.md)

- Audio original de aldea, bosque y jefes, efectos ligados al juego y ajustes persistentes de sonido. [Integración de audio](docs/AUDIO_INTEGRATION.md)

## [0.7.1] — revisión de jugabilidad del Bosque

- Lienzo a pantalla completa con HUD compacto, residentes dispersos y tácticas por arquetipo.
- Retratos canónicos, marcha vertical provisional y mayor legibilidad del terreno.
- Botín automático configurable, inventario con comparación por atributos y destrucción protegida. [Mediciones y capturas](docs/PLAYABLE_071.md)

## [0.7.0] — campaña del Bosque encantado

- Cinco fases recorribles y cuatro dificultades con desbloqueo por perfil desde la Aldea del Umbral.
- Tres retos de maestría normalizados y bonificación permanente de vida con tres estrellas.
- Guardado v9 compatible con las expediciones anteriores. [Reglas y validación](docs/PLAYABLE_070.md)

## [0.6.0-alpha] — aldea, portal y economía

- Aldea del Umbral con mercader, herrero, inventario, atributos y portal al Bosque para 1–3 jugadores.
- Oro personal, stock por victoria, mejoras hasta +5 y regreso con guardado confirmado. El formato v8 conserva las partidas anteriores. [Reglas y validación](docs/PLAYABLE_060_ALPHA.md)

## [0.5.2] — botín avanzado y cooperación

- Cuatro armas legendarias funcionales y conjunto Guardián ancestral con bonos acumulativos.
- Transferencia local de piezas de mochila entre participantes, con confirmación y guardado atómico. [Reglas y validación](docs/PLAYABLE_052.md)

## [0.5.1] — inventario, equipo y botín

- Mochila personal de 30 espacios, nueve ranuras, restricciones, comparación, orden y favoritos en perfiles, selección y pausa.
- Botín individual real de bajas, cofres y victoria del Bosque. Recogida persistente, sin duplicados al reintentar y con conservación de objetos cuando la mochila está llena.
- Equipo conectado a las estadísticas y a la presentación compartida entre inventario y combate. Los retratos, sprites y animaciones de personajes se conservan.
- Guardado v7 con filas por perfil y punto de control, migración y copias compatibles con las partidas anteriores. [Detalle y pruebas](docs/INVENTORY_051.md)

## [0.4.4] — bestiario del Bosque encantado

- Seis diseños aprobados con animaciones laterales y efectos. El Bosque usa soldado, tirador rápido, chamán sanador e invocador y tanque con embestida. La Araña y el Guardián conservan sus mecánicas.
- Laboratorio de enemigos con orientación, poses, efectos y cuerpo de colisión. Carga anticipada por zona, reutilización de texturas y respaldo procedural.
- Las partidas v6 conservan patrullas activas, progreso y recompensas. La arena clásica y el Bosque Alpha mantienen sus ocho arquetipos. [Integración y validación](docs/BESTIARY_044.md).

## Auditoría de v0.4.3

- Carga del terreno por bloques visibles y vecinos, con liberación al alejarse, salir o reiniciar. Los atlas conservan los datos de animación preparados y liberan el JSON de carga.
- Navegación bajo demanda y descarte temprano de paredes fuera de la línea consultada. Menos cálculos por patrulla y fotograma de combate.
- La apertura de IndexedDB evita leer la copia de recuperación ordinaria cuando la partida actual es válida. El formato v6 y la rotación transaccional se conservan.
- Mediciones de Canvas y WebGL por software, guardados sintéticos y ciclos de reinicio en la [auditoría técnica](docs/TECHNICAL_AUDIT_043.md).

## [0.4.3] — exploración y mazmorras

- Bosque continuo con cámara cooperativa dinámica, cinco zonas conectadas, patrullas de proximidad, bifurcaciones y cuatro cofres de XP.
- Minimapa que se revela al caminar, puntos de control físicos y recuperación de posiciones, patrullas, progreso y descubrimientos.
- Definiciones de mapa prediseñadas que separan geometría, ambientación, patrullas y objetivos. El esquema v6 conserva partidas anteriores, incluida la aventura Alpha.

## [0.4.2 Alpha] — primera aventura jugable

- Bosque encantado en pantalla compartida para uno a tres jugadores. Cinco encuentros de oleadas con escenarios originales de pixel art, la Araña gigante y el Guardián del bosque.
- Tres ataques del Guardián con aviso de suelo y dos fases. El HUD muestra avance, objetivo y vida de jefe.
- Experiencia de equipo por encuentro y victoria, puntos de control, estadísticas individuales y grupales y repetición con progresión persistente.
- Guardado v5 con puntos de control por modo y equipo. Lee las copias v2–v4 y conserva la arena v0.1.
## [0.4.1] — integración gráfica de personajes

- Presentación de jugadores separada de colisiones, progreso y coordenadas. Carga de spritesheets y atlas por manifiesto con respaldo mediante el retrato provisional existente.
- Estados de reposo, desplazamiento, ataque, daño, caída, derribo, resurrección y celebración. Capas visuales y anclajes para armas, armadura, accesorios y efectos.
- Laboratorio gráfico con vista previa y comparación de rendimiento por carga. [Contrato técnico de recursos](docs/GRAPHICS_ASSET_CONTRACT.md).
- Paquete aprobado con logotipo, retratos, cuerpo y armas, efectos de proyectil y clips de referencia inspeccionables. [Informe y créditos](docs/ART_INTEGRATION_REPORT.md).

## [0.4] — progresión

- Experiencia íntegra para el equipo por bajas y victoria, niveles 1–50 y registro de recompensas que evita duplicados al reanudar o reintentar un encuentro.
- Siete atributos con crecimiento por clase, dos puntos libres por nivel y redistribución gratuita desde el menú.
- 32 habilidades, equipamiento de un básico y un especial, hitos de nivel e indicador de experiencia.
- Laboratorio con nivel, especie, clase, atributos y habilidades simulados. Guardado v4 con migración de las versiones anteriores.
- Auditoría técnica con correcciones de restauración y transacciones de guardado, colisiones en bordes y optimización de la arena. Pruebas de regresión, medición reproducible y controles de CI documentados.
- Monitor opcional de rendimiento en el laboratorio y escenarios de estrés de 12, 30, 60 y 100 enemigos para uno a tres participantes.

## [0.3] — combate y habilidades

- Atributos, ocho habilidades iniciales y cuatro pasivas raciales combinables. El básico del invocador se llama Conjuro espiritual.
- Apuntado por sector, proyectiles con colisiones, críticos, regeneración y avisos de ataques. Ocho arquetipos enemigos y aliados invocados autónomos.
- Escalado de uno a tres participantes, resurrección con interacción calibrable, cámara compartida con distancia limitada y retorno al punto de control de entrada.
- Laboratorio de combate separado con escenarios aislados, críticos configurables y registro de eventos.
- Guardado de combate compatible con partidas v0.2 y con la arena heredada v0.1.

## [0.2] — núcleo de Wildverse

- Especies definitivas: tigre, mono, panda y dragón. Las partidas tempranas de v0.2 convierten los lobos en tigres y los zorros en monos. El GDD conserva Instinto salvaje y Astucia para la v0.3.

- Menú en español con navegación mediante teclado y mando, perfiles personales y hasta ocho personajes por perfil.
- Cuatro especies y cuatro clases combinables, selección de color y formación de equipos de uno a tres jugadores con asignación libre de dispositivos.
- Arena del prototipo con los personajes elegidos, pausa y reanudación. Círculo activa el especial según el GDD y cuadrado sigue funcionando con el mapeo estándar.
- IndexedDB con guardado automático, copia anterior válida, importación y exportación JSON y recuperación separada de la ronda v0.1.
- Pruebas unitarias de catálogos y guardado, y pruebas de integración en Chromium con dispositivos simulados.

## [0.1] — prototipo

- El usuario confirma la validación del prototipo técnico en navegador, con mandos y teclado.
- Arena cooperativa, colisiones, enemigos, ataque básico y especial, vida y maná, calibración, guardado en localStorage y publicación en GitHub Pages.
