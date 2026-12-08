# Wildverse — audio original, paquete de integración

Entrega independiente de la PR de v0.7.2. No alterar escenas, balance, controles, assets gráficos ni IndexedDB para incorporar sonido. Integrar después de estabilizar esa PR, en una rama corta propia; no fusionar sin CI y prueba de escucha.

## Contenido
- `public/audio/wildverse/music`: 3 composiciones instrumentales originales, Ogg Vorbis estéreo 44,1 kHz. Aldea (43,636 s, 88 BPM), exploración del Bosque (40 s, 96 BPM), jefe (29,091 s, 132 BPM). Cada pista es un bucle musical completo, con colas de reverberación circular.
- `public/audio/wildverse/sfx`: 40 efectos Ogg mono 44,1 kHz; variantes para ataques frecuentes y golpes. Sin muestras de terceros.
- `public/audio/wildverse/manifest.json`: catálogo, duraciones y mezcla inicial.
- `src/audio/wildverse-audio.ts`: mezclador Web Audio autónomo, sin dependencias externas. TypeScript estricto comprobado de manera aislada, no aún conectado al juego. Volumen persistente independiente de guardados, límite de 14 voces SFX, prioridad, limitador, enfriamiento, variación opcional, fundido musical y carga bajo demanda. No usar simultáneamente otro mezclador.

## Guía original del paquete
Instanciar un solo `WildverseAudio` para la aplicación. Llamar a `unlock()` desde gesto de usuario válido (tecla/puntero, botón Activar sonido si el navegador exige esto; no dar por hecho que un mando desbloquea audio en navegador). `playMusic('village')` para menús/aldea, `'forest'` para la aventura, `'boss'` al activar Araña/Guardián; volver a forest si se vuelve a explorar. Evitar llamadas por frame, disparar transiciones una vez. `stopMusic()` o atenuar para resultados, reproducir victoria/derrota una vez. En pausa `setPaused(true)`, reanudar con false. Llamar a `setHidden(document.hidden)` al cambiar visibilidad y `resetScene()` al cambiar de escena. No reiniciar música si se conserva el contexto. Vincular `setSettings({master,music,sfx,muted})` a controles accesibles en ajustes/pausa, guardar preferencias localmente. No bloquear gameplay por un fallo de audio. Mantener el modo silencioso si navegador no admite Ogg o AudioContext.

## Mapeo recomendado (eventos reales, no teclas mantenidas)
| Evento | Archivo/ID | Agrupación y enfriamiento sugerido |
|---|---|---|
| Guerrero básico | sword-1, sword-2 alternos | `attack:<jugador>`, 110 ms, ganancia .5 |
| Guerrero especial | sword-special | `special:<jugador>`, 180 ms |
| Arquero básico | arrow-1, arrow-2 alternos | `attack:<jugador>`, 110 ms, ganancia .45 |
| Arquero especial | arrow-special | `special:<jugador>`, 180 ms |
| Mago básico | magic-1, magic-2 | `attack:<jugador>`, 110 ms, ganancia .5 |
| Mago especial | magic-special | `special:<jugador>`, 200 ms |
| Invocador básico | spirit-1, spirit-2 | `attack:<jugador>`, 110 ms, ganancia .5 |
| Invocación efectiva | summon | `special:<jugador>`, 250 ms, prioridad 2 |
| Daño efectivo a enemigo | hit-1 / hit-2, hit-heavy si impacto fuerte | global hit 85 ms, ganancia .30–.45; un sonido por evento de área |
| Daño recibido / caída / resurrección | hurt / down / revive | por jugador, 220 ms; prioridad 3 caída/resurrección |
| Ataques enemigos | wolf-attack, plant-shot, shaman-heal, ent-charge | por rol, 220–350 ms, ganancia .4, solo cercanos/visibles |
| Aviso/impacto de jefe | boss-warning / boss-impact | 300 ms, prioridad 4; no duplicar avisos visuales |
| Recogida confirmada | pickup | global 140 ms, un sonido por lote |
| Botín raro / legendario | rare-drop / legendary-drop | una vez al generar, prioridad 2/4, no sonido por frame |
| Cofre / checkpoint / nivel | chest / checkpoint / level-up | una vez por evento nuevo, prioridad 3 |
| Victoria / derrota | victory / defeat | una vez por transición, prioridad 5 |
| Navegación / confirmar / volver / error | ui-focus / ui-confirm / ui-back / ui-denied | 90–140 ms; no sonar en cada frame |
| Equipar / transferencia o compra / destruir | equip / trade / destroy | solo tras guardado confirmado |
| Portal | portal | una vez por transición |

Reutilizar `PlayerSignal` (`basic`, `special`, `hurt`, `fall`, `revive`, `celebrate`) y los puntos de ejecución ya existentes. Clase del personaje determina sonido; no especie. No emitir el mismo sonido desde el evento de simulación y el visual cue. Vincular impactos y recompensas al evento de verdad ya aplicado, no al render. El mezclador permite `play(id,{group,cooldownMs,gain,pan,priority,varyPitch})`. `pan` opcional según posición relativa en cámara, no necesario en primer pase. No añadir pasos continuos ni ruido de cada enemigo en reposo hasta validar la mezcla. Verificar que repetir un ataque no acumula voces y que guardar no se ve afectado.

