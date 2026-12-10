## Dulces v0.9.2: 20 entradas y salidas en la misma página

Árbol probado: commit `11724ff` de `development`, árbol `0f5101d8fda3d291df11ec2bb1119387182db13d`. Chromium 158, Canvas de Phaser 3.90.0, tres jugadores. Cuatro recorridos de cinco fases consecutivas, una instancia de juego por fase, sin recargar la página. El fixture de rutas abrevia el combate para medir el ciclo de vida, no el equilibrio. Las 20 fases terminaron en victoria con los dos cofres, sin errores de página/recursos; después de cada cierre: cero canvas y cero texturas **dinámicas de terreno**. Heap medido por CDP tras GC forzada, sin equivaler a memoria de GPU. El valor informado de backing storage se mantuvo en 21,62 MiB.

| Vuelta | Ciclos | Heap JS tras GC | Heap embebido CDP | Listeners globales / visibilitychange de Phaser |
|---|---:|---:|---:|---:|
| 1 | 5 | 9,10 MiB | 10,50 MiB | 20 / 5 |
| 2 | 10 | 10,45 MiB | 11,25 MiB | 25 / 10 |
| 3 | 15 | 9,49 MiB | 11,40 MiB | 30 / 15 |
| 4 | 20 | 9,51 MiB | 11,55 MiB | 35 / 20 |

El pico de heap JS de 10,45 MiB bajó a 9,46 MiB al ciclo siguiente. Entre los ciclos 15 y 20 subió 0,02 MiB; no se desprende una fuga de texturas o escenas completas. Tampoco se certifica ausencia de fugas: el heap embebido subió 1,05 MiB entre el primer y último punto de control, y CDP atribuyó un callback `document.visibilitychange` retenido por cada instancia destruida al `VisibilityHandler` de Phaser.

En una copia aislada se probó registrar el `removeEventListener` simétrico en el evento `DESTROY`, conservando el handler activo durante el juego. Superó las otras 20 fases con ambos cofres y sin canvas/texturas de terreno retenidos. Los listeners globales se mantuvieron en 15, con **cero callbacks de visibilidad retenidos**. Una prueba independiente confirmó `HIDDEN` / `VISIBLE` mientras cada juego estaba activo. La variación de heap en esta repetición (9,10→9,43→10,54→10,63 MiB) no demuestra una mejora general de memoria. El parche no se incorporó a ninguna rama: se recomienda resolverlo en una PR separada, mediante parche reproducible fijado a la versión o una corrección upstream, y probar pausa/reanudación al cambiar de pestaña.
