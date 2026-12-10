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

La v0.4 interpola linealmente entre estos hitos y redondea a la unidad. Medir XP por minuto y tiempo hasta hitos antes de fijar. No exigir repetición excesiva ni que el jugador con menos bajas se quede atrás.

## Perfil relativo inicial (1–5, no son estadísticas reales)
| Clase | Vida | Daño | Defensa | Velocidad | Alcance |
|---|---:|---:|---:|---:|---:|
| Guerrero |5|4|5|3|2|
| Arquero |3|4|2|5|5|
| Mago |2|5|2|3|4|
| Invocador |3|3|3|3|4|

Evaluar DPS sostenido y especial, supervivencia, alcance real, tiempo de regeneración, escalado de invocaciones y utilidad cooperativa. Pasivas raciales y tasas de rareza en GDD.

## Progresión acuática v0.9

Los cinco premios de victoria de Aventurero dan 740, 990, 1 240, 1 490 y 1 740 XP. Desde nivel 8 sin XP acumulada, completar las cinco fases entrega 11 281 XP sin cofres y alcanza el nivel 16. Cada punto de control, cofre y recompensa ganada conserva su registro. Consulta la comparación con equipo común y poco común para las cuatro dificultades. [Calibración](PLAYABLE_090_PORTALS.md#calibración)

## Otros parámetros a validar
- Reparto de multiplicadores de vida y cantidad de enemigos para no multiplicar excesivamente el esfuerzo del grupo.
- Escalado de botín por dificultad: ponderar rarezas y normalizar, no multiplicar probabilidades de forma que sumen más de 100%.
- Límites de crítico, defensa, velocidad, maná y bonificaciones acumuladas; costes de mejoras +1 a +5 y economía de 30 objetos.
- Estrellas: condiciones claras, difíciles, no trivializables por sobre-nivel; en Dulces, tres estrellas otorgan +5 % de velocidad de movimiento por perfil, acumulable con Corte de azúcar y excluido de las maestrías normalizadas; objetivo global: acceso final a 18 estrellas.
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

## Progresión y atributos v0.4

`src/content/progression.ts` centraliza la curva, las recompensas, el crecimiento, los coeficientes y los límites. Cada baja inicial otorga entre 20 y 44 XP y la victoria otorga 85 XP adicionales. Un encuentro de ocho enemigos otorga 315 XP por participante. No se reparten fracciones ni se pierde XP por caer. Los refuerzos temporales no conceden XP. Los reinicios conservan el registro de lo premiado en el encuentro. A nivel 50, el progreso de XP queda en cero.

Los atributos se muestran con base 10. Los bonos efectivos son `floor((nivel − 1) × crecimiento de clase) + puntos asignados + modificadores`. Los modificadores son una entrada reservada en el cálculo. Cada nivel ganado concede dos puntos libres y cada atributo acepta hasta 30 puntos libres. Redistribuir devuelve los puntos asignados.

| Clase | Vitalidad | Fuerza | Poder | Defensa | Energía | Agilidad | Suerte |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Guerrero | 1,25 | 1,05 | 0,65 | 0,85 | 0,45 | 0,55 | 0,40 |
| Arquero | 0,70 | 1,15 | 0,80 | 0,40 | 0,60 | 0,85 | 0,65 |
| Mago | 0,50 | 0,80 | 1,20 | 0,30 | 1,00 | 0,55 | 0,55 |
| Invocador | 0,85 | 0,65 | 1,00 | 0,55 | 0,85 | 0,55 | 0,55 |

| Estadística | Efecto por punto de bono | Límite |
| --- | --- | --- |
| Vida | +1,8 PV | 360 PV |
| Daño básico | +1,6 % del daño base de habilidad | ×2,45 |
| Daño especial, incluidas invocaciones | +1,8 % del daño base de habilidad | ×2,45 |
| Mitigación | +0,5 puntos porcentuales | 60 % permanente |
| Maná | +1,4 PM | 300 PM |
| Reducción de recarga | +0,7 puntos porcentuales | 35 % |
| Probabilidad de crítico | +0,4 puntos porcentuales | 48 % |

Vida y maná se redondean. Furia de acero suma 12 puntos porcentuales de mitigación mientras dura. Fortaleza reduce otro 10 % del daño resultante. La recarga efectiva es la recarga base multiplicada por uno menos la reducción de Agilidad. Los elementos con varios impactos comparten una ejecución a efectos de maná y Astucia. Consulta el [catálogo de habilidades](SKILLS.md) para el detalle de costes, daño, velocidades, duraciones y efectos secundarios.


## Bosque encantado v0.4.2 Alpha

Cada participante recibe 110, 165, 220, 375 y 285 XP al completar los cinco encuentros, más 230 XP por ganar la aventura. Una primera vuelta completa suma 1.385 XP. El equipo llega al nivel 5 tras la Araña gigante y al nivel 6 tras la victoria si empezó en nivel 1 con 0 XP. Los enemigos temporales y las oleadas intermedias no otorgan XP propia. Los aliados en pie recuperan el 62 % de vida y el 42 % de maná máximos entre oleadas. El equipo se recupera por completo al iniciar el siguiente encuentro. Durante el Bosque, los aliados en pie recuperan además un 7 % de vida máxima por segundo tras 1,75 s sin recibir daño.

Las oleadas normales añaden un arquetipo por participante adicional. La vida por enemigo usa un factor cooperativo de 1/1,48/1,88 y el daño 1/1,10/1,18, sobre los multiplicadores propios del encuentro. La vida de jefes usa 1/1,85/2,64. Las pruebas y las limitaciones de duración se registran en [Bosque Alpha](BOSQUE_ALPHA.md).

## Exploración v0.4.3

El recorrido principal conserva las recompensas de zona y victoria de v0.4.2. Los cuatro cofres de exploración reparten 75, 90, 110 y 125 XP a cada participante. El recorrido principal suma 1.385 XP y una vuelta con los cuatro cofres suma 1.785 XP. Las recompensas se acreditan una vez por vuelta. Las patrullas opcionales tienen función táctica y de exploración.

Las patrullas se activan al entrar en línea de visión a 325 px. Hay hasta dos activas a la vez, con un intervalo de entrada de 2,2 s y como máximo una opcional activa. El siguiente punto de control restaura al equipo. La mazmorra mantiene el escalado cooperativo de la Alpha y aumenta gradualmente la vida de las patrullas de exploración. El Guardián usa 3.600 PV base y conserva sus dos fases. En solitario, su recuperación entre ataques dura un 50 % más. [Pruebas y duración](MAZMORRAS.md)

El contraste normalizado de v0.9 abarca un trío con Guerrero, Arquero e Invocador, un dúo con Arquero y Mago y la costa con cada clase en solitario. Se mantuvo el balance del Bosque y se redujeron la vida y el daño de las patrullas de la costa para mejorar la transición. [Datos y metodología](PLAYABLE_090_PORTALS.md#calibración)

## Revisión de potencia legendaria v0.9.1

Cada legendario conserva los tres atributos adicionales y su efecto exclusivo. Los tres afijos efectivos toman el máximo del rango de su nivel (2 + floor((nivel - 1) / 8)); el atributo principal recibe además esa misma cantidad. A igual tipo, nivel y grado de herrero, supera el presupuesto total máximo de un épico en esa prima. La selección de atributos, probabilidades y límites de combate se conservan; una pieza de mayor nivel, mejorada o con atributos más adecuados puede seguir siendo preferible según la configuración. La regla se aplica también al equipo previamente guardado sin reescribir los valores de sus afijos. Pendiente evaluar DPS y utilidad situacional de cada efecto con partidas reales.

Dos efectos del Bosque mantienen utilidad con habilidades avanzadas: el Grimorio añade un salto de 45 % a Descarga eléctrica tras la cadena normal, respetando visibilidad y objetivos distintos; el Cetro concede +10 % daño a las invocaciones cuando la habilidad ya invoca tres o más criaturas, en lugar de quedar inactivo. No aumenta el límite de aliados.

## Alcance de ataques a distancia (playtest familiar v0.9.1)

Aumentar los alcances de los proyectiles de arquero a 390–500 unidades, los del mago a 340–380 y los del invocador a 300–360. Ajustar también selección de objetivos de las habilidades de área a distancia (300–360), cadenas del mago (300/350) y onda del guerrero (280). Mantener velocidad de vuelo, daño, cadencia, maná, radios de área, saltos secundarios, colisiones y semiguiado con adelanto limitado. No cambiar ataques cuerpo a cuerpo ni alcance de persecución de invocaciones. Los jefes siguen apareciendo al activar el encuentro; tras ello se puede retroceder para aprovechar la distancia. Cifras provisionales pendientes de probar contra jefes reales y en cooperativo. El mayor alcance aumenta el tiempo de vuelo: medir rendimiento en sesión real si hay muchas ráfagas simultáneas.
