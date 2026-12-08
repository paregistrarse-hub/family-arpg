# Wildverse — seis portales y curva de dificultad entre mundos (v0.9)

Complemento de WATER_HANDOFF_090.md y WATER_INTEGRATION.md. Preparado fuera de la rama activa de Codex. Incorporar en la PR v0.9 después de finalizar la integración principal; no iniciar mundos 3–6 ni cambiar main. Conservar diseño oficial del GDD: Prehistoria antes de Planeta, sin mundo volcánico independiente.

## 1. Aldea: plaza de portales
Rediseñar la zona central de la Aldea del Umbral, manteniendo mercader, herrero, selección de equipo, inventario, guardados y navegación de teclado/mando. Seis portales físicos, permanentes y reconocibles, organizados en dos filas de tres o semicírculo según la composición y el espacio disponible. No introducir por obligación un sistema nuevo de movimiento libre en aldea: cada portal es una estación seleccionable espacialmente como las existentes. Usar ilustración y capas separadas, no texto incrustado, botones HTML accesibles con foco y nombre. Mostrar nombre, nivel, progreso, 0–3 estrellas y motivo de bloqueo al seleccionar. No exigir ratón. Abrir selector de las cinco fases, dificultad, desafíos y continuar/repetir desde cada portal disponible; conservar confirmación deliberada y botín pendiente.

| ID estable propuesto | Mundo | Nivel | Identidad del marco |
|---|---|---|---|
| forest | Bosque encantado | 1–8 | Piedra musgosa, raíces, hojas, esmeralda |
| water | Mundo acuático | 9–16 | Coral, conchas, reflejos turquesa |
| desert | Desierto perdido | 17–24 | Arenisca, jeroglíficos, ámbar |
| sweets | Mundo de dulces | 25–32 | Caramelo, espirales, rosa y violeta |
| prehistoric | Tierra prehistórica | 33–40 | Roca, fósiles, helechos, brasas |
| planet | Planeta desconocido | 41–50 | Metal alienígena, circuitos, cian y púrpura |

Ajustar IDs a los del registro genérico que resulte de la integración, sin cambiar IDs de mapas ni guardados existentes. Los mundos 3–6 son presencia visual y metadatos de planificación, no contenido jugable.

Separar disponibilidad de contenido y requisitos de progreso:
- No implementado: marco apagado, interior oscuro, etiqueta Próximamente; jamás entrar aunque el perfil cumpla prerrequisitos.
- Implementado pero bloqueado: marco apagado, runas inactivas, candado y requisito exacto. Seleccionable para informarse, no ejecuta ruta.
- Disponible: energía animada temática, iluminación localizada y sonido breve al activar (no seis fuentes musicales ni SFX en bucle).
- Completado en Aventurero: permanece abierto, insignia de victoria; estrellas y dificultad máxima como información adicional.
- Maestría 3/3: corona o tres estrellas visibles; no sustituir la marca de mundo completado.
Cambiar estado al entrar en aldea, al cambiar equipo y al confirmar progreso; no depender solo del color. Animar únicamente portales disponibles, con pocos fotogramas, CSS o atlas, sin bucles JS por portal. Respetar los modelos chibi y la dirección artística; preservar fondo y estaciones existentes cuando encajen. Preparar recursos específicos del marco y capa de energía separada, reutilizar portal forest/water existente si cumple el acabado. Los nuevos marcos no pueden ser seis copias con tintes. Evitar duplicar la geometría del portal real en los mapas.

## 2. Acceso y progresión
Bosque disponible inicialmente. Para cada mundo implementado posterior, todos los perfiles distintos que forman el equipo deben haber superado las cinco fases del anterior en Aventurero. Agua exige Bosque completo; no requiere estrellas, Veterano, nivel mínimo ni repetir con otro personaje del mismo perfil. Nivel recomendado es advertencia, no bloqueo. Los equipos mixtos muestran qué perfil falta, no una pantalla sin explicación. Un perfil con progreso no desbloquea el mundo para otro automáticamente. No conceder victoria por importar una partida inválida. Validar acceso también en dominio/entrada, no solo en botones. Mantener retorno libre a mundos anteriores. Derivar desbloqueo a partir de victorias y registro de mundos implementados; no persistir flags redundantes de UI. Al vencer la última fase de Bosque, retorno a aldea y anuncio de portal Agua; al vencer Agua, mostrar futuro Desierto como Próximamente hasta que exista contenido. No cambiar el comportamiento de desafíos y dificultades de Bosque.

