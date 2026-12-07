# Wildverse v0.5.1 · Inventario, equipo y botín

El trabajo continúa la rama facilitada por el usuario y el `main` `ed0288f`, donde ya se integró la v0.4.4. Los iconos, marcos y efectos provienen del paquete de inventario. Sus sumas, procedencia y dossier se conservan en [art-reference/items](../art-reference/items/).

## Partida e inventario

- **Inventario** está disponible junto a cada personaje, durante la formación del grupo y en la pausa de una partida con personajes. En pausa se puede seleccionar al participante sin reanudar el combate. El editor funciona con teclado y mando. Las flechas o cruceta recorren los controles y ajustan opciones, la confirmación activa la pieza enfocada y la acción Atrás regresa a la pausa o al selector.
- La mochila tiene 30 espacios para objetos sin equipar y nueve ranuras equipadas. Seleccionar una pieza muestra nombre, rareza, nivel, atributos y la pieza actualmente equipada en su ranura. La estimación compara estadísticas derivadas con sus límites reales. Se puede ordenar por adquisición, rareza, nivel o nombre y filtrar por ranura, rareza y favoritos. La confirmación de IndexedDB precede al feedback de equipar, desequipar, marcar favorito y recoger.
- Cada pieza conserva un ID de instancia, tipo, nivel, rareza y afijos. Siete ranuras están abiertas a todas las clases. Arma y secundario exigen su clase correspondiente. El nivel exigido coincide con el de la pieza. Una sustitución devuelve la pieza anterior a la mochila en el mismo cambio y funciona con la mochila llena. Recoger o desequipar requiere sitio cuando aumentaría la ocupación.
- `deriveStats` suma primero crecimiento redondeado y puntos, después añade los modificadores de equipo y de contexto. Usa los mismos coeficientes, redondeos y límites para interfaz y combate. Equipar conserva vida y maná absolutos y recorta solo al nuevo máximo. Los puntos de control que incluyen al personaje se ajustan en la misma transacción para que reanudar tampoco cure al cambiar de equipo.

## Botín del Bosque

La primera baja acreditada garantiza una pieza apropiada para cada participante, también en nivel 1. Las bajas normales posteriores tienen una probabilidad provisional del 14 % por participante y los jefes del 80 %. Cada cofre y cada victoria conceden una pieza a cada participante. Los refuerzos temporales quedan fuera. Las rarezas activas son común, poco común, raro y épico, con pesos relativos 50/28/15/6. Las piezas tienen un atributo base y 0/1/2/3 afijos adicionales. El legendario del paquete queda como referencia hasta disponer de su efecto exclusivo de juego.

Acércate y pulsa **E** o **△** para recoger un objeto propio. Los iconos del suelo agrupan piezas en la misma posición y el aviso muestra participante, nombre y rareza. La interacción prioriza resucitar y abrir cofres. Tras la victoria se permite recoger el botín pendiente del recorrido antes de repetir. La recogida pendiente sigue en su punto de control tras recargar o reintentar. Al comenzar otra vuelta con el mismo equipo, el botín restante se traslada al umbral. Una mochila llena conserva el objeto en el suelo. 

El ID de botín combina la vuelta, la fuente y el personaje. La máscara de bajas conserva las ranuras ya premiadas aunque reaparezca una patrulla al reintentar. Los cofres y la victoria reutilizan sus registros existentes. Un guardado confirma juntos el punto de control, la XP, el registro de bajas y los objetos pendientes. Recoger mueve un objeto del mapa al personaje en otra transacción atómica. Retener el botón de interacción no repite la recogida. Una copia v6 con bajas previas conserva su progreso y aquellas bajas quedan acreditadas a efectos del registro nuevo.

## Apariencia

`equipmentLook` proyecta ranuras ocupadas e IDs de modelo estables desde las instancias equipadas. El inventario los muestra junto al retrato existente y el combate los refleja en los marcadores de equipo del personaje. Al equipar se actualiza esa proyección sin reconstruir el cuerpo, interrumpir una animación ni tocar la colisión. Los modelos pueden resolver futuras variantes por especie, dirección y pose en los anclajes del compositor de `CharacterView`. Las capas de cuerpo y las animaciones aprobadas se conservan. Los iconos del inventario son referencias de objeto y las capas que se visten sobre el cuerpo requieren recursos específicos.

