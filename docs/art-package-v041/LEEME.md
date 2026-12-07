# Wildverse v0.4.1 — entrega de arte para integración en PR #5

Paquete de integración, no versión publicada. Se ha trabajado sobre los recursos aprobados en el chat, sin generar diseños ni animaciones nuevos. Copiar las carpetas `public/` y `art-reference/` a la raíz del repositorio en la rama `codex/wildverse-v0.4.1` (PR #5); conservar este documento, `INTEGRACION_CODEX.md`, `MAPEO_EFECTOS.json` y `QA.json` como documentación del trabajo. No integrar en main hasta las pruebas.

## Contenido

- Logotipo y cuatro retratos aprobados en `public/assets/wildverse/`.
- Manifiesto v1 en `public/art/characters/manifest.json`, con cuerpos de las cuatro especies, cuatro armas independientes, 23 secuencias/iconos de efectos y estados comunes, y variante opcional `combatVariants`.
- 64 clips compuestos de combate: 4 especies × 4 armas × 2 acciones × 2 orientaciones laterales. 448 fotogramas de referencia adaptados a celdas RGBA de 192×192, con pivote estable y espejo occidental. Los especiales proceden de la previsualización aprobada provisionalmente.
- Celdas de 128×128 para cuerpos comunes y capas de armas. Las cuatro direcciones disponen de reposo y movimiento; los ataques verticales tienen respaldo de pose y arma aproximada. No equivalen a animaciones verticales nuevas aprobadas. Los anclajes en movimiento son aproximados y requieren inspección en el laboratorio.
- GIF originales y láminas aprobadas conservados en `art-reference/`. No se deben cargar esos GIF directamente en Phaser.

## Comprobaciones fuera de Phaser

143 texturas PNG RGBA; 231 clips (incluye la extensión); 64 variantes compuestas de combate; 448 fotogramas de variantes; 32 IDs de habilidades catalogados. Todos los índices de fotogramas válidos; todos los archivos referenciados presentes; ninguna celda vacía ni con alfa en su borde. Esta última comprobación no descarta defectos de recorte en las fuentes. Inspección visual de las láminas de ataques: se reconocen las 16 combinaciones. Los especiales contienen efectos y posibles residuos gráficos de sus previsualizaciones originales. No se ha ejecutado Phaser ni se han medido FPS. Tamaño RGBA teórico de texturas sin mipmaps: 87,94 MiB, antes de overhead. Evitar cargar duplicados innecesarios y medir memoria real.

## Decisión técnica y limitaciones

Los ataques aprobados son imágenes compuestas: no existen los píxeles de las manos/ropa ocultos por las armas. No se han inventado ni reconstruido esas zonas. Las variantes compuestas conservan los gestos específicos de clase y sirven como recurso transitorio o referencia para el laboratorio; NO son cuerpos desnudos de armas. Las armas independientes existentes se usan en reposo/movimiento y como respaldo de combate. No dibujar una segunda arma sobre una variante compuesta. La arquitectura actual ignora `combatVariants`; Codex debe implementar la selección por especie y clase. El mapeo de familias visuales es orientativo: no se activa automáticamente para evitar efectos duplicados o zonas que aparezcan en la posición equivocada. Los efectos de proyectil, área e invocación se sincronizarán con las entidades del juego.

Autoría: arte generado con ChatGPT/OpenAI por encargo del usuario para Wildverse; adaptación técnica de los archivos generados en el chat. No se ha efectuado auditoría de derechos de terceros. Conservar créditos y fuentes originales.
