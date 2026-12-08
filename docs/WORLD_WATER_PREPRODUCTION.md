# Mundo de agua — preproducción v0.9 (propuesta)

Estado: diseño preparatorio, no implementado ni aprobado en detalle. No modificar main, ni la rama de estabilización v0.8. Integrar tras su validación, reutilizando arquitectura y dirección artística resultantes.

## Contrato de contenido
GDD: mundo 2, niveles recomendados 9–16, cinco fases, ajolotes obligatorios, temática acuática/pirata, Kraken maldito como jefe final. Cuatro dificultades y tres desafíos de maestría por mundo. Objetivo de contenido: conjunto exclusivo y cuatro legendarios (uno por clase). El GDD indica 6–8 tipos de enemigos y dos minijefes; el catálogo de seis diseños acordado anteriormente cubre cuatro normales, un minijefe y un jefe. Se propone resolver la diferencia con un segundo minijefe basado en una variante élite del cangrejo, y decidir si ampliar los tipos normales después de evaluar el primer mundo. No se altera el GDD.

## Dirección del mundo
Exploración de costas, arrecifes y ruinas sumergidas con caminos transitables, sin añadir sistemas de oxígeno/natación o controles nuevos. Fantasía marina misteriosa, turquesa, azul profundo, coral y dorado. El personaje conserva su modelo, escala y reglas. Las zonas transitables y las barreras deben ser distinguibles y orgánicas; no usar rectángulos planos ni separar zonas por colores sin transición. Texturas y decoración reutilizables con variantes por fase, capas estáticas, orden de profundidad, lectura limpia de combate. Música y efectos propios, reutilizando el mezclador actual.

## Cinco fases (nombres y objetivos provisionales)
| Fase | Nivel orientativo | Entorno | Objetivo distintivo |
|---|---:|---|---|
| 1. La costa de los ajolotes | 9 | Playa y charcas, raíces de manglar | Explorar y abrir paso a la expedición; aprender señales acuáticas |
| 2. El arrecife luminoso | 10 | Coral, arena, anémonas, peces | Buscar cofres en ramales y superar tiradores y sanadores |
| 3. El puerto naufragado | 12 | Muelle, barco varado y restos de carga | Defender un punto ante oleadas; cangrejo capitán como variante élite propuesta |
| 4. La fosa del tiburón | 13–14 | Caverna marina, algas, roca y bioluminiscencia | Superar embestidas anticipadas y derrotar al tiburón mutante |
| 5. El templo del Kraken | 15–16 | Ruinas, columnas, tentáculos y cristales | Combate final con fases, avisos y ventanas de vulnerabilidad |

Las rutas, recompensas y duración objetivo deben calibrarse con datos de juego real, no fijar HP/XP arbitrarios antes de la auditoría. Conservar opción de repetir, rutas secundarias, secretos, checkpoints, dificultad y guardado. No exigir composiciones concretas de clase; probar 1, 2 y 3 jugadores.

## Bestiario base y necesidades de arte
- Ajolote (soldado): coral/rosa, branquias reconocibles, ataque cercano.
- Pez arquero (tirador): cuerpo ágil, proyectil distinguible.
- Medusa mágica (chamán): tentáculos, señales de curación e invocación.
- Cangrejo (tanque): caparazón, pinzas, carga avisada.
- Cangrejo capitán (propuesta variante élite/minijefe): distintivo de silueta y patrón, no mero cambio de color.
- Tiburón mutante (minijefe): aleta/silueta marcada, embestida y ataque de área.
- Kraken maldito (jefe final): silueta monumental y tentáculos; patrones legibles, dos o más fases. Evitar ocultar a los jugadores.
Los cuatro normales y dos jefes únicos siguen el catálogo previo. Validar si hacen falta enemigos piratas adicionales según GDD y coste.
Entregar por entidad reposo, movimiento, ataque, muerte; señales de ataques especiales, pivotes/escala, transparencia, atlas y manifiesto compatible. Animación y diseño definitivos se evaluarán a tamaño real; evitar reinterpretar héroes existentes.

## Propuestas de maestría
- Habilidad: esquivar trampas/ataques señalizados en una ruta normalizada.
- Cooperación: defender barco o puesto sin caída de jugadores (oleadas; GDD propone 10, ajustar tras pruebas).
- Dominio: dos capitanes simultáneos (propuesta GDD), sujeto a implementación del segundo minijefe.
Bono propuesto por tres estrellas: +5% velocidad de ataque, conforme al GDD; validar combinación con el +5% vida de Bosque y la cadencia del audio. No cambiar balance de Bosque. Usar normalización para impedir trivialización, sin XP/oro/botín de desafío.

## Recompensas (conceptos, no cifras cerradas)
Conjunto del Arrecife ancestral; cuatro legendarios temáticos: espada de marea, arco de coral, grimorio abisal y cetro de las corrientes. Diseñar efectos y presupuesto de poder tras auditoría; no duplicar habilidades raciales ni invalidar botín del Bosque prematuramente. Conservar niveles, requisitos, inventario, comercio y guardados.

## Catálogo de producción artística
1. Base de arena húmeda, roca sumergida, suelo de coral, tablones y mosaico de ruinas; variantes repetibles y transiciones orgánicas, bordes y esquinas.
2. Algas, corales, conchas, rocas, anémonas, columnas, ánforas, anclas, restos de naufragio, cristales, vegetación baja y alta, agua superficial, espuma y sombras.
3. Atlas de enemigos y aliados invocados según clase existente, avisos de ataque y efectos marinos.
4. Cofres, santuarios, puertas y portal con estados visibles; conservar lenguaje de interacción del Bosque.
5. Iconos de conjunto/legendarios y música original de exploración y jefe acuático; evitar duplicar SFX generales.
Preparar referencias visuales y atlas por escena, no un gran fondo rígido. No generar todos los fotogramas antes de aceptar la dirección visual a escala de juego. Pruebas de legibilidad y rendimiento en GPU real quedan para la integración.

## Integración futura
Primero un corte vertical de la fase 1, a partir de v0.8 estable, con registro genérico de mundo/mapas/roles/progresión y pruebas de regresión de Bosque. Acordar condición de desbloqueo del segundo mundo, tratamiento de grupos de niveles mixtos y migración antes de implementar. Después incorporar fases 2–5, desafíos, botín y dificultad. Medir costes y validar en familia antes de replicar el patrón a los otros cuatro mundos. No bloquear ampliación por retoques menores no críticos.
