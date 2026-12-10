# Dulces 0.9.2 — reglas candidatas de combate y recompensas

Estado: código de dominio aislado, sin conexión con Phaser, catálogo de producción, guardado ni portal. Los valores son hipótesis para pruebas, no balance aprobado. La implementación final debe reutilizar las rutas, físicas, audio y persistencia de v0.9.1.a; no duplicar motores.

## Jefes

Gólem fundido: puñetazo y onda. Gólem caramelizado: anillo de fractura e impacto de cristal. Rey de las pesadillas dulces: barrido de cetro, fractura y descarga en fase dos (45 % de vida). El reloj conserva el objetivo del aviso, no inflige daño durante la anticipación y no inicia ataques estando inactivo. El atacante lejano visible que ha causado daño recientemente puede recibir un aviso circular a hasta 600 px, con ventana de 2,5 s y daño al 75 % propuesto. Priorizar el blanco cercano que puede alcanzar el patrón actual; el contraataque no consume turno normal. El adaptador necesita colisiones y línea de visión reales, hitboxes de jefe, daño por nivel/dificultad, una aplicación de daño por actor y aviso, limpieza al reiniciar, audio y animaciones. No se ha comprobado si las arenas o el balance hacen los avisos suficientemente accesibles para 1–3 jugadores. Los valores de recuperación no se fijan como definitivos.

## Legendarios

| Clase | Candidato | Efecto |
| --- | --- | --- |
| Guerrero | Espada de azúcar quebrada | Primer impacto básico efectivo, +25 % daño cada 1,8 s. |
| Arquero | Arco de regaliz real | Tercer básico efectivo consecutivo en un blanco, +35 %; ventana de 2,5 s y recarga 1,8 s. |
| Mago | Grimorio de cacao abisal | Primer impacto especial, +15 % al blanco y hasta dos blancos adicionales visibles a 70 px con 15 % cada uno; recarga 2,2 s. |
| Invocador | Cetro de la pesadilla dulce | Básico prepara el siguiente golpe de criatura en 1,8 s, +25 % una vez, recarga 2 s; sin aumentar invocaciones. |

Los cuatro efectos pueden aportar algo ante un jefe aislado. No aplicar el bonus recursivamente; el adaptador debe proporcionar firstEffectiveHit por ejecución (para criaturas, por ataque real) y descartar blancos duplicados y muros. Los efectos de área del mago solo deben afectar blancos adicionales vivos, visibles desde impacto y distintos del primario. No retocar probabilidades, límites de criatura ni afijos globales. Conjunto Corte de azúcar, cinco piezas y bonificaciones propuestas 2/3/5 (vida, defensa y movimiento). Comprobar límites de estadísticas y comparar contra épicos equivalentes, con las armas anteriores, en jefes solitarios y grupos antes de fijar valores.

## Maestrías

- Sin una quemadura: fase 3 Heroico, sin daño de trampas ni caídas.
- Custodios de caramelo: fase 4 Heroico, 2–3 participantes, ambos cofres y sin caídas.
- Pesadilla vencida: fase 5 Heroico, sin caídas ni daño de jefe y los tres patrones normales realmente observados. No basta matar al jefe antes de fase dos. Necesita contadores nuevos explícitos y validación de su persistencia. El premio de las tres estrellas no se fija todavía.

Las pruebas aisladas verifican transiciones, objetivo congelado, esquiva, cobertura, prioridad cercana, bloqueo de ataques inactivos, recargas, marcas, límites de proc y condiciones de maestría. No simulan daño real, sonido, recompensas o victoria en juego. El registro de mundo y el handoff audiovisual siguen bloqueados. No publicar ni fusionar como v0.9.2.
