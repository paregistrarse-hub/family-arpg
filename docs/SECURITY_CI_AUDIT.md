# Seguridad de CI, dependencias y GitHub Pages

Revisión de `main` en `628d4d3` (9 de diciembre de 2026). Los cambios se limitan al workflow y este informe: no se modificaron ajustes de cuenta, GitHub Pages, reglas ni permisos de aplicaciones.

| Severidad | Hallazgo y corrección |
|---|---|
| Media, corregida | Las seis acciones oficiales usaban tags mayores mutables. Se fijaron al commit completo al que apuntaba cada tag en su repositorio oficial, sin cambiar de versión mayor. Se comprobó además que `upload-pages-artifact` fija su acción interna `upload-artifact` a un SHA completo. Esto no sustituye la revisión de futuras actualizaciones. |
| Media, corregida | `actions/checkout` dejaba sus credenciales disponibles para pasos posteriores. No se hace ningún push durante el build: ahora usa `persist-credentials: false`. No afecta a las aplicaciones de GitHub que abren PR fuera de Actions. |
| Media, mitigada | La instalación podía ejecutar scripts de ciclo de vida; `npx` también podía intentar resolver online una herramienta local ausente. Se conservó `package-lock.json`, se usa `npm ci --ignore-scripts` en el runner Linux y Playwright se ejecuta desde el paquete del lockfile. Las pruebas y compilación explícitas del repositorio siguen ejecutándose. |
| Media, reducida | La publicación ya exigía `main`. Ahora también exige `push` o `workflow_dispatch`, comprueba que existe el índice y rechaza enlaces simbólicos en `dist` antes de que el empaquetador de Pages los siga. Se conservan el entorno y la publicación GitHub Pages corrientes. |
| Informativa | El único workflow usa `pull_request`, no `pull_request_target` ni `workflow_run`; no ejecuta expresiones derivadas de texto de PR tal cual en shell. `build` mantiene nombre y permisos de solo lectura de código. Solo el job `deploy` declara escritura en Pages e identidad OIDC. Se mantiene la comprobación SHA-256 previa a la extracción de actionlint. |

## Dependencias

- `npm audit --json` y `npm audit --omit=dev --json`: 0 avisos y 0 vulnerabilidades conocidas en ambas consultas de este día. El resultado depende del catálogo de avisos del registro; no demuestra que las dependencias sean invulnerables.
- El lockfile emplea el registro HTTPS oficial y hashes de integridad para los paquetes. La única entrada con script de instalación declarado es `fsevents`, opcional de macOS: en el Linux del CI no es necesario. El proyecto conserva su instalación normal fuera de Actions.
- El bloqueo en CI sigue siendo por vulnerabilidades altas o críticas. Cuando salte un aviso, revisar si afecta a producción, a la compilación o al servidor de desarrollo; actualizar en PR y verificar el lockfile. No usar `npm audit fix --force` sin revisar el salto de versiones.

## Controles administrativos a revisar, sin aplicarlos desde la auditoría

- **Settings → Actions → General**: conservar Actions habilitado. Revisar **Workflow permissions**: usar lectura como permiso predeterminado y no conceder a Actions permiso para crear/aprobar PR si no se necesita. El permiso de publicación legítimo ya es explícito en el job. Revisar la política de aprobación para PR de forks y no añadir runners autoalojados a este repo. Si se exige SHA completo a nivel de repositorio, comprobar primero todos los demás workflows y las integraciones reales; no hace falta activar esa política para obtener los pins de esta PR.
- **Settings → Pages**: conservar **Source: GitHub Actions**. Mantener **Enforce HTTPS** si se muestra disponible. No cambiar el dominio ni el mecanismo de publicación para aplicar este parche.
- **Settings → Environments → github-pages → Deployment branches and tags**: si no existe protección equivalente, seleccionar **Selected branches and tags**, añadir solamente la rama `main` y no añadir tags. No activar aprobadores obligatorios sin confirmar que no bloquearán la cuenta única ni automatizaciones.
- Después de una eventual fusión, comprobar el workflow **Prototipo y GitHub Pages** en `push` sobre el nuevo SHA de `main`: `build` y `deploy` en verde, seguido de una prueba de arranque de la [web publicada](https://paregistrarse-hub.github.io/family-arpg/). En una PR, que `deploy` se omita es el resultado correcto, no valida publicación real. No publicar desde la rama de auditoría.

Referencias oficiales: [Uso seguro de GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use), [Ajustes de Actions del repositorio](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository), [Entornos y ramas de despliegue](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments), [Publicación de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
