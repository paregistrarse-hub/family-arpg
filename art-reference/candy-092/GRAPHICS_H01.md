# Dulces 0.9.2 — H01 derrota y reproducción por fases

H01 añade una derrota candidata de gominola, seis poses distintas, 128×128 por celda, pivote (64,100), escala constante y último fotograma tumbado. Atlas RGBA 384×256, comprobación de márgenes, hashes, celdas y CRC. Los ojos, sombreado y perspectiva difieren del B02; no sustituir el original ni declarar el set terminado. Procedencia ChatGPT. El mago de la siguiente generación devolvió otro catálogo y se excluye.

Paquete externo [índice H01](h01-delta-index.json): Wildverse-v0.9.2-delta-H01.zip, 63 230 bytes. Transferir únicamente cinco archivos a candidates-H01 con hashes verificados. El PNG no está en GitHub en esta revisión; G01 sigue separado.

Se añade un reloj puro de presentación (candidate-timing.ts) para clips de duración variable, bucle y pose final sostenida. El laboratorio de Phaser consume el reloj sin alterar tiempos de combate: la embestida E01 usa índices 0–1 en anticipación, 2–3 durante impacto y 4–5 en recuperación, en lugar de animar reposo durante el aviso y desalinear los fotogramas de anticipación. Las duraciones de combate permanecen 1550/450/900 ms y las hitboxes son las existentes. No se toca el motor productivo, ni se afirma que el arte candidato esté aprobado. Cuatro pruebas nuevas para límites, bucles, pose final y correspondencia temporal. La CI debe verificar la reproducción y el smoke existente.

Pendiente: cinco derrotas, reposos/marchas faltantes, revisión de coherencia y orientación, efectos separados, variante de gólem y entorno adicional; integración de la campaña y aceptación. No publicar ni fusionar main. Sin Codex.
