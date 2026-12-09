# Wildverse v0.9.2 — Mundo de dulces: preproducción audiovisual

Estado: especificación de producción propuesta, no implementación ni aprobación artística. Rama independiente de maintenance/v091-audit. Aplicar AGENTS.md, GDD.md, ART_DIRECTION.md, GRAPHICS_ASSET_CONTRACT.md y WORLD_RELEASE_CHECKLIST.md. El salto de calidad solicitado eleva el mínimo de acabado para este mundo; no altera los acuerdos de diseño ni los modelos de héroes. La integración principal partirá de main estable tras cerrar la auditoría v0.9.1.

## 1. Objetivo de producto

Un reino de confitería fantástica inicialmente maravilloso que se revela inquietante: contrastes de azúcar luminoso, chocolate oscuro y magia corrompida. No una recoloración de Desierto, ni un fondo de ilustración estática, ni una interfaz infantil sobre el motor anterior. El jugador debe distinguir el mundo por siluetas, materiales, composición, animación y sonido incluso sin leer su nombre.

Conservar: cuatro especies canónicas chibi, cuatro clases independientes, 1–3 jugadores locales, cámara compartida, perspectiva cenital oblicua, combate y alcance aprobados, cuatro dificultades, cinco fases, dos minijefes y un jefe final, cuatro legendarios y un conjunto, tres estrellas opcionales, acceso por perfiles tras completar Desierto en Aventurero, guardados y XP sin grind obligatorio. Nivel orientativo 25–32. Mantener patrullas obligatorias e individuos opcionales persistentes. No cambiar otros mundos, héroes ni equipos aprobados por motivos estéticos.

El GDD deja el jefe de Dulces como pendiente; recuperar el acuerdo de bestiario de la conversación del 7 de diciembre (abajo), sin reescribir GDD ni cerrar decisiones que aún no estén validadas. Los nombres de fases, variantes, patrones, recompensa de maestría y objetos concretos de este documento son propuestas hasta aceptación.

## 2. Dirección visual y cinco fases propuestas

Paleta de mundo: crema marfil, rosa frambuesa, menta fría, violeta de caramelo, cacao oscuro y oro tostado. Reservar rojos/ámbar intensos para peligro; no usar la misma combinación en decoración y avisos. Sombras cromáticas, brillos localizados, textura pixel art dibujada a escala de juego. Siluetas y materiales diferenciables en escala de grises; no usar neón en todas las superficies.

| Fase propuesta | Identidad visual y punto de interés | Mecánica candidata | Identidad musical |
| --- | --- | --- | --- |
| 1. Praderas de azúcar | Colinas de bizcocho, flores de azúcar, caminos de galleta y árboles de algodón de azúcar; arco de entrada de caramelos | Charcos de sirope señalizados; introducir el terreno sin sobrecargar | Celesta, pizzicato y flauta; motivo de bienvenida |
| 2. Bosque de regaliz | Troncos trenzados, ramas de regaliz, contrastes menta y granate; claro del Gólem de chocolate | Proyectiles legibles entre corredores y ataque del minijefe con aviso | Cuerdas cortas, clarinete grave y percusión de madera |
| 3. Río de chocolate | Puentes de barquillo, cascadas y remolinos de cacao; molino o fábrica de confitería | Corrientes/zonas calientes señalizadas; evitar cruces injustos | Arpa, marimba, pulso fluido y ambiente de chocolate |
| 4. Fortaleza de caramelo | Murallas cristalizadas, torres de azúcar quemado, patio con grietas luminosas; segundo encuentro de gólem | Ondas de fractura y zonas de impacto con rutas de escape | Metales suaves, ostinato y percusión de cristal |
| 5. Palacio de las pesadillas dulces | Salones de confitería corrompida, vitrales, columnas retorcidas, trono visible y arena ceremonial | Jefe con fases, avisos y ventanas de castigo; contraste claro con suelo | Motivo dulce transformado, cuerdas graves, campanas y percusión épica |

Cada fase debe tener un acceso, un hito intermedio y una llegada/objetivo visualmente reconocibles. Tres familias de materiales por fase, al menos dos motivos de transición entre superficies y dos hitos específicos son metas de producción, no permiso para inflar memoria. Los props compartidos se diseñan como familia modular y se combinan con piezas exclusivas. Caminos y salidas legibles con cámara y zoom reales; los objetos altos nunca deben impedir ver una amenaza o cofre. Mantener geometría y colisiones independientes del arte.

