# Dulces 0.9.2 — C01 equipo y reposo del rey

El paquete externo Wildverse-v0.9.2-graficos-C01.zip (3 028 501 bytes) incluye 37 archivos, con PNG independientes, atlas JSON hash, originales, preview y SHA256SUMS. [Índice C01](graphics-c01-index.json). SHA-256 del ZIP: 075d2b268cf36bcd7d75d585e7ac9f95c62eda0cecda466c33fcb55b02e73c7f.

- 4 iconos legendarios: espada, arco, grimorio, cetro. 5 iconos Corte de azúcar: casco, armadura, guantes, botas, cinturón. No son capas de equipo visible. 64 y 32 px, RGBA, nearest-neighbor; inspección a ambas escalas. Atlas 256×192 y 128×96; 192 KiB y 48 KiB de RGBA teórico respectivamente. Cargar solo tamaño necesario.
- Rey de las pesadillas dulces: seis poses diferentes de reposo frontal derivadas del diseño aprobado, 256×256 px por celda, apoyo y pivote (128,200), 110 ms por fotograma. Atlas 768×512 (1,5 MiB RGBA teórico), sin rotación ni recorte. No es marcha, ataque o derrota; aún falta validación perceptiva y a escala en el motor.
- Verificadas regiones aisladas, alfa, márgenes, correspondencia exacta de celdas, seis poses distintas y apoyo constante, transparencia del GIF de preview y CRC del ZIP. No equivale a conformidad completa de animación ni aprobación de rendimiento real.
- Procedencia del rey confirmada por el usuario: lo generó en otro hilo de ChatGPT. Registrar fuente como creación del usuario mediante IA. No cambiar los otros modelos B02 ni los efectos de combate.
- Los intentos de generación de terreno y props produjeron láminas de catálogo no conformes, descartadas. Siguen pendientes los cinco terrenos modulares, objetos, VFX, clips restantes y variante del gólem. No registrar ni publicar arte provisional como mundo completo.

Los binarios siguen en el paquete externo, no en GitHub: el conector no recibe archivos del contenedor directamente. El índice es trazabilidad, no entrega ejecutable. No cargar ZIP ni originales en dist. No cambiar main, guardado ni versiones anteriores; PR #25 permanece en borrador. CI de B02 verificada: 125 pruebas unitarias, 48 de navegador, benchmark sin fallo (48357548704, 48357548618).
