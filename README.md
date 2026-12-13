# Wildverse · v0.9.4.g

ARPG familiar para 1–3 jugadores en pantalla compartida. Crea tus perfiles y personajes, elige quién juega con cada dispositivo y parte de la Aldea del Umbral hacia el Bosque encantado, el Reino de las mareas, el Desierto perdido, el Mundo de dulces, Tierra prehistórica y Planeta desconocido. Wildverse usa Phaser 3, TypeScript y Vite. El sitio funciona en el navegador sin backend.

[Jugar a la última versión publicada en GitHub Pages](https://paregistrarse-hub.github.io/family-arpg/).

## Ejecutar en local

Instala Node.js 24 LTS y npm. Si usas nvm, ejecuta `nvm use` desde la raíz del repositorio.

```sh
npm ci
npm run dev
```

Abre la URL que imprime Vite. Para probar los archivos de producción, ejecuta `npm run build` y luego `npm run preview`.

## Jugar

1. En **Perfiles y personajes**, crea un perfil y hasta ocho personajes con nombre, especie, clase y color. Tigre, mono, panda y dragón se pueden combinar con cualquiera de las cuatro clases. Cada clase tiene cuatro básicos y cuatro especiales que se desbloquean en los niveles 1, 5, 20 y 40. Cada especie aporta una pasiva.
2. En **Jugar**, elige de uno a tres participantes. Selecciona perfil, personaje y dispositivo por separado para cada jugador. Si dos jugadores quieren usar la misma combinación de especie y clase, crea dos personajes. El teclado y cada mando se asignan a un único participante.
3. Entra en la **Aldea del Umbral** y elige mundo, fase y dificultad en el portal. La expedición empieza con el primer movimiento o ataque. Podéis pausar, comerciar en la aldea y continuar con el mismo equipo. Mantened la interacción durante tres segundos cerca de un aliado caído. Si todos caen, el resultado permite volver al punto de control.

| Acción | Teclado | Mando con mapeo estándar |
| --- | --- | --- |
| Moverse en arena | WASD o flechas | Cruceta o joystick izquierdo |
| Ataque básico | J | ✕ (cruz) |
| Ataque especial | K | ○ (círculo) o □ (cuadrado, alternativa de v0.1) |
| Interactuar y resucitar | E, mantener 3 s | △ (triángulo), mantener 3 s |
| Pausar en arena | Esc | Start |
| Navegar | Tab o flechas, Enter para aceptar y Esc para volver | Cruceta o joystick, ✕ para aceptar y ○ para volver |
| Resultados y reinicio | Soltar controles, Tab y Enter | Soltar controles, cruceta y Start (o pausa calibrada) |
| Cambiar una opción | Flechas en el selector | Izquierda y derecha sobre el selector |

Puedes usar el **teclado en pantalla** para escribir los nombres con mando. El selector de archivos de importación usa los controles propios del navegador y del sistema. **Pantalla completa** amplía la interfaz conservando la arena compartida.

### Bosque encantado

Recorre el Umbral del bosque, la Bifurcación de los helechos y la Hondonada de la emboscada hasta el nido de la Araña gigante y el Santuario del Guardián. La cámara sigue al equipo y el minimapa revela las casillas que podéis ver. Seguid el sendero de tierra o tomaos un desvío para buscar cofres. Pulsad **E** o **△** cerca de uno para compartir su XP. Las patrullas ya están en el escenario cuando os acercáis y el paso a la siguiente zona se abre al vencer a las patrullas necesarias. Los jefes solo aparecen al cumplir sus dependencias y acercarse a su encuentro.

Las piedras luminosas marcan los puntos de control. Al alcanzar una nueva, el equipo recupera vida y maná. **Continuar exploración** recupera el último equipo que jugó la mazmorra, su posición, las patrullas activas y lo descubierto. Si todos caen, **Volver al punto de control** conserva la XP, el minimapa y los cofres abiertos. Si ese equipo tenía una partida del Bosque v0.4.2, **Continuar Bosque Alpha** abre su recorrido anterior.

Las marcas del Guardián anticipan el pisotón, el barrido de espinas y las raíces emergentes. A media vida acorta los avisos y cubre más terreno. Tras ganar, consultad el tiempo, los cofres, el daño y las resurrecciones. **Repetir aventura** vuelve a la entrada con el mismo equipo y sus niveles. [Mapa, balance y verificación](docs/MAZMORRAS.md)

### Reino de las mareas

El Reino de las mareas se abre cuando todos los perfiles del equipo han superado en Aventurero las cinco fases del Bosque. Explora **La costa de los ajolotes**, **El arrecife luminoso**, **El puerto naufragado**, **La fosa del tiburón** y **El templo del Kraken**. Lee los avisos del suelo, aprovecha las corrientes y busca los dos cofres de cada fase. Podéis salir a la aldea y continuar el recorrido con el mismo equipo.

La plaza muestra seis destinos. Elige un portal, revisa la fase, dificultad y requisitos, y confirma con el botón del panel de campaña. Los seis destinos son jugables y se desbloquean en orden. Cada mundo guarda sus victorias y estrellas por separado. Tras vencer al Kraken en Aventurero se habilitan tres retos acuáticos. Ganar sus tres estrellas otorga +5 % de velocidad de ataque a los personajes del perfil. [Reglas, validación y capturas](docs/PLAYABLE_090.md)

### Desierto perdido

Accede cuando todos los perfiles participantes hayan completado las cinco fases del Reino de las mareas en Aventurero. Recorre **Las dunas del exilio**, **El oasis de los espejismos**, **La necrópolis de los escarabajos**, **El hormiguero de la reina** y **El templo del Faraón eterno** (niveles orientativos 17–24). Las cuatro dificultades y tres retos se desbloquean progresivamente. Las tres estrellas del Desierto conceden +5 % de regeneración de maná al perfil. [Entrega y evidencias](docs/DESERT_091.md).

### Mundo de dulces

Se abre al completar el Desierto en Aventurero en todos los perfiles participantes. Recorre **Praderas de azúcar**, **Bosque de regaliz**, **Río de chocolate**, **Fortaleza de caramelo** y **Palacio de las pesadillas dulces** (niveles orientativos 25–32). Vencer al Rey en Aventurero abre tres maestrías con personajes normalizados. Sus tres estrellas otorgan +5 % de velocidad de movimiento a los personajes del perfil en la campaña, no en las pruebas normalizadas. [Reglas y guardado](docs/DULCES_092_PROGRESSION.md).

### Tierra prehistórica

Se abre cuando **todos los perfiles participantes** han completado las cinco fases de Dulces en Aventurero. Recorre el Valle de los Helechos Gigantes, el Pantano del Ámbar Vivo, el Cañón del Meteoro Caído, el Río Magmático de la Caldera y el Trono del Rey de la Prehistoria. El recorrido en Aventurero parte del nivel 32 y alcanza el 40 sin depender de cofres ni repeticiones.

Estampida intacta, Defender los tres nidos y Tríada ancestral son retos con equipo normalizado. Sus tres estrellas otorgan **+5 % de defensa relativa** al perfil en campaña, con el tope de defensa habitual. El conjunto Bastión primordial y los cuatro legendarios se consiguen jugando. [Integración](docs/PREHISTORIA_093_INTEGRACION.md) · [Progresión y guardado](docs/PREHISTORIA_093_PROGRESION.md).

### Planeta desconocido

Se abre cuando todos los perfiles del equipo han completado Prehistoria en Aventurero. Recorre la Zona de aterrizaje, el Bosque de cristales, la Fábrica de autómatas, la Ciudad de los centinelas y el Trono del Emperador mecánico. Las patrullas de pequeños alienígenas, drones, láseres, generadores y jefes forman el último tramo de la campaña, de nivel 40 a 50. Hay cuatro legendarios exclusivos, el conjunto Égida astral y tres maestrías. [Validación de Espacio](docs/ESPACIO_094_VALIDACION.md).

Los mundos jugables incluyen patrullas de objetivo y enemigos individuales opcionales con bajas persistentes por expedición. Los jefes se instancian cuando se cumplen sus requisitos y la zona está abierta; su barra refleja la vida real. La fauna individual no bloquea la progresión.

### Mandos USB tipo PS3

Conecta los mandos y pulsa un botón en cada uno para que el navegador los detecte. **Diagnóstico de mandos** muestra el nombre, índice, botones (`B`), ejes (`E`) y tipo de mapeo. Si lo abres durante una ronda, la partida queda en pausa.

- Si el mapeo es no estándar, configura la cruceta o el joystick y los ataques. Debes soltar cada control antes de indicar el siguiente. Los ataques calibrados sirven para aceptar y volver en los menús. **Configurar interacción** añade la acción de resucitar sin volver a calibrar los ataques. **Configurar pausa** permite asignar un botón independiente para abrir la pausa incluso si el mando carece de mapeo estándar. Puedes usar el teclado para iniciar la primera calibración.
- Se admiten crucetas expuestas como botones, como dos ejes o como un eje combinado con ocho valores equidistantes. Otras codificaciones pueden requerir el joystick para las diagonales.
- Los canales del diagnóstico guardan mapeos por identificador de dispositivo. El equipo se asigna desde **Jugar**. Si dos mandos idénticos cambian de orden o índice al reconectarlos, verifica las asignaciones. Si uno se desconecta en la arena, pausa y vuelve a **Cambiar equipo** para asignarlo de nuevo.

Usa un navegador actualizado y abre el juego desde HTTPS o `localhost`.

### Progresión

Las bajas de enemigos iniciales y la victoria en la arena dan XP íntegra a cada integrante del equipo, incluso si ha caído. El nivel va del 1 al 50. Al ganar un nivel aumentan los atributos según la clase y se obtienen dos puntos libres. En **Perfiles y personajes → Progresión** puedes gastar o devolver puntos y equipar un básico y un especial desbloqueados. Puedes usar el teclado o el mando.

Volver al punto de control conserva la XP. Repetir una baja del mismo encuentro no concede XP adicional. Después de la victoria, **Volver a jugar** comienza otro encuentro con sus propias recompensas.

### Combate y laboratorio

| Clase | Básico | Especial |
| --- | --- | --- |
| Guerrero | Espadazo en arco | Torbellino de acero |
| Arquero | Flecha rápida | Lluvia de flechas |
| Mago | Proyectil mágico | Explosión elemental |
| Invocador | Conjuro espiritual | Invocación de criaturas aliadas |

Mira hacia el enemigo para apuntar. El juego busca el objetivo visible más cercano dentro del sector de orientación. El básico se repite al mantener el botón y el especial consume maná. Los impactos efectivos aceleran la recuperación de maná. La vida se regenera tras dejar de atacar y recibir daño. Las marcas de suelo anticipan los ataques enemigos y el HUD muestra cuándo está listo el especial.

Para diagnóstico interno, añade `?diagnostico=1` a la URL. En **Formar equipo** aparecen la arena y **Laboratorio de combate**. En la pausa puedes cargar el encuentro completo o un arquetipo aislado y activar críticos garantizados. Abre **Progresión de prueba** para elegir nivel, especie, clase, atributos y habilidades simulados de cada participante. Pulsa **Aplicar escenario** para probarlos. El panel registra daño, recuperación de maná por impacto, pasivas e invocaciones. También muestra el escalado del equipo y el maná actual de cada jugador. La práctica se ejecuta en una sesión separada.

En la pausa del laboratorio puedes activar el **Monitor de rendimiento** y elegir una carga de **12, 30, 60 o 100 enemigos** en **Escenario de prueba**. El número de participantes se elige al formar el equipo. Sigue el [protocolo de medición a 1080p](docs/TECHNICAL_AUDIT.md#medición-con-gpu-real-a-1080p).

En **Pausa → Laboratorio gráfico** puedes combinar especie y clase, reproducir poses, variar dirección y velocidad, e inspeccionar el hitbox y los anclajes. **Definitivos con respaldo** carga los recursos declarados en el manifiesto cuando están disponibles. Para comparar, aplica la misma carga y repite en ambos modos con el monitor activo. Consulta el [contrato del paquete gráfico](docs/GRAPHICS_ASSET_CONTRACT.md).

El [paquete gráfico integrado](docs/ART_INTEGRATION_REPORT.md) incluye retratos, poses comunes y armas. En el laboratorio gráfico, **Diseño de ataque** permite inspeccionar los clips laterales compuestos. El selector **Efecto de muestra** muestra los efectos entregados.

### Guardado y copias

Los perfiles, personajes, calibraciones y rondas se guardan automáticamente en IndexedDB. Cada equipo ordenado puede conservar partidas independientes de la arena, la aventura Alpha y la mazmorra por mapa. **Continuar partida** preselecciona el último equipo registrado. En el modo de diagnóstico, **Arena del prototipo v0.1** permite continuar una ronda v0.1 conservada en el navegador. Los datos originales de `localStorage` permanecen disponibles. Los personajes de copias tempranas de v0.2 se convierten de lobo a tigre y de zorro a mono, conservando el resto de sus datos.

En **Copias de partidas**, puedes exportar JSON y revisar una copia antes de restaurarla. Restaurar una copia compatible reemplaza el guardado activo. La versión 0.9.4 guarda en v16 y migra los guardados v15 y anteriores; conserva el progreso de Dulces y los mundos previos. Las bajas de fauna opcional se guardan por expedición. Para volver a una revisión anterior, conserva la exportación que corresponde a esa revisión (v14 para v0.9.2, v13 para v0.9.1 y v11 para v0.9). Puedes descargar el estado anterior desde **Exportar copia anterior a la importación**. Las rondas de v0.2 mantienen las posiciones y proporciones de vida y maná al reanudarse en la arena actual. Una ronda JSON de v0.1 se restaura en la arena del prototipo. Conserva una exportación antes de borrar los datos del navegador o cambiar de origen.

Para copias de más de 4 MiB, selecciona el archivo JSON en el importador. Si otra pestaña ha escrito desde que abriste la partida, el guardado local rechaza la revisión anterior. Exporta el progreso de esa pestaña antes de recargarla si quieres conservarlo.

## Comprobar y publicar

```sh
npm run typecheck
npm test
npm run build
npx playwright-core install chromium
npm run test:integration
```

Para usar un Chromium ya instalado, indica su ejecutable con `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. El workflow ejecuta las comprobaciones en los Pull Requests a `main` y publica `dist/` tras integrar cambios en `main`. El origen de GitHub Pages debe estar configurado como **GitHub Actions**. Vite mantiene rutas relativas para `/family-arpg/`.

La integración automatizada usa mandos simulados. En Windows, comprobad con los dos PS3 USB físicos y el teclado la calibración, los cambios de dispositivo, las diagonales, la pausa, la resurrección y el combate simultáneo en el monitor externo. Tras integrar la versión, comprobad la carga y un ciclo de exportación e importación en GitHub Pages.

El paisaje, la aldea y los conejos aliados usan pixel art original de Wildverse. Los retratos recortan la misma pose chibi frontal del combate. Las [notas de v0.8 y capturas](docs/PLAYABLE_080.md) incluyen secuencias animadas. La [auditoría técnica](docs/TECHNICAL_AUDIT_080.md) recoge mediciones y prioridades. La [arquitectura](docs/ARCHITECTURE.md) describe el formato de guardado.

El **Inventario** se abre desde personajes, selección de equipo o pausa. Recoge tu botín en el Bosque con **E** o **△**. Consulta las [correcciones de la partida familiar](docs/PLAYABLE_071.md), la [campaña del Bosque](docs/PLAYABLE_070.md), la [Aldea del Umbral](docs/PLAYABLE_060_ALPHA.md), el [botín avanzado y las transferencias](docs/PLAYABLE_052.md), el [inventario de v0.5.1](docs/INVENTORY_051.md), el [bestiario de v0.4.4](docs/BESTIARY_044.md) y el [registro de deuda técnica](docs/TECHNICAL_DEBT.md).
