# Wildverse — Game Design Document

Estado: diseño base aprobado en conversación; prototipo v0.1 validado por el usuario. Los números de balance y ejemplos de contenido son provisionales salvo donde se indique una decisión explícita. Este documento describe el objetivo del producto, no las funcionalidades ya implementadas.

## 0. Visión y plataforma
ARPG de fantasía familiar inspirado en la progresión y el botín de Diablo, con combate accesible y cooperación local para 1–3 jugadores. Sesiones de 10–20 minutos por fase. Plataforma: navegador en portátil Windows conectado a monitor externo; pantalla compartida, dos mandos USB tipo PS3 y teclado para el tercero (asignación libre y controles configurables). Phaser + TypeScript + Vite + npm; repositorio público `family-arpg`, Codex Cloud, GitHub Actions y GitHub Pages; sin backend. No incluir datos personales en código público.

## 1. Dirección artística
Cartoon combinado con pixel art moderno de resolución media-alta, 2D ligeramente elevado; colores vivos, personajes expresivos con siluetas claras, escenarios detallados. Equipamiento visible en personajes; efectos vistosos pero legibles para tres jugadores. Sin sangre ni violencia explícita. Sprites 64×64 como referencia a validar, no requisito rígido.

## 2. Universo y narrativa
Multiverso de aventuras protagonizado por animales antropomórficos. Aldea central segura con comerciantes, almacén y portales hacia mundos muy distintos. Idea narrativa provisional: portales inestables y cristales que restauran el equilibrio. La historia permite añadir mundos sin rehacer los existentes.

## 3. Personajes y clases
Especie y clase independientes; cuatro de cada una, 16 combinaciones, duplicados permitidos. Nombre y color configurables. Todas las clases viables en solitario y cooperativo. Pasivas raciales automáticas sin botones extra (valores provisionales):

| Especie | Pasiva | Efecto inicial |
|---|---|---|
| Tigre | Instinto salvaje | +15% daño contra enemigos por debajo del 30% de vida |
| Mono | Astucia | Cada quinto ataque básico que impacte recupera 10% de maná máximo, una vez por ejecución |
| Panda | Fortaleza | -10% daño recibido |
| Dragón | Furia ancestral | +15% daño especial, incluidas las invocaciones. Se aplica una vez por impacto |

| Clase | Básico inicial | Especial inicial | Identidad |
|---|---|---|---|
| Guerrero | Espadazo en arco | Torbellino de acero | Cercano, resistente |
| Arquero | Flecha rápida | Lluvia de flechas | Rápido, largo alcance |
| Mago | Proyectil mágico | Explosión elemental | Daño de área |
| Invocador | Conjuro espiritual | Invocación de criaturas aliadas | Daño indirecto y distracción |

## 4. Combate y habilidades
- Movimiento en 8 direcciones con cruceta/joystick izquierdo o teclado. X: básico; círculo: especial; triángulo: interacción, recogida y resurrección; Start: menú/inventario. Equivalentes de teclado y calibración para mandos no estándar.
- Básico ilimitado, repetición al mantener pulsado; especial consume maná; maná se regenera pasivamente y más rápido atacando. Vida se regenera lentamente fuera de combate. Críticos según atributos; sin fuego amigo.
- Apuntado semiautomático: selecciona un enemigo válido dentro de un sector hacia el que mira el personaje; sin necesidad de segundo joystick. Ataques de área e invocaciones se adaptan a su mecánica.
- Cada clase dispone de cuatro básicos y cuatro especiales (32 en total); uno de cada tipo equipado simultáneamente, selección antes de aventura. Desbloqueos en niveles **1, 5, 20 y 40**. Nuevas habilidades son alternativas, no mejoras obligatorias. El [catálogo de v0.4](SKILLS.md) recoge los cuatro pares por clase y sus valores provisionales.

La v0.4.1 permite combinar cualquier especie con cualquier clase mediante cuerpos y armas visuales independientes. Las animaciones de combate se orientan al lanzamiento. La caída conserva su último fotograma hasta la resurrección. Los retratos existentes sirven de respaldo mientras se incorpora el paquete de arte definitivo. [Contrato gráfico](GRAPHICS_ASSET_CONTRACT.md)

## 5. Experiencia y progresión
Nivel máximo inicial **50**. XP íntegra para todos los participantes elegibles por enemigos, jefes, misiones y objetivos secundarios; sin pérdida por muerte. Curva creciente. Atributos: vitalidad (vida), fuerza (daño básico), poder (especial), defensa (mitigación), energía (maná), agilidad (velocidad de ataque), suerte (probabilidad crítica). Equipo puede modificar también movimiento, regeneración y daño crítico. Sistema híbrido: crecimiento automático según clase y 2 puntos libres por nivel, redistribución gratuita en aldea. En v0.4 se hace provisionalmente desde el menú de personaje. No imponer valores de balance definitivos hasta medir partidas.

