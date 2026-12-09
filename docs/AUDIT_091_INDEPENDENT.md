# Auditoría independiente de Wildverse v0.9.1

Base: main `32d47069f0cb0c0eb6fe9fddc2caeea096afc31d`.
Rama: `maintenance/v091-audit`. Cambios preparados directamente en GitHub, sin tarea Codex.

## Hallazgos y cambios
- Botín: aplicar peso de dificultad únicamente a rare, epic y legendary en los tres mundos; conservar pesos de common y uncommon.
- Economía: clasificar los dos minijefes del Desierto como miniboss (20 monedas), no boss (40). No modificar recompensas ya guardadas.
- Inventario: incluir pérdida de piezas de los tres conjuntos y de efectos legendarios de cualquier mundo en la ordenación orientativa. Mostrar regeneración de maná por segundo.
- Fauna: asociar el daño al área de origen de cada actor, no al último punto de control. Conservar escalado cooperativo.
- HUD: corregir título de victoria del Desierto y anuncio de desbloqueo del Desierto/fin del Desierto.
- Minimapa: invalidar caché al cambiar el conjunto de casillas descubierto, incluso si su tamaño coincide.
- Peligros: mantener hitbox y aviso de superficie; limitar tamaño del sprite temático del Desierto conservando proporciones; reutilizar sprite entre estados que comparten frame; regenerar contornos solo cuando cambia el conjunto visible o su estado.
- Apuntado: filtrar por alcance y mejor distancia antes de ángulo y visibilidad, conservando desempate y alcance adicional de jefe.

- Guardado: rechazar arrays dispersos de victorias y estrellas en los tres mundos, incluidos los huecos preservados por IndexedDB; evita conceder maestría por una estrella ausente. Reutilizar el conjunto de victorias de Agua durante la validación.

- Iconos: sustituir fondos de atlas en inventario por recortes de imágenes con dimensiones explícitas, proporciones conservadas y alternativa de icono base ante recorte desconocido o error de carga. Mantener todos los recursos existentes.
- Legendarios: tres afijos al máximo de su nivel y prima en atributo principal igual a affixPower(level). Los objetos existentes reciben la misma regla derivada sin mutar sus tiradas ni cambiar versión de guardado. Las probabilidades no cambian.
- Comparación: anunciar ganancia además de pérdida del efecto legendario; la ordenación orientativa pondera ambas direcciones y desempata por rareza/nivel.

- Efectos legendarios: el Grimorio del bosque añade un salto también a Descarga eléctrica (nivel 20), sin repetir un objetivo ni atravesar muros; el Cetro del espíritu ancestral mejora un 10 % el daño de invocaciones que ya alcanzan el límite de criaturas, sin alterar su número. Descripciones sincronizadas.
- Recogida: destacar el nombre del legendario con color de rareza incluso dentro de un lote. Si falta el atlas del suelo, usar abreviatura del tipo en vez del punto. Abrir un cofre antes de combatir no consume la garantía de la primera baja.

- Menú inicial: emblema SVG original (monograma WV, oro, portal azul/violeta y cristales), derivado de la identidad del logo aprobado sin modificar el logo grande; lema aprobado, eliminación de texto redundante, icono de sonido y denominación Configuración de mandos. El emblema queda pendiente de aceptación visual a tamaño real.
- Continuar expedición muestra mundo/fase/dificultad del último checkpoint, preselecciona el equipo y permite confirmar los mandos antes de entrar directamente en la misma expedición; si cambia el equipo, solo se permite entrar en la aldea. No crea una expedición nueva ni modifica el esquema.

## Validación
Se han añadido pruebas de dominio para recompensas, inventario, fauna, apuntado y anuncios; prueba de navegador para título y minimapa. Ejecutar CI existente (typecheck, pruebas de dominio y navegador, compilación y auditoría). No se ha podido clonar el repositorio en el entorno local por restricciones de red; por tanto la revisión estática no equivale a una ejecución completa. No afirmar mejoras de FPS sin medición comparativa. No hay migración de guardado ni cambio de resolución de terreno.

## Pendiente, no bloqueante para esta PR
- Medir memoria real, tiempos de fotograma y estabilidad tras varias expediciones consecutivas en el equipo de juego; la memoria de bloques declarada por la revisión anterior es 16,48 MiB (estimación RGBA, no memoria total).
- Revisar siluetas y animaciones candidatas descartadas, consistencia de tamaño, densidad y variedad de props, fondos y efectos. Validar visualmente con teclado y dos mandos.
- Evaluar con partidas reales si escalar peligros según dificultad. No alterar balance global sin una prueba comparativa.
- Completar prueba familiar de v0.9.1. Conservar copia de seguridad v13. No fusionar hasta comprobar CI y recibir aprobación.
- Auditoría parcial y dirigida del código de dominio, progresión, inventario, campaña, interfaz, fauna, colisiones/apuntado, escenas, renderizado, guardado y audio; no certificación exhaustiva de todas las rutas o dispositivos.