## Criterios de aceptación
- Sin audio antes de gesto autorizado; activar/silenciar, ajustar y persistir volumen, cambio de foco, recarga y retorno de pausa.
- Música cambia una vez por contexto y se mezcla sin solapamiento prolongado; sin cortes audibles importantes en bucle (requiere escucha real).
- 3 jugadores con disparos continuos y varios enemigos: no saturación ni acumulación; avisos de jefe y caídas audibles; máximo 14 voces simultáneas SFX. No sonidos tardíos de la escena anterior.
- Fallo de descarga/decodificación no bloquea la partida ni altera estado/guardados. Verificar Chrome/Edge en Windows y rutas relativas GitHub Pages.
- Prueba focalizada de activación, mezclador, preferencias, pausa, transición y límites; typecheck/build/CI. No rehacer auditoría global. Publicar capturas de ajustes y, si es posible, vídeo corto con audio.

## Validación de este paquete
Archivos generados por síntesis propia, sin uso de música o grabaciones preexistentes. Se han verificado decodificación, duración y ausencia de clipping digital mediante herramientas de audio; TypeScript aislado compilado. No se ha realizado una escucha humana ni se ha probado el mezclador dentro del juego. Volúmenes y timbre requieren ajuste con una partida real. Esta validación describe la entrega original del paquete.


## Integración en Wildverse v0.7.2

Se seleccionó el contenido de `audio@24ad212`. El ZIP original tiene SHA-256 `e420a402fe9b2fd9a3ddc48c15a5c8c0b69085a89e24267438353487df5ace07`. Las 3 pistas, los 40 efectos y el mezclador provienen del paquete original. El ZIP y las herramientas de síntesis quedan fuera de los archivos públicos.

**Controles.** Sonido está disponible en la cabecera y en pausa. Tab o la cruceta permiten recorrer los controles. Izquierda y derecha ajustan un punto con teclado y cinco puntos con mando. El interruptor de silencio, los tres volúmenes y sus valores iniciales se guardan en `localStorage`, fuera de IndexedDB. Un gesto válido habilita Web Audio. La pantalla de sonido ofrece activación explícita. Los mandos requieren que el navegador haya autorizado el audio, habitualmente mediante un gesto de teclado o puntero.

**Ciclo de vida.** El contexto musical cambia entre aldea, bosque y jefes desde el estado de la expedición. Los resultados retiran la música con fundido y reproducen victoria o derrota al resolverse. En pausa se atenúa la música y se detienen los efectos anteriores. Pérdida de foco o visibilidad suspende el contexto. Reiniciar o salir invalida los efectos pendientes. La caché conserva una pista musical decodificada y carga efectos bajo demanda, con un calentamiento reducido y un máximo de 14 voces. La puntuación de prioridad reserva espacio para golpes de jefe, caídas y resurrecciones. Un error de reproducción deja avanzar la escena.

**Pruebas.** Las pruebas de navegador cubren activación por gesto, suspensión, reanudación, navegación mediante teclado y mando simulado y persistencia de ajustes. El recorrido automatizado con audio activo cruza las cinco fases con tres héroes y verifica las solicitudes de música de bosque y jefe y el límite de voces. Falta validar en Windows con Chrome/Edge y mandos físicos y escuchar los bucles y la mezcla en una partida familiar.

[Captura de los ajustes en Chromium](../art-reference/audio-playtest/ajustes-sonido.webp)

## Rendimiento del mezclador

Se alternaron dos pasadas de `WILDVERSE_BENCHMARK_AUDIO=off npm run benchmark:arena` y dos con `on` sobre el mismo código. Chromium 156, ANGLE/SwiftShader, semilla y escena iguales, 1366×768, tres jugadores y 60 enemigos. Se activó Web Audio en ambos casos. El modo silenciado evitó cargar y reproducir los sonidos. Cada pasada usó 3 s de calentamiento y 15 s de simulación. El banco autoriza la reproducción mediante un parámetro de Chromium. Las pruebas del producto usan gestos de usuario.

| Pasada | FPS | Fotograma p50 / p95 / p99 en ms | CPU p95 actualización / renderizado en ms | Heap JS activo / tras cerrar en MiB | Pico de voces SFX |
| --- | ---: | ---: | ---: | ---: | ---: |
| Silencio 1 | 6,79 | 133,4 / 216,7 / 250,1 | 8,8 / 8,1 | 23,37 / 21,29 | 0 |
| Audio 1 | 6,71 | 133,3 / 266,6 / 366,7 | 8,5 / 12,2 | 22,43 / 21,34 | 6 |
| Silencio 2 | 7,21 | 116,7 / 200,0 / 283,3 | 8,5 / 6,9 | 23,81 / 21,29 | 0 |
| Audio 2 | 6,52 | 150,0 / 216,7 / 266,6 | 9,2 / 8,2 | 23,74 / 21,33 | 5 |

Con audio, el p95 de fotograma aumentó entre 16,7 y 49,9 ms en este entorno. La diferencia de heap JS tras cerrar fue de 0,04–0,05 MiB. El heap JS omite la memoria nativa de Web Audio. El audio decodificado se limita principalmente al contexto musical y al solapamiento temporal del fundido. La prueba de ráfaga verificó el límite de 14 voces y su limpieza. La latencia y la mezcla en el equipo familiar siguen pendientes.
