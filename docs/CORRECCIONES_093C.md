# Correcciones acumulativas v0.9.3.c

Base: `3dde2da` (Agua, Dulces y Desierto ya publicados). Se preserva
la integración de esos mundos y se incorpora la revisión de Prehistoria
(`5d4694d`), resolviendo únicamente las zonas de código compartido.

- **Aldea:** iconos, inventario y atributos bajo Campañas a la derecha.
  Prueba con tres personajes y las cinco campañas en 1920×1080, 1366×768,
  1366×640, 1093×614, 1280×560 y 1024×520. Comprueba el desplazamiento
  del documento y de la aldea y que sus controles no queden fuera.
- **Derrotas:** ocho enemigos del Desierto y seis de Agua se deshacen en
  fragmentos (arena, piedra, tela, espuma o burbujas). Se conservan
  silueta, escala, orientación, duración y fotogramas de combate.
  El atlas corregido sustituye al original tras cargar, sin mantener
  otra copia de la textura durante la partida. Se conservan las caídas
  diferenciadas del Tiburón, Kraken, Bosque, Dulces y Prehistoria.
- **Prehistoria:** movilidad tras activación, avisos fijos durante ataques,
  colisiones que no permiten empujar a los jefes y puertas alineadas.
  Los límites de dificultad, recompensas y condiciones de maestría no cambian.
- **Compatibilidad:** guardado v15 sin migración nueva; Espacio no se incluye.

Las pruebas de navegador pueden simular dos mandos. No sustituyen una partida
con el portátil y los mandos físicos de la familia.
