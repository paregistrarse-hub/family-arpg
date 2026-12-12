# Efectos de combate de Wildverse v0.9.4.d

Se conservan los recursos S01 aprobados. Se amplía la cobertura con efectos dibujados por el motor para los ataques que no tenían animación propia. Los aliados reciben cortes de acero, fragmentos de hielo, descargas bifurcadas, raíces, flechas en descenso, sellos espirituales, espirales arcanas y proyectiles diferenciados. Los jefes de los seis mundos mantienen el contorno de peligro y ganan motivos interiores de enredadera, agua, sol/arena, caramelo, roca/magma y plasma.

- **Legibilidad:** los efectos aliados se dibujan por debajo del contorno hostil. Los motivos de jefe permanecen dentro de las áreas existentes; no se crean zonas de daño. Marcadores y sonidos conservan sus tiempos.
- **Compatibilidad:** no se añaden descargas gráficas ni se altera el guardado. Con movimiento reducido se omiten las chispas animadas y las flechas de aproximación; se mantiene la señal necesaria.
- **Prueba directa:** 12 escenarios de Phaser antes y después, con la misma semilla y los mismos objetivos. Daño por enemigo, daño notificado, maná gastado y número de criaturas invocadas coinciden. El nuevo test comprueba identidad, dibujo bajo contornos, limpieza y movimiento reducido.
- **Regresiones:** mantuvimos pruebas del Faraón y los otros jefes del Desierto, el impacto del Tiburón, los jefes móviles de Dulces, la legibilidad de Prehistoria y el cruce del Emperador. Las capturas de desarrollo se inspeccionaron en Chromium Canvas, sin afirmar resultados en el portátil físico.
