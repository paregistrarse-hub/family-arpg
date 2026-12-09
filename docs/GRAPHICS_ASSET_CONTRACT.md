# Contrato de recursos gráficos de Wildverse v0.4.1

El paquete definitivo se incorpora en `public/art/characters/`. El `manifest.json` incluido lista el paquete integrado. Para actualizarlo, modifica el manifiesto y añade los archivos que referencia. El proyecto ya contiene el cargador y el laboratorio. Los retratos provisionales proceden de los píxeles existentes de Wildverse. Los cuerpos, armas y efectos de producción requieren sus PNG y créditos de autoría y licencia.

## Estructura y archivos

```text
public/art/characters/
  manifest.json
  species/
    tiger/
    monkey/
    panda/
    dragon/
  weapons/
    sword/
    bow/
    spellbook/
    scepter/
  armor/
  accessories/
  effects/
```

- El manifiesto tiene `"version": 1`. Las rutas de `image` y `data` son relativas al manifiesto, distinguen mayúsculas y minúsculas y usan letras ASCII, números, guiones y guiones bajos en carpetas y nombres. Usa `.png` para texturas y `.json` para atlas.
- Entrega **PNG RGBA con fondo transparente**. La referencia de celda es **128 × 128 px**. Los movimientos amplios y efectos pueden usar celdas mayores, como 192 × 192 o 256 × 256. El cargador admite dimensiones de fotograma de hasta 2048 px por eje. Mantén completos los extremos de armas y efectos.
- **Hoja Phaser** con `kind: "sheet"`, `image`, `width` y `height`. Cada hoja tiene una sola medida de celda. La cuadrícula comienza en la esquina superior izquierda, sin márgenes ni separación. El índice numérico empieza en 0 y avanza por filas de izquierda a derecha. Usa hojas distintas para diferentes tamaños de celda.
- **Atlas Phaser** con `kind: "atlas"`, `image` y `data`. Exporta TexturePacker JSON Hash o JSON Array de una sola página por textura. Desactiva recorte y rotación. Un fotograma usa un ID de texto como `tiger/basic/east/00` y un rectángulo `frame: {x,y,w,h}` dentro del PNG. Puedes repartir el paquete entre varios atlas. Se recomienda limitar cada página a 2048 × 2048 px para facilitar las pruebas en GPU modestas. Usa padding/extrusión exterior si el empaquetador lo admite.
- Referencia un mismo recurso desde varios clips para reutilizar fotogramas. Los IDs de manifiesto usan minúsculas ASCII, números, guion y guion bajo, con una letra inicial. Los IDs de atlas admiten letras, números, `_`, `-`, `.` y `/`. Usa nombres estables y únicos por textura. `__BASE` es un nombre reservado por Phaser.

## Especies, armas y capas

| Cuerpo en `bodies` | Arma en `weapons` | Clase que selecciona el arma |
| --- | --- | --- |
| `tiger` · tigre | `sword` · espada | Guerrero |
| `monkey` · mono | `bow` · arco | Arquero |
| `panda` · panda | `spellbook` · libro mágico | Mago |
| `dragon` · dragón | `scepter` · cetro mágico | Invocador |

Las columnas son catálogos independientes. El motor combina cualquiera de los cuatro cuerpos con cualquiera de las cuatro clases. Entrega los cuerpos sin el arma dibujada dentro de la capa base. `armor` y `accessories` son capas visuales opcionales indexadas por especie en esta versión. El orden de dibujo es cuerpo, armadura, arma, accesorio y efecto. El color identificativo del jugador se mantiene en los indicadores de arena. Los PNG definitivos se renderizan con sus colores de origen.

### Pivote y anclajes

