# Wildverse — dirección artística y aceptación visual permanente

Aplicable a todas las versiones, no solamente v0.7.2. La aprobación técnica y la aprobación artística son distintas. Ninguna mejora visual se declara definitiva únicamente porque carga, compila o supera tests.

## Referencia canónica
- Los cuatro héroes aprobados (tigre naranja de capa azul, mono marrón de capa roja, panda de capa verde y dragón morado de capa morada) son inmutables como modelos. La referencia de identidad es la silueta chibi que se ve en los fotogramas de `idle-east.png` e `idle-west.png`. Comprueba los píxeles y la transición en ejecución antes de aprobar cualquier hoja. El nombre del archivo carece de valor probatorio.
- Las hojas históricas `lateral.png` contienen los cuerpos estilizados rechazados. El catálogo las excluye. `chibi.png` reúne las marchas y los reposos norte y sur de la v0.8. El retrato recorta la misma celda frontal que usa el combate. Véanse decisiones por clip y secuencias de ejecución en la [entrega v0.8](PLAYABLE_080.md).
- Mantener proporciones, silueta, cara, paleta, vestuario y escala coherentes en las cuatro orientaciones, selección, retratos, aldea, inventario y juego. Especie y clase son independientes; conservar las 16 combinaciones. No sustituir un diseño completo para arreglar una animación.
- Si falta arte definitivo, usar representación del mismo modelo como solución temporal, identificarla y mantenerla como pendiente. No cerrar una incidencia gráfica que solo tiene respaldo provisional.
- Revisar los recursos reales utilizados en ejecución, incluyendo rutas y manifiestos. Los archivos aprobados que no se cargan no cuentan como integrados.

## Dirección de arte
- Pixel art de fantasía chibi, perspectiva cenital oblicua coherente, paleta rica y controlada, contraste suficiente, formas reconocibles, sombras de contacto y profundidad por Y. Evitar formas geométricas de prototipo en elementos visibles al jugador.
- Campañas: terrenos variados y continuos, caminos legibles, vegetación baja y alta, piedras, hongos, raíces, detalles de agua/luz y puntos de interés diferenciados. Reutilizar catálogo modular con distribución determinista y evitar repetición evidente, ruido y obstáculos decorativos que parezcan transitables sin serlo. Decoración no debe ocultar jugadores, enemigos, proyectiles, botín o señales.
- Aldea: arquitectura, edificios y zonas funcionales reconocibles, ambientación viva, coherencia con el bosque y clara jerarquía del portal, herrero y mercader. No parecer panel administrativo.
- Interactivos: cofres proporcionados y reconocibles, cerrados/abiertos; checkpoints temáticos con estado activo/inactivo inequívoco; invocaciones animales aliadas, no bolas con ojos. No cambiar reglas de combate por un cambio de arte.
- Interfaz: aprovechar el viewport completo, composición y tipografía legibles a distancia de monitor; HUD compacto y contextual, iconografía coherente; menús con mando y teclado sin foco accidental tras combate. No estirar pixel art ni ocultar información imprescindible.
- En cada mundo nuevo, exigir el mismo nivel de acabado antes de ampliar contenido. No copiar sin adaptación el terreno, bestiario o ambientación de otro mundo.

La plaza de v0.9 compone seis marcos originales sobre un fondo con mercader y herrero. Los portales disponibles iluminan el suelo y animan ocho celdas dentro del marco. Las etiquetas, los candados y las insignias HTML comunican el estado. Con movimiento reducido se usa la primera celda. [Evidencias a ambas resoluciones](evidence/portals-090/README.md)

## Entregables y aceptación
- Comparar antes/después en capturas de la aplicación real con el mismo escenario, zoom y equipo, a 1366x768 y 1920x1080. Para animación, aportar secuencias o grabación: fotogramas estáticos no prueban continuidad. Mostrar al menos una vista de exploración y combate con tres jugadores y una vista de cada pantalla afectada.
- Comprobar la identidad de las cuatro especies en selección, menús y cuatro direcciones de movimiento, además de ataques, daño, caída y resurrección si se tocan. Comprobar armas y anclajes en las 16 combinaciones cuando corresponda.
- Registrar en la PR qué se sustituyó, qué se conservó, qué es provisional, autoría/licencia, capturas y pruebas. Si los recursos no cumplen la referencia, excluirlos en lugar de rebajar el criterio.
- Validar alfa, límites, pivotes, recortes, IDs y tamaño de atlas según GRAPHICS_ASSET_CONTRACT.md; mantener texturas por escena, recursos ligeros, sin cargas redundantes y rendimiento estable. Medir cuando cambie la carga o el renderizado; no ejecutar benchmarks generales por simples cambios de documentación.
- La CI debe pasar antes del merge y el despliegue de Pages debe confirmarse después. La calidad visual se evalúa separadamente y la partida real queda como validación final de diversión, fluidez, mandos físicos y acabado.
- No introducir cambios de arte fuera del alcance que interfieran con otra rama activa. Mantener recursos artísticos separados del código mientras haya trabajo paralelo; integrar mediante PR revisable. No regenerar diseños aprobados ni pedir aprobaciones intermedias de cada fotograma: agrupar las evidencias y presentar pendientes reales al final.
