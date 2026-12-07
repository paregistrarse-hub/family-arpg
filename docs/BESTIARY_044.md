# Bestiario del Bosque encantado · v0.4.4

La integración parte de `0153277`, el `main` que incorpora la auditoría. El archivo de entrega se extrajo del commit `5dcbb3b`. Su SHA-256 es `3e8688fcfd1dae51725699e153d4c2663469b5d5139b8e732ac20725416b0399`. Los 15 archivos públicos del bestiario y las cinco referencias mantienen las sumas del archivo extraído. Las referencias, los créditos y el registro de QA se conservan en [art-reference/forest](../art-reference/forest/). El paquete de héroes conserva sus recursos.

## Combate y compatibilidad

| Diseño | Arquetipo del Bosque | Comportamiento |
| --- | --- | --- |
| Lobo salvaje | Soldado | Ataque cercano, velocidad y vida medias. |
| Planta venenosa | Tirador rápido | Proyectil real hacia la marca anticipada. Choca con la geometría y se detiene en el primer objetivo alcanzado. |
| Hongo chamán | Chamán | Prioriza la curación de un aliado herido a su alcance. Puede invocar hasta dos soldados simultáneos propios. Los refuerzos son temporales y quedan fuera de las recompensas de expedición. |
| Ent acorazado | Tanque | Marcha lenta y golpe de corto alcance. Alterna con una embestida periódica con recorrido anticipado y recortado por paredes. |
| Araña gigante | Minijefe | Conserva la embestida del combate previo. El impacto se muestra al infligir daño. El recurso de telaraña se puede reproducir en el laboratorio para evaluar el segundo patrón propuesto. |
| Guardián del bosque | Jefe final | Conserva pulso, rayo y raíces y el cambio a fase 2 a media vida. El pulso se centra en el jefe, el rayo usa la trayectoria de ataque y cada raíz aparece en su marca al resolverse. |

El mapa elige sus cuatro roles desde `src/content/forest-enemies.ts`. Los perfiles parametrizan la IA común. En la arena clásica y Bosque Alpha siguen disponibles los ocho arquetipos previos. Una patrulla activa guardada en v0.4.3 se valida contra su composición anterior exacta y conserva sus arquetipos, coordenadas y vida proporcional. Las nuevas apariciones usan el catálogo actual. El formato exportable v6, la transacción de IndexedDB, los IDs de zonas y las recompensas se mantienen.

## Recursos y diagnóstico

- Las seis hojas de enemigos y ocho de efectos suman 240 fotogramas. El manifiesto de enemigos describe dimensiones, pivotes, escalas y tiempos. Phaser usa interpolación de vecino más próximo. Los cuerpos de colisión mantienen su tamaño y viven separados de los sprites.
- Reposo y movimiento se reproducen en bucle. El golpe del lobo y del ent sitúa la resolución del combate en la mitad de la animación anticipada. Los ataques con efectos incrustados usan una pose de reposo o movimiento durante el aviso. El motor conserva el proyectil, los avisos y el área real del daño. La derrota conserva su fotograma final brevemente y retira el cuerpo del combate.
- La orientación oeste invierte el sprite. Norte y sur muestran una vista lateral. El efecto de rayo gira sobre el punto de origen y se escala al tramo del ataque. El laboratorio permite inspeccionar las seis criaturas, sus cuatro poses, la orientación, el radio del cuerpo y los efectos del paquete, incluso los de referencia.
- La expedición carga de entrada los cuatro diseños normales y sus tres efectos. Prepara la Araña y el Guardián al acercarse a sus zonas. Recuperar un punto de control carga los jefes pendientes pertinentes. El laboratorio carga únicamente la criatura elegida y sus efectos. Las texturas se comparten entre actores y se liberan al cerrar el juego. La escena reutiliza hasta 12 imágenes de efectos inactivos. Un archivo ausente activa el respaldo procedural.
- Se mantiene la carga de terreno por cámara, la navegación bajo demanda, la colisión auditada y la lectura diferida de IndexedDB. La integración usa el manifiesto de enemigos aparte del de los héroes.

### Comprobación

La comprobación visual produce `bestiario-bosque.png` con las 24 combinaciones de criatura y pose y superpone el radio real de colisión. Las integraciones verifican la carga bajo `/family-arpg/`, el giro, el último fotograma de derrota, el respaldo, los fotogramas registrados, la sincronización de efectos y la liberación al salir. Los ensayos de combate comprueban proyectil bloqueado, curación en el punto correcto, límite de refuerzos por chamán, golpe y carga del tanque, impacto de Araña y los patrones del Guardián.

Una pasada automatizada con vida y daño normales llegó a la victoria en las cinco zonas con Guerrero solo (5 min 38 s), Guerrero y Mago (4 min 47 s) y Guerrero, Mago y Arquero (4 min 39 s con avance coordinado). Cada equipo abrió tres cofres y sus guardados pasaron la validación. En el primer intento automático del trío, perseguir el objetivo por separado dejó al grupo a ambos lados de un obstáculo bajo el límite de separación. La pasada coordinada hizo que los aliados siguieran al guía entre encuentros. Estos tiempos describen decisiones automatizadas y el ajuste con jugadores sigue pendiente.

## Comparación de rendimiento

