# Auditoría transversal v0.9.4.f

Base: main ef5b9b19bf7a8e9b7599452731e2048de71a064e (v0.9.4.e, PR #51). CI de esa base: https://github.com/paregistrarse-hub/family-arpg/actions/runs/49029500658, build y deploy en verde. Revisada documentación FAMILY_AUDIT_094.md, TECHNICAL_DEBT.md, CHANGELOG.md, contratos y código de escenas, mapa, navegación, IA, enemigos, efectos, progresión espacial y arte. No equivale a volver a jugar las 120 rutas. El entorno de esta revisión no permite clonar el repositorio ni instalar sus dependencias; CI y pruebas físicas de esta rama pendientes.

## Inventario de defectos y discrepancias

| ID | Prioridad | Mundo / sistema | Evidencia y resolución | Estado |
|---|---|---|---|---|
| A01 | Alta | Espacio / escenarios | planetScenery solo usaba ground/path y landmarks; los cuatro edge-N y obstacle de cada atlas R03 nunca se dibujaban. Conservar terreno, añadir bordes direccionales y obstáculos sobre sus casillas físicas; no crear colisiones. | Implementado, navegador pendiente |
| A02 | Alta | Espacio / invocación | ArenaScene.spawn construía un enemigo básico sin arte planetario cuando el técnico llamaba refuerzos. Ahora crea pulse-drone, con arte y disparo, sin botín propio; máximo dos por técnico y cuatro refuerzos ordinarios vivos de técnicos en la escena. Drones de jefe conservan su propio límite. | Implementado, navegador pendiente |
| A03 | Media | Espacio / animación | Los 9 atlas tienen clips special pero PlanetEnemyView solo aceptaba cinco poses. Se selecciona special para poderes de jefe y de soporte/carga ordinarios. Respaldo attack si falta el clip. | Implementado, navegador pendiente |
| A04 | Media | Espacio / combate ordinario | El dron no tenía projectileSpeed y usaba beam instantáneo en lugar de proyectil; el sonido de disparos era plant-shot, y no se cargaban atlas de efectos ordinarios. Se respeta el contrato de pulse-shot (alcance 420, aviso 450 ms, recuperación 600 ms, velocidad 400), sonido/impacto para acciones implementadas de aliens, drones, escudo y soporte. No se altera daño base. | Implementado; recalibrar presión en trío |
| A05 | Media | Todos / IA | Navigation comprobaba ocupación de los centros pero no el tramo entre ellos. Una pared fina separando dos centros libres es un contraejemplo. Caché de enlaces por radio y revisión del mapa; persecución y carga usan radio físico. | Implementado, regresión añadida |
| A06 | Media | Todos / refuerzos | EnemyAI destruía refuerzos en el primer update tras morir, sin mostrar su pose de caída. Se mantienen solo visualmente hasta el final de la derrota, sin collider ni target. | Implementado, navegador pendiente |
| A07 | Media | Espacio / avisos | planetContains ya descartaba brazos sin longitud, pero PlanetCue dibujaba e icono podía aparecer en el origen aun con todos los brazos anulados. Se omiten los brazos nulos también visualmente. | Implementado, navegador pendiente |
| A08 | Baja | Documentación | README decía que Planeta era Próximamente. Actualizado. | Corregido |
| A09 | Media | Espacio / bestiario | Explorador y tanque ejecutan su carga diferenciada; el médico repara un 8 % de una única unidad herida visible. El técnico usa el aviso y la recuperación del catálogo. Se respetan los tiempos y alcances del diseño; los contornos de carga se dibujan por encima de los efectos aliados. | Corregido; regresión específica en navegador |
| A10 | Media | Todos / lectura visual | La última revisión hace opaco el decorado según requisito del usuario. La ocultación de héroes detrás de objetos grandes puede requerir un contorno del héroe en vez de volver transparentes los objetos. No cambiar sin captura integrada que muestre ocultación. | Comprobación pendiente |
| A11 | Media | Prehistoria / dificultad | FAMILY_AUDIT_094 documenta 4/5 fases con trío sin equipo y sin esquiva anticipada, mientras el recorrido progresivo sí gana. No cambiar vida, daño ni XP sin medir equipo representativo. | Pendiente de partida real |
| A12 | Media | Todos / arte | DT-10/11/14: ataques verticales de héroes y ciclos sur articulados, vistas laterales del bestiario. Valorar en partida real si la baja calidad percibida amerita recursos nuevos; no regenerar los atlas aprobados por defecto. | Pendiente de valoración visual |
| A13 | Media | Todos / hardware | Mandos USB físicos, audio físico, GPU, RSS y rendimiento de sesiones largas pendientes según auditoría previa. | Pendiente |
| A14 | Baja | Todos / carga y datos | Bundle inicial grande, política de copias archive-* y compatibilidad Firefox/Safari: deuda documentada, sin evidencia nueva de pérdida de datos. | No alterar sin medición |

## Cobertura por mundo

- Bosque: conserva la auditoría previa 5/5, Guardian, raíces, barreras; comprobar nueva navegación y refuerzos; DT-11 vistas laterales.
- Agua: 5/5 previo, aviso y contacto de embestida, Kraken móvil, caídas temáticas. No tocar las correcciones validadas; la navegación compartida requiere regresión.
- Desierto: 5/5 previo, Faraón visible, puertas y Oasis opaco; verificar cobertura y colisiones con nuevo algoritmo.
- Dulces: 5/5 previo; suelo de Regaliz y opacidad ya corregidos; preservar proporciones de gólems/unicornio y Rey.
- Prehistoria: 4/5 en trío aislado sin equipo; progresión normal y maestrías ya pasan en pruebas específicas; no ajustar balance todavía.
- Espacio: 5/5 previo; comprobar A01–A04/A07 y la campaña completa 40–50 tras cambio de dron.
- Los 4 ZIP originales de instalación de Espacio comprobados localmente: ESP02-R03, ESP03-R03, ESP04-R03 y ESP05. CRC sin errores y SHA-256 exactos a scripts/prepare-planet.mjs. No modificar recursos válidos, hashes, rutas ni guardado.

## Puerta de cierre

No fusionar ni publicar. Pasar typecheck, unitarias, compilación, navegador (incluida nueva prueba de cinco escenarios, poses, drones y avisos), arte, y contrastar el recorrido 30 fases, rendimiento y presión del nuevo dron con la base. Validar visualmente en portátil a 1366x768 y 1920x1080; ver los bordes, ocultación, invocaciones y efectos con tres jugadores. No confundir CI de la base ni verificaciones de ZIP con resultados de la rama nueva.

### Segunda validación

Comparación automatizada con tres héroes normalizados (Chromium, 1366×768, dificultad normal), sobre las 30 fases de `.e` y la candidata: 29 victorias, 12 cofres y 197 activaciones de patrullas en ambas, sin errores de recurso/navegador ni guardados inválidos. Sin cambios en los resultados de los primeros cinco mundos. Las cinco fases espaciales se completan; en la cuarta y quinta cae un héroe más que en la base publicada. El mismo incremento ya estaba presente en el borrador anterior a A09. La campaña progresiva 40–50 se valida aparte con el guardado real de la prueba. Prehistoria 32–40 se valida por separado sin cofres, equipo ni repetición; no se ha reajustado el jefe final por la derrota del trío aislado.

La prueba del bestiario activa el motor de IA dentro de una escena real: compara aviso, embestida, anchura, recuperación, un solo golpe por actor, contorno por encima de los hechizos y pulso sin curación a través de paredes. La anterior comprueba los cinco escenarios, los límites del técnico, su animación especial, la caída del dron y los avisos totalmente bloqueados.

No se han cambiado daño base, recompensas, colisiones de mapas, texturas aprobadas, guardados ni la opacidad del decorado. No se ha certificado el comportamiento con mandos, GPU ni audio del portátil familiar. Los refinamientos artísticos y el ajuste del jefe prehistórico requieren indicios de una partida real antes de sustituir recursos o cambiar el equilibrio.