El inventario usa los PNG individuales. El suelo usa un único atlas del Bosque. Los efectos de cofre y recogida se limitan a cuatro simultáneos. Equipar y desequipar tienen un efecto en el retrato tras confirmar el guardado. Se respeta `prefers-reduced-motion`. El estado y el texto siguen comunicando el resultado si falta el recurso.

## Persistencia y DT-01

El documento exportable es v7 y sigue autocontenido. Se leen v2–v6 y el prototipo heredado. Los IDs de equipo inactivos de versiones previas se guardan como referencias históricas. Se mantienen los nombres de IndexedDB y las claves de copia. Los cambios persistidos de v7 guardan una cabecera de revisión con referencias ordenadas a registros por perfil, arena y mapa/equipo. En la misma transacción se copian las referencias de la revisión anterior, se escriben solo las filas cambiadas y se retiran las filas fuera de las copias retenidas. Las cabeceras de archivos dañados conservan referencias protegidas para recuperación. El borrado de una fila lógica completa se aplica únicamente cuando ninguna revisión retenida la referencia.

Se validan y sellan filas autónomas para reutilizar las que siguen idénticas. Cada composición repite la validación de referencias entre jugadores, equipos e IDs de objeto. La comparación de revisión dentro de la transacción bloquea sobrescrituras entre pestañas. El inventario opera sobre el estado de la sesión cuando el cambio llega a la cola. Las capturas de combate encoladas durante esa operación se aplican después sobre el estado resultante.

Se eligió el perfil como unidad del roster porque separar personajes deja intacta la parte que más crece, los puntos de control. Separar también por mapa y equipo reduce la escritura periódica al cambiar una sola partida activa. El pico excepcional de equipar vida/maná con muchos equipos del mismo personaje requiere reexpresar sus recursos guardados y escribir varias filas. La lectura inicial reconstruye el documento para conservar exportación y comprobación de referencias. DT-01 queda abierta para medir la apertura, esas operaciones masivas y la cuota en el equipo objetivo.

### Mediciones de almacenamiento

Chromium 156.0.8078.79 en Linux con Node 24.22.3. Las cifras de escritura de prototipo miden la rotación transaccional y la escritura de un cambio de personaje junto con un punto de control. Se descartaron tres calentamientos y se registraron 13 muestras por diseño. Los bytes son el tamaño JSON lógico de las estructuras escritas, excluida la sobrecarga física de IndexedDB.

| Diseño | 48 equipos, bytes | p50 / p95 | 1.000 equipos, bytes | p50 / p95 |
| --- | ---: | --- | ---: | --- |
| Documento completo | 373.622 | 11,0 / 20,3 ms | 5.162.990 | 79,6 / 138,9 ms |
| Separación por perfil | 263.342 | 4,1 / 6,7 ms | 5.052.710 | 72,2 / 142,2 ms |
| Separación por personaje | 244.193 | 4,5 / 7,0 ms | 5.033.561 | 102,4 / 132,2 ms |
| Perfil y mapa/equipo | 26.748 | 1,0 / 4,1 ms | 89.678 | 3,6 / 5,9 ms |

| Sesión real | 48 equipos, p50 / p95 | 1.000 equipos, p50 / p95 |
| --- | --- | --- |
| Apertura, incluidas validación y copia anterior a importación | 15,4 / 23,3 ms | 183,0 / 244,9 ms |
| Escritura de perfil y partida activa | 4,4 / 8,7 ms | 9,9 / 37,4 ms |
| Cambiar equipo de vida y actualizar las rondas del personaje | 24,2 / 73,2 ms | 276,9 / 321,5 ms |

En 1.000 equipos, la escritura periódica lógica se reduce un 98,3 % en tamaño y el prototipo de rotación pasa de 138,9 a 5,9 ms p95. La sesión completa incluye validación y gestión de copias. Un JSON completo mide 186.800 B con 48 equipos y 2.581.484 B con 1.000. El origen temporal del banco reportó cerca de 10 GiB de cuota y 626.688 B o 7.938.048 B ocupados en las dos muestras. La estimación agrega copias, prototipos y compresión.

### Reproducción

```sh
export PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium
npm run benchmark:inventory
WILDVERSE_AUDIT_SUITES=world npm run benchmark:audit
npm run benchmark:arena
```

