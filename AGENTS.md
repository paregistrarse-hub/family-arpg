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
