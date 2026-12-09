# Dulces 0.9.2 · Primer piloto audiovisual de Praderas

**Preparación para integración, no una fase de campaña.** El piloto funciona en Phaser por la ruta de desarrollo `/lab/dulces/`. No se añade al juego, no carga la partida, no modifica guardado ni mecánicas publicadas. El estado de entrega de Dulces continúa en `blocked-content`.

| Entrada | Qué se ha conservado | Qué no implica |
| --- | --- | --- |
| [D01](../art-reference/candy-092/TERRAIN_D01.md) | 45 archivos íntegros, índice SHA-256, suelo de las cinco fases, bestiario B02, iconos/rey C01 y 32 Ogg de A02 | No da por cerrados la ambientación, las animaciones ni la mezcla |
| [E01](../art-reference/candy-092/ANIMATIONS_E01.md) | Tres atlas y sus datos, más manifiesto verificado; fuera de `public` | La embestida conserva las diferencias de armadura ya conocidas. El B02 estático es el predeterminado; E01 es solo una comparación voluntaria |
| `lab/dulces/` | Un encuentro: aviso rayado + sonido, desplazamiento, ventana de impacto y esquiva. Reproduce candidatos sin modificar sus píxeles | Geometría y tiempos del piloto no son balance aprobado; P2/P3 son referencias estáticas; no prueba coop, mandos físicos ni el encuentro definitivo |

Se verificaron los hashes de ambos ZIP frente a los índices del repositorio y los de cada uno de los 53 archivos seleccionados. Se conservan fuera del árbol los ZIP, GIF de revisión y fuentes originales. El autor del rey y la procedencia se documentan en `GRAPHICS_C01.md` y `BESTIARY_B02.md`. El piloto carga únicamente el suelo de Praderas, el atlas B02 y dos clips E01 del unicornio, una música y tres efectos A02. No incorpora gráficos previamente descartados ni trata un manifiesto de candidatos como un manifiesto de producción.

## Comprobación reproducible

- `npm ci --ignore-scripts && npm run dev -- --host 127.0.0.1`; abrir `/lab/dulces/`. Activar audio mediante gesto; flechas para moverse, espacio o botón para repetir. Con comparación desmarcada se ve B02; al marcarla se ven las poses de E01 con pivotes del manifiesto.
- `node --test tests/candy-pilot-assets.test.ts` comprueba inventario, SHA y límites de texturas/atlas.
- Con Chromium instalado por Playwright, `node lab/dulces/smoke.mjs` abre su propio servidor Vite y comprueba a 1366×768 y 1920×1080: carga de recursos, indicador de audio, aviso, impacto sin moverse, esquiva por teclado y selección de E01, sin errores de red o página.
- Los 32 Ogg han pasado decodificación completa con FFmpeg. Eso y la carga sin errores del navegador no sustituyen escuchar la mezcla real.
- `npm run build` sigue sin incluir `lab/` ni `art-reference/` en `dist`.

## Lo que desbloquea el siguiente paso

1. **Arte**: pulir primero el unicornio B02 sin cambiar armadura, silueta ni posición de apoyo. Validar anticipación, paso de aviso a impacto y recuperación juntos; no aceptar un GIF aislado como validación. El suelo D01 resulta claramente repetitivo en pantalla: añadir camino y motivo de borde antes de pulir la decoración de las cinco fases.
2. **Motor**: usar las posiciones y rutas candidatas de `maps-candidate.json` como entrada de prueba, no como mapas ya registrados. Conectar movimiento, colisiones y avisos al juego real en una fase aislada, con héroes reales y 1–3 jugadores. Medir a igual cámara y carga, incluida visibilidad de la embestida cuando hay efectos aliados. No abrir el portal ni tocar guardado hasta que la fase pase.
3. **Cierre**: expandir a cinco fases solo tras el piloto jugable de motor. Quedan dos minijefes, Rey, progresión, botín, estrellas y la matriz de rendimiento, memoria, audio y hardware de [validación](DULCES_092_VALIDATION.md). Integrar sobre la revisión estable vigente sin perder los cambios posteriores a 0.9.1.a.

La rama de integración tiene como destino `development/v0.9.2`, no `main` ni GitHub Pages. No reemplazar D01/E01 por revisiones nuevas hasta comprobar qué archivos conservan sus hashes y qué candidatos cambian de estado.
