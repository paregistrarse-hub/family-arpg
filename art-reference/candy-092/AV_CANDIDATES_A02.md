# Dulces 0.9.2 — entregas candidatas audio A02 y unicornio A01

## Audio A02

Paquete generado fuera de GitHub: `Wildverse-v0.9.2-audio-A02.zip`, 2 951 558 bytes, SHA-256 `9d807e59c1e6f10760ce7397062bf933b78b184d08e22e11c7bdffa16e57bae1`. Contiene 32 Ogg, ocho MIDI editables, tres fuentes Python, manifiesto, informe de validación, README y hashes. No afirmar que los binarios estén en la rama: el conector no admite carga directa desde el contenedor. No se toca el audio publicado ni se incluye en dist. A02 sustituye a A01 como candidato de trabajo; conserva su motivo original, pero usa síntesis de osciladores y ruido sin banco instrumental ni muestras externas.

| Pista | BPM | Duración (s) | LUFS | dBTP | SHA-256 |
| --- | ---: | ---: | ---: | ---: | --- |
| praderas-de-azucar.ogg | 104 | 73,85 | -17,12 | -6,64 | d5ef607baa44a1a35a837adbb0f89f22ef51d3a785478688c7433257f1025e71 |
| bosque-de-regaliz.ogg | 88 | 87,27 | -17,09 | -6,53 | 8ac3cacff37c2b5b41b0315fc0056c1bdea2206ad5e0d13407c87188ee2a0fda |
| rio-de-chocolate.ogg | 96 | 80,00 | -17,07 | -7,31 | 44a0212017602f479ed8f56058699ba1ea35bf68abfd41fa5a39edc3c61ca5bf |
| fortaleza-de-caramelo.ogg | 108 | 71,11 | -17,22 | -6,12 | 5baaad89982b8840ad3a28ef981f5824b68f56971c3c4cc9e52c2e338423a24d |
| palacio-pesadillas-dulces.ogg | 82 | 93,66 | -17,21 | -6,17 | 3defd9958403a857ecc4943cceece9616f6d255ff5b8fdb87e0481abeb4dfe02 |
| golem-de-chocolate.ogg | 122 | 62,95 | -17,45 | -5,89 | 31ecf225143539681cec1d4252f9ebef0c0c518452961b3c0d58eec89974ad04 |
| rey-pesadillas-dulces.ogg | 132 | 58,18 | -17,37 | -6,44 | 2b946f64946addadb29af5f7031d8c499bc29a71379e6db53f7e60003fafcf56 |
| victoria-dulces.ogg | 108 | 9,89 | -17,14 | -5,24 | e93b9940070710ee0a31afdb080401c979d2968542ece78160836752cbf01fb2 |

24 SFX: gominola-impacto-1/2, regaliz-disparo/impacto, bruja-conjuro/curacion, unicornio-aviso/embestida/impacto, golem-paso/onda/fractura, rey-aviso/cetro/fase-dos, caramelo-fractura, chocolate-burbuja/peligro, jarabe-aviso/impacto, cofre-confiteria, recogida-legendaria, puerta-caramelo, checkpoint-dulces. 32 Ogg Vorbis verificados con FFprobe y decodificación completa FFmpeg; 44,1 kHz, estéreo música, mono SFX. Total Ogg 3 348 166 bytes. Siete bucles de 32 compases con salto de muestra en el empalme inferior al p99 interno; victoria no es loop. No hay saturación en el audio decodificado. Validación técnica, no escucha ni prueba de Web Audio. Informe validation.json SHA-256 `760b8ff5b17b901b7d0053155709c0ce5dabe97fa7ba5158488b111855dec558`. Pendiente evaluar calidad perceptiva, mezcla, variación, ambientación, avisos con tres jugadores y carga por escena. No se exige que todos los candidatos se integren.

## Arte A01

`Wildverse-v0.9.2-unicornio-A01.zip`, 1 520 389 bytes, SHA-256 `45eba980244d675e3c02863205a94e944498a812a3e64520d6cf90f9e2bd451e`. Original generado mediante IA para el tanque unicornio malvado, orientación este oblicua, un fotograma. Alfa inferior a 128 eliminado, recorte y reducción nearest-neighbor. No es un ciclo ni un paquete de producción.

| Archivo | Dimensiones | Caja de alfa (x1,y1,x2,y2; extremo exclusivo) | SHA-256 |
| --- | --- | --- | --- |
| unicornio-este-128.png | 128×128 RGBA | 8,21,120,100 | 219322efaf0a291ffa0175c04250e06e0edd2227587095355d9acc00825b2f25 |
| unicornio-este-192.png | 192×192 RGBA | 12,31,180,150 | 13d09820aa24a252cb26ec40dbf4f93bfa3eb0215d4ab6150d9221f692fa4712 |
| unicornio-original.png | 1536×1024 RGBA | Original con alfa tenue | 2a82818f304f79f393c02fc62383d5df9c2eccdffa3d9d1f6f81757ac8b0771a |

Pivotes candidatos (64,100) y (96,150). No confundir apoyo con hitbox. Validado que no hay recorte en las dos celdas, no movimiento ni continuidad. La generación de las orientaciones devolvió una lámina de catálogo con bestiario y roles incorrectos; se descarta completamente. Pendientes norte/sur/oeste y clips de reposo, marcha, anticipación, embestida, daño, caída y recuperación si procede; después comprobar el mismo modelo a escala real del motor. El resto de enemigos y escenarios sigue sin paquete gráfico válido.

## Estado

PR #25 sigue en borrador. CI del commit 1509e9a: 124/124 lógica, 48/48 navegador, benchmark completado. Esta documentación solo registra candidatos, sin cambiar el motor, guardados, main ni configuración. La entrega audiovisual no está completa ni en GitHub: conservar los ZIP y preparar su subida a una rama de arte antes de la integración. No consumir Codex para generar las imágenes o música. No declarar lista v0.9.2.