Capas: suelo modular continuo, transiciones de borde, caminos, props bajos, sombras de contacto, props altos ordenados por Y, efectos ambientales discretos y avisos de combate dominantes. Profundidad mediante composición y oclusión controlada, no parallax que desoriente en cámara compartida. Animar solo elementos visibles con presupuesto acotado: río, brillos, humo de azúcar y luces. No hacer depender el movimiento ni el hitbox de la decoración.

## 3. Bestiario: conservar las seis identidades acordadas

| Arquetipo | Diseño acordado | Señal visual y acción propuesta |
| --- | --- | --- |
| Soldado | Gominola | Cuerpo compacto traslúcido; compresión antes de salto/golpe, rebote al caminar |
| Tirador | Mago donut | Donut viviente glaseado con agujero visible, sombrero y vara de conjuro; proyectil mágico a distancia |
| Chamán | Chamán piruleta | Silueta de piruleta espiral viviente, sin sombrero ni túnica de mago; círculo de curación o invocación según estrategia existente |
| Tanque | Unicornio malvado | Cuerno, crin y cuatro apoyos claros; embestida periódica, lenta y claramente anticipada |
| Minijefe | Gólem de chocolate | Masa de bloques rotos, núcleo fundido; puñetazo, onda y recuperación |
| Jefe final | Rey de las pesadillas dulces | Monstruo real de tarta de pisos con glaseado rosa, hombros de donut, cuernos de caramelo, cereza, corona y capa. Mantener patrones y fases; adaptar el barrido a un brazo de tarta o cetro conjurado sin alterar su geometría ni avisos |

Revisión de dirección artística B02 (9 de diciembre de 2026): se aceptan el mago donut y el concepto de rey de tarta tras feedback explícito del usuario. La piruleta sustituye a la bruja para distinguir los roles. Los modelos base restantes se conservan. Véase [BESTIARY_B02](../art-reference/candy-092/BESTIARY_B02.md). No equivale a aprobación de animaciones. El usuario confirma que creó la referencia del rey mediante ChatGPT en otro hilo; procedencia registrada.

Para mantener dos minijefes sin introducir un séptimo arquetipo no aprobado, propuesta: dos encuentros del gólem con variantes de chocolate (fundido y caramelizado), no dos recolores sin diferencias de comportamiento. Reutilizar estrategia solo si tiene identidad y lectura distinta. El Rey debe poseer al menos tres ataques distinguibles y dos fases como candidato de diseño: barrido/impacto de cetro, fractura del suelo con refugios y proyectiles telegrafiados. No añadir invulnerabilidad arbitraria, ataques inevitables ni cambiar el alcance de jugadores para forzar dificultad. Validar ventanas de escape, trayectoria, muros y cámara con un jugador y con trío. Patrones, vida, daño y tiempos se calibrarán; no se fijan en esta especificación.

### Animación y composición

- Candidatos de producción: reposo respirado 4–6 cuadros, marcha 6–8, anticipación/ataque/recuperación 6–10, daño 2–3, caída 5–8 con pose final sostenida. Jefes: preparar 8–12 cuadros por ataque significativo cuando aporte movimiento real. Son objetivos de trabajo, no criterios de cantidad por sí mismos. No duplicar fotogramas para simular calidad.
- Separar cuerpo, destello, trayectoria, impacto y aviso. El cuerpo no incluye sombras duras recortadas ni efectos de pantalla. Evitar deformaciones entre poses, deslizamiento del apoyo, extremidades cortadas o cambio de escala. Confirmar continuidad con clips a velocidad real y lenta; los héroes canónicos no se regeneran.
- PNG RGBA, alfa limpio, atlas Phaser con IDs estables, sin rotación ni recorte cuando lo exige el cargador; pivotes y apoyos anotados. Páginas recomendadas <=2048 x 2048 px. Usar contrato de enemigos y terreno vigente, no asumir que el manifiesto de héroes sea el de campaña. Referencia de celda de personaje 128 px, ampliar cuando la acción lo requiera sin alterar tamaño aparente. Mantener escalado nearest-neighbor y coherencia de densidad a tamaño real.
- Efectos de amenaza: anticipación de forma legible + activación alineada a hitbox + recuperación. Color no es la única señal; patrón y borde distinguen suelo peligroso, zona segura y efecto aliado. Reducir intensidad en modo de efectos reducido.

