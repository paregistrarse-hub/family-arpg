# Revisión de Prehistoria tras las correcciones del Desierto

Base: `a590957` (Desierto consolidado). Estos cambios se reservan para
`fix/v0.9.3.a-prehistoria-calidad`; no se mezclan con Dulces.

## Qué encontramos y qué cambia

- **Jefes fijos:** el Dimetrodón alfa, el Anquilosaurio ígneo y el Rex se creaban
  con el movimiento desactivado. Ahora se aproximan solo al estar activos y
  entre ataques. Siguen parados durante el aviso, el impacto y la recuperación;
  se conservan los patrones, daños y tiempos originales. El Tricerátops élite
  conserva su IA de patrulla y embestida. El choque circular no puede empujar a
  un jefe a un muro. Se conserva vida y posición al reanudar, si el cuerpo cabe.
- **Puertas:** sus centros originales eran correctos. La antigua señal genérica
  sobresalía ligeramente de la zona de bloqueo. Se cambia por una empalizada
  de madera y hueso con borde visible, dentro de la colisión existente. Las
  puertas desaparecen al completar la zona: se eliminan el dibujo y la barrera.
- **Bajas y proporciones:** se contrastaron ocho modelos, 42 animaciones y
  252 fotogramas de L04C. Margen alfa mínimo de ocho píxeles, sin recortes;
  las diferencias de altura/anchura corresponden a aleteos, inclinaciones,
  ataques o caídas, no a cambios en la escala de un mismo actor. En Phaser se
  comprobaron 1.524 elecciones de fotograma en las cinco fases, incluyendo ambos
  sentidos. No se sustituyeron hojas.
- **Pulido no bloqueante:** `roar` y `phase-two` del Rex comparten cinco de seis
  poses; `attack` y `slam` del Anquilosaurio comparten cuatro. Los sonidos
  y efectos de aviso son distintos. Si se retoca el arte, cambiar solo esos
  clips, mantener las celdas, el pivote, la escala y las señales de daño.
- **Maestría de estampidas:** el reto se inicia de nuevo cada vez y no restaura
  una tentativa parcial; se conserva su apertura condicionada al evento. La
  Tríada no tiene puertas por diseño.

## Comprobaciones

La regresión de geometría cubre 40 puertas en las 20 variantes. La prueba en
Chromium recorre las cinco fases de Aventurero en trío, comprueba los centros,
la retirada de los dos objetos de cada puerta y una ruta libre tras abrirse.
Mantiene el progreso de nivel 32 a 40 (112.200 XP) y los tres retos de maestría.
La prueba específica de los tres jefes reproduce inactividad, persecución con
y sin pared, estabilidad durante el aviso, contacto y reanudación. Los
mandos físicos y el rendimiento en el portátil familiar no se han probado.
