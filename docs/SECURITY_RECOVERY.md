# Wildverse · copias y recuperación

**El ZIP de Code → Download ZIP no es una copia completa.** Solo representa una revisión. Un fork en la misma cuenta tampoco protege frente a perder esa cuenta ni preserva el estado de cada semana. El objetivo es tener una copia verificable fuera de GitHub, que no se sobrescriba cuando alguien borre una rama o cambie su historial.

## Política gratuita, sin dependencias de GitHub Actions

1. **Tras cada hito** (merge importante, recurso original nuevo en `art` o `audio`, antes de cambios de permisos) y **una vez a la semana** si hubo actividad, generar una nueva carpeta de copia. Conservar cuatro semanales, tres mensuales y una por versión consolidada, sujeto al espacio disponible. No borrar la anterior hasta verificar la nueva.
2. Mantener dos copias fuera del repositorio: una en almacenamiento personal independiente de GitHub y otra en un disco externo desconectado o en otro equipo personal. Usar cuentas personales, nunca almacenamiento de empresa, y activar cifrado del equipo/disco o guardar la carpeta en un espacio privado. El script no hace ninguna subida ni instala un servicio.
3. Guardar originales de arte/audio todavía no publicados y las partidas por separado. Una copia semanal no puede recuperar trabajo de hoy que aún solo exista en el portátil. Validar una restauración en un destino separado cada trimestre.

## Crear y verificar la copia de Git

En un equipo personal con **Node 24 y Git**, desde una copia que incluya este script. No hace falta instalar paquetes npm ni darlo de alta como tarea. El destino debe estar fuera de la carpeta de código:

```sh
node scripts/security-backup.mjs "/ruta/personal/Backups-Wildverse"
node scripts/security-backup.mjs --verify "/ruta/personal/Backups-Wildverse/wildverse-AAAA-..."
```

La primera orden clona el origen público en un espejo temporal **sin autenticación interactiva**, conserva las referencias anunciadas (incluidas las ramas `art`, `audio`, Codex y las etiquetas que existan), escribe `wildverse.bundle`, `refs.tsv` y `manifest.json`, y no considera terminada la copia hasta haberla reabierto, verificado objetos con Git y comparado todas las referencias. No modifica el checkout de trabajo ni el remoto. Reserva espacio temporal para dos espejos además del bundle. El SHA-256 detecta errores en la copia; no sustituye a controlar quién puede editar el archivo o su manifiesto.

**Si solo usas navegador:** no intentes ejecutar estos comandos en el portátil bloqueado. Pide la carpeta verificada a Fluffy en un equipo propio o en su entorno de trabajo, descárgala por un enlace privado y guarda una segunda copia personal. Para una urgencia puntual, GitHub permite elegir en **Code** cada rama (`main`, `art`, `audio`, preproducción activa) y **Code → Download ZIP**. Etiqueta los ZIP con fecha y commit; úsalos solo como respaldo provisional de archivos, nunca en lugar del bundle.

## Restauración segura

1. Si se perdió una rama o un recurso, primero congela fusiones. Copia la carpeta de respaldo a un espacio aislado y verifica con `--verify`.
2. Reconstruye el repositorio en una ruta nueva, sin checkout ejecutado ni escritura en GitHub:

   ```sh
   git clone --mirror /ruta/copia/wildverse.bundle restaurado.git
   git -C restaurado.git fsck --full --strict --no-reflogs
   git -C restaurado.git show-ref --verify refs/heads/main
   git -C restaurado.git show-ref --verify refs/heads/art
   git -C restaurado.git show-ref --verify refs/heads/audio
   git clone --branch main ./restaurado.git prueba-wildverse
   ```

3. Compara los SHA de `refs.tsv`, comprueba que los ZIP y los recursos esperados de `art` y `audio` se abren, y levanta el juego desde el checkout de prueba con Node 24, `npm ci`, `npm run typecheck`, `npm test` y `npm run build`. No sustituyas `main` ni hagas force push para recuperar un archivo: trae su versión comprobada a una rama nueva y crea PR.
4. Si **se perdió todo GitHub**, prepara un repositorio **nuevo y vacío** en una cuenta que controles. Comprueba nombre y propietario antes de publicar y pide aprobación para escribir. Solo entonces agrega ese destino como remoto `recuperacion` en el espejo restaurado y publica ramas y etiquetas de forma normal. **No hagas `git push --mirror` contra el repositorio en uso** ni intentes subir `refs/pull/*`, que son referencias gestionadas por GitHub:

   ```sh
   git -C restaurado.git remote add recuperacion NUEVO_URL_APROBADO
   git -C restaurado.git push recuperacion --all
   git -C restaurado.git push recuperacion --tags
   ```

5. Restablece `main` como rama por defecto, controles de cambios y revisión, Apps autorizadas y Pages (continuar con **GitHub Actions** si esa era la fuente). Recupera cada integración con su autorización legítima y emite credenciales nuevas donde toque. No reinyectes secretos leídos de una copia. Comprueba CI y la web antes de cambiar enlaces; administra el DNS aparte si se usara un dominio propio.

