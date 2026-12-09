# v0.9.1 · Alcance y legendarios contra jefes

## El mayor riesgo no viene de un legendario

En Chromium 158, probé Kraken (`agua-fase-5`) y Faraón eterno (`desierto-fase-5-heroic`), en la geometría y colisiones originales. Arranqué en la sala final, con los encuentros previos y acompañantes ya despejados, un arquero panda de nivel 24 sin equipo y solo Flecha rápida. Activé al jefe a 300 px; el arquero recorrió 161 px por una ruta con línea de visión, giró y disparó hasta 180 segundos simulados. Usé el jefe y su comportamiento habituales, pero sin simular la expedición completa ni los peligros ambientales. Heroico aquí es la fase de campaña, no el desafío normalizado de dominio.

| Revisión y distancia del arquero | Kraken | Faraón eterno (Heroico) |
| --- | --- | --- |
| `96e79de` (antes del cambio), 461 px | 0 daño en 180 s | 0 daño en 180 s |
| `6135367` (después), 461 px | Derrotado en 37,9 s, 0 avisos y 0 daño recibido | Derrotado en 87,5 s, 0 avisos y 0 daño recibido |
| `6135367`, control a 300 px | Tres avisos distintos, 102,1 de vida perdida en 30 s | Dos avisos distintos, el arquero cae en 24,1 s |

La activación inicial sigue limitada por el mapa y la proximidad: no se puede disparar al jefe antes de que exista. Pero los dos jefes son estacionarios, y sus comportamientos no adquieren al jugador por encima de 435 px. La prueba confirma una franja real sin respuesta, no solo una conjetura sobre el bot. La flecha básica tiene un alcance nominal de 450 px y puede alcanzar el borde del cuerpo del jefe con su centro a 461 px. Los básicos perforante y espectral llegan más lejos todavía. No reduje los alcances aprobados. Cualquier arreglo debe preservar el alcance y las reglas de activación, y asegurar una respuesta real a distancia sin saltarse las paredes ni convertir el combate cuerpo a cuerpo en la única opción. Aumentar la distancia de adquisición por sí solo no alarga los patrones lineales; es necesario comprobar que el ciclo ofrece al menos algún patrón capaz de alcanzar al jugador, con aviso y tiempo para esquivarlo.

## Los doce legendarios

La comparación se hace **dentro de cada clase, contra un épico equivalente**, no entre clases. Se igualan nivel, mejoras, especie, habilidades y los tres afijos al máximo para ambos; así no se atribuye al legendario la ventaja de partir de un épico flojo. La prima del legendario está en el atributo principal, incluso si su efecto exclusivo no cambia el daño al jefe. Los jefes empleados son los cuerpos/perfiles reales: Guardián, Kraken y Faraón. El banco de daño fija distancia y objetivos, no ejecuta la IA del jefe ni el peligro ambiental, y amplía la reserva de vida para que la ventana mida daño sostenido completo, sin sobre-daño de final. El objetivo adicional se sitúa alineado a 48 px detrás; no representa la colocación de todos los esbirros en partida.

**Banco de 10 s, dos semillas emparejadas (169 y 271), paso fijo de 60 Hz.** Héroe panda y arma de nivel 24, mejora +0, habilidades iniciales, +10 fuerza y poder antes de equipo, y los mismos afijos de vitalidad, defensa y energía. Mantengo ataque básico y especial cuando se puede; el invocador espera a perder las criaturas antes de renovar. Héroe a 54 px (guerrero) o 173 px (resto) del centro del jefe. Se ejecutaron 288 ventanas: 12 armas × 3 jefes × 2 composiciones de blancos × 2 rarezas × 2 semillas. La tabla muestra **mediana de la ventaja de daño al jefe aislado** en cada pareja; no incorpora el daño a los acompañantes.

| Legendario | Guardián | Kraken | Faraón | Efecto distintivo observado o confirmado en el código |
| --- | ---: | ---: | ---: | --- |
| Colmillo ancestral | +6,5 % | +6,5 % | +6,5 % | Corte extra al jefe al activar el 25 %. |
| Arco de las espinas | +2,3 % | +2,3 % | +2,3 % | Ralentiza; no añade daño. El Kraken y el Faraón no se desplazan como el Guardián. |
| Grimorio del bosque | +2,8 % | +2,7 % | +2,8 % | Salto a otro objetivo en línea de visión. |
| Cetro del espíritu ancestral | +22,2 % | +22,0 % | +22,0 % | Más criaturas (3 frente a 2 con el especial inicial); +10 % al estar ya al tope, según prueba funcional previa. |
| Espada de la marea | +6,0 % | +6,0 % | +6,0 % | Onda que también alcanza al jefe si está a ≤78 px del héroe; menos fiable si se aprovecha solo el borde de un jefe grande. |
| Arco de coral | +2,3 % | +2,3 % | +2,3 % | Perfora hacia un objetivo adicional alineado; no duplica el impacto al mismo jefe. |
| Grimorio abisal | +2,8 % | +2,7 % | +2,8 % | Pulso a otro objetivo dentro de 65 px del primer impacto, con visión. |
| Cetro de las corrientes | +10,8 % | +10,6 % | +10,8 % | Criaturas +15 % de velocidad y ataques con intervalo ×0,88. |
| Espada solar | +1,7 % | +1,7 % | +1,7 % | Arco a un objetivo adicional cercano, con 2,5 s de enfriamiento; sin bonificación directa en solitario. |
| Arco del horizonte | +2,3 % | +2,3 % | +2,3 % | Un impacto más al perforar, a 45 %; no añade golpe al mismo jefe. |
| Grimorio de las dunas | +2,8 % | +2,7 % | +2,8 % | Ralentiza esbirros; la excepción para jefes es explícita. |
| Cetro de Ra | +6,7 % | +6,5 % | +6,5 % | +12 % de daño de las criaturas; no cambia el número. |

### Lectura y próximos pasos

- **Los 12 ganan al épico probado, pero no todos se sentirán igual de legendarios en solitario.** El Cetro ancestral (+22 % aprox.) destaca con la invocación inicial; Corrientes (+11 % aprox.) y Ra (+7 % aprox.) conservan dos criaturas. No extrapolar el +22 % a una configuración que ya llega al tope de invocaciones; las criaturas también pueden caer, bloquearse y perder tiempo si el jefe se mueve.
- **Los arcos de coral/horizonte y los grimorios de salto/pulso se lucen con acompañantes.** En el banco con Faraón y un objetivo alineado detrás, el daño mediano al segundo objetivo subió aprox. +38 % (Coral), +36 % (Horizonte), +24 % (Bosque) y +20 % (Abisal). No se garantiza el mismo efecto con dispersión o paredes.
- **Para un jefe sin acompañantes, Espada solar y Grimorio de las dunas son las recompensas más situacionales.** En esta configuración, el beneficio principal para el jefe aislado es la prima de fuerza/poder, no su efecto exclusivo. El Arco de las espinas sí aplica ralentización en el banco incluso a los cuerpos estacionarios, pero no cambia su movimiento ni alarga sus avisos. Terna prioritaria para revisar sensación de recompensa en partida real, no para aumentar cifras sin comprobar diseño.
- **No cambiaría números solo por este banco.** Combatir a objetivos inmóviles, con ventana corta y dos semillas, no mide esquivas, paredes de una expedición, supervivencia, rotación con otras habilidades, esbirros muertos ni aportación del grupo. La prioridad es resolver la franja sin respuesta de jefes; luego comparar en Cooperativo y Heroico las armas más situacionales con builds de nivel 40 y control manual, antes de retocar efectos aprobados.
