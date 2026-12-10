# Wildverse v0.9.2 · Validación de calidad y rendimiento

Estado de la rama de integración: **campaña jugable con candidatos I01/J01/K01; aceptación final pendiente**. Base comparativa de esta consolidación: `bd642fb94ff2e029fe2562764818adaac5489c6a` (main estable tras correcciones de mandos, interfaz y logo). La referencia histórica inicial fue `c598d4ea965c2075c8bc410712c5fb02fece4a51` (v0.9.1.a). Conserva los cambios de seguridad; no publica ni cambia reglas de main. Las láminas rechazadas no se utilizan. Véase [integración](DULCES_092_INTEGRATION.md).

## Desde navegador

Abrir la PR borrador de `development/v0.9.2`, entrar en Checks/Actions → **Calidad v0.9.2 (preproducción)** → Summary. Descargar **wildverse-quality-092** desde Artifacts. Contiene readiness.json, performance.json, performance.md y seis ficheros JSONL crudos. Revisar también el check obligatorio build del workflow habitual. Este workflow no publica ni modifica main; no requiere que el propietario ejecute comandos en su portátil.

El estado `blocked-content` es un bloqueo de entrega, aunque el job de diagnóstico sea verde. El informe de arena no valida el nuevo mundo. Los indicadores de rendimiento que excedan los umbrales se marcan `review-required`; la revisión final debe investigarlos y repetir la medida, no esconderlos ni convertir el ruido de un runner en una conclusión causal.

## Contrato de entrega de candidatos

Ubicación `art-reference/candy-092/handoff.json` (también se admite el diseño histórico `handoff/handoff.json`); no se carga desde Phaser ni se copia a dist. Es un inventario previo a los manifiestos reales del motor. El formato:
- version 1, world "dulces", phases ["dulces-fase-1",...,"dulces-fase-5"] (IDs propuestos del inventario, no renombrar otros mundos).
- enemies: seis entradas {id,role}; roles soldado, tirador, chaman, tanque, minijefe, jefe. Conservar gominola, mago donut, chamán piruleta, unicornio malvado, gólem de chocolate y Rey de las pesadillas dulces. Dos encuentros de minijefe como objetivo; variantes no son nuevos arquetipos aprobados.
- files: cada archivo {path,kind,bytes,sha256,credit,license}; PNG con width,height; para sprites añadir enemy; mapas añadir phase. kind: terrain, props, sprite, vfx, icon, music, sfx, map. Rutas relativas y únicas, sin enlaces ni traversal, SHA-256 minúsculas, PNG RGBA 8 bits con página <=2048 por eje, Ogg para audio, JSON para mapas. Mantener el contrato real de gráficos y adaptar los recursos al cargador de cada familia. No usar hashes ni créditos inventados.
- `node scripts/check-092.mjs . artifacts/quality-092 --strict` rechaza un paquete ausente o mundo no registrado. El modo sin strict informa del bloqueo sin romper la preproducción. El checker comprueba cabeceras, tamaños, inventario e integridad, no decodificación completa ni calidad de dibujos. Complementar con la prueba de arte real de Phaser y de audio decodificado.

## Comparación repetible

El workflow ejecuta `scripts/compare-092.mjs` en la base fija y candidato, alternando orden sin cargas concurrentes, tres pasadas de cada uno, Chromium idéntico, Canvas, trío, 12 y 60 enemigos, 3 s calentamiento y 15 s muestra, recursos finales, sin audio. El banco original mantiene actores vivos para medir presión y no mide dificultad. Registra medianas FPS, p50/p95/p99, lógica, render, tiempo de carga, heap y memoria RGBA estimada; guarda muestras originales. P95 >+10 %, FPS <-10 % o crecimiento relevante de heap tras destruir generan revisión. No son pruebas de GPU real. No se convierte una alerta en un aprobado artístico.

## Matriz de aceptación antes de publicar

