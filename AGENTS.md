# Wildverse — instrucciones para agentes de desarrollo

- Lee `docs/GDD.md`, `docs/ROADMAP.md`, `docs/ARCHITECTURE.md` y `docs/BALANCING.md` antes de modificar el proyecto. El GDD recoge los acuerdos del diseño; no los cambies sin autorización. Los valores provisionales son configurables y los detalles pendientes no son requisitos cerrados.
- Inspecciona la estructura real, dependencias, scripts, pruebas y workflow existentes antes de proponer cambios. Preserva las funciones ya validadas del prototipo v0.1 (especialmente dos mandos USB y teclado, calibración, combate y publicación).
- Mantén Phaser + TypeScript + Vite, navegador, multijugador local, sin backend. No añadir dependencias innecesarias ni claves o datos personales. No renombrar el repositorio `family-arpg` ni modificar rutas de GitHub Pages sin necesidad.
- Trabaja por tareas acotadas y solo en el alcance pedido. Separa lógica y datos de contenido. Evita reescrituras masivas, duplicación y funcionalidades de versiones posteriores.
- Interfaz en español y usable con mando/teclado. No depender del ratón para jugar o navegar.
- Conserva partidas y añade migraciones cuando cambie el esquema. No borrar datos para resolver errores.
- Usa recursos originales, provisionales propios o con licencia compatible; documenta autoría/licencia. No usar activos de videojuegos comerciales.
- Ejecuta comprobaciones disponibles (TypeScript, tests, build y pruebas en navegador si el entorno lo permite). Añade tests de regresión para cambios relevantes. No afirmar pruebas de mandos físicos si se han simulado.
- Actualiza documentación y changelog según alcance; no sobrescribas decisiones aprobadas con supuestos. Indica bloqueos y pruebas pendientes.
- Entrega cambios en rama independiente/PR revisable, con resumen, pruebas, limitaciones e instrucciones de validación. No integrar automáticamente en main ni publicar fuera del flujo autorizado.

## Controles permanentes de calidad

- Ejecuta `npm ci`, `npm run typecheck`, `npm run test:coverage`, `npm run build` y `npm run test:integration` antes de entregar código. Usa Node según `.nvmrc`. CI comprueba también `npm audit --audit-level=high` y `.github/workflows/` con `actionlint`. Registra en la PR el alcance de la cobertura y las comprobaciones pendientes.
- Añade una regresión para cada defecto corregido. Valida las reglas de dominio sin Phaser cuando sea posible. Para cambios de escenas, dispositivos, navegación o IndexedDB, incluye el recorrido afectado en Chromium bajo `/family-arpg/`.
- Si cambia guardado o recompensas, verifica que una exportación de la propia versión se pueda restaurar, conserva muestras de versiones anteriores y prueba la atomicidad entre progreso y encuentro. Cubre reintento, dos pestañas, errores de escritura y recuperación según el cambio. Mantén el laboratorio aislado.
- Si cambia el bucle de arena, los efectos o los recursos gráficos, mide primero la revisión base y repite el mismo escenario con tres jugadores. Usa `npm run benchmark:arena` y registra navegador, renderizador, carga, percentiles de fotograma y heap. Revisa la vida útil de escenas, temporizadores, escuchas y recursos al reiniciar o salir.
- Revisa teclado, foco visible, etiquetas y estados accesibles al cambiar la interfaz. Registra por separado navegador, mandos simulados y pruebas con hardware. Usa [TECHNICAL_DEBT.md](docs/TECHNICAL_DEBT.md) para mantener evidencias, prioridades y criterios de cierre.

## Calidad visual permanente

- Lee y aplica `docs/ART_DIRECTION.md` y `docs/GRAPHICS_ASSET_CONTRACT.md` a todo cambio de arte, interfaz o contenido visual. Mantén modelos canónicos y diferencia validación técnica de artística. Incluye evidencias comparables del juego real y declara recursos provisionales. No cierres incidencias visuales por el mero éxito de la CI.
