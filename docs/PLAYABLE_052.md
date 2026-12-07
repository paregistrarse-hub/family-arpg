# Wildverse v0.5.2 · Botín avanzado y cooperación

El Bosque mantiene sus recompensas personales y sus identificadores por expedición, fuente y personaje. Desde nivel 1 puede caer el arma legendaria de la clase del participante. La probabilidad base de rareza, dado que cae una pieza, usa pesos 50/28/15/6/1. En las bajas principales de jefe se cambia el último peso a 5 (~4,8 % de las piezas caídas). Se mantienen las probabilidades anteriores de caída y la victoria conserva el peso normal. Una pieza legendaria tiene tres afijos y un efecto real.

| Arma | Efecto provisional |
| --- | --- |
| Colmillo ancestral | Primer enemigo alcanzado por cada básico, 25 % de probabilidad de corte adicional al 45 % del daño si sobrevive al impacto inicial. |
| Arco de las espinas | Primer impacto de flecha básica, ralentización del 25 % durante 1,4 s si sobrevive. |
| Grimorio del bosque | Primer impacto de un proyectil básico, un salto con el 45 % del daño a otro enemigo visible a menos de 100 px. |
| Cetro del espíritu ancestral | Una criatura adicional si la habilidad invoca menos de tres. Conserva el máximo y la sustitución de la habilidad de cuatro aliados. |

Los impactos adicionales usan el mismo registro de daño y de bajas. Un proc solo se puede resolver una vez por ejecución y nunca se invoca a sí mismo. La invocación usa las mismas posiciones válidas, duración y sustitución del último grupo de aliados del personaje.

**Guardián ancestral.** Casco, armadura, guantes, botas y cinturón reutilizan sus iconos con un distintivo ◆. Los cofres y bajas principales de jefe que conceden una pieza no legendaria tienen un 18 % y un 26 % de probabilidad respectiva de seleccionar una pieza del conjunto. Llevar 2/3/5 piezas distintas acumula +8 de vida máxima, +4 puntos porcentuales de defensa y +0,75 puntos de vida por segundo durante la recuperación normal. Los límites de atributos y la conservación de vida absoluta al equipar se aplican también a estos bonos. El inventario indica el progreso, los bonos activos y los cambios de estadísticas.

**Transferencia local.** En formación con un grupo válido o en pausa, selecciona una pieza de la mochila, el destinatario y confirma. Si la pieza es favorita, quita primero esa marca. Dos mochilas se actualizan en una sola transacción confirmada antes de anunciar el éxito. Se conserva el mismo ID, nivel, rareza, conjunto y afijos. Se aplican las restricciones de clase y nivel al equipar. La operación rechaza mochilas llenas, objetos equipados y escrituras de revisiones obsoletas.

El guardado y la exportación siguen usando v7. El conjunto usa un campo opcional y las partidas anteriores se cargan sin migración adicional. Las capas corporales, el secundario de mago y el de invocador conservan sus identificadores y recursos. Las cifras se ajustarán con partidas familiares.

## Validación

Las pruebas de dominio cubren pesos, restricciones y afijos de los cuatro legendarios, bonos del conjunto, vida absoluta tras equipar y transferencias entre perfiles. En Chromium se comprueban los cuatro efectos con un combate reproducible y un legendario que cae de un cofre en el recorrido del Bosque. El flujo cooperativo comprueba equipar, transferir con mando simulado, recargar y rechazar la escritura de una segunda pestaña. Quedan pendientes el balance con jugadores y la validación con mandos físicos.
