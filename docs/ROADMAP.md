# Roadmap de Wildverse

| Versión | Alcance | Criterio de salida |
|---|---|---|
| 0.1 | Prototipo tecnológico | Validado por el usuario: publicación, mandos, teclado, arena y combate básico |
| 0.2 | Núcleo | Perfiles, selección de dispositivos/personajes, 4 especies y 4 clases, persistencia versionada; conservar arena y controles |
| 0.3 | Combate | Clases diferenciadas, pasivas raciales, apuntado semiautomático, enemigos, resurrección y cooperación |
| 0.4 | Progresión | XP, niveles, atributos, desbloqueos en 1/5/20/40, asignación de puntos |
| 0.4.1 | Integración gráfica de personajes | Manifiesto, animaciones, capas, respaldo y laboratorio gráfico con las cuatro cargas de estrés |
| 0.4.2 Alpha | Primera aventura jugable | Bosque repetible para 1–3 jugadores, cinco encuentros y progresión funcional |
| 0.4.3 | Exploración y mazmorras | Bosque continuo con cámara compartida, rutas secundarias, secretos, minimapa y recuperación |
| 0.4.4 | Bestiario y cierre de la fase 0.4 | Seis diseños del Bosque con animaciones, cuatro roles de patrulla, minijefe y jefe final. Compatibilidad con guardados y verificación gráfica. |
| 0.5 | Equipamiento y botín | Revisión de escalabilidad de la persistencia completada antes de incorporar el inventario. 9 ranuras, inventario, rarezas, atributos, conjuntos, legendarios e intercambio. |
| 0.6 | Aldea y economía | Comerciantes, mejoras, encantamientos, materiales, almacén, portales |
| 0.7 | Bosque encantado | Primer mundo completo con 5 fases, minijefes/jefe y 3 desafíos; ARPG jugable a pequeña escala |
| 0.8 | Audiovisual | Sprites y equipo visible, efectos, animaciones, música, sonidos y optimización |
| 0.9 | Reino de las mareas | Segundo mundo con cinco fases, cuatro dificultades, dos minijefes, Kraken, botín y tres desafíos. Catálogo compartido con el Bosque. [Entrega](PLAYABLE_090.md) |
| 0.9.1 | Desierto perdido | Implementado y publicado; prueba familiar pendiente. Cinco fases, 20 rutas, fauna individual, pulido de combate/arte y guardado v13. [Entrega](DESERT_091.md) |
| 0.9.2 | Mundo de dulces | Niveles 25–32, cinco fases y contenido exclusivo; integrar desde último main estable. |
| 0.9.3 | Tierra prehistórica | Niveles 33–40; cinco fases, dinosaurios y volcanes. |
| 0.9.4 | Planeta desconocido | Niveles 41–50; cinco fases, robots y extraterrestres. |
| 1.0 | Campaña completa | 6 mundos, 30 fases, 18 estrellas, nivel 50, endgame y balance |

Cada versión puede dividirse en PRs pequeñas. Para las siguientes iteraciones priorizar una entrega integrada por mundo con recursos preparados de antemano y una rama independiente. Seguir el [procedimiento de integración](WORLD_RELEASE_CHECKLIST.md). Validar funcionalidad, regresiones, publicación y partidas antes de continuar. No es un calendario ni una estimación de esfuerzo. Las pruebas físicas las realiza la familia. Usar placeholders visuales hasta tener assets definitivos; introducir antes arte piloto si hace falta validar la dirección visual.

## Histórico: 0.2 (división propuesta)
- 0.2a: inspección del prototipo, catálogos tipados con 4 especies/clases, perfiles/personajes y persistencia versionada, migración de datos previos si existen.
- 0.2b: selección de personajes y asignación libre de dispositivos para 1–3 participantes; menú navegable con mando/teclado y entrada en arena.
- 0.2c: exportación/importación, recuperación, pruebas y validación de la versión integrada.

No implementar todavía efectos raciales, árbol de habilidades, inventario, XP ni mundos completos; pertenecen a versiones posteriores. La separación propuesta es operativa, no una nueva decisión de diseño.

## Requisito previo al inventario de v0.5

Completar la revisión de escalabilidad de IndexedDB antes de incorporar el inventario. Medir tamaño, cuota y latencia de lectura y escritura con partidas representativas y con inventarios sintéticos de 30 objetos por personaje. Documentar la decisión de almacenamiento y sus límites. Si se requiere migración, verificar que conserva partidas, equipos ordenados y la atomicidad de progreso y recompensas. Verificar exportación, restauración y recuperación con el volumen previsto. [DT-01](TECHNICAL_DEBT.md#deuda-técnica-de-wildverse)
