# Tierra prehistórica 0.9.3 · Peligros sin dependencias de arte

Base de integración extraída de L01 (fases y peligros), con las correcciones L02 (Tricerátops élite del Cañón, no tercer minijefe) y L03 (maestrías). Los ZIP se conservan intactos. Este cambio añade lógica comprobable y aún no registra mapas ni modifica partidas.

| Fase | Primer contrato a conectar |
| --- | --- |
| Valle de los Helechos Gigantes | Manada con aviso de recorrido y cápsula que avanza, también en diagonal. Para «Estampida intacta», tres eventos distintos, sin impactos efectivos ni caídas. |
| Pantano del Ámbar Vivo | Resina y lodo pendientes. Defensa de los tres nidos pertenece a la integración de objetivos, no al daño ambiental. |
| Cañón del Meteoro Caído | Centro fijado al mostrar el aviso; impacto y explosión breve con radios y ventanas distintos. |
| Río Magmático de la Caldera | Daño por contacto por intervalos individuales. Los puentes se declaran como zonas seguras compartidas por física y dibujo. Géiseres pendientes. |
| Trono del Rey de la Prehistoria | Reutiliza meteoritos y carriles de la manada. La Tríada es una ruta de maestría separada, no un cuarto encuentro de jefe de la campaña. |

## Adaptador de escena

- El reloj de expedición, limitado al tiempo de juego, alimenta `prehistoricCue` y `prehistoricHerdSegment`. El mapa admite tiempos, radios y daños configurados; los valores de las pruebas no fijan cifras de juego.
- Instanciar `PrehistoricHazardRun` una vez por expedición y entregar solo héroes participantes, con posición, zona e ID estable. El callback debe respetar línea de efecto e invulnerabilidad, aplicar el daño ambiental real y devolver si se restó vida. El empuje de la manada se conecta en ese callback. La reducción del conjunto Bastión primordial debe distinguir esta fuente de un ataque de jefe.
- El mapa debe dar a cada evento un ID estable. Un evento de manada se acredita solo si se observó mientras estaba activo y queda un héroe vivo en su zona cuando termina. El director invoca `forget` al retirar cada ocurrencia; los contadores solo viven durante esa expedición.
- El piloto gráfico del Valle debe demostrar terreno transitable y bordes, primer plano separado, una manada legible y una salida segura, con la cámara y el combate reales. No producir cinco variantes antes de validar ese tramo.
- Por hacer: director sembrado de meteoritos, registro de zonas y colocaciones reales, gráficos/avisos/sonido, pruebas de los tres retos completos y persistencia. Nada de este borrador habilita el portal, otorga premios o altera el guardado v14.

Prueba focal: `node --test tests/prehistoric-hazards.test.ts`.
