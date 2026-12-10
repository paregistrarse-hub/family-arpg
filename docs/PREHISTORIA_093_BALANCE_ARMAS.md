# Prehistoria v0.9.3 · Tarea 10 · Armas legendarias

## Método

216 ventanas de combate en Chromium 158 y Phaser Canvas: Dimetrodón alfa, Anquilosaurio ígneo y Rey de la Prehistoria × escalado de 1/2/3 jugadores × cuatro armas × dos situaciones × tres configuraciones de arma. Se usaron nivel 40, +2 de mejora, las mismas asignaciones por clase y las mismas tres tiradas máximas. Configuraciones: épico, legendario auténtico y control con las mismas estadísticas del legendario pero sin el pasivo genérico/exclusivo. Se midió daño efectivamente restado y activaciones durante 12 segundos como máximo, a 60 pasos virtuales por segundo. No se sortearon críticos para aislar las diferencias de arma.

El recinto de prueba sin obstáculos usa los actores, los PV y el escalado Aventurero de los mapas reales, el sistema de habilidades y los patrones completos de los jefes. Los demás aliados presentes no atacan: se aísla la contribución de un arma. No es una pasada completa de las fases ni una prueba de dificultad de toda la campaña. Usa habilidades base de cada clase, no todas las configuraciones que se desbloquean al 40.

## Resultado

Medianas entre los nueve casos por situación de cada arma:

| Arma | Condición probada | Daño vs. épico, condición sí / no | Solo efecto, condición sí | Activaciones cuando corresponde |
| --- | --- | ---: | ---: | ---: |
| Mandíbula de obsidiana | Básico con jefe a ≤35 % de vida / desde vida completa | +12,28 % / +4,62 % | +7,33 % | 5–7 |
| Arco del tendón titánico | Impacto a ≥65 % del alcance efectivo / cerca | +5,28 % / +1,89 % | +3,33 % | 6 |
| Crónica del cataclismo | Básico y especial sobre el mismo objetivo / especial sin marca | +12,11 % / 0,00 % | +12,11 % | 3 |
| Cetro de la progenie ancestral | La invocación alcanza al jefe a tiempo / tras los 5 s | +8,28 % / +2,78 % | +5,36 % | 3 |

36/36 ventanas favorables activaron el efecto; 0/36 desfavorables lo hicieron. Los tres jefes conservaron inmunidad antes de activarse en los 216 casos. Para la Mandíbula, dos ventanas solo alcanzaron el mismo total porque los jefes murieron. En esas dos, al pasar de épico a legendario, el tiempo de remate bajó de 9,07 a 7,93 s (Dimetrodón) y de 11,62 a 10,48 s (Anquilosaurio). El 0 % de Crónica sin marca corresponde a una configuración ya al tope del multiplicador especial; la combinación sigue aumentando daño apreciablemente.

**Decisión:** conservar parámetros por ahora. Las cuatro armas aportan ventajas que se activan al jugar de forma distinta y ninguna aventaja por su efecto fuera de su condición. El +12 % de Mandíbula/Crónica es de una ventana favorable deliberada, no una medición de DPS sostenido de una pelea completa. No extrapolar a combate Heroico/Legendario ni a una partida física con tres mandos.

## Reproducción

```sh
npm run --silent prepare:prehistoria
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/ruta/a/chromium node scripts/prehistoric-legendary-audit.mjs > prehistoria-balance.json
```

El script también puede usar el Chromium ya instalado por Playwright sin esa variable. El JSON contiene cada una de las 72 ternas y sus duraciones efectivas, incluidas las muertes anticipadas.