- `pivot: [x,y]` indica el punto del fotograma que coincide con el centro lógico de la entidad. Las coordenadas usan píxeles desde la esquina superior izquierda del fotograma completo, con X hacia la derecha e Y hacia abajo. Si no se indica pivote se usa el centro de la celda. Para celdas de 128 px, `[64,96]` es un punto inicial útil si el apoyo del personaje está a esa altura. Mantén el apoyo estable entre fotogramas.
- `anchors` permite declarar `armor`, `weapon`, `accessory` y `effect` en cada fotograma del cuerpo. El pivote de la capa independiente se coloca en su anclaje. Para un arco o espada, usa el punto de agarre como pivote de su fotograma. Ajusta el anclaje con el movimiento de la mano.
- `scale` expresa unidades lógicas por píxel del recurso. El valor por defecto es **0,5** y admite 0,125–4. A escala 0,5, una celda de 128 px ocupa 64 unidades lógicas. Para un mismo tamaño aparente, conserva la escala y añade transparencia alrededor del ataque amplio. El hitbox de jugador de la arena tiene radio fijo de 15 unidades. No se deriva de las celdas, las capas ni sus anclajes.
- Las capas siguen la fracción de avance del clip del cuerpo. Pueden tener otra cantidad de fotogramas. Si el recurso, el clip o el anclaje de ese fotograma no está disponible, se omite esa capa. Un efecto de habilidad sin anclaje `effect` usa el centro de la entidad. El laboratorio muestra hitbox, pivote, caja del sprite y puntos de anclaje mediante colores.

## Clips, orientación y eventos

Cada entrada de cuerpo o capa contiene clips por estado y orientación. Las orientaciones válidas son `north`, `east`, `south` y `west`. Una entrada `all` sirve de respaldo para cualquier dirección del **mismo estado**. El cargador busca primero la dirección exacta. Para el paquete definitivo, revisa las cuatro direcciones de movimiento y los ataques en el laboratorio. No se espejan armas de forma automática.

| Clave | Acción | Reproducción |
| --- | --- | --- |
| `idle` | Reposo y respiración | Bucle |
| `move` | Desplazamiento | Bucle por dirección |
| `basic` | Ataque básico | Una vez al aceptar el ataque |
| `special` | Ataque especial | Una vez al aceptar el especial |
| `hurt` | Recepción de daño efectiva | Una vez |
| `fall` | Caída y pose derribada | Una vez. El último fotograma es la pose derribada |
| `revive` | Resurrección completada | Una vez |
| `celebrate` | Victoria | Una vez para personajes en pie |

- Cada clip tiene `texture`, `fps` entre 1 y 60 y de 1 a 120 entradas en `frames` ordenadas. La duración total es `frames.length × 1000 / fps` ms. Puedes repetir un ID en la lista para sostener un dibujo más tiempo. Prepara una pose final de caída legible también fuera del contexto del fotograma anterior.
- La caída interrumpe cualquier pose y conserva su último fotograma hasta resucitar. La resurrección, celebración y daño tienen prioridad sobre los ataques. El especial tiene prioridad sobre el básico. Reposo y movimiento se recuperan al terminar una acción. Las diagonales se asignan al eje de orientación más próximo. Los ataques conservan su orientación de lanzamiento.
- Si un clip de ataque excede el tiempo de recarga real, se acelera visualmente para encajar. La lógica de daño, maná, retardo de impactos y resurrección sigue en el motor de combate. Los botones del laboratorio permiten probar la reproducción entre 0,25× y 2×.
- Los fotogramas del cuerpo pueden declarar `events` con hasta ocho IDs, por ejemplo `["release"]` o `["impact"]`. Se emiten como señales de presentación `character-visual-cue` en Phaser, con ID, número de jugador y fotograma. Se emiten al cruzar el fotograma y pueden repetirse en un bucle. Son marcas para integrar efectos, sonido o inspección y no ejecutan reglas de combate. En v0.4.1 no tienen consumidores de audio.
- `effects` define clips de efecto independientes y `skillEffects` los asigna por ID de habilidad del catálogo. Un mismo clip de cuerpo `basic` o `special` puede acompañar muchas habilidades. El efecto configurado comienza al aceptar esa habilidad. Usa fotogramas iniciales vacíos si necesitas un retardo puramente visual. Los efectos de ataque existentes siguen proporcionando el feedback funcional.

## Ejemplo válido de manifiesto parcial

Este ejemplo ilustra el formato. Completa las direcciones, poses y especies para preparar la entrega definitiva. Los nombres de PNG y fotogramas deben corresponder al paquete entregado.

