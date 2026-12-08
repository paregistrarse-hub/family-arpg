# Procedimiento de integración de mundos (0.9.2–0.9.4)

Aplicar junto con AGENTS.md, GDD.md, BALANCING.md, ART_DIRECTION.md y GRAPHICS_ASSET_CONTRACT.md; no reemplaza los controles permanentes de calidad. La intención es eliminar trabajo redundante y dedicar la ejecución principal de Codex al mundo nuevo. No cambiar decisiones de diseño aprobadas.

## Antes de la ejecución principal (preproducción y revisión independiente)

- Partir del último main estable y de la lista de incidencias reales de la prueba familiar. No repetir auditorías generales sin un hallazgo concreto.
- Entregar un paquete por mundo: atlas RGBA con recortes/pivotes, ciclos de animación, texturas enlazables, efectos, audio Ogg, cinco mapas y referencias estables, peligros, botín, tres maestrías, documentación e integridad SHA-256. Validar fuera del motor dimensiones, transparencias, proporciones, continuidad de poses (incluida caída), límites de atlas, audio decodificable y conectividad. Las láminas conceptuales no son recursos de producción.
- No sustituir activos canónicos que funcionen por candidatos de menor calidad. Contrastar la resolución original con su tamaño visible en juego, no confundir un archivo ampliado con detalle nuevo.
- Entregar recursos en art, sin ZIP ni fuentes de producción en dist. Verificar los bytes, registrar commit y hash. Preparar una única instrucción de integración cuando el paquete esté completo. No iniciar Codex para producir arte o audio ni para abrir vistas previas innecesarias.

## Referencia actual

La entrega 0.9.1 está fusionada en main, commit 32d47069f0cb0c0eb6fe9fddc2caeea096afc31d. CI de publicación 48159786337 exitosa. 91 pruebas de dominio y 41 de navegador en la PR #21. La prueba familiar de esta revisión sigue pendiente.

- Tres mundos, 15 fases, 60 rutas de campaña (cuatro dificultades), nueve desafíos de maestría y seis portales visibles. Registro ejecutable en src/content/worlds.ts; acceso y desafíos en src/domain/campaign.ts.
- Guardado v13. El próximo cambio de esquema requiere migración y regresión de partidas de las tres campañas, incluyendo bajas de fauna, recompensas y equipamiento. Exportar una copia compatible antes de actualizar la publicación.
- Mantener patrullas obligatorias e individuos opcionales persistentes. Jefes solo tras dependencias; colisiones sólidas y barra de vida real.
- El terreno de 120 px/celda usa 16,48 MiB RGBA estimados con 12 bloques residentes. Los resultados de software (~58–59 FPS) no son mediciones de GPU física. Evitar cargar atlas de mundos no activos.
- La marcha sur y el libro vertical siguen siendo derivados del arte canónico. Los candidatos descartados no deben reintroducirse sin corregir siluetas y poses de caída. Referencia: DESERT_091.md y PLAYABLE_091.md.

## Integración principal

Una rama por mundo (codex/wildverse-v0.9.2, etc.) desde main validado, una PR principal. Usar Medium como opción inicial; aumentar razonamiento solo cuando un problema real lo justifique. La duración o el número de tareas no permite predecir la cuota consumida.

- Reutilizar contrato de DungeonMap, registro de mundos, cuatro dificultades, fauna, mezclador, compositor, inventario, guardado y portal. Añadir lógica específica solo para mecánicas nuevas. Mantener todos los IDs existentes.
- Comparar dificultad al mismo tier, nivel y equipamiento apropiados. Preservar el progreso sin grind obligatorio. Medir carga de combate por enemigo, daño relativo, caídas, XP y mecánicas; no imponer subidas uniformes de todas las métricas.
- Referencia de XP obligatoria desde nivel inicial con 0 XP, calculada con xpToNext de src/domain/progression.ts y la curva de src/content/progression.ts (sin contabilizar XP opcional de fauna ni cofres):

| Mundo | Nivel inicial → objetivo | XP mínima para llegar al objetivo |
| --- | --- | ---: |
| Dulces | 24 → 32 | 64 300 |
| Prehistoria | 32 → 40 | 112 200 |
| Planeta | 40 → 50 | 237 000 |

Son referencias matemáticas, no recompensas aprobadas. Distribuir el presupuesto entre recompensas obligatorias de zona y victoria, evitando contabilizarlas dos veces. Comprobar los niveles de entrada/salida de las cinco fases y no depender del botín aleatorio para terminar el recorrido. Mantener el cap 50; no implementar endgame por anticipado.

## Validación y cierre

- Ejecutar controles completos de CI exigidos por AGENTS.md. Añadir regresiones enfocadas en las mecánicas nuevas, desbloqueo por perfiles, recorrido, guardado y recompensas. Reutilizar el arnés existente en lugar de duplicarlo.
- Medir con escenario comparable cuando cambie rendimiento, recursos o combate. Capturas representativas a 1366 y 1920, incluyendo jefe final, peligro y fase representativa. Ampliar evidencia solo ante un defecto que necesite diagnóstico; no reproducir galerías completas de mundos intactos.
- Registrar resultados, candidatos descartados y pendientes de hardware real. No declarar aprobación artística por CI verde.
- No fusionar automáticamente. Revisar la PR y CI, merge manual autorizado, comprobar workflow de publicación. La prueba familiar es independiente de las pruebas automatizadas.