## 6. Equipamiento y botín
Nueve ranuras: casco, amuleto, armadura, arma, guantes, secundario, anillo, botas y cinturón. El arma y el secundario son específicos de clase. El arma principal del mago es el libro mágico y la del invocador es el cetro mágico. El escudo, el carcaj y el tótem son secundarios del guerrero, arquero e invocador, respectivamente. El secundario del mago queda por definir. Las demás ranuras son compartidas. Equipo visible donde sea viable. Nivel requerido; atributos aleatorios en rangos; botín individual intercambiable. Nivel del objeto determinado por enemigo y dificultad (híbrido). Conjuntos con bonificaciones por piezas; objetos exclusivos por mundo/jefe; comparación automática; venta, desmontaje y mejora.

| Rareza | Color | Probabilidad base provisional | Propiedades |
|---|---|---:|---|
| Común | Gris | 50% | Base |
| Poco común | Verde | 28% | 1 adicional |
| Raro | Azul | 15% | 2 adicionales |
| Épico | Morado | 6% | 3 adicionales |
| Legendario | Naranja | 1% | 3 adicionales + efecto exclusivo |

Ejemplos legendarios: Colmillo del volcán (fuego básico), Arco del invierno eterno (ralentiza), Libro de la tormenta (salto de proyectil), Tótem de los ancestros (+1 criatura). Jefes/dificultades mejoran probabilidades. No asumir tasas definitivas ni confundir probabilidad condicionada a que caiga un objeto con tasa de caída.

## 7. Economía y comerciantes
Oro individual (enemigos, misiones, ventas; compras/mejoras); cristales individuales (jefes/objetivos especiales; mejoras avanzadas); materiales compartidos por familia (desmontaje/fabricación/mejora). Recompensas grupales no competitivas; recogida automática de oro/materiales; contabilizar una sola vez cada material compartido. Herrero: fabricación, mejora y desmontaje; mercader: compra/venta, renueva tras aventuras; encantador: modifica secundarios y redistribuye puntos (gratis para puntos del personaje). Objetos mejorables hasta +5, costes crecientes, éxito garantizado, nunca destrucción. Inventario 30 objetos no equipados por personaje; almacén personal, ordenación, venta/desmontaje múltiple, favoritos protegidos, comparativa visual.

## 8. Mundos y mazmorras
Seis mundos oficiales; rangos orientativos, 5 fases por mundo, 6–8 tipos de enemigos, 2 minijefes, 1 jefe final, 1 conjunto exclusivo y 4 legendarios exclusivos por mundo como objetivo de contenido. Misiones de exploración, combate, rescate, tesoro, defensa y oleadas. Mapas híbridos: habitaciones/zonas prediseñadas combinadas proceduralmente; jefes y zonas especiales fijas. Cámara compartida con zoom, límite de separación, minimapa revelado al explorar, secretos, cofres, eventos, repetición y dificultades superiores.

| Mundo | Nivel recomendado | Enemigos/tema | Jefe propuesto |
|---|---|---|---|
| Bosque encantado | 1–8 | Plantas e insectos gigantes | Guardián del bosque |
| Mundo de agua | 9–16 | Ajolotes obligatorios, criaturas acuáticas, piratas | Kraken maldito |
| Desierto perdido | 17–24 | Hormigas obligatorias, escorpiones, momias | Faraón eterno |
| Mundo de dulces | 25–32 | Unicornios malvados obligatorios, golosinas vivientes | Rey de las pesadillas dulces |
| Tierra prehistórica | 33–40 | Dinosaurios, volcanes | Rey de la prehistoria |
| Planeta desconocido | 41–50 | Robots, extraterrestres | Emperador mecánico |

La Aldea del Umbral presenta los seis destinos en dos filas de estaciones seleccionables. Los mundos aún en desarrollo se muestran como Próximamente. El acceso a cada nuevo mundo jugable exige que todos los perfiles del equipo hayan completado Aventurero en el anterior. Los rangos de nivel orientan la preparación y las estrellas son opcionales. [Diseño de portales y dificultad](WORLD_PORTALS_DIFFICULTY.md)

### Estrellas de maestría
Tres misiones especiales realmente exigentes por mundo, una estrella por desafío (18 en total). Premian habilidad, cooperación y dominio; escalar nivel y condiciones para evitar trivializarlas con equipo/nivel alto. Tres estrellas de un mundo otorgan ventaja permanente acumulable; 18 desbloquean mazmorra y jefe exclusivos con legendarios. Estrellas solo para perfiles participantes. Ejemplos de retos (no definitivos):

| Mundo | Habilidad | Cooperación | Dominio | Bono propuesto por 3 |
|---|---|---|---|---|
| Bosque | Jefe sin daño | Defender árbol intacto | Tiempo récord | +5% vida |
| Agua | Esquivar trampas | Defender barco 10 oleadas | Dos capitanes simultáneos | +5% velocidad ataque |
| Desierto | Templo sin curarse | Desafíos coordinados | Jefe sin especiales | +5% regeneración maná |
| Dulces | Río sin impactos de peligros ni caídas | Fortaleza con 2–3 participantes, ambos cofres y sin caídas | Rey sin impactos del jefe ni caídas, tras sus tres patrones normales | +5 % velocidad de movimiento por perfil (solo fuera de retos normalizados) |
| Prehistoria | Estampida sin daño | Defender 3 nidos | 3 minijefes consecutivos | +5% defensa |
| Planeta | Circuito láser | Defender 3 generadores | Jefe dificultad máxima | +5% daño especial |

