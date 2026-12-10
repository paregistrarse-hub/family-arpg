# Dulces 0.9.2 — Bestiario B01

Paquete externo `Wildverse-v0.9.2-bestiario-B01.zip`, 3 368 811 bytes, SHA-256 `b23ef886ab02f2b03243d714685ee9c67b6330032264b86d6db1254a71056e59`. Contiene seis PNG separados, atlas PNG + JSON, inventario de candidatos, originales, preview y SHA256SUMS. **No se han subido los binarios a GitHub ni integrado en el motor.** Mantener separado de public y dist.

Se ha elegido la segunda hoja aislada generada con IA de las cinco identidades restantes, con cinco regiones independientes por alfa >=128. Recorte y reducción nearest-neighbor; no se dibujan animaciones mediante deformación. El unicornio de A01 se conserva byte por byte a 192 px. Las otras láminas de catálogo no cumplen aislamiento, perspectiva o bestiario; no utilizarlas ni extraer arte de ellas.

| ID | Rol | Celda RGBA | Pivote candidato | SHA-256 |
| --- | --- | --- | --- | --- |
| gominola | soldado | 128×128 | 64,100 | 56ba7aba60a5d97328862f0c732c21d589ec7961cddf8860d73b37f4b354061b |
| mago-regaliz | tirador | 128×128 | 64,100 | 6bd1f5b9e869533cf64dccd6919981c3dcd15df4a3a3d0e79ca5c6948db4919d |
| bruja-chocolate | chamán | 128×128 | 64,100 | f618621a91c5b457bad1758cdb6b5cb54512c04559c37b665c87eae17d2f7fbd |
| unicornio-malvado | tanque | 192×192 | 96,150 | 13d09820aa24a252cb26ec40dbf4f93bfa3eb0215d4ab6150d9221f692fa4712 |
| golem-chocolate | minijefe | 192×192 | 96,150 | e43458c81c5095c9dba23c1fdd335835e12a638a8ff26946c1255dcd83f89e5b |
| rey-pesadillas-dulces | jefe | 256×256 | 128,200 | f1c4df96251cdad35857164ca5a10c2437fbae074074959fdffe4fdea2260f5d |

Atlas de prueba `bestiario-candidato.png`: 1024×256, 1 MiB RGBA teórico, SHA-256 `b473039264bbbd10cce900ed5c8e09b152555c565b860ac883ee1191d2d08121`. JSON de atlas tipo hash sin rotar ni recortar. No es el manifiesto definitivo del cargador de enemigos. Verificadas dimensiones, transparencia, margen de alfa, decodificación con Pillow, correspondencia exacta de cada región del atlas con PNG independiente y CRC del ZIP. Preview inspeccionada visualmente. El Rey tiene solo 5 px de margen derecho en la fuente umbralizada, revisar cetro; no se ha validado pose en motor ni tamaño aparente. Los pivotes no determinan hitboxes. El atlas no demuestra rendimiento en GPU ni conformidad artística.

Cada identidad tiene un solo fotograma candidato de reposo en vista oblicua orientada aproximadamente hacia el este. Faltan orientaciones y clips reales de reposo, marcha, anticipación, ataque, daño, caída y recuperaciones según arquetipo. Falta variante caramelizada del gólem. Los intentos de props, entorno y equipo devolvieron láminas incompatibles: no se incorporan. Pendientes los cinco biomas modulares, cuatro iconos legendarios, cinco piezas Corte de azúcar, VFX y validación audiovisual de la escena. El audio A02 se conserva aparte. No cambiar main, guardado ni portal, no usar Codex para producir estos recursos. PR #25 sigue en borrador, CI anterior a este registro en verde (48324259618 y 48324259726). No considerar completo el handoff.