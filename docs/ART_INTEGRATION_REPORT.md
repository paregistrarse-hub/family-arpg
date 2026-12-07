# Informe de integración del paquete gráfico v0.4.1

Integración en la PR #5 a partir de la entrega `401c063`. Se conservaron `public/` y `art-reference/` y se verificó por SHA-256 que los 162 PNG y GIF coinciden byte a byte con el paquete. Las referencias originales, los créditos y las instrucciones quedan en el repositorio. [Documentación de la entrega](art-package-v041/LEEME.md)

## Lo que usa cada modo

| Recurso | Uso |
| --- | --- |
| Logotipo y cuatro retratos | Menú, perfiles y selección de equipo. Los retratos RGBA conservan su relación de aspecto. El logo suministrado es RGB y conserva su fondo original. |
| Cuerpos, poses comunes y armas independientes | Arena y laboratorio. Se respetan las cuatro orientaciones, los pivotes, el tamaño lógico y la retención del último fotograma de caída. |
| 64 clips compuestos laterales | Vista previa opcional de referencia, por especie, clase, acción y orientación. El motor omite las capas y efectos adicionales sobre la variante para evitar duplicados. |
| 23 efectos | Los 23 se pueden inspeccionar en el laboratorio con el diseño modular. Flecha rápida, Proyectil mágico y Conjuro espiritual emplean las imágenes aprobadas sobre su proyectil real. Daño, resurrección y celebración usan sus efectos comunes. Los demás efectos quedan disponibles como referencias. |
| GIF y láminas | Conservados en `art-reference/` para comparación artística, fuera de los recursos públicos de Phaser. |

El norte y sur de ataque conservan los respaldos modulares suministrados. El motor usa el gesto modular lateral para combate real también: las composiciones de referencia no aportan marcas de contacto fiables para todo el catálogo. Las áreas, invocaciones y habilidades avanzadas conservan el feedback funcional. La posición de impacto, las colisiones y la persistencia se mantienen en el motor v0.4.

## Incidencias resueltas

- El cargador anterior ignoraba `combatVariants` y encolaba todas las texturas. Ahora reconoce el catálogo opcional. En combate carga solo los recursos modulares del equipo y los efectos activos. El laboratorio carga por selección la variante de referencia y, si se solicita, un efecto independiente. Los recursos que salen del conjunto activo se liberan al reiniciar. El modo provisional no carga texturas PNG de personajes.
- Las variantes ya traen armas y en algunos especiales traen efectos a distancia fija. Se separó la selección de referencia de la ruta de combate y se suprime la segunda arma. Las alternativas verticales usan sus capas y anclajes originales. El laboratorio etiqueta el respaldo de ataque para distinguirlo de los clips compuestos.
- Un efecto de flecha dibujado en la posición del jugador podía quedar desalineado de la trayectoria. Las tres imágenes de proyectil seleccionadas actualizan su posición y orientación junto a la entidad real y se destruyen con ella. El resto del mapeo se revisó como catálogo, sin activación en bloque.
- El menú y la selección utilizaban el arte de desarrollo. Se conectaron las imágenes aprobadas y se mantuvo el respaldo de retrato ante un fallo de carga.

- La carga de los PNG añadió un intervalo entre la aparición del canvas y la creación de la escena. La arena ahora muestra su estado de carga hasta que puede aceptar entradas, también al cambiar de escenario.

## Evidencias automatizadas

`npm run test:visual` decodifica los 143 PNG del manifiesto y revisa sus 847 celdas, incluidos alfa, dimensiones e índices consumidos. Ejecuta 576 combinaciones de personaje, pose y dirección en Phaser Canvas, 64 secuencias compuestas y 23 efectos. Las planchas tienen tres muestras por secuencia y marcadores de hitbox, pivote y anclajes. Prueba que se sostenga la caída, que no se carguen variantes en combate y que la representación del proyectil se mueva, oriente y libere. El artefacto `wildverse-visual` de GitHub Actions contiene las capturas. Para generarlas localmente, indica un directorio con `WILDVERSE_VISUAL_OUT`.

## Pendientes de revisión manual

- Revisar a 1080p con GPU real, Windows y los mandos físicos, además de Firefox y Safari. Comparar latencia de entrada, memoria de GPU, nitidez y estabilidad en los cuatro escenarios del laboratorio.
- Revisar con dirección artística los agarres, especialmente los verticales, la continuidad caída/resurrección y los residuos presentes en las fuentes. En las capturas se observa material aislado a la derecha del panda en su caída. Se conservó el PNG original. Los ataques verticales definitivos y la separación real de brazos y armas requieren sus capas fuente. [Deuda técnica](TECHNICAL_DEBT.md)

## Rendimiento y memoria

La referencia previa a la integración, medida con Chromium 156 y ANGLE/SwiftShader, fue de 15,47 FPS con 12 enemigos y 12,81 FPS con 60. Los p95 de fotograma fueron 83,4 y 100,1 ms. Para comparar ambos modos tras integrar, ejecutar `WILDVERSE_BENCHMARK_ALL=1 npm run benchmark:arena`. Reproduce tres jugadores con 12, 30, 60 y 100 enemigos y obtiene cuantiles, latencia hasta crear la escena, texturas activas y heap de JavaScript antes y después de destruirla. El cálculo de MiB RGBA se basa en el tamaño de las imágenes residentes y excluye overhead y VRAM. Las mediciones comparativas de esta entrega quedan registradas en la [PR #5](https://github.com/paregistrarse-hub/family-arpg/pull/5).