Adaptar desafíos cooperativos al número de jugadores o indicar explícitamente requisitos de grupo. Las reglas implementadas para Dulces están en [Progresión 0.9.2](DULCES_092_PROGRESSION.md).

## 9. Enemigos y jefes
Arquetipos reutilizables: cuerpo a cuerpo, tirador, tanque, veloz, embestidor, sanador, invocador y explosivo. Categorías: normal, élite (modificador aleatorio), minijefe, jefe final, jefe secreto. Ataques peligrosos anticipados visualmente, patrones aprendibles, fases de jefe según vida, vulnerabilidades temporales y prioridades tácticas; dificultad por mecánicas antes que inflar estadísticas.
- Bosque: raíces, invocaciones, plantas curativas destruibles.
- Agua: ajolote chispeante y chamán, cangrejo tanque, medusa, pirata anfibio; Kraken con tentáculos/oleadas.
- Desierto: obreras en enjambre, soldado, reina menor invocadora; faraón con guardianes y trampas.
- Dulces: unicornios malvados élite/minijefe, gominolas, regaliz, algodón de azúcar, pasteles, chocolate peligroso.
- Prehistoria: embestidas, terremotos, erupciones.
- Planeta: láseres, drones, escudos, puntos débiles.

## 10. Cooperación, dificultad y endgame
1–3 jugadores; vida/daño/cantidad enemigos orientativa: 1=100/100/100%, 2=160/110/125%, 3=220/120/150%. Calibrar por encuentro para que cooperar sea ventajoso si se coordina el grupo. Dificultades progresivas: Aventurero, Veterano, Heroico, Legendario; XP 100/125/150/200%, botín de alta rareza relativo 100/150/225/300% (normalizar distribución). Incorporar mecánicas y élites en dificultades superiores.
Resurrección manteniendo interacción 3 s; caída total vuelve al último punto de control, sin perder equipo ni XP; habilidades de apoyo; intercambio; entrada/salida de jugadores en aldea; sincronización temporal de niveles para grupos mixtos (algoritmo pendiente, no alterar nivel persistido).
Endgame: 18 estrellas, mazmorras infinitas, desafío de jefes, equipo óptimo, mascotas/apariencias coleccionables, portales secretos y Maestro del multiverso. XP después del 50 genera niveles de maestría compartidos por personajes de un perfil, con mejoras limitadas.

## 11. Perfiles y guardado
Perfiles configurables, 8 personajes por perfil; selección de perfil/personaje/dispositivo antes de aldea. Personaje: nivel/XP, atributos/habilidades, equipo/inventario, oro/cristales. Perfil: mundos, estrellas, maestría, colecciones, mandos. Grupo local: materiales compartidos. Guardado automático en eventos relevantes, IndexedDB, exportación/importación JSON, migraciones de versiones, último guardado válido recuperable. Sin backend; advertir riesgo de borrar datos del navegador. Evitar datos personales predefinidos. Progreso de campaña independiente por perfil; ayudar a otros a completarlo.

## 12. UI/UX
Español, legibilidad en monitor externo, 16:9 y 1080p como referencia, adaptable y pantalla completa. Mandos y teclado, sin exigir ratón; controles configurables, pausa global. HUD por jugador con vida/maná/XP, clase/nivel y habilidades; colores identificativos y círculos bajo personajes. Minimapa superior derecho, objetivos superior izquierdo, vida enemigos/jefes, números de daño y aviso de especial. Inventarios consultables simultáneamente en aldea; rareza por color/nombre/símbolo; opciones de reducir efectos y números. Pantallas: inicio/configuración/copias, perfiles/personajes, aldea, inventario, atributos/habilidades, mapa de mundos y estrellas, resultados, colecciones. Celebraciones por nivel, legendario, crítico, estrella, jefe y mundo.

## 13. Sonido
Música instrumental por escenario: aldea acogedora; bosque mágico; agua misteriosa/pirata; desierto percusión; dulces juguetón/siniestro; prehistoria tribal/épico; planeta electrónico; jefes épico; victoria triunfal. SFX distinguibles por clase/evento, avisos suaves, variaciones, límite de simultaneidad, transiciones musicales. Controles de volumen general, música, combate, ambiente e interfaz. Sin voces inicialmente. Recursos originales o con licencias adecuadas y atribución.

## 14. Desarrollo
Ver ROADMAP.md, ARCHITECTURE.md y BALANCING.md. Implementación incremental, pruebas y validación familiar antes de avanzar. Nombre aprobado: **Wildverse**. No cambiar el nombre del repositorio ni URL de publicación sin petición expresa.