| Área | Evidencia requerida | Criterio |
| --- | --- | --- |
| Integridad | readiness.json, manifiestos, hashes, licencia y originales | Inventario completo sin recursos rechazados; verificación de decodificación y pivotes, transparencia y animaciones |
| Arte | Capturas reales a 1366x768 y 1920x1080, misma cámara, trío, cinco fases, dos minijefes y Rey en dos fases; clips en movimiento | Rúbrica en preproducción: identidad, profundidad, legibilidad, animación e impacto >=4/5 y mejora perceptible sobre los anteriores; no aceptar capturas conceptuales |
| Audio | Música y SFX decodificados, loop y mezcla en partida, escena de jefe, tres jugadores; créditos/licencia | Motivo reconocible, no clipping, avisos audibles, sin cortes ni repetición fatigante; escuchar antes de aprobar |
| Campaña | 5 fases, 20 rutas, 3 estrellas, acceso de todos los perfiles desde Desierto Aventurero | Recorrer campañas con 1,2,3 jugadores; probar dificultades, cofres, fauna, jefes inactivos y respuesta lejana; no cambiar requisitos aprobados |
| Progresión | Nivel 24 a 32 desde 0 XP, sin cofres ni repetición, presupuesto de referencia 64300 XP | Sin doble premio ni grind; cuatro legendarios y conjunto exclusivos; tres desafíos exigentes |
| Seguridad y guardado | CI, auditoría npm, migración de v13 si corresponde, exportación/restauración, revisiones concurrentes | No perder perfiles, progreso, equipo ni calibración; conservar protección de main y límites de importación |
| Rendimiento | Informe de arena común, benchmark de las cinco fases y jefes, tres repeticiones; misma carga y renderer | Revisar p95/p99, FPS, recursos residentes y audio; objetivo p95 cercano a 16,8 ms sin deterioro sostenido >10%; reportar carga real |
| Memoria | 20 ciclos con calentamiento, GC, mismas zonas y medición tras salir; registrar GPU y audio por separado cuando disponible | No tendencia persistente sin explicación; revisar timers, listeners, texturas, voces |
| Hardware | Equipo Windows familiar, 2 mandos físicos + teclado, WebGL/GPU, altavoces | Pendiente hasta prueba humana; no sustituir por simulación |

## Comprobaciones de cierre en desarrollo

- **Maestría del Rey**: en Chromium, un arquero normalizado (nivel 32 y sin equipo) completó las nueve patrullas y venció al Rey (14 720 PV) en Heroico: cero impactos del jefe, cero caídas y sus tres patrones normales. La estrella se acreditó y conservó al exportar/importar el guardado; con tres estrellas, la velocidad de referencia pasó de 230 a 241,5. El controlador de prueba solo genera movimiento y ataques y usa semilla fija; no cambia vida, enemigos ni reglas. Se reproduce con `node scripts/validate-candy-mastery.mjs` en la rama y se ejecuta en el control de calidad de desarrollo.
- [20 ciclos de memoria](DULCES_092_MEMORY.md) en la misma página. Sin texturas de terreno ni canvas retenidos al salir. Se verificó una retención pequeña en Phaser al crear y destruir partidas; su corrección experimental no forma parte de este lanzamiento.
- **Prueba física pendiente:** en Windows y con vuestra pantalla/altavoces habituales, usar una copia del guardado y empezar **Fortaleza de caramelo** con dos mandos USB en pantalla completa. Confirmar que cada mando mueve al héroe asignado, que al pausar y volver se conservan ambos, y que el aviso del gólem se distingue del suelo y se oye sobre la música y los golpes. No hace falta completar la campaña para esta prueba.
- Las pruebas de Chromium con mandos simulados, Canvas y WebGL por software no sustituyen ese pase físico ni prueban la GPU o los altavoces familiares.

Para la campaña, ampliar el arnés existente `scripts/audit-benchmark.mjs` y `tests/fixtures/dungeon-probe.mjs` cuando se registren los IDs nuevos. El arnés de mundo actual fija héroes nivel 8 y un caso inicial de mapa; antes de medir Dulces, permitir nivel/build adecuado y preparar puntos de control/jefes de modo reproducible. Comparar mapas equivalentes y anotar diferencias de densidad. No usar la carga genérica de arena como sustituto. Conservar las pruebas de las tres campañas anteriores.

No declarar v0.9.2 lista, no convertir el borrador en PR lista ni fusionar hasta tener contenido real, CI favorable, evidencia audiovisual y rendimiento revisado. Esta fase de preparación no ejecuta Codex, no altera main, no añade dependencias. 
