# Prehistoria v0.9.3 · Tarea 11 · Rendimiento y regresiones

Pruebas reproducibles en Chromium 158, 1366×768, Node 24. La selección automática de Phaser usó Canvas 2D en este entorno. No son resultados de GPU, mandos físicos ni hardware familiar.

## Cambios de producto

- **Memoria al regresar a la aldea.** En Phaser 3.90, cada juego nuevo añadía un callback de visibilidad que no se retiraba al destruirlo. En cien entradas y salidas se acumulaban aproximadamente cien listeners, con crecimiento sostenido de memoria nativa del renderizador. Ahora el ciclo de vida de la arena retira los callbacks que instaló esa instancia y restaura el foco/blur que había antes, salvo si el handler ya fue sustituido. El código mantiene la lógica original de visibilidad durante la partida. No actualiza Phaser ni cambia las reglas del juego.
- **Precarga más selectiva.** La arena no solicita Gallimimus cuando no hay manada, el atlas de lava donde no hay río ni el atlas de ataques de jefe en mapas que no tienen un jefe mayor. También evita cargar dos atlas que la arena no usa: iconos de inventario grandes y los indicadores de nido que ya carga el desafío por su ruta propia. No se suprimieron los originales. Se prueba la presencia y ausencia de texturas en los cinco portales reales y que la vuelta a la aldea libera el canvas y el listener de visibilidad.

## Cómo repetir

