# Wildverse · Mantenimiento de la versión publicada 0.9.1.a

Rama de mantenimiento independiente de 0.9.2. No cambia enemigos, valores de combate, reglas de campaña, recursos aprobados ni formato de guardado v13. No modifica la configuración de Pages.

## Mandos

Con un mando asignado desconectado, el juego pausa el combate y el reloj; identifica al jugador en el menú de pausa. Un mando conectado y ya asignado al otro jugador no puede ocupar el hueco. Una pulsación nueva identifica el mando que reclama el hueco; botones mantenidos al conectarlo no cuentan. Después de soltar se permite continuar voluntariamente. El índice que proporciona el navegador no identifica el aparato de forma fiable. Las pruebas son con mandos simulados; los dos mandos USB reales siguen pendientes de prueba física.

## Cuando falla el guardado

Si el navegador no ofrece almacenamiento para la sesión, se avisa de forma persistente. Al salir de una expedición con fallo de guardado se puede reintentar, exportar los datos que la aplicación tiene disponibles o salir sin guardar tras confirmar. La copia JSON puede incluir perfiles editados en memoria, pero no promete incluir el progreso del intento que no se pudo registrar. La confirmación de salida no repite la escritura fallida, no altera el guardado persistente anterior ni desbloquea una fase siguiente por el hecho de salir. No cambia IndexedDB, sus copias ni la política de transacciones.

## Portada

El atlas del tigre (229.230 bytes) deja de pedirse desde el menú si no se muestran retratos. Con la misma compilación y Chromium, el canvas del creador conservó idénticos píxeles. La regresión comprueba portada fría, cambio de especie e importación; no elimina archivos. La optimización del logo se mantiene en su PR independiente.
