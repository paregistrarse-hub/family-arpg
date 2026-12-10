# Wildverse · Tierra prehistórica 0.9.3 · Tarea 8
El portal de la aldea se abre solo si todos los perfiles participantes terminaron Dulces en Aventurero. Cinco mapas, cuatro dificultades con avance secuencial (20 rutas); la Tríada es una ruta de maestría separada. No se abre Planeta. La versión publicada no se modifica desde esta rama.

## Contratos de integración
- L01–L03 fijan fases, peligros, botín y maestrías. L04C prevalece en identidades: Pteranodón, Dimetrodón, Gallimimus diminutos y Tricerátops élite, no tercer minijefe de campaña. Los jefes apagados no se pueden apuntar ni dañar. La lógica de combate es independiente del tiempo de atlas y de los avisos sonoros.
- L05B aporta 25 atlas y 195 recursos; L06, 10 atlas con iconos y referencias para 46 ciclos; L07, 68 Ogg. Los recursos se materializan desde los ZIP ya presentes (`npm run prepare:prehistoria`); no se duplican binarios ni se extraen archivos fuente. El extractor admite solo rutas y tipos previstos y verifica los cuatro SHA-256 de archivo completo.
- Geometría, zonas seguras, dos cofres por fase, peligros temporizados y botín usan reglas del motor independientes del arte. Los tres nidos tienen dos oleadas reales y vida propia; la Tríada no recupera vida entre encuentros ni concede botín, XP u oro. Los resultados de retos se acreditan a los perfiles participantes; no se guarda un reto a medias.
- El esquema pasa a v15 para rutas, equipo y maestría; conserva v14 y anteriores. El +5 % de defensa es relativo y con tope; no se aplica durante desafíos normalizados.

## Qué probar y qué queda
- Navegador de producción bajo `/family-arpg/`: selección del portal, carga de las cinco fases, desplazamiento y vuelta/continuación del Valle. Probeta acelerada con combate sin recorte de vida o daño, tres héroes de nivel 40 sin equipo, Aventurero: victoria en cinco fases y activación de patrones; no demuestra aún dificultad a nivel 32.
- Se han probado de forma aislada las animaciones y avisos, peligros (incluido puente sin daño), recepción WebAudio, los cuatro efectos legendarios y los nueve iconos. La probeta normalizada recorrió Estampida (tres eventos, cero impactos) y Tríada (los tres encuentros en orden), pero no acreditó estrellas por caídas. En Nidos detectó ausencia de guía cuando aún no se había activado el siguiente nido; se corrigió sin tocar daño, condiciones ni vida. Hace falta verificar partidas ganadoras de las tres maestrías y otros tamaños de grupo.
- Tras combinar las texturas en lugar de yuxtaponerlas, la revisión de capturas muestra menos juntas. En el Cañón sigue visible el patrón de grietas de `meteor-canyon/terrain/basalt-slabs`; candidata a variantes compatibles entre sí sin cambiar colisiones. No bloquea el juego.
- [Tarea 9: progresión 32–40 y persistencia](PREHISTORIA_093_PROGRESION.md). Mezcla subjetiva, fluidez, balance y prueba de mandos físicos siguen pendientes. Rendimiento y 20 ciclos en tarea 11. No publicar desde esta rama.

- [Tarea 10: equilibrio y calidad audiovisual](PREHISTORIA_093_CALIDAD.md).
