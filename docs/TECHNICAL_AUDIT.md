# Auditoría técnica de Wildverse v0.4

La [auditoría de v0.4.3](TECHNICAL_AUDIT_043.md) continúa esta revisión antes del inventario y los nuevos recursos gráficos.

6 de diciembre de 2026

La revisión de referencia es `0882e706af786ae7d9360b27e09bcb17ea7f1eab` en `codex/wildverse-v0.4`, con base `main` en `7f7161b`. Se revisaron las capas y el historial acumulado de v0.1 a v0.4, las instrucciones del repositorio, README, changelog, arquitectura, diseño, balance, roadmap, catálogo y publicación. [PR #4](https://github.com/paregistrarse-hub/family-arpg/pull/4)

## Hallazgos y resolución

| ID | Gravedad | Evidencia | Corrección y verificación |
| --- | --- | --- | --- |
| AT-01 | Alta | La exportación JSON podía producir cualquier tamaño. El importador rechazaba antes de validar todo archivo de más de 4 MiB. El crecimiento procede de partidas válidas con equipos de hasta tres personajes. | JSON compacto y límite de 4 MiB para texto pegado. El archivo conserva la validación estructural y confirmación de sustitución. La integración descarga y restaura una copia propia con 4 896 puntos de control. |
| AT-02 | Alta | Una excepción síncrona de `IDBObjectStore.put` escapaba del callback de la transacción. Una operación podía haber encolado la rotación de `previous` antes de fallar en `current`. La revisión de una importación tampoco impedía salir del modal y editar la partida mientras la escritura estaba pendiente. | La transacción aborta y devuelve el fallo. La importación se serializa con otros cambios de la sesión y bloquea la salida del modal mientras confirma. La regresión inyecta un error de cuota en la escritura de `current` y verifica las tres copias. Otra prueba mantiene la transacción abierta e intenta cancelar. |
| AT-03 | Alta | `Array.every` saltaba huecos en listas de actores y recompensas. IndexedDB conserva esos huecos. Una lista de actores aparentemente válida podía producir una excepción al inicializar Phaser. Tampoco se validaba el documento nuevo antes de sustituir `current`. | Se rechazan listas dispersas y se valida el documento antes de admitir una actualización. La revisión de la copia actual permite rotar la última revisión ya validada sin repetir su análisis completo en cada escritura. Si las dos copias normales fallan, se intenta recuperar `before-import`. Hay regresiones de huecos y de recuperación de copias. |
| AT-04 | Media | Con el cuerpo justo en el límite expandido de una pared, la intersección en el origen se interpretaba como obstáculo aunque el actor se alejase. Esto recortaba un salto o una carga que debía poder salir del borde. | Se ignora la intersección que termina en el origen. Una prueba verifica salida, entrada y contacto final con el borde. |
| AT-05 | Media | `clearPath` asignaba dos arrays por obstáculo consultado. Cada proyectil ejecutaba una comprobación de visibilidad incluso para enemigos fuera de su trayectoria. Se reconstruían comandos gráficos de proyectiles y enemigos sin cambios y se recalculaba el retrato de cada personaje cada fotograma. | Intersección escalar, comprobación del recorrido antes de visibilidad, desplazamiento de la geometría del proyectil y reutilización de comandos de enemigos según su estado visual. La paleta del retrato se prepara una vez por personaje. Se preserva el orden de los impactos. |
| AT-06 | Baja | TypeScript aceptaba declaraciones sin uso. Se identificó un getter de habilidades sin consumidores. El workflow ejecutaba pruebas y build sin verificar avisos de dependencias ni validar de forma automática su propio YAML. | Se retira el getter. Se aplican controles de código sin uso y de imports de tipos. CI ejecuta `actionlint`, auditoría de npm a partir de gravedad alta y las unitarias con informe de cobertura. |

No hubo hallazgos críticos demostrados. La [deuda técnica](TECHNICAL_DEBT.md) recoge límites comprobados y riesgos pendientes con criterios de cierre.

## Arquitectura

- Los catálogos tienen IDs estables para clases, especies, habilidades y enemigos. Progresión, reparto, puntos y cálculo de atributos se pueden probar sin levantar Phaser. El análisis del grafo de imports de ejecución encontró 35 módulos TypeScript, 107 dependencias locales y ningún ciclo. Las referencias de tipo entre roster y progresión se eliminan al compilar.
- La coordinación central de `ArenaScene` y el enlace con DOM/persistencia en `ArenaRuntime` son los puntos con más motivos de cambio. El legado v0.1 usa controles, geometría y presentación compartidos con reglas de ataque separadas. Unificarlo cambiaría lo que conserva la arena heredada. La actualización visual inmediata y la concesión persistente calculan el mismo conjunto de recompensas desde dos estados. La prueba de reintento y reanudación protege el contrato actual. Conviene darles un comando de dominio común cuando aparezcan botín y otros tipos de recompensa.
- El inventario requiere modelo y transacciones propias de dominio. Las nueve ranuras existentes almacenan IDs. `deriveStats` es un punto de entrada para efectos aditivos sobre atributos. Para v0.5 quedan orden de aplicación, tipos de modificadores, redondeo, reglas de edición y conservación de las proporciones de vida y maná. El editor y la arena pueden conservar un único cálculo de estadísticas.
- Un segundo mapa requiere separar la geometría fija del contenido de encuentro, la navegación y el guardado. Para generación procedural será necesario identificar mapa, versión de generación y semilla, además de conservar límites y posiciones compatibles con la revisión guardada. El identificador de ejecución actual ya distingue reintentos de encuentros nuevos de la misma arena.

## Persistencia y corrección

- La base `wildverse` conserva su versión estructural 1, almacén `saves` y formato JSON v4. Se verificaron la ronda y calibración heredadas v0.1, la conversión de especies tempranas v0.2, la ampliación de enemigos de una ronda antigua y las migraciones de progresión. El parser acepta v2/v3 y comprueba referencias, rangos, presupuesto de atributos y habilidades desbloqueadas. Los datos se muestran como texto y la restauración exige confirmación.
- Hay intentos de escritura al iniciar, cambiar perfiles, progresión o calibración, cobrar recompensas, terminar la ronda, pausar, salir y cada tres segundos de tiempo de arena. Un mismo estado de ronda comparte el resultado de guardado pendiente. `visibilitychange` y `pagehide` son intentos adicionales. Una prueba fuerza el cierre del renderizador durante una transacción y recupera la última revisión confirmada. La última escritura pendiente puede perderse. No se simuló un apagado del sistema operativo.
- Cada escritura confirmada actualiza XP y punto de control en la misma transacción de IndexedDB. El registro de enemigos iniciales y objetivo impide volver a cobrar en el mismo encuentro, incluso tras volver al punto de control. Una victoria seguida de una nueva partida da inicio a otro encuentro. Caídos reciben XP y refuerzos temporales no cuentan. El conflicto entre dos pestañas se probó con el mismo origen, con exportación del estado local de la pestaña obsoleta.
- Con `n` personajes hay hasta `n + n(n−1) + n(n−1)(n−2)` equipos ordenados. El orden preserva correspondencia con posiciones y dispositivos. Se mantienen los puntos existentes porque la unidad de persistencia también contiene el registro de recompensas. La transacción conserva una copia anterior y, al importar, otra anterior a la importación. Tres documentos grandes pueden ocupar varias veces el tamaño de un JSON y los registros dañados archivados añaden volumen.
- Las pruebas recorren los 49 saltos de nivel, presupuesto, redistribución, límite de nivel, desbloqueos y persistencia. El escenario de Phaser ejecuta las 32 habilidades con enemigos configurados, comprueba coste, recarga y resolución de sus efectos. Las pruebas de dominio cubren Instinto salvaje, Astucia, Fortaleza y Furia ancestral. Hay casos de apuntado, obstáculos, proyectiles entre fotogramas, resurrección continua, navegación alrededor de barreras y escalado de 8/10/12 enemigos. El laboratorio ejecuta habilidades avanzadas y sus cambios de clase, nivel y atributos dejan intacto el guardado. Quedan fuera las combinaciones exhaustivas entre todas las habilidades, pasivas, jugadores y arquetipos.

Tamaños medidos al serializar partidas sintéticas de v0.4. Las filas de 1, 8, 16 y 24 personajes incluyen todos sus equipos ordenados posibles y registros de ejecución nuevos. La fila de 18 incluye solo tríos, con el mismo tipo de ronda que la prueba de importación grande. Las cifras representan un documento y excluyen la sobrecarga de IndexedDB.

| Personajes | Puntos de control | JSON indentado anterior | JSON compacto |
| ---: | ---: | ---: | ---: |
| 1 | 1 | 2 114 B | 986 B |
| 8 | 400 | 945 266 B | 409 457 B |
| 16 | 3 616 | 8 696 806 B | 3 766 412 B |
| 18 | 4 896 | 10 897 154 B | 4 396 777 B |
| 24 | 12 720 | 30 744 282 B | 13 314 983 B |

## Rendimiento y memoria

`ArenaScene.update` procesa entrada, movimiento, separación, habilidades, IA, resurrección, recompensas y visuales. Arcade ejecuta física y colisiones por su ciclo. La navegación reutiliza su campo de distancia mientras las celdas destino se mantienen. El HUD se actualiza con un intervalo de 80 ms y el indicador de mandos cada 200 ms. Los proyectiles e invocaciones disponen de límites de alcance o duración y destruyen sus objetos al agotarse. Los textos y efectos usan tweens de duración finita. Se revisaron reinicio, apagado de escena, intervalo de actualización de mandos y destrucción del canvas. Las escuchas globales del menú se instalan una vez por página.

### Reproducción

`PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run benchmark:arena` en la rama auditada. Para la línea base, copiar el script a un árbol limpio en `0882e70` con las dependencias del lockfile y ejecutar el mismo comando. Usar Chromium aislado con la misma máquina y sin otras suites en marcha.

Se ejecutaron dos cargas con tres personajes de nivel 50 y mandos de movimiento/ataque sintéticos, primero con 12 enemigos iniciales y luego con 60. Se usaron arquería, magia e invocación con habilidades de nivel 40 y semilla de prueba. Se restaura vida en el escenario sintético para mantener la carga. Muestreo tras 3 s de calentamiento durante 15 s nominales de tiempo de Phaser. `update` es tiempo de CPU de la escena incluyendo la preparación del escenario y sus dibujos. `render` mide el tramo entre los eventos de prerenderizado y posrenderizado de Phaser. El tiempo de fotograma usa sus marcas de reloj. El heap de JavaScript se recoge con CDP y GC explícito antes y después de destruir el juego. La cifra excluye memoria nativa, RSS y VRAM.

**Entorno medido:** Chromium 156.0.8078.79 en Linux, 3 vCPU AMD EPYC 9V74, viewport 1366×768 y canvas 960×480. WebGL se ejecutó por ANGLE/SwiftShader. La carga artificial omite el HUD, IndexedDB y el registro DOM del laboratorio.

### Resultados

| Revisión y enemigos iniciales | Fotogramas | FPS | Fotograma p50 / p95 / p99 | CPU p95 update / render | Heap activo / tras destruir |
| --- | ---: | ---: | ---: | ---: | ---: |
| Base · 12 | 237 | 15,82 | 66,6 / 83,4 / 100 ms | 2,1 / 5,9 ms | 20,27 / 19,00 MiB |
| Auditada · 12 | 207 | 13,86 | 83,2 / 100 / 100 ms | 2,0 / 6,6 ms | 19,87 / 18,91 MiB |
| Base · 60 | 188 | 12,58 | 83,3 / 116,6 / 150 ms | 3,7 / 7,2 ms | 21,00 / 19,23 MiB |
| Auditada · 60 | 150 | 10,03 | 100 / 149,9 / 150,1 ms | 4,1 / 10,8 ms | 21,66 / 19,15 MiB |

Otra pareja de ejecuciones dio 15,48 → 13,59 FPS con 12 enemigos y 12,52 → 12,11 FPS con 60. Los FPS bajaron en ambas comparaciones de software. La simulación limita el delta y las ejecuciones produjeron cantidades distintas de impactos y efectos. La muestra auditada alcanzó, con 60 enemigos, picos de 4 proyectiles, 4 áreas, 4 aliados, 3 refuerzos y 36 etiquetas simultáneas. Sus picos se contabilizaron por categoría y pueden corresponder a distintos fotogramas. El heap después de destruir volvió al entorno de 19 MiB en todas las muestras aisladas. Quedan pendientes ciclos prolongados, memoria nativa y rendimiento con GPU real.

En Node 24, la mediana de 600 000 comprobaciones `clearPath` bajó de 175 a 102 ms en seis pares alternados, con calentamiento y 10 000 segmentos pseudoaleatorios de semilla 169 repetidos 60 veces. Ambas revisiones devolvieron 243 120 trayectorias libres en cada ejecución. El caso nuevo de contacto exacto con una pared se verificó aparte. La reducción medida corresponde al cálculo geométrico. El benchmark completo sigue mostrando coste de renderizado y FPS inferiores en SwiftShader.

Para spritesheets y animaciones, el movimiento y las hitboxes ya pueden conservar sus cuerpos separados de la imagen. Un atlas compartido puede reducir cambios de textura. Las piezas visibles necesitarán anclajes y orden de dibujo coherentes, y las capas opcionales aumentarán los elementos dibujados por personaje. La muestra de v0.8 deberá comparar un personaje completo animado con el mismo personaje equipado por capas y registrar tiempos, memoria y cambios de textura antes de definir el formato de todas las piezas.

### Medición con GPU real a 1080p

1. Compila el mismo commit con `npm ci` y `npm run build`. Ejecuta `npm run preview` y abre la URL indicada en un navegador de escritorio. Usa una salida de 1920 × 1080, escala del sistema y zoom del navegador al 100 %. Activa **Pantalla completa**. Anota commit, sistema, navegador, GPU, controlador, frecuencia de refresco, viewport y DPR. Phaser mantiene una resolución lógica de 960 × 480 y la ajusta a la vista.
2. En Chromium comprueba en `chrome://gpu` que WebGL está acelerado y que el renderizador ANGLE identifica tu GPU. Registra el renderizador y descarta SwiftShader, llvmpipe y Canvas para esta comparación. Cierra pestañas y aplicaciones que compitan por CPU o GPU. Mantén el mismo perfil de energía y la misma pantalla en todas las repeticiones.
3. Forma un equipo de tres participantes con teclado y dos mandos. Abre el laboratorio y configura un arquero, un mago y un invocador de nivel 50, con cero puntos asignados, básicos y especiales de nivel 40 y críticos forzados. Mantén las mismas especies en cada repetición. Activa **Monitor de rendimiento**, elige una de las cuatro cargas y pulsa **Aplicar escenario**. Cada aplicación reinicia la arena con las mismas posiciones y el mismo orden de arquetipos para esa carga. El escalado cooperativo conserva los multiplicadores de vida y daño.
4. Desde el inicio, mantén pulsados básico y especial en los tres dispositivos, sin mover a los personajes. Descarta los primeros tres segundos. Registra durante los diez segundos siguientes los FPS medios, los ms por fotograma y las entidades activas de cada ventana. Si termina la ronda, registra su duración y conserva solo las ventanas completas de combate. Aplica de nuevo el escenario y repite tres veces por carga. Usa la misma secuencia para 12, 30, 60 y 100 enemigos. Registra los valores por repetición y su mediana.
5. El monitor presenta medias de intervalos de renderizado de Phaser en ventanas de aproximadamente un segundo, y un recuento instantáneo de jugadores y enemigos vivos, refuerzos, aliados, proyectiles y áreas pendientes. Las etiquetas, partículas y geometría decorativa quedan fuera del recuento. El muestreo se reinicia al pausar, cambiar de escenario o cambiar la visibilidad de la pestaña. Para percentiles o tiempo de GPU, captura una traza de rendimiento del navegador en una repetición separada y conserva la traza con los resultados.

La validación de la interfaz y del recuento se realizó con Chromium automatizado. La medición comparativa de estas cuatro cargas en GPU real queda pendiente.

## Calidad, accesibilidad y publicación

- Node 24, TypeScript estricto, comprobaciones de variables/parámetros sin uso, imports de tipos y lockfile reproducible. `npm audit` devolvió 0 avisos en esta revisión del árbol. La auditoría usa la base de avisos de npm disponible al ejecutarse. Se conservaron las versiones de las dependencias.
- La línea base local pasó 25 pruebas unitarias y siete de integración. La revisión auditada pasó 28 unitarias y 12 de integración. La cobertura fue del 96,49 % de líneas, 89,04 % de ramas y 99,23 % de funciones en los módulos que cargan las unitarias de Node. Phaser, IndexedDB y la interfaz se comprueban por escenarios de navegador.
- Se ejecutó axe-core 4.14.1 con reglas WCAG 2.0 y 2.1 A/AA sobre inicio, perfiles, progresión, importación y arena lista en Chromium. No reportó violaciones automáticas en esas cinco vistas. Quedaron comprobaciones manuales de contraste y coincidencia de nombre visible/accesible. El foco, las etiquetas y la navegación de teclado y mando se revisaron mediante los recorridos automatizados.
- El build mantiene rutas relativas y ejecución bajo `/family-arpg/`. Los objetivos de sintaxis por defecto de Vite 8.4.1 son Chrome/Edge 111, Firefox 114 y Safari/iOS 16.4. Son objetivos de compilación. Se ejecutó Chromium 156. La descarga de Firefox y WebKit fue rechazada por el proxy HTTP 403. Quedan pendientes las pruebas de esos navegadores, los dos mandos USB PS3 físicos en Windows, la validación manual accesible y la publicación de la rama integrada.
- GitHub Actions ejecuta instalación, auditoría de dependencias, `actionlint`, TypeScript, unitarias con informe de cobertura, compilación y Chromium. El job de compilación usa acceso de lectura. El artefacto y el despliegue de Pages siguen restringidos a `main`, con permisos de despliegue limitados a su job. El chunk JavaScript mide 351,35 kB gzip frente a 351,08 kB de la base y supera el umbral de aviso de Vite antes de comprimir. La división se aplaza hasta medir arranque y primera entrada en arena.

## Comprobación de la integración gráfica de v0.4.1

Se ejecutó `benchmark:arena` con tres participantes en la v0.4 integrada (`006244d`) y en la implementación v0.4.1 con gráficos provisionales. Chromium 156.0.8078.79 usó ANGLE/SwiftShader en el mismo entorno. Cada ejecución calentó 3 s y muestreó 15 s nominales de tiempo de Phaser.

| Enemigos | FPS v0.4 / v0.4.1 | Fotograma p95 v0.4 / v0.4.1 | Heap activo v0.4 / v0.4.1 | Heap tras destruir v0.4 / v0.4.1 |
| ---: | ---: | ---: | ---: | ---: |
| 12 | 13,20 / 13,96 | 100,0 / 83,5 ms | 21,07 / 20,58 MiB | 18,91 / 19,87 MiB |
| 60 | 11,45 / 12,65 | 116,7 / 100,1 ms | 20,84 / 21,98 MiB | 19,19 / 20,10 MiB |

Estas dos sesiones son observaciones bajo renderizado por software. El heap mide JavaScript tras GC explícito y excluye memoria nativa y VRAM. El coste del paquete definitivo se medirá cuando se incorporen sus PNG al manifiesto y se pueda repetir la prueba con GPU real. La integración de Chromium ejercita las cuatro cargas, la comparación de modos, el aislamiento de guardados y la carga de atlas y hojas con texturas sintéticas.