Desde dos checkouts con sus recursos propios preparados mediante `npm ci --ignore-scripts` y `npm run prepare:prehistoria`. Con Chromium instalado por Playwright, se puede omitir la variable `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.

```sh
npm run build
node scripts/prehistoric-loading-audit.mjs > carga.json
WV_ASSERT_CLEAN=1 node scripts/prehistoric-memory.mjs > memoria.jsonl
node scripts/prehistory-frame-benchmark.mjs /ruta/base /ruta/candidata frames.json
```

La memoria se mide en la misma pestaña, entrando y saliendo por el menú real de cada fase, 20 veces por fase. Se toma una muestra tras dos recolecciones de basura en los ciclos 1, 5, 10, 15 y 20. El conteo de canvas/visibilidad corresponde al desmontaje real. Los contadores V8 y del renderizador no incluyen todo el proceso, VRAM ni la caché del navegador. La prueba de fotogramas toma muestras en combate con tres héroes y atlas reales; estabiliza vida y maná para evitar medir la pantalla de derrota, con audio desactivado; no es una prueba de equilibrio.

## Fotogramas: contraste aislado de los avisos nuevos

30 muestras, tres pares por mapa. Calentamiento 1,8 s y captura de 4,8 s, en orden alternado, sin otras mediciones locales simultáneas. Mediana de cada percentil. Base `f79461e` y revisión audiovisual `31139a6`.

| Fase | FPS base → revisión | p95 (ms) | p99 (ms) |
| --- | ---: | ---: | ---: |
| Valle | 60,00 → 60,00 | 17,7 → 17,6 | 22,5 → 19,8 |
| Pantano | 59,60 → 59,81 | 18,2 → 18,2 | 21,3 → 20,6 |
| Cañón | 59,79 → 59,60 | 18,1 → 17,9 | 22,8 → 23,9 |
| Río | 59,79 → 60,01 | 18,0 → 17,9 | 20,5 → 20,7 |
| Trono | 59,81 → 60,15 | 18,0 → 18,1 | 25,8 → 24,6 |

En todos los mapas el p50 fue 16,6–16,7 ms. Los bytes de arte fueron idénticos entre esas dos revisiones. El descenso de FPS que se había visto en la arena genérica con otras pruebas concurrentes no se reprodujo al aislar el ensayo con los mapas reales. Se trata de muestras cortas de combate, no de una garantía de latencia en equipos lentos.

## Carga fría en la aplicación publicada localmente

Tres héroes y dos mandos simulados; puerto local, navegador nuevo por fase, caché HTTP desactivada. Solicitudes medidas desde la selección de fase hasta «Listos para explorar». Son bytes reales de respuesta de imágenes, no tamaños de archivos elegidos a mano.

| Fase | Solicitudes totales | Imágenes antes → después (MiB) | Ahorro (KiB) |
| --- | ---: | ---: | ---: |
| Valle | 87 → 83 | 9,10 → 8,29 | 832 |
| Pantano | 89 → 86 | 10,10 → 9,85 | 259 |
| Cañón | 87 → 82 | 8,90 → 8,07 | 851 |
| Río | 89 → 87 | 9,72 → 9,65 | 76 |
| Trono | 89 → 87 | 9,88 → 9,65 | 239 |

No hubo peticiones duplicadas o fallidas, ni cambios en los bytes de audio. El intervalo hasta «Listos» osciló entre 0,29 y 0,41 s antes y entre 0,32 y 0,39 s después en loopback: no demuestra una mejora general de latencia. El ahorro comprobado es de peticiones e imágenes, hasta un 9,3 % en Cañón.

## Memoria: 20 entradas y salidas por fase

Doscientas transiciones reales en total, 100 por revisión. Monitoreo posGC a través de CDP. Igual build, tamaño, perfil y flujo por brazo salvo el código de la revisión. No hubo errores del navegador ni recursos fallidos.

| Fase | Listeners totales al salir (1.ª → 20.ª), antes | Después | Memoria nativa después (MiB, 1.ª → 20.ª) |
| --- | ---: | ---: | ---: |
| Valle | 239 → 258 | 236 → 236 | 2,67 → 3,50 |
| Pantano | 259 → 278 | 236 → 236 | 3,48 → 4,28 |
| Cañón | 279 → 299 | 236 → 236 | 4,40 → 5,24 |
| Río | 299 → 318 | 237 → 237 | 5,20 → 6,06 |
| Trono | 320 → 338 | 236 → 236 | 6,00 → 7,14 |

- El recuento directo de visibilidad del candidato fue 2 en aldea, 3 con partida abierta, de nuevo 2 al salir. Cero canvas de partida tras cada salida. Tras 100 ciclos y un segundo en la aldea, los listeners totales pasaron de 236 a 337 antes del arreglo; con el arreglo, de 237 a 235. Los cuatro documentos abiertos y un único contexto de audio activo se mantuvieron estables.
- **No está demostrada la ausencia de otras fugas.** Con el arreglo el V8 quedó en 9,97 MiB desde 6,34 MiB, con la mayor subida en el primer mapa; el heap del entorno nativo medido por Chromium subió de 2,41 a 7,09 MiB. Esa deriva persiste aunque se haya eliminado el listener retenido y no demuestra, por sí sola, qué objetos la originan. El almacenamiento de respaldo de V8 se mantuvo en 1,93 MiB y el PCM observable tras volver a la aldea, en 15,52 MiB frente a 14,97 MiB de inicio. No equivale a memoria física de GPU o a una sesión de varias horas.

## Comprobación del candidato final

Un par adicional por fase enfrentó `31139a6` al árbol que incorpora el arreglo de visibilidad y la precarga selectiva. En los cinco mapas el candidato obtuvo 59,39–60,14 FPS y p95 de 17,7–18,2 ms. Hubo picos puntuales en la cola (p99 de 21,1 a 38,0 ms), variación que en una sola captura no permite atribuir mejoras o empeoramiento de los casos raros al parche. Se conservaron los peligros, los avisos y el combate en las muestras. La comprobación no reemplaza la prueba final en el dispositivo familiar.

Se investigó el contexto de audio que abre Phaser por partida: un A/B de 20 ciclos adicionales por brazo en el Valle redujo los contextos creados de 21 a 1 al desactivar el audio interno de Phaser (el mezclador de Wildverse siguió funcionando), pero no redujo apreciablemente la memoria nativa tras cinco segundos de reposo (3,54 frente a 3,56 MiB). El recuento observable de contextos Canvas2D vivos también fue idéntico. No se aplicó ese cambio; queda por distinguir caché nativa de Chromium de retención acumulativa mediante pruebas más largas en hardware real.
