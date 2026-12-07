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

Las mediciones de Canvas 2D y WebGL ANGLE/SwiftShader corresponden a software. La GPU física y los mandos reales quedan pendientes. [Deuda técnica](TECHNICAL_DEBT.md)