## 4. Botín y recompensas: diseñar para ilusión y utilidad

Cuatro legendarios exclusivos, uno por clase; nombres y efectos candidatos, no aprobados:
- Espada de azúcar quebrada: impacto de fractura sobre enemigos próximos, con límite de activación.
- Arco de regaliz real: impacto adicional acotado contra objetivo marcado; útil también frente a un jefe aislado.
- Grimorio de cacao abisal: pulso de magia de chocolate con utilidad frente a grupos y objetivo único.
- Cetro de la pesadilla dulce: mejora limitada de aliados activos, sin exceder el límite de invocaciones.

Definir efecto concreto tras comprobar solapamientos con los doce legendarios existentes. Comparar misma clase, nivel, mejora y presupuesto de atributos; comprobar rendimiento frente a jefe solitario y grupo, recargas, límites y descripciones. No aumentar rarezas o probabilidades por estética. Conjunto exclusivo propuesto: Corte de azúcar, cinco piezas y bonificaciones por 2/3/5 según convención existente, sin fijar valores todavía. Iconos originales: lectura a tamaño de inventario y suelo, contorno limpio, material reconocible y fallback. Diferenciar la recogida legendaria por destello y firma sonora corta sin tapar la señal de peligro.

## 5. Estrellas y progresión

Mantener tres maestrías exigentes normalizadas: habilidad (recorrido de peligros de chocolate sin sufrir daño de trampa), cooperación (dos o tres jugadores, ambos cofres y sin caídas), dominio (Rey con restricciones de ejecución y sin caídas). Los nombres, condiciones exactas y bonificación por tres estrellas requieren decisión posterior; evitar repetir sin adaptación el reto del Faraón. No activar ni definir la recompensa final de las 18 estrellas en esta versión.

La referencia de WORLD_RELEASE_CHECKLIST.md para nivel 24 con 0 XP -> nivel 32 es 64 300 XP obligatorias. Verificar de nuevo con xpToNext de la revisión estable y repartir entre cinco fases sin duplicar recompensas ni depender de cofres/fauna. No confundir la cifra de referencia con valores aprobados. Pruebas de entrada/salida, desbloqueos, dificultad, atomicidad, reintento y migración de guardado para los cuatro mundos.

## 6. Dirección sonora: una banda sonora, no un conjunto de bucles genéricos

Motivo original breve, reconocible y reutilizado en las cinco composiciones de exploración, dos variantes de combate de jefe/minijefe y victoria. Objetivo inicial: ocho pistas originales, no veinte pistas redundantes. Variar instrumentación, armonía, ritmo y tensión. El Rey transforma el motivo de bienvenida en una versión siniestra/épica. Reservar una firma sonora propia para el comienzo de combate, transición de fase y derrota. Sin voces, conforme al GDD.

Composición instrumental candidata: 75–110 BPM en exploración, 110–145 en combate, contraste dinámico moderado. Preferir piezas de 60–120 s con desarrollo temático y loop limpio sobre 8 s repetitivos; duración ajustable al peso y al flujo. No confundir audio sintetizado de prueba con música terminada.

Ambientes: viento de azúcar, burbujas de cacao, chasquidos de caramelo, tintineos, río. Propuesta de 24–32 SFX nuevos agrupados por material, seis arquetipos, avisos, impactos, entorno, cofre/legendario, puerta, checkpoint y victoria; reutilizar los SFX globales ya aprobados cuando corresponda. Preparar 2–3 variaciones de golpes muy frecuentes cuando sean distinguibles. No reproducir sonidos decorativos a cada cuadro.

Integrar en mezclador existente, respetar volumen y gesto de navegador, recuperación de foco, silencio, prioridades, cooldowns y límite de voces simultáneas. Ambiente subordinado a música y combate; avisos de jefe/peligro audibles incluso con tres jugadores. Evitar que el ataque frecuente de un jugador monopolice el mezclador. Música sin clipping, transiciones sin salto de volumen, no reiniciar pista innecesariamente.

