> Contrato de preparación de la revisión inicial. La integración posterior se documenta en [Desierto perdido v0.9.1](DESERT_091.md).

# Desierto perdido · contrato para el paquete pendiente

El destino conserva el ID visual `desert` y la estación existente de la Aldea del Umbral. Sigue mostrando Próximamente. Se registrará como mundo jugable cuando exista su catálogo completo y la prueba de acceso cubra todos los perfiles del equipo.

- Cinco fases consecutivas para el rango orientativo 17–24. La primera exige completar las cinco fases del Reino de las mareas en Aventurero en cada perfil participante. Los niveles orientan equipo y atributos. Las estrellas siguen siendo opcionales.
- Las cuatro dificultades reutilizan los multiplicadores acordados de vida, daño, XP y rareza. La aceptación compara ambos mundos al mismo tier, con nivel y equipo recomendados. Mide presión por enemigo, daño acumulado por vida, tiempos, caídas y XP sin exigir repetición.
- Usar las mismas capas del contrato `DungeonMap` para geometría, colisiones, ambientación, patrullas, objetivos, cofres y jefes. Entregar grupos obligatorios por zona y dependencias explícitas para los jefes. Los actores de exploración se eligen con una semilla de la partida. Los nuevos motivos deben declarar roles del bioma y zonas seguras.
- Introducir las mecánicas ambientales del paquete como controladores de escena con reloj, avisos y hitboxes propios. Comprobar límites físicos, rutas alternativas, protección de santuarios, reanimación en coop y ausencia de daño durante avisos o pausa.
- Mantener la separación entre la identidad de ranura y el efecto exclusivo del equipo. Validar identificadores, restricciones, conjunto y cuatro legendarios en botín, comercio, intercambio, equipamiento e importación.
- Tres desafíos de maestría normalizados, sin botín ni XP, con estrella asignada por perfil. Especificar sus condiciones y la bonificación al completar el conjunto antes de incorporar cambios al guardado.
- Reservar IDs de mapa y encuentros estables en el paquete. Ampliar `WORLDS`, el registro de mapas, las reglas de desbloqueo, la validación del guardado y la selección visual en una sola entrega. Validar la migración desde v12 con partidas de Bosque y Agua y conservar sus IDs. El portal actual no acepta rutas de Desierto.
- Entregar manifiestos, PNG RGBA por atlas de hasta 2048 px por eje, recortes y pivotes explícitos, música y efectos Ogg, procedencia y hashes. Medir carga por fase y reutilizar el mezclador, los filtros y el ciclo de vida de escenas. Incluir capturas reales a 1366 × 768 y 1920 × 1080 y pruebas cooperativas en las cuatro dificultades.

[Dirección artística](ART_DIRECTION.md) · [Contrato gráfico](GRAPHICS_ASSET_CONTRACT.md) · [Balance](BALANCING.md) · [Plaza de portales](PLAYABLE_090_PORTALS.md)