## Ensayo de recuperación de v0.9.1.a

Copia del 9 de diciembre de 2026: `main` en `628d4d335fd1ab9aa8f0d8715b2ff2cca2f998a7`, 48 referencias (26 ramas y 22 referencias de PR anunciadas; sin etiquetas), 145 commits y bundle de 186.060.618 bytes. Restaurado sin depender del remoto: `git fsck --full --strict --no-reflogs`, referencias y commit principal coincidentes. Los seis ZIP versionados de `art` y el ZIP de `audio` dieron el mismo SHA-256 antes y después. Se rechazó un manifiesto con checksum alterado. Desde un checkout del espejo restaurado también pasaron `npm ci` y `npm run build` (usando el registro npm para instalar; no el remoto Git). La prueba se hizo en Linux; no se probó en Windows ni se escribió en GitHub. La copia de ensayo es temporal: **todavía no constituye una copia permanente fuera de GitHub**.

## Qué queda fuera y cómo preservarlo

| Contenido | Qué guardar adicionalmente |
|---|---|
| Arte/audio confirmados en Git | Incluidos byte por byte en el bundle, incluso si están solo en `art` o `audio`. Los originales no subidos o ignorados se copian aparte. |
| Git LFS, submódulos y Wiki | Si se incorporan, los punteros/revisiones de Git no incluyen necesariamente los binarios externos. Ejecuta `git lfs fetch --all` en un espejo y conserva también su almacén LFS; verifica checkout sin descargas contra ese almacén. Clona y respalda cada submódulo y la Wiki como repositorios separados si se usan. |
| Releases y archivos adjuntos | Etiquetas Git sí; títulos, notas, borradores y assets adjuntos no. En GitHub **Releases → release → Assets**, guarda binarios, notas, tag, SHA-256 y una lista de nombres. Conserva el resultado publicado si es importante reproducirlo sin recompilar. |
| Issues, PR, comentarios, revisiones y adjuntos | Las referencias Git de PR anunciadas no restauran conversaciones ni permisos. Si los necesitas, exporta con las API oficiales de Issues/Pulls, paginando y archivando comentarios, revisiones, etiquetas, hitos y adjuntos necesarios. Si solo tienes navegador, guarda un PDF o Markdown de las decisiones críticas de Issues/PR. Los exportes sirven como archivo; no recrean numeración, autoría, fechas ni el flujo original. |
| Configuración, seguridad y apps | En una carpeta privada deja inventario de rulesets, entornos, protecciones, Apps aprobadas, usuarios con permisos, variables no sensibles, nombres (no valores) de secretos y el estado de Pages. Git no los restaura. No incluyas tokens ni datos de sesión; el protocolo en caso de pérdida es recuperar cuentas y reemitir credenciales. |
| Actions y Pages | Workflows, lockfile y código sí. Artefactos, logs y ejecuciones pueden caducar: descarga artefactos imprescindibles en **Actions → ejecución → Artifacts**. La publicación puede regenerarse con Git/CI, pero si se necesita el resultado exacto en caso de caída de npm, archiva también la distribución de esa release y su suma. |
| Partidas de jugadores | Van en IndexedDB local, no en GitHub. Desde Wildverse: **Copias de partidas → Exportar partida**. Guarda el JSON privado; prueba **Importar partida → Revisar copia → Restaurar esta copia** en otra copia del juego, nunca sobre la partida cotidiana sin copia previa. |

Referencias oficiales: [copias de GitHub](https://docs.github.com/en/repositories/archiving-a-github-repository/backing-up-a-repository), [Git bundle](https://git-scm.com/docs/git-bundle), [integridad Git](https://git-scm.com/docs/git-fsck), [API de issues](https://docs.github.com/en/rest/issues/issues) y [API de pull requests](https://docs.github.com/en/rest/pulls/pulls).

## Comprobaciones antes de publicar

La CI general cubre los envíos a `main` y `development/**` y las PR **dirigidas** a esas ramas. Mantener el check obligatorio `build`, sin activar `pull_request_target` ni cambiar excepciones. El despliegue y su token de Pages quedan limitados a `main`.

Cada build comprueba `dist` antes de pasar a las pruebas de navegador: no acepta enlaces simbólicos, ni nombres de copias de partidas, archivos de claves, comprimidos de fuentes o directorios de trabajo. Esto no sustituye un escaneo de contenido y no protege un archivo sensible renombrado como recurso normal. .gitignore también excluye `wildverse-anterior*.json` en la copia de trabajo: nunca guardar partidas ni bundles en el repositorio público, ni siquiera en una rama temporal.

Antes de publicar una versión, comprobar la última copia independiente con una restauración y conservar una nueva copia tras consolidarla. La autenticación en dos pasos y los permisos privados de apps, colaboradores y claves se revisan en Settings sin revocar accesos durante una integración.
