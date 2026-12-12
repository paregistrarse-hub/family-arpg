# Zona de aterrizaje · Piloto no publicado

Preparar recursos de referencia fijados por SHA-256: `python3 lab/espacio/prepare.py`.
Arrancar el Vite del proyecto con `npm run dev` y abrir `/lab/espacio/`.
Con el servidor en el puerto elegido, ejecutar `PLANET_PILOT_URL=http://127.0.0.1:5173 CHROMIUM_PATH=/ruta/a/chromium node lab/espacio/smoke.mjs`.

El laboratorio reutiliza ArenaScene, su combate, cámara y colisiones. Prueba tres zonas y dos cofres, con las posiciones del diseño, puertas centradas, tropa animada R03 y láseres. No escribe partidas ni concede XP o botín. Los especialistas mantienen estrategias base del motor: sus efectos propios y el resto de la campaña aún no están integrados. Los niveles altos de referencia sirven para validar el flujo, no constituyen una prueba de equilibrio. Las pistas y avisos láser se cargan localmente y el audio se habilita mediante botón. No se publica este laboratorio como parte de GitHub Pages.
