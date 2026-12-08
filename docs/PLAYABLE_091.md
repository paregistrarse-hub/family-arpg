# Wildverse v0.9.1 · auditoría transversal

Base `1727d49`, merge de Wildverse v0.9. Los hallazgos del motor se corrigieron dentro de la rama independiente. La maqueta de pruebas conserva el repertorio, la economía, las dificultades, la aldea y los dos mundos vigentes.

## Correcciones verificadas

| Área | Hallazgo e impacto | Corrección y prueba |
| --- | --- | --- |
| Vida del jefe | El indicador superior dependía del pintado nativo de `meter`. El valor de combate se presentaba con un relleno dependiente del navegador. | Indicador accesible con escala de 0 a 1 y máximos reales. Prueba de aparición, 63 %, curación al 81 % y muerte en Araña, Guardián, Capitán, Tiburón y Kraken. Respaldo adicional de un encuentro cooperativo recuperado con daño anterior. |
| Activación | Las patrullas dormidas se materializaban antes de estar disponibles. La representación de jefes podía aparecer detrás de la barrera, aunque la IA estuviera inactiva. | La instancia del jefe solo se crea cuando se cumplen las dependencias, la zona está abierta y hay un héroe cerca con línea de visión. El lector conserva los encuentros que ya están activos. |
| Kraken y Tiburón | El Kraken tenía una huella de enemigo pequeño y efectos opacos pintados en el ataque. El Tiburón alternaba una postura armada y otra con una escala corporal muy comprimida. | Kraken anclado en el centro de su encuentro, con radio sólido de 62 px, sombra de contacto y orden por profundidad. Al recuperar una partida se conserva su vida y se ajusta su posición al anclaje. El Tiburón y el Kraken usan posturas de ataque derivadas de su propio cuerpo, con efectos separados del motor. Se eliminaron campos oscuros de fondo del Kraken. |
| Animación y anclaje | La marcha hacia abajo repetía el cuerpo, con escaso cambio en los pies. El libro vertical usaba una celda estática. | Se remontaron las piernas de cada pose aprobada en seis pasos alternos. Se conservaron cara, silueta, paleta y pivote. Se revisó el norte y se conectaron los clips animados del libro en las cuatro orientaciones. |
| Disparo | El tiro salía del centro del héroe hacia la posición instantánea del blanco y perdía blancos que cruzaban la trayectoria. Los dos proyectiles de Flecha doble podían pasar a ambos lados del blanco seleccionado. | Adelanto rectilíneo acotado a 380 ms, origen desplazado hasta 10 px si la geometría lo permite y colisión barrida con el movimiento del blanco. Una Flecha doble apunta al blanco y la otra conserva la abertura. Las esquivas y las paredes siguen evitando impactos. |
| Presentación de combate | Los proyectiles fuera de los clips aprobados usaban líneas simples. Los impactos tenían poca información visual. | Estelas lanceoladas con núcleo y destello en el punto de contacto. Flecha, magia, espíritu, semilla y agua tienen perfiles propios. Se conservan las hojas de efectos disponibles y el audio asociado a ataques que impactan. |
| Exploración | Los encuentros de objetivo concentraban la fauna. | Hasta cuatro posiciones por zona, hasta ocho individuos instanciados y cuatro alertas simultáneas. La semilla combina mapa y partida. Se precargan fuera de cámara, patrullan, reaccionan con su arquetipo y se separan de entradas, cofres, jefes y otras apariciones. |
| Persistencia | La fauna añade bajas opcionales al estado de la expedición. | Esquema v12, migración de v11 y anteriores. Cada baja añade 14 XP en Bosque o 22 XP en Agua a los jugadores participantes. El crédito comparte la transacción de la partida y persiste tras volver al santuario. Los retos conservan su carga de referencia. |