## 3. Curva de dificultad (requisito de diseño)
Cada mundo debe ser más exigente que el anterior incluso al comparar grupos de nivel recomendado, equipo ordinario plausible y puntos razonablemente asignados. No confundir potencia absoluta del enemigo con dificultad relativa. Aumentar gradualmente la exigencia de posicionamiento, lectura de señales, prioridades, coordinación, gestión de recursos y patrones. No compensar con esponjas de vida, daño inevitable, controles confusos, oleadas excesivas ni grind obligatorio.

- Bosque: referencia de aprendizaje; conservar su balance validado.
- Agua: introduce corrientes, algas, géiseres, remolinos y campos eléctricos de manera escalonada, y combina peligros con roles y jefes en fases avanzadas. La costa enseña primero, el templo comprueba dominio. Los peligros deben permitir rutas seguras y avisos claros.
- Desierto, Dulces, Prehistoria y Planeta: diseñar en sus iteraciones una mecánica propia y una escalada de complejidad acumulativa, sin imponer controles nuevos como requisito. No implementar anticipadamente sus peligros.

Mantener las cuatro dificultades independientes por mundo y multiplicadores ya acordados (vida 1/1.25/1.6/2; daño 1/1.15/1.35/1.6; XP 1/1.25/1.5/2; peso rarezas altas 1/1.5/2.25/3). No aplicar dos veces factores de mundo, zona, dificultad o cooperativo, especialmente en jefes. No exigir que Agua Aventurero supere Bosque Legendario; la comparación debe hacerse a igual dificultad. No escalar automáticamente cada enemigo al nivel real del jugador: el rango recomendado y la sensación de progreso al volver a mapas anteriores deben mantenerse.

## 4. Calibración cuantificada de Agua
El catálogo entregado ya propone vida de zona 3.35–4.83, daño 0.45–0.614 frente a Bosque 1.75–3.19 y 0.25–0.43; Kraken 5600 PV base frente a Guardián 3600 PV base. No se consideran balance demostrado. Los arquetipos acuáticos pueden tener estadísticas base diferentes. Medir carga efectiva usando el cálculo real del motor, no comparar factores aislados.

Usar grupos normalizados a niveles adecuados (Bosque 1–8 y Agua 9–16), con equipo normal plausible, mismos perfiles de clase y comportamiento de prueba, sin invulnerabilidad, XP ficticia ni daño artificial. Probar 1/2/3 jugadores, las cuatro clases individualmente en recorridos representativos, al menos 2 composiciones cooperativas, y las dificultades superiores. Registrar por fase y jefe:
- Tiempo activo de combate y de exploración, DPS efectivo/tiempo para derrotar enemigos, vida recibida en proporción a vida máxima, caídas, resurrecciones, fallos y reintentos.
- Uso de básicos/especiales, peligro esquivado o sufrido, diversidad de acciones necesarias, XP y nivel al terminar, equipo obtenido, rendimiento.
- Comparar último tramo del Bosque y primer tramo acuático para evitar salto frustrante; comparar fases equivalentes a nivel recomendado y mismo tier; separar resultado automatizado de diversión humana.
Como hipótesis de calibración inicial, buscar una subida moderada de presión efectiva (orientativamente 10–20% en métricas comparables como daño recibido relativo o tiempo de combate ajustado a cantidad de enemigos), sin exigir aumentos simultáneos de todas las métricas ni imponer un porcentaje fijo de caídas. Si las métricas discrepan, revisar telegráficos, maniobras, recuperación, cantidad de encuentros y patrones antes de subir vida o daño. Registrar datos y corregir solo Agua si Bosque es referencia estable. Ninguna prueba de bot sustituye la partida real. Objetivo de progreso 9–16 sin repetición obligatoria excesiva. Mantener solitario y todas las clases viables, no exigir tanque, curación o invocador. Las estrellas son opcionales y difíciles, no requisito de acceso al mundo posterior.

## 5. Aceptación y no interferencia
Una vez finalice la integración principal, añadir este bloque en codex/wildverse-v0.9 dentro de la misma PR antes de merge, previa lectura del estado real. Incorporar documentación a GDD/BALANCING/ART_DIRECTION según corresponda. Verificar los seis portales en 1366×768 y 1920×1080, estados de Bosque inicial, Agua bloqueado/abierto/completado y mundos no implementados; dos perfiles con progreso diferente; regreso a aldea, selección de fases, dificultad, desafíos, reintento, mando y teclado. Probar el bloqueo de acceso por ruta directa, guardado/importación y regresión de Bosque. Mantener CI verde; no merge automático ni publicar preview con guardados de producción. Si faltan marcos de calidad, identificar arte pendiente en vez de declarar terminado un recoloreado. No bloquear futuros mundos por detalles no críticos una vez confirmada la experiencia base.
