# Catálogo de habilidades v0.4

Los valores son provisionales y se definen en `src/content/skills.ts` y `src/content/combat.ts`. El daño es base por impacto antes de atributos, pasivas y críticos. Distancias en píxeles, tiempos en milisegundos. La recarga se ajusta con Agilidad. Se puede equipar un básico y un especial desde Progresión, fuera de la arena. Los básicos cuestan 0 PM.


## Guerrero

| Nivel | Tipo | Habilidad | Daño / PM | Alcance / radio | Recarga | Comportamiento |
| ---: | --- | --- | --- | --- | ---: | --- |
| 1 | Básico | Espadazo en arco | 29 / 0 | 74 | 360 | Corte cercano que alcanza a varios enemigos frente al personaje. |
| 1 | Especial | Torbellino de acero | 55 / 32 | 108 | 660 | Giro que golpea a los enemigos cercanos en todas direcciones. |
| 5 | Básico | Golpe doble | 17 / 0 | 67 | 455 | Dos cortes sucesivos. Mantén al enemigo cerca. 2 impactos separados por 115 ms. |
| 5 | Especial | Onda expansiva | 49 / 35 | 204 | 780 | Onda frontal ancha que atraviesa hasta tres enemigos. Velocidad 370 px/s. |
| 20 | Básico | Estocada perforante | 24 / 0 | 116 | 395 | Ataque lineal largo que alcanza a los enemigos alineados. |
| 20 | Especial | Salto devastador | 58 / 39 | 157 / 73 | 900 | Salto corto seguido de un impacto en el punto de aterrizaje. Respeta muros y distancia del equipo. Retardo 210 ms. |
| 40 | Básico | Golpe aplastante | 49 / 0 | 64 | 670 | Golpe lento y corto que frena a los enemigos alcanzados. Velocidad enemiga al 65 % durante 720 ms. |
| 40 | Especial | Furia de acero | 29 / 45 | 66 | 850 | Barrera ofensiva cercana y un refuerzo temporal del daño básico y la defensa. Básicos ×1.22, mitigación extra de 12 puntos porcentuales durante 4600 ms. |

## Arquero

| Nivel | Tipo | Habilidad | Daño / PM | Alcance / radio | Recarga | Comportamiento |
| ---: | --- | --- | --- | --- | ---: | --- |
| 1 | Básico | Flecha rápida | 22 / 0 | 255 | 300 | Flecha de largo alcance y cadencia alta. Se detiene en el primer enemigo. Velocidad 680 px/s. |
| 1 | Especial | Lluvia de flechas | 52 / 34 | 245 / 83 | 680 | Una descarga rápida cubre el área marcada a distancia. Retardo 430 ms. |
| 5 | Básico | Flecha doble | 13 / 0 | 222 | 395 | Dos flechas en abanico. A corta distancia ambas pueden impactar. Velocidad 650 px/s. |
| 5 | Especial | Flechas explosivas | 34 / 37 | 225 / 49 | 780 | Tres flechas que explotan al impactar en enemigos. Premia acercarse para concentrar el daño. Velocidad 560 px/s. |
| 20 | Básico | Flecha perforante | 18 / 0 | 275 | 445 | Flecha fina de largo alcance que atraviesa hasta cuatro enemigos. Velocidad 750 px/s. |
| 20 | Especial | Trampa de raíces | 32 / 35 | 188 / 71 | 850 | Zona que tarda en activarse e inmoviliza a los enemigos alcanzados. Retardo 520 ms. Velocidad enemiga al 0 % durante 1600 ms. |
| 40 | Básico | Flecha espectral | 33 / 0 | 295 | 555 | Flecha muy rápida que frena al objetivo. Su cadencia es menor que la de Flecha rápida. Velocidad 880 px/s. Velocidad enemiga al 76 % durante 720 ms. |
| 40 | Especial | Tormenta de flechas | 19 / 44 | 220 / 69 | 940 | Cuatro descargas en la misma zona. Rinde más si el grupo retiene a los enemigos. Retardo 360 ms. 4 impactos separados por 420 ms. |

## Mago

