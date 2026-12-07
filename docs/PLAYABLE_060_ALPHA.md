# Wildverse v0.6 Alpha · Aldea del Umbral

Forma un equipo de uno a tres participantes y entra en la aldea. Las flechas o la cruceta recorren las estaciones. El portal reanuda el Bosque para ese equipo. Desde pausa, **Guardar y volver** confirma la escritura antes de salir. Si el guardado falla, el grupo sigue en el Bosque y puede reintentar. Al continuar se conserva el mapa, la vida, el maná y el botín pendiente. Una victoria permite volver directamente a la aldea o quedarse a recoger las piezas. La siguiente expedición comienza con una identidad nueva y traslada las piezas pendientes al umbral. La arena y el laboratorio siguen disponibles desde la formación del equipo.

## Oro y comercio

| Fuente | Oro por participante |
| --- | ---: |
| Baja normal | 2 |
| Araña gigante | 20 |
| Guardián | 40 |
| Cofre | 10 |
| Victoria | 25 |

El oro se acredita automáticamente junto con XP, piezas pendientes y punto de control en una transacción. Las fuentes usan las máscaras, cofres e identidad de expedición existentes. Los refuerzos temporales quedan fuera. El saldo tiene un máximo de 1.000.000.000 y los premios se limitan al espacio restante.

El mercader crea seis ofertas por participante al abrir su stock inicial. Cada rotación fija el nivel del personaje al preparar las ofertas y contiene un arma, un secundario y cuatro piezas compartidas, de rareza común o poco común. Una compra retira la oferta hasta la siguiente victoria acreditada del participante. La compra cuesta `(12 + 5 × nivel) × multiplicador de rareza` y la venta devuelve un tercio redondeado hacia abajo, con mínimo de uno. Se selecciona explícitamente el participante. Vender una pieza de rareza rara o superior requiere confirmación. Las piezas equipadas o favoritas quedan protegidas.

El herrero garantiza una mejora de +1 hasta +5. Cada grado suma un punto al atributo base del objeto y cuesta `(12 + 3 × nivel) × 2^grado actual`. Al mejorar una pieza equipada se conservan los recursos absolutos y se reajustan sus puntos de control. La mejora no cambia el valor de venta. Los precios, recompensas y bonos son provisionales.

## Partidas y recursos

El documento v8 conserva la partición de IndexedDB por perfil y punto de control e incorpora saldo, estado de stock y grado de mejora. Lee v7 y versiones anteriores con saldo cero. Las fuentes ya registradas conservan su estado y no se premian con oro retroactivo. El registro de revisión protege compras, ventas, mejoras y recompensas entre pestañas. Las exportaciones siguen siendo autocontenidas.

`public/art/village/hub.svg` y `gold.svg` son recursos originales provisionales generados para Wildverse y aportados en la preparación de la rama. Se reutilizan el arte de personaje, equipo y Bosque existente.

## Validación

Las pruebas de dominio cubren la migración, el stock, las recompensas por vuelta, los límites y la economía. Chromium verifica guardar y volver, recoger, comerciar, equipar, mejorar, reanudar y recuperar copias, junto con colisiones de escritura entre pestañas. La CI conserva capturas de la aldea y el mercader, tomadas durante el recorrido. Quedan pendientes el balance familiar y las pruebas de mandos físicos y GPU.
