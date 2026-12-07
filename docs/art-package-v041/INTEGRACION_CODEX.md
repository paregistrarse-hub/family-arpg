# Instrucciones de integración de Wildverse v0.4.1

Trabajar sobre `codex/wildverse-v0.4.1`, PR #5, partiendo de su arquitectura existente. Leer AGENTS.md, GDD, GRAPHICS_ASSET_CONTRACT.md, TECHNICAL_AUDIT.md y este paquete. No modificar la jugabilidad, guardados ni desarrollar v0.5. No integrar automáticamente en main.

## 1. Instalación
- Copiar `public/` y `art-reference/` a la raíz. Conservar el manifiesto y PNG, sin regenerar diseños ni cambiar especies, colores, proporciones o estilo.
- Integrar logo y retratos en menú y selección. Respetar base URL de GitHub Pages.
- Validar todos los PNG y clips, actualizar créditos y documentar extensión del contrato.

## 2. Combate y capas
- El manifiesto v1 contiene `combatVariants[species][weapon][basic|special][east|west]`, con el mismo formato de ClipSet. Extender parser y resolvedor para admitir el catálogo opcional. Mantener compatibilidad con manifiestos anteriores y fallback seguro.
- Las variantes incluyen arma y a veces efecto dibujado. No aplicar capa de arma ni efecto de lanzamiento duplicado sobre ellas. Los básicos son candidatos para el arma inicial; los especiales aprobados provisionalmente incluyen efectos de referencia situados a distancia fija y NO deben sustituir las áreas ni proyectiles funcionales. En el laboratorio permitir reproducir las variantes como referencia y comparar el modo modular. En juego habilitar solo variantes que no contradigan la habilidad o su dirección; si no es posible, usar la alternativa modular con feedback funcional existente. No reutilizar un efecto específico de nivel 1 como si representara correctamente todas las habilidades avanzadas.
- No rotar cuerpos laterales para simular norte/sur. Usar los clips verticales de respaldo ya aportados y sus capas; inspeccionar agarres, orden de capas y coherencia. Mantener posición real de daño, proyectiles y enemigos; anclar armas a mano, ajustar pivotes por fotograma y evitar saltos de escala. No presentar respaldo como animación artística definitiva.
- Aprovechar `MAPEO_EFECTOS.json` como catálogo de familias; no copiarlo ciegamente en skillEffects. Si procede, trasladar los PNG independientes a la representación de proyectiles, áreas, impactos o invocaciones reales, con orientación y posición correctas, evitando duplicación del feedback. Las reglas de combate siguen siendo autoritativas. Mantener efectos funcionales existentes si un recurso no es adecuado.
- Usar las poses comunes entregadas y conservar último fotograma de fall hasta revive. Comprobar continuidad caída/resurrección. No modificar GIF originales. Para una futura separación exacta de brazos/armas o animaciones verticales de ataque nuevas se requiere trabajo artístico específico; registrar deuda explícita en lugar de simular aprobación.

## 3. Validación
- Validar carga real de PNG y extensión, errores de rutas, manifiestos inválidos y fallbacks, 16 combinaciones, 4 orientaciones, 8 estados, pausa y cambios de habilidad. Comprobar escalas, pies, pivotes, colisiones y agarres, ausencia de armas duplicadas y continuidad de estados. Revisar visualmente todas las animaciones en laboratorio y registrar las provisionales.
- Ejecutar npm ci, TypeScript, unitarias, integración Chromium, build, actionlint, npm audit y CI según AGENTS.md. Añadir regresiones para selección de variantes y capas. Repetir pruebas de guardados anteriores.
- Medir memoria de texturas y tiempos de carga: las 143 texturas suponen aproximadamente 88 MiB RGBA sin overhead. No cargar las variantes de referencia en arena normal si no se utilizan. Reutilizar caché y evitar carga duplicada; no cambiar arte por optimizar sin evidencia. Comparar modos a 12/30/60/100 enemigos; dejar GPU física como prueba del usuario si no se dispone de ella.
- Actualizar el informe técnico y la PR #5 con evidencias, lista de recursos en uso, provisionales, pendientes y resultados. No integrar main automáticamente.
