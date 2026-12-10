# Wildverse · Tierra prehistórica 0.9.3 · Tarea 10

## Equilibrio y jugabilidad

La prueba de maestrías recorre Phaser a paso fijo con semilla 169. Solo ejecuta órdenes disponibles para jugadores (movimiento, básico y especial). Conserva los niveles, enemigos, daño, reglas y colisiones reales: nivel 40 normalizado por el juego, sin equipo ni maestrías, sin XP ni botín del desafío. Las victorias se comprueban con el evaluador de campaña, no contando solo que cayó el último enemigo.

| Maestría | Tamaños acreditados | Resultado |
| --- | --- | --- |
| Estampida intacta | 1, 2 y 3 | Tres manadas vistas hasta que terminan, cero impactos y cero caídas. |
| Defender los tres nidos | 2 y 3 | Seis oleadas, tres nidos conservados, Dimetrodón derrotado y cero caídas. Repetido con semilla 257. |
| Tríada ancestral | 1, 2 y 3 | Dimetrodón, Tricerátops élite y Anquilosaurio en orden, sin caer y sin recarga artificial. |

- **Valle:** antes podía abrirse una puerta o declararse victoria antes de que terminara la estampida obligatoria de esa zona. Se mantiene la zona activa, se señala el corredor y se indica que hay que esperar en un lateral. Solo afecta a la maestría, no a la campaña ni a la duración, daño o zona de impacto de la manada.
- **Nidos:** los 120 PV provisionales de L03 se agotaban antes de terminar las oleadas incluso con héroes normalizados que evitaban caer. Se calibró únicamente la vida del objetivo: 900 PV en dúo, 1.200 en trío, no restaurados entre oleadas. Entre las cuatro victorias de referencia hubo márgenes tan estrechos como 47/900 y 85/1.200 PV; una estrategia sin coordinación siguió sin acreditar el reto. No se quitaron enemigos, oleadas ni requisitos, ni se alteraron los héroes o las dificultades de campaña.
- **Tríada:** el siguiente rival no aparece si el equipo bloquea el centro. Ahora el HUD indica que hay que dejarlo libre; se conserva el radio seguro, el orden y la inmunidad previa a la activación.

En la campaña se comprobó el escalado de los 20 mapas/rutas a nivel de datos. En el Trono se derrotó al Rey en las cuatro dificultades, con la misma composición de tres héroes y la misma semilla, sin caídas. Aumentaron sus PV y el tiempo del encuentro:

| Dificultad | PV del Rey en trío | Segundos de combate con el Rey |
| --- | ---: | ---: |
| Aventurero | 33.792 | 95 |
| Veterano | 42.240 | 114 |
| Heroico | 54.067 | 115 |
| Legendario | 67.584 | 149 |

Los cuatro patrones reales aparecieron en los cuatro casos. La diferencia de tiempo no es lineal: cambian el aprovechamiento de aperturas y la posición. Esta prueba no valida todas las composiciones, clases en solitario ni las 20 rutas en partida completa. En la comparación audiovisual se completaron las cinco fases de cada mundo en Aventurero con un trío. Ese recorrido se hizo al nivel 40 para examinar los efectos y no sirve para concluir que un mundo sea más fácil a su nivel recomendado. Para la transición real 32–40, ver [Tarea 9](PREHISTORIA_093_PROGRESION.md).

**Legendarios.** [216 ventanas comparativas](PREHISTORIA_093_BALANCE_ARMAS.md), con tres jefes y escalado para 1, 2 y 3 jugadores. En escenarios favorables, el daño mediano superó al épico equivalente entre un 5,28 % y un 12,28 %. Las 36 ventanas favorables activaron el efecto exclusivo; ninguna de las 36 desfavorables lo hizo. Se conservan estadísticas y alcances. El paquete transversal S01 sigue fuera del alcance de esta integración.

## Lectura visual y mezcla

- En las cinco fases se comprobaron exploración, combate, animaciones de amenazas y respuesta de los jefes en el motor. Los círculos de habilidades aliadas podían tapar los bordes de estampidas, lava y ataques de jefe. Ahora los bordes quedan por encima de los efectos aliados; el relleno se conserva debajo de los héroes. El contraste también sigue visible con movimiento reducido. La repetición de las grietas del Cañón es un pulido artístico separado: L05C no sustituye al suelo actual.
- Dulces separa más el camino y el terreno decorativo. Prehistoria tiene materiales y siluetas ambientales más variados, pero un contraste natural más suave. No se cambiaron diseños ni recursos.
- Phaser y Web Audio confirmaron cambios exploración → jefe, avisos de estampida y cuatro patrones del Rex. Ahora el aviso del Rex tiene prioridad sobre impactos y otros sonidos simultáneos; el sonido de derrota del jefe se reproduce después del reinicio de la mezcla, y no queda silenciado en Pantano o Trono. Contra Dulces se comprobó el comportamiento de referencia del Rey y la música de victoria sin bucle. Medición previa al compresor: el pico del aviso del Rex pasó de −16,7 a −13,5 dBFS y se situó unos 2–5 dB por encima de los impactos comparados. No se modificaron los Ogg ni los controles del usuario.

[Tarea 11: rendimiento, memoria y 20 ciclos por fase](PREHISTORIA_093_RENDIMIENTO.md). El trabajo no fusiona ni publica y no pretende sustituir una escucha subjetiva ni una partida con los mandos físicos.

Comprobación de regresión preliminar: `benchmark:arena`, Chromium 158, Canvas, tres jugadores, 12 y 60 enemigos, frente a f79461e. El p95 de fotograma se mantuvo en 16,8 ms, pero el p99 a 60 enemigos pasó de 33 a 84 ms (58,4 → 54,2 FPS). Se ejecutaron otras pruebas simultáneamente en el entorno compartido, por lo que la diferencia no permite atribuir una regresión al parche: repetir aislado en la tarea 11. Es la arena genérica, no una medición específica de los contornos en los cinco mapas.
