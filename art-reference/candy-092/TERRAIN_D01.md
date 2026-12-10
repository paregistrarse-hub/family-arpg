# Dulces 0.9.2 · Suelos y paquete consolidado D01

Se han obtenido cinco texturas cenitales originales de suelo en una misma hoja de generación, aisladas y separadas. Reducción nearest-neighbor a 128×128 RGBA opaco y ajuste de periodicidad mediante mezcla de 12 píxeles de solapamiento. Las cinco texturas mejoran la diferencia media absoluta RGB entre bordes en ambos ejes respecto a recorte previo. No equivale a continuidad perfecta: Praderas y Palacio todavía presentan uniones/repetición perceptibles; corregir al enriquecer materiales y decoración. No son cinco escenarios completos. No usar las otras láminas generadas (catálogos con indicadores falsos de finalización y/o animaciones de otro personaje).

[Índice D01](terrain-d01-index.json). Cinco PNG de suelo: 195 695 bytes comprimidos y 320 KiB RGBA teórico sumados. Este dato no mide las texturas residentes de un escenario real.

Entrega externa consolidada Wildverse-v0.9.2-candidatos-D01.zip (5 784 036 bytes), SHA-256 0128c10109f94bb7cb43ac1c62dd65be66838b2e55dd1bb7844b9b43c86574e1. Contiene 45 archivos en assets (atlas B02, atlas de equipo en dos tamaños, ciclo de reposo frontal del rey C01, cinco suelos D01 y 32 Ogg A02, más JSON de atlas). Índice SHA-256 por archivo; referencias y metadatos separados. Se verificaron CRC de los ZIP, hashes, PNG decodificables, RGBA y FFprobe de los Ogg. Los atlas aprobados B02/C01 y el ciclo C01 se conservan sin modificación. El audio incluye los mismos nombres A02. No hay archivos binarios del paquete en GitHub aún. Los originales completos permanecen en sus respectivos paquetes fuente.

**Siguiente integración:** subir una única vez los assets y el índice a un directorio aislado de arte, sin ZIP ni fuentes en dist. No confundir este índice con el handoff completo de calidad; la comprobación de disponibilidad seguirá bloqueada. El paquete no contiene todos los clips, transiciones, hitos, objetos, efectos ni variantes; tampoco registra el mundo en Phaser. No publicar como entrega terminada.

CI del commit 26a392e: build y calidad en verde (48359307325, 48359307274). Esta revisión registra candidatos, sin cambiar main, guardado ni mecánicas. No Codex.
