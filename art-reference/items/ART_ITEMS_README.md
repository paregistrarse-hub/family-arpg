# Wildverse v0.5 — recursos de inventario

15 iconos RGBA de 128×128 extraídos de la plancha aprobada, atlas 640×384 (5 columnas, 3 filas, orden por frame), cinco fondos/marcos reutilizables de rareza y manifiesto de referencia. Los identificadores de ranura y clase se han contrastado con el código de main.

Copiar `public/art/items/` a la misma ruta del repositorio cuando se implemente el inventario. Usar los iconos sueltos o el atlas, no ambos a la vez en Phaser. En interfaz DOM usar el PNG individual sobre el marco correspondiente. Mostrar nombre y rareza también en texto.

Las ponderaciones de rareza se aplican condicionadas a que caiga un objeto. Los iconos son categorías visuales, no identificadores únicos de objetos ni sus estadísticas. El marco se compone en tiempo de ejecución; no se generan 75 imágenes redundantes.

Los diseños comparten una estética de bosque, se reutilizan provisionalmente en todos los mundos y rarezas. No son capas de equipamiento sobre personajes; esas necesitan anclajes y variantes por especie/pose. No alterar los gráficos de personajes ya aprobados. No se ha ejecutado Phaser ni modificado GitHub.

Arte original generado con IA para Wildverse y adaptado a recursos de inventario.