Los bancos de `npm run benchmark:arena` y `npm run benchmark:audit` usan un trío en Chromium con la revisión de origen y la revisión integrada. El primero mide la arena clásica y mantiene fuera el bestiario del Bosque. El segundo mide la entrada al Bosque, luego simula diez minutos en diez reinicios distribuidos por sus cinco puntos de control. El heap se mide tras GC explícito y el tamaño de texturas se calcula a partir de sus dimensiones RGBA. No incluye memoria nativa o VRAM reales.

Las mediciones se realizaron con Chromium 156.0.8078.79 en Linux con Intel Xeon Platinum 8370C y cuota equivalente a dos vCPU. Las mediciones de Canvas 2D y WebGL ANGLE/SwiftShader Vulkan corresponden a software. El Bosque usa canvas lógico de 960 × 480 y viewport de 1920 × 1080. La arena usa el mismo canvas lógico y viewport de 1366 × 768. Los dos bancos usan semilla reproducible. La simulación y los renderizadores pueden producir cantidades distintas de impactos y efectos entre corridas.

El Bosque mantiene 9–16 texturas de terreno tras los reinicios medidos. Las nuevas texturas del bestiario pasan de 7 hojas y 11,91 MiB RGBA estimados al entrar a un máximo observado de 13 hojas y 24,38 MiB durante el recorrido por puntos de control. Al volver al primero, el banco registró 7 hojas. En Canvas, el heap máximo observado después de reiniciar pasó de 22,93 a 23,33 MiB. En SwiftShader pasó de 23,26 a 23,71 MiB. La GPU física y los mandos reales quedan pendientes. [Deuda técnica](TECHNICAL_DEBT.md)

### Bosque encantado

| Revisión y renderizador | FPS (muestras) | Fotograma p50 / p95 / p99 | CPU p95 actualización / renderizado | Carga de la escena | Heap activo / tras destruir |
| --- | ---: | --- | --- | ---: | --- |
| Canvas · base | 59,14 (414) | 16,7 / 16,8 / 16,8 ms | 1,6 / 1,9 ms | 491 ms | 20,94 / 21,36 MiB |
| Canvas · v0.4.4 | 58,14 (407) | 16,7 / 16,8 / 33,3 ms | 3,9 / 4,4 ms | 700 ms | 21,22 / 21,61 MiB |
| SwiftShader · base | 10,31 (73) | 100,0 / 166,6 / 166,7 ms | 5,6 / 27,8 ms | 1605 ms | 21,05 / 21,73 MiB |
| SwiftShader · v0.4.4 | 9,75 (70) | 100,0 / 166,7 / 183,4 ms | 8,7 / 10,5 ms | 1479 ms | 21,29 / 21,91 MiB |

### Arena clásica de estrés

| Revisión y enemigos | FPS | Fotograma p50 / p95 / p99 | CPU p95 actualización / renderizado | Heap activo / tras destruir |
| --- | ---: | --- | --- | --- |
| 12 · base | 4,84 | 183,3 / 433,3 / 516,7 ms | 5,4 / 35,8 ms | 21,81 / 20,37 MiB |
| 12 · v0.4.4 | 5,08 | 183,4 / 316,7 / 433,3 ms | 4,6 / 36,1 ms | 22,27 / 20,48 MiB |
| 60 · base | 3,93 | 216,8 / 366,7 / 649,9 ms | 14,5 / 35,3 ms | 22,96 / 20,70 MiB |
| 60 · v0.4.4 | 3,39 | 233,4 / 616,6 / 816,6 ms | 13,1 / 40,5 ms | 23,66 / 20,79 MiB |

En la muestra del Bosque, el p95 de fotograma se mantuvo en 16,8 ms en Canvas y cerca de 166,7 ms en SwiftShader. El p99 subió con ambos renderizadores. En la arena clásica las dos revisiones cargaron 48 PNG de héroes (17,63 MiB RGBA estimados). El p95 de actualización mejoró en la muestra con 60 enemigos, donde el p95 de fotograma completo subió en SwiftShader. La comparación de software no aísla el tiempo de GPU.

Para repetir el banco, instala el lockfile en la rama auditada y un árbol aparte en `0153277`. Usa un Chromium instalado y ejecuta los casos World uno por uno, sin otras pruebas de navegador en paralelo.

```sh
export PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium
WILDVERSE_AUDIT_SUITES=world WILDVERSE_AUDIT_ROOT=/ruta/al/main npm run benchmark:audit
WILDVERSE_AUDIT_SUITES=world npm run benchmark:audit
WILDVERSE_AUDIT_SUITES=world WILDVERSE_AUDIT_RENDERER=webgl WILDVERSE_AUDIT_ROOT=/ruta/al/main npm run benchmark:audit
WILDVERSE_AUDIT_SUITES=world WILDVERSE_AUDIT_RENDERER=webgl npm run benchmark:audit
npm run benchmark:arena
```

Ejecuta `npm run benchmark:arena` también desde el árbol base. Para medir con GPU física, comprueba el nombre del renderizador que devuelve el banco.

## Controles de calidad

Pasaron instalación limpia con Node 24, TypeScript, 45 unitarias, compilación, `actionlint`, auditoría de npm sin avisos, 21 integraciones Chromium y la validación visual. La cobertura de los módulos ejercitados por Node fue de 97,85 % de líneas, 91,65 % de ramas y 97,43 % de funciones. La validación gráfica comprobó las 14 hojas nuevas y el paquete previo de héroes. El build mantiene el aviso de Vite sobre el tamaño del bloque principal.