| Nivel | Tipo | Habilidad | Daño / PM | Alcance / radio | Recarga | Comportamiento |
| ---: | --- | --- | --- | --- | ---: | --- |
| 1 | Básico | Proyectil mágico | 28 / 0 | 216 / 30 | 440 | Proyectil que causa una explosión pequeña al impactar. Velocidad 430 px/s. |
| 1 | Especial | Explosión elemental | 72 / 42 | 196 / 114 | 810 | Explosión de área de alto daño con un retardo breve. Retardo 260 ms. |
| 5 | Básico | Rayo de hielo | 19 / 0 | 235 | 465 | Impacto rápido y preciso que ralentiza. Velocidad 790 px/s. Velocidad enemiga al 58 % durante 1050 ms. |
| 5 | Especial | Nova de hielo | 42 / 37 | 112 | 770 | Congela parcialmente a los enemigos cercanos sin apuntar a distancia. Velocidad enemiga al 30 % durante 1420 ms. |
| 20 | Básico | Descarga eléctrica | 27 / 0 | 187 | 510 | Descarga instantánea que salta a un segundo enemigo cercano con daño reducido. Hasta 2 objetivos, radio de enlace 72 px, daño por salto al 65 % del anterior. |
| 20 | Especial | Cadena de rayos | 58 / 44 | 225 | 910 | Hasta cinco impactos enlazados. Los rayos no atraviesan obstáculos. Hasta 5 objetivos, radio de enlace 112 px, daño por salto al 83 % del anterior. |
| 40 | Básico | Orbe arcano | 24 / 0 | 215 / 40 | 640 | Orbe lento que atraviesa objetivos y expande el impacto a su alrededor. Velocidad 235 px/s. |
| 40 | Especial | Lluvia de meteoritos | 33 / 53 | 205 / 98 | 1260 | Tres meteoritos en un área marcada. Su retardo exige anticipar el movimiento. Retardo 750 ms. 3 impactos separados por 520 ms. |

## Invocador

| Nivel | Tipo | Habilidad | Daño / PM | Alcance / radio | Recarga | Comportamiento |
| ---: | --- | --- | --- | --- | ---: | --- |
| 1 | Básico | Conjuro espiritual | 21 / 0 | 208 | 380 | Proyectil espiritual de cadencia media y alcance intermedio. Velocidad 470 px/s. |
| 1 | Especial | Invocación de criaturas aliadas | 15 / 44 | 420 | 850 | Dos criaturas equilibradas persiguen y distraen a los enemigos durante un tiempo limitado. 2 aliados de 45 PV, 137 px/s, alcance de ataque 34 px, cadencia 850 ms y duración 7200 ms. |
| 5 | Básico | Garra espectral | 32 / 0 | 84 | 460 | Garra de corto alcance que ralentiza a varios objetivos. Velocidad enemiga al 73 % durante 630 ms. |
| 5 | Especial | Invocación de lobos | 13 / 45 | 420 | 870 | Dos lobos rápidos, frágiles y de cadencia alta. Útiles para perseguir enemigos. 2 aliados de 32 PV, 200 px/s, alcance de ataque 30 px, cadencia 580 ms y duración 6100 ms. |
| 20 | Básico | Orbe fantasmal | 26 / 0 | 237 | 570 | Orbe que atraviesa hasta tres enemigos en línea. Velocidad 330 px/s. |
| 20 | Especial | Gólem ancestral | 29 / 49 | 420 | 980 | Un aliado resistente y lento que distrae al enemigo durante más tiempo. 1 aliados de 145 PV, 92 px/s, alcance de ataque 43 px, cadencia 1300 ms y duración 9700 ms. |
| 40 | Básico | Almas errantes | 12 / 0 | 192 | 560 | Tres almas en abanico para cubrir varias trayectorias. Velocidad 420 px/s. |
| 40 | Especial | Ejército espiritual | 12 / 55 | 420 | 1050 | Cuatro aliados débiles de corta duración que presionan objetivos cercanos. 4 aliados de 29 PV, 152 px/s, alcance de ataque 34 px, cadencia 690 ms y duración 5000 ms. |
