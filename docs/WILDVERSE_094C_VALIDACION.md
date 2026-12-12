# Validación de Wildverse v0.9.4.c

Base pública de comparación: v0.9.4.b (`9386038`). Colección de pruebas con Chromium, Phaser, perfiles ficticios, teclado y dispositivos simulados. No se conectaron partidas, mandos ni altavoces familiares.

## Regresiones cubiertas

- **Campaña:** recorrido antes y después de las 30 fases estándar con tres héroes y la misma semilla de combate. Ambos recorridos produjeron el mismo resultado: 29 victorias, 12 cofres, 197 activaciones y cero errores de página o instantáneas de guardado inválidas. Se compara el estado del guardado, los disparos, las patrullas, la activación de jefes y el paso por puertas. La prueba genérica de trío aislado sin equipo pierde ante el Rey de Prehistoria, igual que en la base. La prueba progresiva de Prehistoria sí completa las cinco fases del nivel 32 al 40, sin cambiar al Rey ni el equilibrio.
- **Prehistoria y Espacio:** revisión de las capturas de entrada y jefes de las diez fases; progresión real de Espacio desde nivel 40 a 50 con un trío sin cofres (237.000 XP); las tres maestrías de cada mundo ganadas con los requisitos originales.
- **Visibilidad:** arranque de los seis mundos con héroes en reposo y en movimiento; pruebas de fondo en las cinco fases de Dulces; Faraón activo visible incluso si falla su descarga. En Espacio se simula la pérdida del archivo de decoración, de la textura de suelo y de los datos de las animaciones de la alienígena de tres ojos: suelo de respaldo, enemigo visible y combate/guardado operativo.
- **Flecha:** guía hacia una patrulla obligatoria que se puede alcanzar; no muestra coordenadas ni jefes. Se oculta durante combate cercano, rescate, fin de fase o si primero hay que llegar al siguiente punto de control. La animación es un pulso lento, fijo si el navegador solicita movimiento reducido.
- **Inventario:** atributos completos accesibles voluntariamente; cifras de ganancia/pérdida, efectos y fichas permanecen visibles. Prueba de teclado y cruceta y comprobación de desbordamiento en 1366×768, 1366×640, 1093×614 y 1920×1080.

Las pruebas de integración que previenen estas regresiones están en `tests/browser.test.mjs`. Las pruebas de maestría espacial se reproducen con Vite y `lab/espacio/masteries.mjs`.

## Alcance

No equivale a certificar más de 120 combinaciones de fase y dificultad en cada tamaño de grupo, ni todos los estados de cada partida. No se ha certificado GPU, altavoces ni mandos físicos. Los cambios no modifican guardados, XP, dificultad ni recursos artísticos aprobados.
