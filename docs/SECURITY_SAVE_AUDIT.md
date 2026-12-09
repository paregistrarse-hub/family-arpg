# Seguridad de la importación y del guardado local

## Hallazgos

| Gravedad | Hallazgo | Estado |
| --- | --- | --- |
| Media (disponibilidad local) | La opción de fichero leía y analizaba un JSON de cualquier tamaño antes de validarlo. Una copia desmesurada podía dejar la pestaña sin memoria o sin respuesta. Requería que el jugador eligiera y revisara ese archivo; no implica acceso remoto ni cambios en GitHub. | La importación por archivo se limita a 64 MiB **antes de leerlo** y el analizador vuelve a comprobar el tamaño en UTF-8. La opción de pegar sigue limitada a 4 MiB. La app conserva los guardados si rechaza una copia. |
| Media (recuperación del jugador, riesgo residual) | IndexedDB es local a la dirección, navegador y perfil. Cambiar de URL, borrar datos del sitio o perder el dispositivo puede dejar la partida inaccesible; una copia anterior dentro de IndexedDB no sustituye al JSON guardado fuera del navegador. | Exportar periódicamente desde **Copias de partidas → Exportar partida** y antes de actualizaciones importantes. Mantener el JSON fuera del repositorio público. Probar **Importar partida → Revisar copia → Restaurar esta copia** en un perfil de navegador aparte. |

## Controles conservados

- Esquema v13, compatibilidad con los formatos anteriores ya admitidos y revisión antes de restaurar. Se analiza JSON como datos, no se ejecuta; los nombres de perfiles/personajes se muestran como texto y etiquetas, no como HTML. El importador comprueba versiones, referencias a personajes, rutas, inventario y progreso mediante los validadores de dominio.
- Las escrituras duraderas usan una transacción de IndexedDB, comparan la revisión existente antes de sustituirla y conservan la copia previa a la importación. Una pestaña desactualizada no puede reemplazar silenciosamente el guardado de otra; un fallo de escritura no confirma la restauración.
- Los 64 MiB son una barrera de disponibilidad, no un antivirus ni una garantía de que un dispositivo con poca memoria pueda leer cualquier fichero por debajo del límite. El juego es local: una persona con acceso al mismo perfil del navegador puede ver o manipular sus propios datos. No hay autenticación del guardado ni se necesita para el cooperativo local. Una copia exportada conserva los nombres que el jugador haya introducido, por lo que no debe subirse al repositorio público.
- La prueba de navegador conserva el caso existente de restauración mediante archivo por encima de 4 MiB y añade un rechazo antes de la lectura que no modifica IndexedDB.
