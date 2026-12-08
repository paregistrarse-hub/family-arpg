# Auditoría técnica de Wildverse v0.8

Base `7d90945`, posterior a la integración gráfica y sonora de v0.7.2. La revisión combina inspección del código, trazas de Chromium, pruebas de componentes y recorrido de campaña. Alta indica un requisito de salida o un fallo de integridad observado. Media indica un efecto sobre carga, presentación o escalado. El coste estima el trabajo de cierre pendiente.

| Hallazgo | Gravedad | Evidencia e impacto | Estado y coste |
| --- | --- | --- | --- |
| Dos siluetas para un mismo héroe | Alta | El manifiesto cargaba `lateral.png` para marcha y ataques verticales. Perfiles, equipo, inventario y aldea leían la misma hoja estilizada. | Corregido. Catálogo, retrato compartido y prueba visual de 4 especies × 4 clases × 4 direcciones. |
| Fallo de imagen persistía al reiniciar | Media | `CharacterResources` marcaba como solicitadas las texturas antes de conocer el resultado. Una carga perdida quedaba fuera de los siguientes lotes. La caché se asociaba al clip, incluso si se sustituía la textura. | Corregido. Reintento al volver a precargar, validación por textura concreta, regresión con una petición abortada y respaldo chibi. |
| Un efecto podía sonar al reactivar volumen | Media | `WildverseAudio.play` esperaba una descarga/decodificación. Bajar y restaurar el bus conservaba el evento en vuelo. | Corregido. La transición a volumen cero invalida la generación del efecto y corta voces. Regresión con solicitud retenida. |
| Colisiones de patrullas en espera | Media | `Dungeon.addPack` registraba un colisionador por residente aunque la patrulla no se movía. `populate` también creaba copias de candidatos fuera del alcance. | Corregido. Los residentes conservan su posición, imagen y capacidad de recibir impactos. Se activa la física al despertar. Prueba de patrullas dormidas y activas en las rutas. |
| Ordenación de objetivos cercanos bajo carga | Baja | `nearest` calculaba una raíz para cada candidato antes de descartar por alcance/visibilidad. | Corregido. Se comparan distancias al cuadrado y se preservan el primer objetivo en empate, la línea de visión y el límite de alcance. |
| Banco de auditoría obsoleto | Media | La prueba de mundo carecía de la interfaz de recogida automática y podía quedarse esperando tras una excepción de Phaser. Los objetos artificiales de almacenamiento usaban el campo de una versión anterior. | Corregido. El banco indica errores de escena, acota la espera y confirma que se abren los puntos de control y los objetos de inventario actuales. |
| Recursos de terreno al cruzar el encuadre | Media | La cámara mantiene bloques visibles y un anillo de precarga. Un desplazamiento grande puede preparar varios bloques visibles en el mismo fotograma. El coste de la subida y la memoria nativa dependen del controlador. | El terreno sigue horneado y se libera al salir; los caminos se construyen una vez por bloque. Abierto medir GPU real y cruzar límites de bloques. Coste medio. |
| Límites del catálogo y del bestiario | Media | `DungeonMap` separa geometría, regiones, caminos, encuentros y objetivos; `Dungeon`, el portal y la música aún conocen la campaña del Bosque. Los jefes reutilizan arquetipos y la estrategia del Guardián tiene implementación propia. | Abierto al incorporar el segundo mundo. Parametrizar selección de campaña, arte y banda sonora sobre IDs estables; testear dos catálogos y puntos de control simultáneos. Coste medio. |
| Tamaño de mapa, población y minimapa | Media | Las paredes fusionadas se instancian para toda la sesión. La navegación indexa bloqueos, se activa por distancia y línea de visión, y el minimapa repinta al cambiar la exploración. El guardado reúne las casillas exploradas en el punto de control. | Abierto. Medir un mapa mayor antes de añadir indexación adicional, presupuestar física y texturas por escena. Coste medio. |
| Importación, concurrencia y recuperación | Media | IndexedDB rota actual/anterior con una revisión optimista. Conserva la copia previa a importar y permite exportar una sesión obsoleta. La lectura de archivos, validación y exportación JSON completas ocupan memoria proporcional al tamaño. | Se conserva el formato v10. Quedan pendientes la retención de archivos dañados y el estrés de cuota con docenas de equipos. Coste medio. |
| Navegación cooperativa y accesibilidad | Media | Teclado, dos mandos simulados, controles mantenidos al terminar, reanudación, comercio, inventario y configuración de audio se cubren en navegador. La selección de diálogos y los avisos necesitan revisión con lector de pantalla. | Quedan pendientes los mandos físicos, Firefox/WebKit y la accesibilidad asistida en la plataforma familiar. Coste medio. |
| JavaScript inicial, duplicación y legado | Baja | Phaser es la única dependencia de ejecución declarada. Vite señala el bloque mayor de 500 kB. Arena y Bosque Alpha siguen siendo rutas de diagnóstico y compatibilidad con partidas previas. | Se archivaron los cuerpos rechazados fuera de `public`. Medir arranque frío de menú antes de separar Phaser en otro bloque. Coste medio. |
| Límites del lector de copias | Baja | La UI trata los datos importados como texto y el esquema comprueba referencias, límites y versiones antes de escribir. Una copia muy grande puede bloquear el hilo durante el análisis JSON. | Pendiente medir en la plataforma objetivo antes de elegir streaming, un trabajador o un límite de producto. Coste medio. |

## Rutas revisadas

- `src/content/maps`, `domain/map-geometry`, `game/dungeon`, `game/navigation` y `game/dungeon-art` comparten la geometría declarativa. Obstáculos, puertas, objetivos y checkpoints retienen sus IDs y coordenadas.
- `Player`, `EnemyAI`, `Guardian` y `Skills` conservan escalado cooperativo, daño, resurrección, ataques y botín. El arte consume señales de esos sistemas. Se revisó activación y liberación de residentes, retirada de proyectiles y transiciones.
- `SaveSession`, `partition`, `schema` y los flujos de importación preservan revisión y transacciones de progreso. Inventario y economía usan confirmaciones atómicas para recogida, intercambio, compras y herrero. Los tests conservan juegos migrados y rechazan revisiones de escritura obsoletas.
- El audio conserva la reproducción bajo gesto, las tres pistas, los 40 efectos, la caché acotada y el presupuesto de 14 voces. La prueba cubre silencio, volumen, foco y cancelación de voz pendiente.
- Se revisaron las dependencias del lockfile y los workflows, la cobertura de dominio y las pruebas de navegador del flujo cooperativo, HUD, resultados e importación.
- Axe Core 4.14.1 no detectó infracciones en las comprobaciones automatizables WCAG 2 A/AA y 2.1 A/AA de inicio, audio, perfiles, equipo, inventario y aldea a 1366 × 768. Queda la revisión con lector de pantalla y mandos físicos.
- La prueba de rollback abrió el build v0.7.2, sembró un punto de control y 89 de oro, creó un personaje en v0.8 y volvió a v0.7.2 en el mismo origen. El build anterior leyó la nueva revisión de IndexedDB y reanudó el punto de control.

## Validación reproducible

```sh
npm ci
npm audit --audit-level=high
npm run typecheck
npm run test:coverage
npm run build
npm run test:integration
npm run test:visual
```

[Deuda técnica priorizada](TECHNICAL_DEBT.md) · [Entrega visual y rollback](PLAYABLE_080.md)
