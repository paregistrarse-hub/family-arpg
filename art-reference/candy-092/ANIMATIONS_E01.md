# Dulces 0.9.2 — Animaciones E01

Paquete externo Wildverse-v0.9.2-animaciones-E01.zip; [índice](animation-e01-index.json). 3 clips nuevos de 6 fotogramas distintos (18 poses): reposo del gólem, reposo del unicornio y embestida del unicornio. Se conserva por separado el reposo del rey C01. Los modelos estáticos B02 no se sustituyen. Cada atlas es RGBA, 3×2 celdas, sin rotación ni recorte. Se verificaron límites de celda, hashes, seis poses únicas por clip, punto inferior de alfa alineado con el pivote, CRC ZIP y comparación visual a escala común con B02. El GIF de embestida repite exclusivamente para revisión; su manifiesto no indica bucle.

## Calidad visual

- Gólem: reposo próximo a su modelo B02, pendiente transición y evaluación en motor.
- Unicornio: reposo más estrecho, con sombra integrada; embestida contiene diferencias en armadura de patas y proporciones. Son candidatos de revisión, no clips definitivos ni autorizados para sustituir B02. La duración propuesta no se vincula aún a física, avisos ni impacto.
- Gominola rechazada por arma/armadura no aprobadas; donut rechazado por cambio de glaseado y cara; chamán rechazado por halos opacos; otro reposo de rey redundante; intento de ataque del gólem fue un catálogo no utilizable. No incorporar dichos resultados.

Faltan marcha, ataques, daño, derrota y orientaciones completas según arquetipo; falta variante de gólem caramelizado. No hay enemigo con set de animaciones completo. Los binarios permanecen fuera del repositorio y no se ha probado su carga en Phaser. No afirmar que la CI valide estos clips. CI anterior a E01 en verde (48362070783, 48362070862); no se ha cambiado main, el combate o el guardado. PR #25 sigue en borrador. Sin Codex.
