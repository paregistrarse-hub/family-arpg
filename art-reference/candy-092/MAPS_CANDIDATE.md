# Dulces 0.9.2 · Mapas candidatos, no registrados

Cinco mapas de diseño lógico en [maps-candidate.json](maps-candidate.json). 15 zonas, 45 encuentros de objetivo, diez cofres, quince anclas de peligro, tres encuentros de jefe. Propuesta de 38×20 celdas, 180 px/celda; tres recintos por fase con desplazamientos verticales y corredores de dos celdas de largo y tres de ancho; obstáculos y anclas con espacio para el cooperativo. Los dos encuentros del gólem son variantes del mismo minijefe. La gominola, mago de regaliz, bruja de chocolate, unicornio malvado y Rey de las pesadillas dulces conservan sus roles. No sustituir el arte canónico.

| Fase | XP obligatoria propuesta |
| --- | ---: |
| Praderas de azúcar | 8 800 |
| Bosque de regaliz | 10 600 |
| Río de chocolate | 12 400 |
| Fortaleza de caramelo | 14 800 |
| Palacio de las pesadillas dulces | 17 700 |
| Total | 64 300 |

Las pruebas usan funciones reales de mapa y colisiones, generación de spawns, XP de mazmorra y progresión. Verifican conectividad de centros de celda, puertas, posiciones, spawns no solapados para tres participantes, cofres, caminos y anclas de peligros. No simulan el recorrido completo ni combate. Los mapas no están registrados; no se cambian tipos, guardado, assets ni portales de producción. Los multiplicadores 1 de vida/daño son marcadores, no balance; las hitboxes de jefe, fauna, patrones, tiempos de fase y peligros requieren implementación y validación. Los recintos son geometría candidata y deben enriquecerse al componer arte; no usar como referencia visual ni como mapa final. Los recursos de producción y la evaluación audiovisual siguen siendo el bloqueo principal.

Ejecutar `node --test tests/candy-candidate.test.ts` (también lo recoge test:coverage). El documento de validación y el check de disponibilidad deben seguir indicando contenido bloqueado hasta la integración efectiva. 
