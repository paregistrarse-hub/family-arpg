# Seguridad de Wildverse

Para informar de una vulnerabilidad, usa **Security → Report a vulnerability** si está habilitado. Si no está disponible, pide al propietario un canal privado. No publiques credenciales, archivos de partida ni detalles sensibles en un issue público.

Antes de publicar una versión, valida la CI, conserva una copia independiente y usa una PR. La configuración recomendada de GitHub está en [Auditoría de seguridad](docs/SECURITY_AUDIT_091A.md); la recuperación está en [Copia y restauración](docs/SECURITY_RECOVERY.md).

Si se expone una credencial, revócala y rótala primero. Borrar un archivo o un commit no revoca la credencial ni elimina las copias existentes. No reescribas el historial sin coordinar la recuperación y los clones activos.
