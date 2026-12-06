# Balance — parámetros iniciales y pendientes

Todos los valores numéricos de balance son hipótesis ajustables salvo límites de diseño expresamente aprobados: nivel 50, habilidades en niveles 1/5/20/40, cuatro especies/clases, dos puntos libres por nivel como diseño inicial, 9 ranuras, 5 rarezas, 6 mundos, 3 estrellas por mundo. No confundir los ejemplos con datos medidos.

## XP de referencia (XP para subir al siguiente nivel)
| Nivel | XP |
|---:|---:|
|1|100|
|5|400|
|10|1000|
|15|2200|
|20|4000|
|25|6500|
|30|9500|
|35|13500|
|40|18000|
|45|24000|
|49|30000|

Interpolación/fórmula pendiente; medir XP por minuto y tiempo hasta hitos antes de fijar. No exigir repetición excesiva ni que el jugador con menos bajas se quede atrás.

## Perfil relativo inicial (1–5, no son estadísticas reales)
| Clase | Vida | Daño | Defensa | Velocidad | Alcance |
|---|---:|---:|---:|---:|---:|
| Guerrero |5|4|5|3|2|
| Arquero |3|4|2|5|5|
| Mago |2|5|2|3|4|
| Invocador |3|3|3|3|4|

Evaluar DPS sostenido y especial, supervivencia, alcance real, tiempo de regeneración, escalado de invocaciones y utilidad cooperativa. Pasivas raciales y tasas de rareza en GDD.

## Otros parámetros a validar
- Reparto de multiplicadores de vida y cantidad de enemigos para no multiplicar excesivamente el esfuerzo del grupo.
- Escalado de botín por dificultad: ponderar rarezas y normalizar, no multiplicar probabilidades de forma que sumen más de 100%.
- Límites de crítico, defensa, velocidad, maná y bonificaciones acumuladas; costes de mejoras +1 a +5 y economía de 30 objetos.
- Estrellas: condiciones claras, difíciles, no trivializables por sobre-nivel; recompensa de dulces pendiente; acceso final a 18 estrellas.
- Sincronización de nivel: conservar progresión y evitar exploits sin penalizar jugar juntos.

Registrar resultados de pruebas de 1, 2 y 3 jugadores, duración de fases, derrotas, satisfacción, uso de especiales, evolución de XP y calidad de botín. Modificar de forma controlada y documentar cambios.

## Parámetros de la arena v0.3

La configuración ejecutable está en `src/content/combat.ts`. Distancias y velocidades están en píxeles y píxeles por segundo. Los intervalos están en milisegundos.

| Clase | Vida | Maná | Velocidad | Mitigación | Crítico | Daño básico / especial | Coste especial |
| --- | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| Guerrero | 145 | 90 | 184 | 18 % | 10 % | 29 / 55 | 32 |
| Arquero | 103 | 100 | 230 | 5 % | 16 % | 22 / 52 | 34 |
| Mago | 85 | 125 | 197 | 2 % | 12 % | 28 / 72 | 42 |
| Invocador | 108 | 112 | 195 | 8 % | 9 % | 21 / 15 por impacto de criatura | 44 |

El crítico multiplica por 1,65. Se recuperan 14 puntos de maná por segundo y 4 por ejecución efectiva. Astucia acumula solo básicos efectivos y añade el 10 % del máximo cada cinco. La vida se recupera a 3 puntos por segundo tras 4,5 s sin atacar ni recibir daño. El invocador crea dos criaturas durante 7,2 s y un nuevo lanzamiento las reemplaza. Los aliados absorben daño, atraen a enemigos cercanos e intentan atacar cada 850 ms. La resurrección restaura el 35 % de la vida tras tres segundos a menos de 46 px. La distancia máxima entre jugadores activos es de 590 px.

| Arquetipo | Vida base | Daño base | Velocidad | Alcance | Aviso / recarga |
| --- | ---: | ---: | ---: | ---: | --- |
| Básico | 45 | 11 | 70 | 28 | 310 / 830 ms |
| Tirador | 37 | 13 | 61 | 220 | 730 / 1450 ms |
| Tanque | 110 | 23 | 44 | 65 | 920 / 1600 ms |
| Veloz | 31 | 8 | 128 | 25 | 205 / 570 ms |
| Embestidor | 58 | 19 | 65 | 155 | 780 / 1500 ms |
| Sanador | 42 | 7 | 77 | 140 de curación | 650 / 1550 ms |
| Invocador | 46 | 10 | 58 | 175 | 880 / 2600 ms |
| Explosivo | 31 | 26 | 97 | 64 | 900 / 1000 ms |

| Jugadores | Vida | Daño | Cantidad | Enemigos iniciales | Vida total inicial | Vida inicial por jugador |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 100 % | 100 % | 100 % | 8 | 400 | 400 |
| 2 | 160 % | 110 % | 125 % | 10 | 771,2 | 385,6 |
| 3 | 220 % | 120 % | 150 % | 12 | 1370,6 | 456,9 |

El cálculo suma la vida de los arquetipos que ocupan las posiciones iniciales y aplica el multiplicador cooperativo. Dos jugadores afrontan un 4 % menos de vida por persona, mientras que tres afrontan alrededor de un 14 % más y reciben más daño por impacto. Las cifras excluyen curación, refuerzos temporales, críticos y resurrecciones. El cálculo y las partidas automatizadas verifican los parámetros. El equilibrio requiere medir tiempos de limpieza y caídas con equipos familiares de distintas composiciones.