Para repetir la línea base de renderizado, usa un árbol limpio en `ed0288f`. Ejecuta el benchmark de arena desde los dos árboles. Para el Bosque, ejecuta el script desde esta rama con `WILDVERSE_AUDIT_ROOT=/ruta/al/main` y de nuevo con la ruta por defecto.

El banco de almacenamiento usa 24 personajes con 30 instancias reales por personaje y 48 o 1.000 equipos con un guardado de arena y otro del Bosque para cada equipo. Compara la rotación completa, por perfil, por personaje y por perfil/mapa/equipo. También mide la sesión completa y el caso de cambiar el máximo de vida de un personaje con múltiples partidas. La estimación de cuota de Chromium incluye el origen del banco y la compresión.

### Foto de rendimiento del Bosque

Se usaron tres participantes automatizados, canvas lógico de 960 × 480 y un viewport de 1920 × 1080. La comparación usa Canvas 2D por software. El heap de JS se midió después de GC explícito. Tras muestrear fotogramas, el banco simuló diez minutos de combate repartidos en diez reinicios. El coste real de IndexedDB figura en la medición de almacenamiento.

| Revisión | FPS | Fotograma p50 / p95 / p99 | CPU p95 actualización / renderizado | Heap activo / tras destruir |
| --- | ---: | --- | --- | --- |
| v0.4.4 | 59,14 | 16,7 / 16,7 / 16,8 ms | 2,0 / 2,3 ms | 21,30 / 21,72 MiB |
| v0.5.1 | 58,57 | 16,7 / 16,8 / 33,3 ms | 2,7 / 3,1 ms | 21,54 / 21,81 MiB |

Una toma previa de integración dio 53,56 FPS y p95 de 33,3 ms. Tras agrupar el botín visible por propietario y evitar reconstruir una lista vacía, la repetición final dio los tiempos de la tabla. El heap máximo observado durante los reinicios pasó de 23,46 a 23,67 MiB. El atlas de botín y las dos hojas de efectos añaden un estimado RGBA de 2,44 MiB. No se midió memoria GPU física.

### Arena de estrés

Tres personajes de nivel 50, arte definitivo, viewport de 1366 × 768 y Chromium 156.0.8078.79 con WebGL ANGLE/SwiftShader. Ambos escenarios cargaron los mismos 48 PNG de héroes. El renderizador en software mostró colas de fotogramas más largas en la muestra de esta revisión.

| Enemigos iniciales y revisión | FPS | Fotograma p50 / p95 / p99 | CPU p95 actualización / renderizado | Heap activo / tras destruir |
| --- | ---: | --- | --- | --- |
| 12 · v0.4.4 | 6,26 | 166,6 / 200,0 / 266,7 ms | 3,5 / 37,5 ms | 22,80 / 20,47 MiB |
| 12 · v0.5.1 | 5,50 | 166,7 / 316,6 / 366,7 ms | 4,3 / 38,0 ms | 21,89 / 20,59 MiB |
| 60 · v0.4.4 | 5,35 | 183,3 / 233,4 / 266,7 ms | 8,1 / 29,1 ms | 22,62 / 20,74 MiB |
| 60 · v0.5.1 | 4,72 | 199,9 / 316,7 / 449,9 ms | 9,8 / 15,5 ms | 22,70 / 20,93 MiB |

## Validación

La prueba de Chromium recorre una expedición real de nivel 1 y recoge botín de una baja, compara la pieza en el inventario, prueba un guardado rechazado y luego equipa y combate. Los escenarios de dúo y trío comprueban botín individual de cofre, mochila llena y mando simulado dentro de la pausa. También se verifican importación v6, exportación v7, recuperación de filas dañadas, abortos, pestañas concurrentes y reintentos. La matriz de validación incluye `inventario-real.png`. La GPU y los mandos físicos y el balance con jugadores siguen pendientes.

Instalación limpia con Node 24, TypeScript, 51 unitarias, compilación, auditoría de npm sin avisos, actionlint, 24 integraciones Chromium y validación visual. Las unitarias cubren los módulos ejercitados por Node, con 96,34 % de líneas, 91,34 % de ramas y 95,24 % de funciones. Vite conserva su aviso de tamaño del bloque principal.