El guardado v12 puede importar v11. Para volver a v0.9, conserva y restaura una copia v11 previa en un perfil de navegador aparte. El guardado v12 se puede exportar por separado. [Copias y recuperación](../README.md#guardado-y-copias)

## Arte y recursos pendientes

Se revisaron las texturas de terreno, decoraciones, interactivos, efectos, bestiarios de ambas campañas y personajes. La verificación técnica decodifica 135 hojas de personaje, 839 celdas, 240 cuadros del bestiario del Bosque y 192 de Agua. La prueba en ejecución revisa 576 combinaciones de pose/dirección, 64 variantes compuestas y 1 536 transiciones. Los escenarios conservan el prerenderizado por bloques. El muestreo pasa de 60 a 72 px por celda, con filtro de vecino más cercano. En el Bosque se suavizaron los giros pintados de los caminos y se reforzaron las sombras, la hojarasca y las raíces en los márgenes. En Agua se variaron los contornos con piezas del atlas y se añadieron detalles pequeños alrededor de los márgenes. La geometría y los caminos tienen las mismas colisiones.

Las modificaciones de píxeles se derivan de las hojas aprobadas de `1727d49`, mediante `scripts/prepare-091-art.py`. El acabado de esta revisión conserva los modelos y sus recursos estáticos. La siguiente entrega artística puede mejorar estos puntos.

| Recurso | Especificación para la siguiente entrega |
| --- | --- |
| Marchas N/S de héroes | Dos ciclos de seis cuadros por especie, celdas RGBA de 92 × 86, pies de apoyo sobre y=83 y pivote horizontal x=46. Dibujar piernas independientes y transición de apoyo. Conservar cara, proporciones, vestuario y manos del chibi. Mantener anclajes por celda para armas y efectos. |
| Libro mágico vertical | Clips de seis cuadros a 16 FPS para el básico y ocho a 12 FPS para el especial, por orientación. Celdas RGBA de 128 × 128, escala 0,36 y pivote de mano en (64,64) para sur y (63,64) para norte. Dibujar tapa y páginas en perspectiva para cada orientación. Entregar el arma en una capa independiente. |
| Tiburón y Kraken | Cuatro clips de seis cuadros por criatura. Tiburón en 192 × 192 con pivote provisional (96,152). Kraken en 256 × 256 con pivote provisional (128,202). RGBA sin fondo ni halo negro. Misma proporción y escala en reposo, desplazamiento y ataque. Pose de ataque y silueta corporal separadas del rayo, destello y espuma. Entregar huella de suelo del Kraken con el contorno sólido editable. |
| Suelos y bordes de ambos biomas | Tres variantes enlazables por motivo, de 144 × 144 RGBA como mínimo y sin trama rectangular visible. Planos separados para suelo, franja de margen irregular, decoraciones bajas y copas. Sombras de contacto incluidas por pieza, origen inferior declarado y piezas de bordes compatibles con giros de 90°. |
| Interactivos, vegetación y señalización | Revisar perspectiva y contraste a zoom compartido. Entregar sprites RGBA con al menos 2 px de reserva transparente, variantes de frente/diagonal donde corresponda, siluetas completas sin recortes y efectos separados. Verificar los cofres y santuarios junto a héroes reales a ambas resoluciones. |

La aprobación artística y acústica en el equipo familiar sigue pendiente. Los ciclos verticales de libro reutilizan el arte lateral existente, con los anclajes verticales de cada héroe. La marcha sur usa pies articulados a partir de los píxeles aprobados y puede recibir un ciclo dibujado en la entrega siguiente.

## Rendimiento comparado

Chromium 156.0.8078.79, Canvas 2D por software, tres jugadores y audio activo. Las dos ejecuciones de arena por revisión usaron 60 enemigos, 3 s de calentamiento y 15 s de muestreo. Agua se midió en `agua-fase-3` a 1920 × 1080 con lienzo interno de 960 × 480 durante 7 s. El heap mostrado es el de JavaScript tras GC. La estimación RGBA de terreno se obtiene de las dimensiones de los bloques residentes.

| Escenario y métrica | v0.9 | v0.9.1 |
| --- | ---: | ---: |
| Arena, FPS de ambas muestras | 55,87–58,94 | 54,54–59,27 |
| Arena, tiempo de fotograma p95 | 16,8 ms | 16,8–33,3 ms |
| Arena, heap activo / tras destruir | 22,85–22,97 / 21,56–21,57 MiB | 22,85–23,05 / 21,59–21,63 MiB |
| Agua, FPS y fotograma p95 | 59,86 · 16,7 ms | 59,72 · 16,8 ms |
| Agua, actualización / renderizado p95 | 2,7 / 2,5 ms | 2,4 / 2,5 ms |
| Agua, heap activo / tras destruir | 22,74 / 21,91 MiB | 22,94 / 22,09 MiB |
| Agua, bloques residentes / memoria RGBA estimada | 12 / 4,12 MiB | 12 / 5,93 MiB |

La arena mostró variación entre muestras. La ejecución más lenta de v0.9.1 perdió un refresco en el p95. En Agua se mantuvieron cerca de 60 FPS y los bloques más nítidos añadieron 1,81 MiB RGBA estimados. El entorno carece de GPU real. La telemetría de heap excluye la memoria nativa de Chromium, el audio decodificado y las texturas de GPU. [Muestras originales](evidence/091/performance.json)

## Validación de juego

- El recorrido con tres jugadores completó las cinco fases de Agua en 689 s activos y salió en nivel 16. También completó las muestras de Veterano, Heroico, Legendario y los tres desafíos de maestría del mundo.
- Las pruebas de disparo verifican Arquero, Mago, Invocador y Flecha doble en tres condiciones cada uno. Impactan en el cruce sostenido y fallan ante una esquiva o una pared. Las transiciones de personaje comprueban las cuatro clases.
- Las pruebas de jefes abren los cinco encuentros, comprueban ausencia antes del acceso, aplican daño y curación, verifican la muerte y acercan físicamente un héroe al Kraken. La prueba de fauna verifica precarga, patrulla, agresión, baja y recuperación en ambos biomas. La prueba de semilla recorre los diez mapas.

[Galería de capturas y secuencias](evidence/091/README.md) · [Contrato del Desierto](DESERT_INTEGRATION_CONTRACT.md)
