# Wildverse v0.9.3 · Validación de publicación

La integración técnica y jugable se consolidó en `development/v0.9.3` mediante la PR #32. El árbol de juego coincide con el de la CI #125. Esta preparación de publicación actualiza el título, la versión y la documentación, y añade una prueba reproducible del build. No añade cambios de estadísticas, contenidos ni dependencias.

- [Integración](PREHISTORIA_093_INTEGRACION.md) · [Guardado y progresión](PREHISTORIA_093_PROGRESION.md) · [Equilibrio y calidad audiovisual](PREHISTORIA_093_CALIDAD.md) · [Rendimiento y memoria](PREHISTORIA_093_RENDIMIENTO.md).
- En Chromium 158, el build de producción bajo `/family-arpg/` abre el Valle después de restaurar una copia sintética v14 con Dulces completado. El guardado pasa a v15. A 1366×768 y 1920×1080, el teclado y dos mandos simulados mueven a sus tres héroes, se guardan las posiciones y se reanuda el mismo recorrido al volver desde la aldea. No hubo errores del navegador ni recursos fallidos.
- La validación no certifica el hardware familiar. Permanecen registrados el patrón repetido del suelo del Cañón y la deriva residual de memoria nativa medida después de cien retornos. Los candidatos L05C y S01, la revisión SEC01 y la optimización transversal no forman parte de esta publicación.

```sh
npm run build
node scripts/check-prehistoric-release.mjs
WILDVERSE_RELEASE_URL=https://paregistrarse-hub.github.io/family-arpg/ node scripts/check-prehistoric-release.mjs
```

La última orden usa un perfil temporal en un contexto Chromium aislado. No toca una partida o sesión familiar real.
