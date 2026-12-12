# Wildverse v0.9.4 en cooperativo local

Referencia de partida y [publicación de Pages](https://github.com/paregistrarse-hub/family-arpg/actions/runs/48994374116) en [e8dda6f076417bc2ac1190973c3648ae82df1aa5](https://github.com/paregistrarse-hub/family-arpg/commit/e8dda6f076417bc2ac1190973c3648ae82df1aa5). Comparé dos compilaciones locales bajo `/family-arpg/`. Usé perfiles ficticios, Chromium 156.0.8078.79, Node 24.22.3, dos CPU virtuales, Canvas 2D por software y mandos **simulados**. El entorno carece de GPU física.

Antes de editar revisé las reglas, diseño, arquitectura, equilibrio, contrato gráfico, [deuda](TECHNICAL_DEBT.md), [validación del planeta](ESPACIO_094_VALIDACION.md) e informes previos. Ejecuté los controles de la rama base, el recorrido de campaña y reproducciones dirigidas. La base pasó 212 pruebas unitarias, la validación visual y 76/78 pruebas de navegador al compartir CPU con el diagnóstico de memoria y rutas. Portal y HUD del trío perdieron pulsaciones simuladas cortas bajo esa carga. Ambas pasaron aisladas sobre el mismo código con los mismos tiempos. Las mediciones de fotogramas se hicieron en serie, sin otras pruebas.

## Hallazgos y resolución

| Prioridad, mundo y estado | Cómo reproducir e impacto | Evidencia y decisión |
| --- | --- | --- |
| Alta · los seis · corregido | Iniciar con teclado y dos mandos. Desconectar J3, recuperarlo en el índice 2 en vez del 1, confirmar, volver a la aldea y entrar otra vez. El juego pausaba de nuevo por «Se ha desconectado el mando de Nube». | La partida recuperaba el índice y el grupo retenía el antiguo. Se traspasan solo asignaciones completas al salir correctamente. En la repetición desaparece la pausa falsa. El especial desde el puerto nuevo gasta maná de J3 y deja intacto el de J2. Sin tocar perfiles o calibración persistida. |
| Alta · Espacio 5 · corregido | En el cruce imperial, proyectar desde (3360,1490) al este con semiancho 46. La pared anula el brazo. (3530,1565), a 186 px, se consideraba dentro aunque no había franja. | Reproducción en la geometría real con el patrón del catálogo. La dirección nula proyectaba cualquier punto visible a cero. La prueba pasa de verdadero a falso y conserva el impacto en el borde y lo excluye un píxel fuera de un brazo abierto. Los otros cinco mundos no usan esta función. Frecuencia en juego libre sin cuantificar. |
| Media · los seis · mejora 1 | Cargar un punto con J2 a cero de vida junto a J1. Antes solo decía «Caído» y era fácil perderlo bajo los demás personajes o fuera de cámara. | [Comparativa del rescate](#capturas). Identificador sobre el caído, cruz en el mapa y ayuda con dirección o botón según distancia, pared y dispositivo. Sigue exigiendo interacción continua sin moverse. Se mantiene el progreso de resurrección y se ocultan las marcas al revivir. |
| Media · los seis · mejora 2 | Empezar una fase con poca superficie revelada o dejar a J1 caído al otro lado del objetivo. El mapa desaprovechaba casi todo el panel y el rumbo se daba desde J1. La etiqueta de victoria de Espacio decía «Bosque». | [Combate](#capturas) y prueba de minimapa. Ajuste al terreno explorado y al equipo, brújula separada del grupo y rumbo desde el primer superviviente, como la selección del objetivo. Cambia oeste por este en la prueba sin revelar otra celda. La etiqueta identifica los seis mundos. |
| Media · los seis, especialmente Espacio · mejora 3 | Con Espada solar equipada, enfocar Filo de iones a igual nivel y afijos. Se indicaba la pérdida debajo del pliegue y se omitía la ganancia. La cruceta saltaba a acciones. | [Comparativa de inventario](#capturas). Cambios netos al principio, incluidos legendarios del planeta y contador de Égida astral. Desde el extremo derecho de la cuadrícula, derecha entra en la comparación si hay más contenido, arriba y abajo la desplazan, izquierda vuelve a la pieza y derecha pasa a acciones. La página permanece fija. |
| Media · Prehistoria 5 · propuesta | Trío de nivel 39 sin equipo, guerrero al frente, ataques continuos sin esquiva anticipada. Caen los tres a los 89 s simulados en ambas pasadas. | Registrar en futuras partidas si los cuatro avisos permiten reaccionar con tres personas. La prueba separada de progresión 32–40 sí gana. Falta evidencia para cambiar daño, XP o requisitos. |
| Media · Prehistoria y sesión larga · investigado | Entrar y salir del mismo navegador 100 y 200 veces. La pendiente nativa depende de la instrumentación. | [Control cruzado](#memoria). No hay evidencia suficiente de fuga del juego. RSS, controladores gráficos y cachés nativas de la GPU quedan sin verificar. |
| Baja · todos · pendiente | El inicio local y los fotogramas lentos varían incluso con la misma secuencia. Pulsaciones de 100 ms bajo contención pueden pasar entre sondeos. | [Rendimiento](#rendimiento). Conservar los umbrales y repetir con entrada física antes de cambiar sondeo o carga de recursos. |

Las regresiones están en [browser.test.mjs](../tests/browser.test.mjs) y [transversal-091-probe.mjs](../tests/fixtures/transversal-091-probe.mjs). No se altera el esquema v16, la simulación de XP, el equilibrio, el arte o la publicación. Para volver a la referencia basta con revertir la revisión. No hace falta reinterpretar ni borrar partidas.

## Capturas

Misma compilación de referencia y candidata que en las pruebas, mismo perfil y posiciones iniciales del Bosque. Los efectos de combate avanzan en tiempo real y pueden estar en fotogramas distintos. Las capturas son de Chromium sin retoque. Cada imagen abre el PNG original.

| 1366 × 768 | Referencia | Candidata |
| --- | --- | --- |
| Rescate | [![Rescate antes](evidence/family-094/antes-rescate1366.png)](evidence/family-094/antes-rescate1366.png) · [1920 × 1080](evidence/family-094/antes-rescate1920.png) | [![Rescate despues](evidence/family-094/despues-rescate1366.png)](evidence/family-094/despues-rescate1366.png) · [1920 × 1080](evidence/family-094/despues-rescate1920.png) |
| Inventario | [![Inventario antes](evidence/family-094/antes-equipo1366.png)](evidence/family-094/antes-equipo1366.png) · [1920 × 1080](evidence/family-094/antes-equipo1920.png) | [![Inventario despues](evidence/family-094/despues-equipo1366.png)](evidence/family-094/despues-equipo1366.png) · [1920 × 1080](evidence/family-094/despues-equipo1920.png) |
| Combate | [![Combate antes](evidence/family-094/antes-combate1366.png)](evidence/family-094/antes-combate1366.png) · [1920 × 1080](evidence/family-094/antes-combate1920.png) | [![Combate despues](evidence/family-094/despues-combate1366.png)](evidence/family-094/despues-combate1366.png) · [1920 × 1080](evidence/family-094/despues-combate1920.png) |

## Cobertura de los seis mundos

[Recorrido de referencia](evidence/family-094/base30.csv) · [Recorrido con las correcciones](evidence/family-094/post30.csv). Se usó [exerciseDungeon](../tests/fixtures/dungeon-probe.mjs) en Chromium con Phaser a pasos de 1/60 s, `normal: true`, semilla 169 para el combate, métricas de actores y puertas. Se conserva la vida de los enemigos. El controlador mueve y ataca, sin teletransportar a los rivales. Los segundos del CSV son tiempo simulado. Los fotogramas se midieron aparte en tiempo real.

Cada fase en Aventurero recibe un grupo nuevo al nivel recomendado, sin equipamiento. Tigre guerrero, mono arquero y panda mago, sustituyendo al mago por invocador en Agua y Desierto. Atributos en vitalidad, fuerza, poder y defensa con factores 0,65 / 0,5 / 0,5 / 0,35 sobre nivel menos uno, redondeados hacia abajo. Se buscan los dos cofres de la primera fase de cada mundo. Los recorridos no pretenden representar una familia acumulando equipo. La revisión de cámara y controles empleó además la aplicación compilada con perfiles en IndexedDB.

| Mundo | Base → candidata | Combate en profundidad y controles adicionales |
| --- | --- | --- |
| Bosque | 5/5 → 5/5 | Guardián con pisotón, barrido y raíces, proyectiles laterales y obstáculos. Reanudación con caído, rescate y vuelta a aldea con cambio de puerto. |
| Agua | 5/5 → 5/5 | Avisos y momento de impacto de la embestida del Tiburón, fijación de objetivos, corrientes, tres ataques del Kraken y siluetas de derrota. |
| Desierto | 5/5 → 5/5 | Persecución y avisos fijos de los tres jefes, rayos, maldición y tormenta del Faraón. La campaña progresiva alcanza nivel 24. |
| Dulces | 5/5 → 5/5 | Cristales y empujes, tres patrones del Rey, movilidad, prueba de dominio sin impactos y recompensas. |
| Prehistoria | 4/5 → 4/5 | Cuatro avisos del Rey, daño ambiental, nidos, cobertura y tres maestrías en las pruebas específicas. Derrota documentada en el trío aislado. |
| Espacio | 5/5 → 5/5 | Carga de la Forja, drones y escudo del Centinela, seis estados observados del Emperador. Límite del cruce contra pared y reanudación v16. |

En cada pasada se registraron 197 activaciones, 12 cofres y cero instantáneas inválidas. En la repetición comprobé puertas centradas, bloqueadas al empezar y abiertas tras el requisito en los 30 mapas. La comprobación gráfica genérica de proporción de las losetas del Desierto no es aplicable a las ramas del Bosque dibujadas con Graphics ni a la proporción propia de Agua. No cambié esa aserción ni certifico con ella los bordes de esos dos mundos.

### Alcance de las 14 áreas

| Área | Qué se comprobó y límites |
| --- | --- |
| 1. Arranque y errores | Inicio, continuación, ruta de Pages, sin IndexedDB, fallo de cuota y cierre del renderizador. No reproduje pérdida del último guardado confirmado. |
| 2. Campaña | Portales por perfil, rutas, patrullas, puertas, colisiones y cofres según el recorrido superior. |
| 3. Cooperativo | Casos con 1, 2 y 3 participantes, teclado, dos mandos inyectados mediante Gamepad API, calibración, pérdida y reasignación. Se verifican consumos individuales tras reentrar. |
| 4. Combate | Intercepción, esquiva, caducidad, paredes, contorno de peligro e impacto de carga. El brazo colapsado en Espacio queda fuera de daño. |
| 5. IA y jefes | Cuello de botella, patrullas, proximidad y movimiento en pruebas específicas. En los seis finales precargados se comprueban ausencia de autoapuntado y daño cero por disparo y golpe directo. Tras la activación hay selección y daño positivos. No se fuerza movimiento a los jefes estáticos por diseño. |
| 6. Progreso | Desbloqueos y recompensas por dificultad, XP y botín individuales, equipo lleno, restauración sin doble pago y reglas de maestría. En Espacio son 237 000 XP obligatorios hasta nivel 50. No se volvieron a ganar todas las maestrías de los seis mundos ni a jugar las 120 rutas. |
| 7. Clases | 32 habilidades en Phaser con consumo y recarga, incluidas las opciones de nivel 40. Golpes de legendarios de los cinco primeros mundos, lógica de efectos de las cuatro armas espaciales y comparación de efectos en inventario. No hay base para reclasificar clases por potencia. |
| 8. Lectura | Capturas de trío, superposición de efectos aliados y avisos de peligro, visibilidad de caídos. El minimapa conserva la niebla y utiliza solo la dirección ya disponible. |
| 9. Animación | Control visual automatizado de 135 PNG, 839 celdas, 64 variantes y 1536 transiciones. Pruebas de orientación, escala, márgenes y derrotas. Revisión visual dirigida, sin afirmar una inspección humana fotograma a fotograma de cada hoja. |
| 10. Audio | Reproducción tras gesto, preferencias, música, límite de 14 voces ante 20 simultáneas y 0 al salir. El mezclador prioriza los avisos sobre impactos ordinarios. Pico de 7 en la arena. Audibilidad física sin verificar. |
| 11. Portátil | Seis mundos en aldea, mercader, pausa, inventario con cruceta y sin desplazamiento de página. Capturas a 1366 × 768 y 1920 × 1080. La prueba de aldea incluye 1024 × 520. |
| 12. Carga | Medidas detalladas abajo. Persisten los avisos previos de Vite sobre tamaño del JS y referencia al manifiesto de portales en la comprobación visual. |
| 13. Memoria | 200 ciclos bajo Playwright y control independiente de 200 + 20. Espacio cuenta además con 20 salidas en la suite de navegador. |
| 14. Datos y entrega | Importación validada, copias superiores a 4 MiB, migraciones incluidas v15 → v16, recuperación desde la copia anterior, dos pestañas, escrituras fallidas y atomicidad. Dependencias bloqueadas, auditoría npm sin vulnerabilidades notificadas, actionlint, acciones fijadas por SHA, permisos de lectura en compilación y publicación restringida a main. Sin cambios en dependencias, CI ni Pages. |

## Rendimiento

Las flechas van de referencia a candidata. FPS por tiempo total y p95/p99 del intervalo entre fotogramas. Una pasada registrada por versión, en serie. La semilla fija la fuente aleatoria, el reloj real puede variar el número de ataques.

| Escenario | Hasta listo, ms | FPS | p95, ms | p99, ms | Fotogramas >33 ms |
| --- | --- | --- | --- | --- | --- |
| Arena, 60 enemigos | 500 → 370 | 58,87 → 59,27 | 16,7 → 16,8 | 16,8 → 16,8 | sin contador |
| Bosque 1 | 581 → 583 | 58,41 → 59,80 | 16,8 → 16,7 | 33,4 → 16,8 | 3 → 1 |
| Agua 1 | 848 → 718 | 60 → 60 | 16,8 → 16,7 | 16,8 → 16,8 | 0 → 0 |
| Desierto 1 | 802 → 708 | 57,83 → 59,01 | 16,8 → 16,8 | 50 → 16,8 | 3 → 2 |
| Dulces 1 | 670 → 544 | 58,61 → 60 | 16,8 → 16,8 | 33,3 → 16,8 | 3 → 0 |
| Prehistoria 1 | 798 → 676 | 58,41 → 59,20 | 16,7 → 16,8 | 33,4 → 33,2 | 4 → 4 |
| Espacio 1 | 461 → 541 | 57,61 → 60 | 16,8 → 16,7 | 50 → 16,8 | 6 → 0 |

- Arena con `WILDVERSE_BENCHMARK_AUDIO=on WILDVERSE_BENCHMARK_RENDERER=canvas npm run benchmark:arena`, tres héroes de nivel 50, semilla 169, 3 s de calentamiento y 15 s de muestra. 883 → 889 fotogramas, 42 PNG, 14,73 MiB RGBA estimados. Heap activo 25,53 → 25,53 MiB, tras destruir 24,15 → 24,14 MiB. Actualización p95 2,7 → 2,3 ms y render p95 2,8 → 2,0 ms.
- Campaña real a 1366 × 768. Guerrero, arquero y mago de nivel 43 con los seis portales habilitados. Reanudar fase 1 de cada mundo en orden, semilla de combate 169, esperar «Listos para explorar» y diez fotogramas, mantener este, básico y especial con teclado y dos mandos. Descartar 1 s y medir 5 s con requestAnimationFrame. Volver por pausa. La navegación del perfil tras recargar registró 620 → 820 ms hasta loadEventEnd. Es una recarga local con caché, sin latencia del sitio público.
- El p95 se mantiene cerca del refresco de 60 Hz. Persisten tirones puntuales en Prehistoria y hay variación en los tiempos de entrada. La muestra breve no permite atribuir aceleraciones ni regresiones al cambio. No extrapolar a WebGL físico.

## Memoria

[Serie en bytes, con documentos, nodos, escuchas y lienzos](evidence/family-094/memoria.csv). Diagnóstico sobre la base publicada. Un perfil de prueba, veinte entradas por fase de Prehistoria, dos vueltas sin reiniciar Chromium. Avanzar 115 ms y salir por pausa, esperar la retirada del lienzo y solicitar dos GC antes de muestrear. Valores de Runtime.getHeapUsage en MiB.

| Instrumentación | Métrica | Antes | 20 | 100 | 200 |
| --- | --- | --- | --- | --- | --- |
| Playwright, red registrada | JS usado | 6,53 | 9,72 | 10,12 | 9,81 |
| Playwright, red registrada | Nativa de Blink comunicada a V8 | 2,43 | 3,74 | 7,23 | 11,60 |
| CDP directo, red sin registrar | JS usado | 5,41 | 8,34 | 8,61 | 8,26 |
| CDP directo, red sin registrar | Nativa de Blink comunicada a V8 | 2,16 | 2,80 | 2,94 | 2,87 |

1. En [el diagnóstico de Prehistoria](../scripts/prehistoric-memory.mjs) se repitió dos veces la lista de fases dentro de la misma sesión, con 20 ciclos por fase. Se reproduce el crecimiento nativo de **+4,80 MiB** en la primera vuelta. Con el registro activo siguió creciendo otros 4,37 MiB y llegó a 11,65 tras 9 s de reposo. JS se estabilizó tras el calentamiento. Al final quedaron cuatro documentos, cero lienzos de juego, tres escuchas de visibilidad y un contexto de audio abierto con 14 buffers, unos 15,52 MiB PCM.
2. En una pasada aparte del Valle se compararon instantáneas de HeapProfiler con `exposeInternals` en los ciclos 5 y 25. Entre nodos nativos crecieron 1952 registros blink::NetworkResourcesData::ResourceData (562 176 bytes) y 1080 blink::XHRReplayData (190 080 bytes). Suman un 86 % de los 875 472 bytes netos de tamaño propio nativo en esas instantáneas.
3. Control independiente con perfil temporal de Chromium, pipe de CDP, Runtime habilitado, sin Playwright ni Network.enable. Los valores absolutos de ambos procesos pueden diferir. El contraste decisivo es **dentro del mismo proceso**. Tras 200 ciclos, activar Network.enable, repetir 20 entradas al Valle, ejecutar Network.disable, esperar 1,5 s y repetir GC. La cifra nativa pasa de **2,87 a 3,68 y vuelve a 2,88 MiB**. Se mantiene la carga de recursos del juego en los dos modos. Permanecen 224 escuchas y 2597 nodos en el control desde el ciclo 100.
4. La evidencia apunta al historial de solicitudes de la instrumentación. Mantener el mezclador, cachés y destrucción actuales. `embedderHeapUsedSize` cubre una parte de memoria nativa. No mide la memoria residente total del proceso, texturas de GPU o todos los buffers de audio.

## Validación reproducible

Con Node 24, ejecutar por orden `npm ci --ignore-scripts`, `actionlint`, `npm audit --audit-level=high`, `npm run typecheck`, `npm run test:coverage`, `npm run build`, `npm run test:integration` y `npm run test:visual`. La cobertura instrumenta los módulos TypeScript cargados por Node. Las pruebas de navegador y hojas se cuentan por separado. Resultados y enlace de CI en la PR.

**Única comprobación de hardware.** En el portátil, jugad con teclado y dos mandos, desconectad y reconectad el de J3 en otro puerto, confirmadlo y entrad de nuevo desde la aldea. Debe seguir manejando solo a J3 sin una segunda pausa.
