# Wildverse v0.9 — entrega de producción del mundo acuático

Base v0.8: e6bfb5e53dbed70f2fe4fcd8a7185c1426da261e. Integrar exclusivamente en esta rama; no modificar main ni fusionar automáticamente.

## Paquete de entrada
- Rama: art
- Ruta: Wildverse_v09_mundo_acuatico.zip
- Tamaño: 24657451 bytes
- SHA-256: 9aa067790b8f877016184a6d4c88e8d56db3410132ae04de7033370f3021196a
- Verificar hash, CRC y SHA256SUMS.txt antes de copiar selectivamente. No publicar ZIP ni art-reference.

Leer LEEME.md y docs/WATER_INTEGRATION.md del ZIP: contrato completo, basado en los archivos reales de v0.8. Contiene código TS independiente, cinco mapas originales, 20 variantes, 45 encuentros, 10 cofres, 16 zonas ambientales, dos minijefes y Kraken, tres desafíos, equipo exclusivo, 127 recursos gráficos en seis atlas, 192 celdas animadas de ocho criaturas y 27 archivos de audio originales. Conservar héroes chibi y la totalidad de la campaña del Bosque.

## Criterio de aceptación
Integrar los archivos, generalizar los puntos acoplados al Bosque, conectar reglas de peligros, jefes, equipo y maestría, mantener guardados y migraciones, ejecutar pruebas de dominio y de navegador con combate real, comprobar visualmente las cinco fases y los tres jefes a ambas resoluciones, comparar rendimiento, obtener CI verde y PR revisable. No desarrollar el tercer mundo. Si hay un bloqueo, entregar el máximo posible y especificarlo.

El paquete superó nueve pruebas independientes, TypeScript estricto aislado, validación de atlas y hojas y decodificación de audio. No es todavía un build ejecutable de Wildverse: la adaptación al motor, pruebas integradas y prueba física están pendientes. La decisión de aceptación artística y jugabilidad final corresponde a la prueba real.