```json
{
  "version": 1,
  "textures": {
    "tiger-idle": {
      "kind": "sheet",
      "image": "species/tiger/idle.png",
      "width": 128,
      "height": 128
    },
    "equipment": {
      "kind": "atlas",
      "image": "weapons/equipment.png",
      "data": "weapons/equipment.json"
    }
  },
  "bodies": {
    "tiger": {
      "idle": {
        "south": {
          "texture": "tiger-idle",
          "fps": 6,
          "scale": 0.5,
          "frames": [
            {
              "id": 0,
              "pivot": [64, 96],
              "anchors": {"weapon": [83, 74], "effect": [84, 70]}
            },
            {
              "id": 1,
              "pivot": [64, 96],
              "anchors": {"weapon": [83, 73], "effect": [84, 69]}
            }
          ]
        }
      }
    }
  },
  "weapons": {
    "spellbook": {
      "idle": {
        "south": {
          "texture": "equipment",
          "fps": 6,
          "frames": [{"id": "spellbook/idle/south/00", "pivot": [18, 28]}]
        }
      }
    }
  },
  "armor": {},
  "accessories": {},
  "effects": {
    "arcane-flash": {
      "texture": "equipment",
      "fps": 12,
      "frames": [{"id": "effects/arcane-flash/00", "pivot": [32, 32]}]
    }
  },
  "skillEffects": {"arcane-orb": "arcane-flash"}
}
```

## Validación de entrega

1. Coloca el manifiesto y archivos en la carpeta indicada y registra su autoría. Ejecuta `npm run build` y `npm run preview`. Revisa que el paquete esté en `dist/art/characters/` y las solicitudes funcionen también bajo `/family-arpg/`.
2. Forma un equipo y abre **Laboratorio de combate → Pausa → Laboratorio gráfico**. Elige especie, clase, pose, orientación y velocidad. Activa **Hitbox, anclajes y límites**. Pulsa **Reproducir animación**. Comprueba los apoyos, armas y encuadres con el zoom de inspección. Para la caída, espera al texto **Derribado** y confirma que se sostiene el fotograma final. Reproduce **Resurrección** para revisar la transición inversa.
3. Comprueba la lectura **Definitivo** para las poses entregadas y **Provisional** para clips incompletos. El respaldo usa el retrato existente y sus transformaciones de prueba. Una textura ausente o un fotograma inválido no impiden iniciar la arena. Al comparar cuerpos y armas, verifica las 16 combinaciones y revisa que el recurso corresponda a la especie y al arma por separado.
4. Activa el monitor, elige 12, 30, 60 o 100 enemigos y usa **Aplicar escenario** para volver al combate. Repite con el mismo equipo y el mismo guion alternando el selector de recursos. La comparación conserva la última ventana completa de combate por modo y carga en la sesión. La lectura «personajes con recursos definitivos» cuenta cuerpos definitivos en el instante de muestreo y ayuda a detectar pruebas con respaldo. Para medir hardware, aplica el [protocolo reproducible a 1080p](TECHNICAL_AUDIT.md#medición-con-gpu-real-a-1080p).

## Extensión del paquete integrado

`combatVariants[species][weapon][basic|special][east|west]` usa los mismos campos que un clip de cuerpo. Son imágenes compuestas con arma incluida. El laboratorio las carga por selección y las muestra sin una segunda arma ni un segundo efecto. Los ataques verticales conservan el respaldo modular suministrado. Las poses compuestas quedan fuera de la carga normal de arena.

El logotipo y los retratos están en `public/assets/wildverse/`. Los GIF y láminas originales quedan en `art-reference/`. El catálogo de efectos original se conserva como referencia. Las tres imágenes de proyectil activadas viajan con las entidades del juego. Consulta el [informe de integración](ART_INTEGRATION_REPORT.md) y la [entrega del paquete](art-package-v041/LEEME.md).

### Entrega del logo de portada

`public/assets/wildverse/logo.webp` es el original aprobado y el respaldo en navegadores sin JPEG XL. `logo.jxl` conserva los píxeles RGB y las dimensiones (1514 × 1039); no es un segundo diseño ni un recurso de Phaser. El navegador elige un único archivo con `<picture>`. El JPEG XL pesa 1.477.407 bytes frente a 1.774.392 del WebP (−16,7 %).

Al actualizar el original, regenerar el derivado sin redimensionar ni introducir pérdidas. Para el logo actual se decodificó WebP a PNG RGB y se convirtió con `ffmpeg -i logo.png -frames:v 1 -c:v libjxl -distance 0 -effort 9 logo.jxl`. La prueba de navegador compara los píxeles con el WebP en un navegador compatible y verifica que el respaldo se carga al desactivar la fuente preferente.
