# Family ARPG · Prototipo v0.1

Arena 2D cenital para tres jugadores en la misma pantalla. Usa Phaser 3, TypeScript y Vite. La compilación es estática y se ejecuta en el navegador.

[GitHub Pages](https://paregistrarse-hub.github.io/family-arpg/)

## Ejecutar en local

Instala Node.js 24 LTS y npm. Con nvm puedes ejecutar `nvm use` desde la raíz del repositorio.

```sh
npm ci
npm run dev
```

Abre la URL que imprime Vite. Para comprobar la versión de producción en local, ejecuta `npm run build` y luego `npm run preview`.

## Jugar

| Jugador | Dispositivo | Movimiento en ocho direcciones | Ataque básico | Ataque especial |
| --- | --- | --- | --- | --- |
| 1 · Verde | Teclado | WASD o flechas | J | K |
| 2 · Azul | Mando USB 1 | Cruceta o joystick izquierdo | ✕ (cruz) | □ (cuadrado) |
| 3 · Dorado | Mando USB 2 | Cruceta o joystick izquierdo | ✕ (cruz) | □ (cuadrado) |

La partida comienza con el primer movimiento o ataque. El ataque básico golpea por delante del personaje. El especial golpea alrededor y consume 30 puntos de maná, que se recupera automáticamente. Los enemigos esquivan obstáculos y hacen daño por contacto. El equipo gana al derrotarlos a todos y pierde cuando caen los tres jugadores. **Reiniciar partida** vuelve a colocar a todos los participantes y restaura sus recursos.

**Pantalla completa** amplía la interfaz conservando la arena compartida. Puedes salir con el mismo botón o con `Esc`.

### Mando USB tipo PS3

Conecta los mandos y pulsa un botón en cada uno para que el navegador los detecte. Abre **Diagnóstico de mandos** para ver el nombre, índice, tipo de mapeo, botones (`B`) y valores de ejes (`E`). La partida queda en pausa mientras el diagnóstico está abierto.

- Los mandos con mapeo estándar usan los controles de la tabla. Los selectores permiten cambiar qué dispositivo corresponde a cada jugador.
- Si el mapeo es no estándar, deja los controles en reposo y elige **Configurar cruceta**, **Configurar joystick** o **Configurar ataques**. Sigue las instrucciones y suelta cada control antes de indicar el siguiente. Configura los ataques y al menos un método de movimiento. Puedes configurar ambos.
- Se admiten crucetas expuestas como botones, como dos ejes o como un eje combinado con ocho valores equidistantes. Otras codificaciones de eje combinado pueden requerir el joystick para las diagonales.
- Los perfiles se guardan por jugador y por el identificador que expone el navegador. Si dos mandos idénticos cambian de orden al reconectarlos, verifica su asignación en el diagnóstico.

La API de mandos depende del sistema operativo y el navegador. Usa un navegador actualizado y abre el juego desde HTTPS o `localhost`.

### Guardado

Se guardan en `localStorage` las posiciones, la vida, el maná, los enemigos derrotados y los perfiles de mando. La partida se guarda cada tres segundos mientras se juega, al terminar y cuando el navegador avisa antes de ocultar o abandonar la página. Al recargar se recupera en el mismo navegador y origen. Si el guardado está bloqueado, se puede seguir jugando durante la sesión. Los efectos y tiempos de recarga de los ataques se reinician al cargar.

## Comprobar y publicar

```sh
npm run typecheck
npm test
npm run build
```

El workflow **Prototipo y GitHub Pages** ejecuta las comprobaciones en los Pull Requests a `main`. Cada actualización de `main` publica el artefacto `dist/`. En el repositorio, **Settings → Pages → Build and deployment → Source** debe estar configurado como **GitHub Actions**. Vite usa rutas relativas para cargar los archivos bajo `/family-arpg/`.

La validación local usó Chromium y la compilación servida bajo `/family-arpg/`. Se probaron tres jugadores simultáneos con dos mandos simulados, diagnóstico y calibración, combate, colisiones, guardado, restauración, resolución adaptable y pantalla completa. Queda pendiente comprobar dos mandos PS3 físicos y la publicación efectiva de esta versión al integrarla en `main`. Vite advierte del tamaño del paquete principal de JavaScript, que incluye Phaser.

## Estructura

- `src/game/` contiene la escena, arena, navegación, personajes, enemigos, combate y estado de partida.
- `src/input/` gestiona teclado, conexiones y perfiles de mando.
- `src/ui/` contiene el panel de estado y el diagnóstico de mandos.
- `tests/` verifica los mapeos, la navegación, las colisiones geométricas y la validación del guardado.