Entrega: Ogg Vorbis estéreo 44,1/48 kHz para música, mono para efectos puntuales si procede. Referencias de mezcla inicial (no reglas del juego): música -18 a -16 LUFS integrados, pico verdadero <= -1 dBTP; valorar SFX cortos por pico/sonoridad perceptiva y no por LUFS aislado. Comprobar loops en ejecución, niveles relativos, archivos decodificables, derechos y autoría. Medir peso, tiempo de decodificación, memoria de buffers y concurrencia. Cargar solo pistas necesarias, no toda la banda sonora al abrir menú.

## 7. Puerta de calidad y presupuesto técnico

La comparación publicada en DESERT_091.md es 58,72 FPS, 16,8 ms p95, 23,06 -> 22,26 MiB heap JS y 16,48 MiB de terreno RGBA estimado, en Chromium Canvas 2D por software. No equivale al equipo familiar ni mide GPU/audio nativos. Repetir base real tras auditoría antes de comparar.

Objetivos propuestos de aceptación, sujetos a medición reproducible:
- Tres jugadores, 1920x1080 y 1366x768, mismo zoom, renderizador, navegador, audio y carga comparable. Tres repeticiones por escenario (exploración, jefe, 60 enemigos); registrar medianas y p95/p99, no solo FPS medios. Objetivo mantener p95 alrededor de 16,8 ms en escenario equivalente; investigar cualquier deterioro sostenido >10% frente a la base, no aprobar por promedio aislado.
- Mantener terreno inicial dentro del presupuesto residente de la revisión estable; no subir globalmente los 120 px/celda por defecto. Mejorar arte por composición y densidad efectiva; cualquier ampliación necesita justificación y medida. Registrar bytes comprimidos y memoria decodificada por atlas (ancho x alto x 4 para RGBA), audio y escena.
- 20 ciclos de entrada/salida alternando mundos, con calentamiento y GC cuando disponible; registrar memoria después de cada salida, texturas, listeners, timers, audio y nodos vivos. Investigar tendencia persistente, distinguir caché y retención. No declarar ausencia de fugas a partir de una sola cifra.
- Capturas reales a ambas resoluciones: cinco escenarios, dos minijefes, Rey en dos fases, trío en combate, inventario con cuatro legendarios y portal. Añadir clips breves de cada familia de animación y un extracto de audio en partida (exploración, aviso y victoria). Una lámina conceptual no satisface esta puerta.
- Rúbrica comparativa de arte y sonido: puntuar 1–5 con referencias de Bosque/Agua/Desierto y evidencia, en identidad visual, legibilidad, profundidad/composición, continuidad de animación, impacto de combate, identidad musical y mezcla/avisos. Meta propuesta: cada dimensión >=4 y mejora perceptible sobre el mejor mundo anterior en identidad, animación y audio, sin empeorar legibilidad ni estabilidad. La puntuación humana no se deduce de tests.
- CI completa de AGENTS.md; pruebas específicas de peligros, jefe, proyectiles, cofres, maestrías, guardado, mandos simulados y audio. Validación física y artística final separadas.

## 8. Producción sin duplicar trabajo ni gastar Codex prematuramente

A. Piloto vertical: Praderas de azúcar y unicornio, muestra de terreno/transiciones, props, animación completa, un efecto de peligro, una pista y tres SFX. Revisar a escala de juego; aprobar el estándar antes de multiplicar cinco fases. B. Completar los cinco biomas y bestiario conforme al piloto. C. Producir cuatro legendarios, conjunto, interactivos, efectos, portal y audio. D. Empaquetar en art, con manifiestos, referencias de mapas, licencias, inventario de archivos y SHA-256; validar sin motor y conservar fuente/candidatos fuera de dist. E. Integración única desde main estable mediante rama de v0.9.2 y PR revisable; conservar tests existentes y medir comparación. No fusionar hasta aprobación.

El paquete piloto y los recursos definitivos aún no se han generado ni verificado en ejecución. No abrir una tarea Codex ni iniciar producción masiva hasta comprobar el piloto. Esta rama solo contiene documentación; no toca main, art ni la PR #23.
