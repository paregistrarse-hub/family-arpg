# Arquitectura — objetivos técnicos

Esta es una arquitectura objetivo; el código actual no ha sido inspeccionado al redactarla. Adaptar los nombres y estructuras a la implementación existente en vez de imponer una reescritura.

## Capas y responsabilidades
- Plataforma: Phaser, TypeScript, Vite, npm. Sitio estático GitHub Pages, sin backend.
- Entrada: asignación de dispositivos por jugador, normalización, calibración, hotplug y teclado. Acción abstracta (movimiento, básico, especial, interacción, menú), no índices de botón repartidos por escenas.
- Sesión local: 1–3 participantes, selección de perfil/personaje/dispositivo, cámara compartida y transición de escenas; evitar referencias cruzadas innecesarias.
- Dominio: combate, estadísticas, progresión, inventario, economía, misiones y estrellas; reglas testeables fuera de Phaser cuando sea razonable.
- Contenido: catálogos tipados e IDs estables para especies, clases, habilidades, enemigos, objetos, mundos y desafíos. JSON o TypeScript según convenga; validación de referencias y rangos. Comportamientos especiales mediante estrategias explícitas; no intentar representar toda la lógica en JSON.
- Presentación: escenas, HUD, menús, sprites, audio, feedback. Recursos con fallback; separar visuales de hitboxes/reglas.
- Persistencia: repositorio de datos IndexedDB con esquema versionado, migraciones, export/import validado y copia anterior válida. No ejecutar código de partidas importadas. Materiales compartidos registrados una sola vez. Mantener compatibilidad con datos v0.1 en lo posible; inspeccionar formato real y documentar migración.
- Pruebas: unidades para reglas y catálogos; integración de persistencia e input simulado; smoke test navegador y prueba física manual de mandos. Proteger flujos existentes.

## Publicación
Conservar pipeline existente, instalación reproducible vía lockfile, compilación y publicación estática en `family-arpg` mediante Actions. Verificar base de Vite/rutas relativas y carga de assets en GitHub Pages. Integración en main solo después de revisión y comprobaciones. Sin datos personales en repositorio o fixtures.

## Decisiones pendientes
Detalles de algoritmos de selección de objetivo, sincronización de nivel, generación de mapas, fórmulas de balance y estructura concreta del código se documentarán al implementarlos. No introducir frameworks o infraestructura sin beneficio demostrado.
