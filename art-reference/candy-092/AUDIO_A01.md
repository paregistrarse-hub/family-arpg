# Mundo de dulces · Iteración A01

## Decisiones de arte
El piloto HTML anterior queda rechazado como referencia de calidad gráfica por la evaluación del usuario. Se conserva solo como evidencia histórica, nunca como asset de producción. Tres láminas conceptuales nuevas generadas por IA también quedan descartadas: perspectiva lateral, héroes no canónicos, roles/bestiario incorrectos y elementos no aislados. No reutilizar sus personajes, jefes ni diseños; no integrarlas en public. El objetivo sigue siendo pixel art cenital oblicuo de alta calidad, conservando el bestiario de seis identidades y cinco fases del documento de preproducción.

## Audio candidato A01
Dos partituras originales de 32 compases y siete instrumentos, con motivo compartido D–F#–A–B. Exploración 104 BPM; combate final 132 BPM. Cuatro efectos sintetizados originales, sin muestras externas. Paquete entregado por separado: Wildverse-v0.9.2-audio-A01.zip, incluye los seis Ogg, dos MIDI editables, generador Python, README y SHA256SUMS. **Los binarios y el generador no están en esta rama todavía.** No integrarlos en producción hasta validar escucha, créditos/licencia de instrumentos y mezcla real del juego.

| Archivo | Duración | LUFS integrados | Pico verdadero | SHA-256 |
| --- | ---: | ---: | ---: | --- |
| praderas-de-azucar.ogg | 73,85 s | -16,6 | -4,5 dBTP | c861359f10b822dfddcd636e65f04a3fa909ff459d0ab4daabdfee6b71569f36 |
| rey-pesadillas-dulces.ogg | 58,18 s | -16,8 | -4,8 dBTP | 2a1569c635d8a60535d527ff048446fd1443ec8535eba44452a69af059542b41 |
| aviso-embestida.ogg | 0,95 s | -16,0 | -3,1 dBTP | efc811b45b6bb65e391d1660ed4237aa996ac514df231bae34a3f8b3cfa4bdb2 |
| embestida.ogg | 0,48 s | -17,2 | -2,0 dBTP | 7c288c9aa22d6b49c4af8fb3de46fa9e08b1fe818ad35053021083318fa85c0f |
| impacto-caramelo.ogg | 0,48 s | -19,4 | -1,1 dBTP | efd5880054aeb8975ae7cde5d789b7f3226b867a42ac6f9e1f7facfe003f3970 |
| recogida-legendaria.ogg | 1,25 s | -14,1 | -2,2 dBTP | 7900645eb11a4a2b3d20b861d2625a18534f81070c75bf154cdebce08c9bbbf1 |

MIDI exploración: 5f192e0a58a582536cef5d39de4b66b63f76c07781f88bb1301cc40da0e1e2de.
MIDI jefe: 22e26e50fd3274e22f5cb28e850869c647800276648867cd18a61a67efe7af44.
Generador: c4a64755be79443c78b2537db449defdfac258a01000b16e73d7e189e1b4d84c.

Validación: FFmpeg decodificó todas las pistas Ogg Vorbis 44,1 kHz, música estéreo y efectos mono. Comprobados hashes y CRC ZIP. La unión del loop se corrigió con mezcla de 35 ms desde el ciclo siguiente y filtro circular; salto de muestra en el empalme inferior al p99 interno en ambas pistas. No implica certificación de ausencia de artefactos audibles. Render musical con FluidSynth y TimGM6mb.sf2 (Tim Brechbill y David Bolton, GPL-2, paquete Debian; banco no redistribuido). Confirmar condiciones de salida antes de publicar; SFX sin banco. No es una validación de escucha humana ni de la mezcla de Wildverse.

Rama de preproducción aislada del main consolidado. No incorporar este registro ni el piloto como una entrega funcional. Próxima producción visual: recursos independientes, no una lámina de catálogo.
