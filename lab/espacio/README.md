# Espacio · campaña de laboratorio no publicada

Preparar los recursos fijados por SHA-256: `python3 lab/espacio/prepare.py`.
Arrancar Vite con `npm run dev` y abrir `/lab/espacio/`.
Con el servidor en el puerto elegido, ejecutar `PLANET_PILOT_URL=http://127.0.0.1:5173 CHROMIUM_PATH=/ruta/a/chromium node lab/espacio/smoke.mjs`.

El laboratorio reutiliza ArenaScene, su combate, cámara y colisiones. Incluye cinco fases jugables y tres jefes activos, los 20 mapas definidos por dificultad, puertas, los dos cofres por fase, formaciones R03, avisos, peligros y pistas por bioma. El navegador verifica partidas completas en Aventurero con uno y tres héroes, incluyendo movimientos y patrones de los jefes. No escribe partidas ni concede XP o botín. El balance no está certificado para otras dificultades ni hardware físico. Faltan la integración en campaña, guardado persistente, recompensas y las maestrías. Este laboratorio no se publica como parte de GitHub Pages.
