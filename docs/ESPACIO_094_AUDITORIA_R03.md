# Auditoría de recursos de Espacio · R03

Se archivaron íntegros ESP02/03/04 R03 y sus dos ficheros de entrega. Se incluyen las dependencias congeladas ESP01 R02 (diseño), ESP05 (audio) y ESP06 R02 (matriz y alias de audio; no usar como manifiesto de arte R03). No hay instalación en public ni cambios de juego en este commit.

## Validación independiente

- CRC y hashes internos de los tres ZIP; SHA-256 externo de los tres ZIP, nota de integración, diseño y audio. El diseño ya en la rama coincide con el hash de la entrega.
- 200 destinos de instalación únicos y existentes; 110 cambiaron o son nuevos frente a R02. Los destinos de arte que referencia la matriz siguen resolviendo. Se conservaron las colocaciones de entorno; las huellas de 2×2 no pisan terreno transitable.
- Las 85 celdas de escenarios coinciden píxel a píxel con sus PNG separados. En Aterrizaje los bordes de algunas variantes de pista difieren más que los demás; probar las juntas en composición y usar variantes compatibles antes de pedir cambios de arte.
- Los 648 fotogramas del bestiario caben en sus celdas (mínimo 6 px de margen); 540 fotogramas en vida y todos los tiempos/pivotes se conservan. Cambian 90 fotogramas de derrota. Las caídas son reconocibles, pero algunos enemigos pierden altura por deformación: comprobar el aspecto a escala de juego durante el piloto.
- 396 fotogramas de efectos, 132 avisos idénticos a R02 y 22 secuencias de impacto distintas. Las 264 celdas de impacto/aliado cambian. Confirmar que glow aliado y aviso hostil no compitan en cooperativo. El halo no altera el área lógica.
- Los nueve atlas de enemigos juntos ocuparían unos 135,7 MiB RGBA sin comprimir; no es una medición de memoria del juego. No precargar todos al entrar: cargar por fase, reciclar al salir y medir en navegador.

## Pendiente antes de publicar

1. Integrar la primera fase en Phaser con geometría, puertas, nodos, patrullas, avisos y audio; validar a 1366×768 en solitario y con tres héroes. Comprobar posiciones, escala, colisiones y juntas de pista. Sin exponer el portal en main.
2. Aplicar el montaje a las cinco fases y 20 rutas; incorporar tres jefes activos, peligros, recompensas, maestrías e iconografía. Probar desbloqueo por perfil, nivel 40→50 y guardados sin duplicar XP/botín. El arte del portal requiere conectar marco fijo y energía animada; la interfaz de maestrías debe consumir sus iconos nuevos.
3. Probar rendimiento y memoria (al menos 20 ciclos), mezcla sonora, partidas completas y regresiones. No hay CI automática por push para v0.9.4 en el workflow actual; usar una PR borrador hacia main antes de considerar la fusión. No se ha certificado calidad en juego ni en el portátil familiar.

No se ha identificado un archivo faltante que impida montar el piloto. Corregir solo los recursos concretos que no superen la prueba en motor.
