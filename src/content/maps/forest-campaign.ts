import type { DungeonMap } from './types.ts'

// New campaign maps. The published bosque-encantado expedition remains untouched.
// Pixel coordinates use the existing 180px terrain grid and existing forest bestiary.
export const FOREST_CAMPAIGN_MAPS: readonly DungeonMap[] = [
  {
    "id": "bosque-fase-1",
    "bestiary": "forest",
    "name": "El umbral de los lobos",
    "geometry": {
      "columns": 26,
      "rows": 14,
      "tileSize": 180,
      "walkable": [
        [
          1,
          4,
          7,
          8
        ],
        [
          9,
          2,
          7,
          10
        ],
        [
          17,
          5,
          8,
          7
        ],
        [
          8,
          7,
          1,
          2
        ],
        [
          16,
          8,
          1,
          2
        ]
      ],
      "obstacles": [
        [
          4,
          5,
          1,
          1
        ],
        [
          11,
          4,
          1,
          1
        ],
        [
          13,
          7,
          1,
          1
        ],
        [
          22,
          10,
          1,
          1
        ]
      ],
      "gates": [
        {
          "after": "zona-1",
          "tiles": [
            8,
            7,
            1,
            2
          ]
        },
        {
          "after": "zona-2",
          "tiles": [
            16,
            8,
            1,
            2
          ]
        }
      ]
    },
    "regions": [
      {
        "bounds": [
          0,
          0,
          26,
          14
        ],
        "motif": "glade",
        "palette": {
          "ground": "#466752",
          "path": "#97765a",
          "shade": "#243c34",
          "moss": "#609155",
          "light": "#aeca72",
          "accent": "#ffe2a0"
        }
      }
    ],
    "paths": [
      [
        {
          "x": 450,
          "y": 1530
        },
        {
          "x": 810,
          "y": 1530
        }
      ],
      [
        {
          "x": 810,
          "y": 1530
        },
        {
          "x": 810,
          "y": 1440
        },
        {
          "x": 1530,
          "y": 1440
        },
        {
          "x": 1890,
          "y": 1440
        },
        {
          "x": 1890,
          "y": 1440
        }
      ],
      [
        {
          "x": 1890,
          "y": 1440
        },
        {
          "x": 2250,
          "y": 1440
        }
      ],
      [
        {
          "x": 2250,
          "y": 1440
        },
        {
          "x": 2250,
          "y": 1620
        },
        {
          "x": 2970,
          "y": 1620
        },
        {
          "x": 3330,
          "y": 1620
        },
        {
          "x": 3330,
          "y": 1530
        }
      ],
      [
        {
          "x": 3330,
          "y": 1530
        },
        {
          "x": 3780,
          "y": 1530
        }
      ]
    ],
    "landmarks": [
      {
        "position": {
          "x": 3330,
          "y": 1530
        },
        "kind": "crystals",
        "color": 12115077
      }
    ],
    "zones": [
      {
        "id": "zona-1",
        "name": "El umbral",
        "hint": "Aprende a atacar y esquivar.",
        "checkpoint": {
          "x": 450,
          "y": 1530
        },
        "required": [
          "zona-1-grupo-1",
          "zona-1-grupo-2"
        ],
        "xp": 60,
        "life": 1.75,
        "damage": 0.25
      },
      {
        "id": "zona-2",
        "name": "La primera arboleda",
        "hint": "Elimina al chamán antes de sus aliados.",
        "checkpoint": {
          "x": 1890,
          "y": 1440
        },
        "required": [
          "zona-2-grupo-1",
          "zona-2-grupo-2"
        ],
        "xp": 75,
        "life": 1.87,
        "damage": 0.265
      },
      {
        "id": "zona-3",
        "name": "El claro de los lobos",
        "hint": "Despeja el claro para abrir la ruta siguiente.",
        "checkpoint": {
          "x": 3330,
          "y": 1530
        },
        "required": [
          "zona-3-grupo-1"
        ],
        "xp": 90,
        "life": 1.99,
        "damage": 0.28
      }
    ],
    "encounters": [
      {
        "id": "zona-1-grupo-1",
        "zone": "zona-1",
        "position": {
          "x": 990,
          "y": 1350
        },
        "enemies": [
          "basic",
          "basic",
          "shooter"
        ]
      },
      {
        "id": "zona-1-grupo-2",
        "zone": "zona-1",
        "position": {
          "x": 990,
          "y": 1890
        },
        "enemies": [
          "basic",
          "shooter",
          "basic"
        ]
      },
      {
        "id": "zona-2-grupo-1",
        "zone": "zona-2",
        "position": {
          "x": 2250,
          "y": 990
        },
        "enemies": [
          "basic",
          "shooter",
          "healer"
        ]
      },
      {
        "id": "zona-2-grupo-2",
        "zone": "zona-2",
        "position": {
          "x": 2430,
          "y": 1710
        },
        "enemies": [
          "basic",
          "basic",
          "tank"
        ]
      },
      {
        "id": "zona-3-grupo-1",
        "zone": "zona-3",
        "position": {
          "x": 3870,
          "y": 1530
        },
        "enemies": [
          "basic",
          "shooter",
          "healer",
          "basic"
        ]
      }
    ],
    "chests": [
      {
        "id": "cofre-1",
        "zone": "zona-1",
        "position": {
          "x": 630,
          "y": 990
        },
        "name": "Cofre oculto 1",
        "xp": 25
      },
      {
        "id": "cofre-2",
        "zone": "zona-2",
        "position": {
          "x": 2610,
          "y": 630
        },
        "name": "Cofre oculto 2",
        "xp": 25
      }
    ],
    "victoryXp": 60
  },
  {
    "id": "bosque-fase-2",
    "bestiary": "forest",
    "name": "Los senderos de los helechos",
    "geometry": {
      "columns": 26,
      "rows": 14,
      "tileSize": 180,
      "walkable": [
        [
          1,
          2,
          7,
          9
        ],
        [
          9,
          4,
          7,
          8
        ],
        [
          17,
          1,
          8,
          10
        ],
        [
          8,
          6,
          1,
          2
        ],
        [
          16,
          5,
          1,
          2
        ]
      ],
      "obstacles": [
        [
          4,
          6,
          1,
          1
        ],
        [
          11,
          9,
          1,
          1
        ],
        [
          13,
          7,
          1,
          1
        ],
        [
          21,
          5,
          1,
          2
        ]
      ],
      "gates": [
        {
          "after": "zona-1",
          "tiles": [
            8,
            6,
            1,
            2
          ]
        },
        {
          "after": "zona-2",
          "tiles": [
            16,
            5,
            1,
            2
          ]
        }
      ]
    },
    "regions": [
      {
        "bounds": [
          0,
          0,
          26,
          14
        ],
        "motif": "trail",
        "palette": {
          "ground": "#375952",
          "path": "#826952",
          "shade": "#223936",
          "moss": "#4f845c",
          "light": "#8bb381",
          "accent": "#ffcb81"
        }
      }
    ],
    "paths": [
      [
        {
          "x": 450,
          "y": 1170
        },
        {
          "x": 810,
          "y": 1170
        }
      ],
      [
        {
          "x": 810,
          "y": 1170
        },
        {
          "x": 810,
          "y": 1260
        },
        {
          "x": 1530,
          "y": 1260
        },
        {
          "x": 1890,
          "y": 1260
        },
        {
          "x": 1890,
          "y": 1260
        }
      ],
      [
        {
          "x": 1890,
          "y": 1260
        },
        {
          "x": 2250,
          "y": 1260
        }
      ],
      [
        {
          "x": 2250,
          "y": 1260
        },
        {
          "x": 2250,
          "y": 1080
        },
        {
          "x": 2970,
          "y": 1080
        },
        {
          "x": 3330,
          "y": 1080
        },
        {
          "x": 3330,
          "y": 1080
        }
      ],
      [
        {
          "x": 3330,
          "y": 1080
        },
        {
          "x": 3780,
          "y": 1080
        }
      ]
    ],
    "landmarks": [
      {
        "position": {
          "x": 3330,
          "y": 1080
        },
        "kind": "crystals",
        "color": 15973761
      }
    ],
    "zones": [
      {
        "id": "zona-1",
        "name": "Sendero occidental",
        "hint": "Usa los árboles como cobertura.",
        "checkpoint": {
          "x": 450,
          "y": 1170
        },
        "required": [
          "zona-1-grupo-1",
          "zona-1-grupo-2"
        ],
        "xp": 85,
        "life": 2.05,
        "damage": 0.28
      },
      {
        "id": "zona-2",
        "name": "Cruce de los helechos",
        "hint": "Prioriza a los tiradores rápidos.",
        "checkpoint": {
          "x": 1890,
          "y": 1260
        },
        "required": [
          "zona-2-grupo-1",
          "zona-2-grupo-2"
        ],
        "xp": 100,
        "life": 2.17,
        "damage": 0.295
      },
      {
        "id": "zona-3",
        "name": "Arboleda de los tiradores",
        "hint": "Rompe la defensa y busca los cofres.",
        "checkpoint": {
          "x": 3330,
          "y": 1080
        },
        "required": [
          "zona-3-grupo-1",
          "zona-3-grupo-2"
        ],
        "xp": 115,
        "life": 2.29,
        "damage": 0.31
      }
    ],
    "encounters": [
      {
        "id": "zona-1-grupo-1",
        "zone": "zona-1",
        "position": {
          "x": 990,
          "y": 810
        },
        "enemies": [
          "basic",
          "shooter",
          "shooter"
        ]
      },
      {
        "id": "zona-1-grupo-2",
        "zone": "zona-1",
        "position": {
          "x": 990,
          "y": 1530
        },
        "enemies": [
          "basic",
          "basic",
          "healer"
        ]
      },
      {
        "id": "zona-2-grupo-1",
        "zone": "zona-2",
        "position": {
          "x": 2250,
          "y": 990
        },
        "enemies": [
          "shooter",
          "shooter",
          "tank"
        ]
      },
      {
        "id": "zona-2-grupo-2",
        "zone": "zona-2",
        "position": {
          "x": 2430,
          "y": 1710
        },
        "enemies": [
          "basic",
          "healer",
          "shooter"
        ]
      },
      {
        "id": "zona-3-grupo-1",
        "zone": "zona-3",
        "position": {
          "x": 3690,
          "y": 630
        },
        "enemies": [
          "healer",
          "shooter",
          "basic",
          "tank"
        ]
      },
      {
        "id": "zona-3-grupo-2",
        "zone": "zona-3",
        "position": {
          "x": 4050,
          "y": 1530
        },
        "enemies": [
          "shooter",
          "basic",
          "basic",
          "healer"
        ]
      }
    ],
    "chests": [
      {
        "id": "cofre-1",
        "zone": "zona-1",
        "position": {
          "x": 630,
          "y": 630
        },
        "name": "Cofre oculto 1",
        "xp": 30
      },
      {
        "id": "cofre-2",
        "zone": "zona-3",
        "position": {
          "x": 4230,
          "y": 450
        },
        "name": "Cofre oculto 2",
        "xp": 30
      }
    ],
    "victoryXp": 90
  },
  {
    "id": "bosque-fase-3",
    "bestiary": "forest",
    "name": "La hondonada de los chamanes",
    "geometry": {
      "columns": 26,
      "rows": 14,
      "tileSize": 180,
      "walkable": [
        [
          1,
          5,
          7,
          7
        ],
        [
          9,
          1,
          8,
          11
        ],
        [
          18,
          4,
          7,
          8
        ],
        [
          8,
          8,
          1,
          2
        ],
        [
          17,
          6,
          1,
          2
        ]
      ],
      "obstacles": [
        [
          4,
          6,
          1,
          1
        ],
        [
          12,
          5,
          2,
          2
        ],
        [
          15,
          7,
          1,
          1
        ],
        [
          21,
          7,
          1,
          1
        ]
      ],
      "gates": [
        {
          "after": "zona-1",
          "tiles": [
            8,
            8,
            1,
            2
          ]
        },
        {
          "after": "zona-2",
          "tiles": [
            17,
            6,
            1,
            2
          ]
        }
      ]
    },
    "regions": [
      {
        "bounds": [
          0,
          0,
          26,
          14
        ],
        "motif": "hollow",
        "palette": {
          "ground": "#314b49",
          "path": "#725c50",
          "shade": "#202e34",
          "moss": "#50746b",
          "light": "#82a798",
          "accent": "#caafd8"
        }
      }
    ],
    "paths": [
      [
        {
          "x": 450,
          "y": 1530
        },
        {
          "x": 810,
          "y": 1530
        }
      ],
      [
        {
          "x": 810,
          "y": 1530
        },
        {
          "x": 810,
          "y": 1620
        },
        {
          "x": 1530,
          "y": 1620
        },
        {
          "x": 1890,
          "y": 1620
        },
        {
          "x": 1890,
          "y": 1530
        }
      ],
      [
        {
          "x": 1890,
          "y": 1530
        },
        {
          "x": 2340,
          "y": 1530
        }
      ],
      [
        {
          "x": 2340,
          "y": 1530
        },
        {
          "x": 2340,
          "y": 1260
        },
        {
          "x": 3150,
          "y": 1260
        },
        {
          "x": 3510,
          "y": 1260
        },
        {
          "x": 3510,
          "y": 1260
        }
      ],
      [
        {
          "x": 3510,
          "y": 1260
        },
        {
          "x": 3870,
          "y": 1260
        }
      ]
    ],
    "landmarks": [
      {
        "position": {
          "x": 3510,
          "y": 1260
        },
        "kind": "crystals",
        "color": 13281269
      }
    ],
    "zones": [
      {
        "id": "zona-1",
        "name": "Paso de piedra",
        "hint": "Separa a los tanques del grupo.",
        "checkpoint": {
          "x": 450,
          "y": 1530
        },
        "required": [
          "zona-1-grupo-1",
          "zona-1-grupo-2"
        ],
        "xp": 100,
        "life": 2.35,
        "damage": 0.32
      },
      {
        "id": "zona-2",
        "name": "Hondonada de los hongos",
        "hint": "Evita que los chamanes se curen entre ellos.",
        "checkpoint": {
          "x": 1890,
          "y": 1530
        },
        "required": [
          "zona-2-grupo-1",
          "zona-2-grupo-2"
        ],
        "xp": 125,
        "life": 2.47,
        "damage": 0.335
      },
      {
        "id": "zona-3",
        "name": "Círculo de los chamanes",
        "hint": "Elimina los refuerzos sin descuidar a los aliados.",
        "checkpoint": {
          "x": 3510,
          "y": 1260
        },
        "required": [
          "zona-3-grupo-1",
          "zona-3-grupo-2"
        ],
        "xp": 145,
        "life": 2.59,
        "damage": 0.35
      }
    ],
    "encounters": [
      {
        "id": "zona-1-grupo-1",
        "zone": "zona-1",
        "position": {
          "x": 990,
          "y": 1350
        },
        "enemies": [
          "tank",
          "basic",
          "healer",
          "shooter"
        ]
      },
      {
        "id": "zona-1-grupo-2",
        "zone": "zona-1",
        "position": {
          "x": 990,
          "y": 1890
        },
        "enemies": [
          "basic",
          "healer",
          "shooter"
        ]
      },
      {
        "id": "zona-2-grupo-1",
        "zone": "zona-2",
        "position": {
          "x": 2250,
          "y": 630
        },
        "enemies": [
          "healer",
          "healer",
          "basic",
          "tank"
        ]
      },
      {
        "id": "zona-2-grupo-2",
        "zone": "zona-2",
        "position": {
          "x": 2610,
          "y": 1710
        },
        "enemies": [
          "tank",
          "basic",
          "healer",
          "shooter"
        ]
      },
      {
        "id": "zona-3-grupo-1",
        "zone": "zona-3",
        "position": {
          "x": 3870,
          "y": 990
        },
        "enemies": [
          "healer",
          "tank",
          "basic",
          "shooter"
        ]
      },
      {
        "id": "zona-3-grupo-2",
        "zone": "zona-3",
        "position": {
          "x": 4050,
          "y": 1710
        },
        "enemies": [
          "basic",
          "tank",
          "healer",
          "healer"
        ]
      }
    ],
    "chests": [
      {
        "id": "cofre-1",
        "zone": "zona-2",
        "position": {
          "x": 2790,
          "y": 450
        },
        "name": "Cofre oculto 1",
        "xp": 35
      },
      {
        "id": "cofre-2",
        "zone": "zona-3",
        "position": {
          "x": 4230,
          "y": 1890
        },
        "name": "Cofre oculto 2",
        "xp": 35
      }
    ],
    "victoryXp": 110
  },
  {
    "id": "bosque-fase-4",
    "bestiary": "forest",
    "name": "El nido de seda",
    "geometry": {
      "columns": 26,
      "rows": 14,
      "tileSize": 180,
      "walkable": [
        [
          1,
          2,
          8,
          10
        ],
        [
          10,
          5,
          7,
          7
        ],
        [
          18,
          2,
          7,
          10
        ],
        [
          9,
          8,
          1,
          2
        ],
        [
          17,
          7,
          1,
          2
        ]
      ],
      "obstacles": [
        [
          4,
          7,
          1,
          2
        ],
        [
          7,
          6,
          1,
          1
        ],
        [
          12,
          9,
          1,
          1
        ],
        [
          21,
          6,
          1,
          1
        ]
      ],
      "gates": [
        {
          "after": "zona-1",
          "tiles": [
            9,
            8,
            1,
            2
          ]
        },
        {
          "after": "zona-2",
          "tiles": [
            17,
            7,
            1,
            2
          ]
        }
      ]
    },
    "regions": [
      {
        "bounds": [
          0,
          0,
          26,
          14
        ],
        "motif": "silk",
        "palette": {
          "ground": "#303b4d",
          "path": "#675761",
          "shade": "#211e35",
          "moss": "#485772",
          "light": "#8290b4",
          "accent": "#eab5d0"
        }
      }
    ],
    "paths": [
      [
        {
          "x": 450,
          "y": 1350
        },
        {
          "x": 900,
          "y": 1350
        }
      ],
      [
        {
          "x": 900,
          "y": 1350
        },
        {
          "x": 900,
          "y": 1620
        },
        {
          "x": 1710,
          "y": 1620
        },
        {
          "x": 2070,
          "y": 1620
        },
        {
          "x": 2070,
          "y": 1530
        }
      ],
      [
        {
          "x": 2070,
          "y": 1530
        },
        {
          "x": 2430,
          "y": 1530
        }
      ],
      [
        {
          "x": 2430,
          "y": 1530
        },
        {
          "x": 2430,
          "y": 1440
        },
        {
          "x": 3150,
          "y": 1440
        },
        {
          "x": 3510,
          "y": 1440
        },
        {
          "x": 3510,
          "y": 1350
        }
      ],
      [
        {
          "x": 3510,
          "y": 1350
        },
        {
          "x": 3870,
          "y": 1350
        }
      ]
    ],
    "landmarks": [
      {
        "position": {
          "x": 3510,
          "y": 1350
        },
        "kind": "web",
        "color": 15381968
      }
    ],
    "zones": [
      {
        "id": "zona-1",
        "name": "Entrada de seda",
        "hint": "Avanza por la seda sin separarte.",
        "checkpoint": {
          "x": 450,
          "y": 1350
        },
        "required": [
          "zona-1-grupo-1",
          "zona-1-grupo-2"
        ],
        "xp": 115,
        "life": 2.65,
        "damage": 0.35
      },
      {
        "id": "zona-2",
        "name": "Galería del nido",
        "hint": "Esquiva las embestidas de los ents.",
        "checkpoint": {
          "x": 2070,
          "y": 1530
        },
        "required": [
          "zona-2-grupo-1",
          "zona-2-grupo-2"
        ],
        "xp": 140,
        "life": 2.77,
        "damage": 0.365
      },
      {
        "id": "zona-3",
        "name": "Cámara de la Araña",
        "hint": "Derrota a la Araña gigante.",
        "checkpoint": {
          "x": 3510,
          "y": 1350
        },
        "required": [
          "zona-3-grupo-1",
          "zona-3-grupo-2"
        ],
        "xp": 225,
        "life": 2.89,
        "damage": 0.38
      }
    ],
    "encounters": [
      {
        "id": "zona-1-grupo-1",
        "zone": "zona-1",
        "position": {
          "x": 990,
          "y": 810
        },
        "enemies": [
          "basic",
          "tank",
          "shooter",
          "basic"
        ]
      },
      {
        "id": "zona-1-grupo-2",
        "zone": "zona-1",
        "position": {
          "x": 1170,
          "y": 1890
        },
        "enemies": [
          "healer",
          "basic",
          "tank"
        ]
      },
      {
        "id": "zona-2-grupo-1",
        "zone": "zona-2",
        "position": {
          "x": 2430,
          "y": 1170
        },
        "enemies": [
          "tank",
          "shooter",
          "healer",
          "basic"
        ]
      },
      {
        "id": "zona-2-grupo-2",
        "zone": "zona-2",
        "position": {
          "x": 2610,
          "y": 1890
        },
        "enemies": [
          "basic",
          "healer",
          "tank"
        ]
      },
      {
        "id": "zona-3-grupo-1",
        "zone": "zona-3",
        "position": {
          "x": 3870,
          "y": 810
        },
        "enemies": [
          "shooter",
          "healer",
          "tank"
        ]
      },
      {
        "id": "zona-3-grupo-2",
        "zone": "zona-3",
        "position": {
          "x": 4050,
          "y": 1530
        },
        "enemies": [
          "basic",
          "shooter"
        ],
        "boss": {
          "name": "Araña gigante",
          "appearance": "spider",
          "archetype": "charger",
          "life": 1680
        },
        "requires": [
          "zona-3-grupo-1"
        ]
      }
    ],
    "chests": [
      {
        "id": "cofre-1",
        "zone": "zona-1",
        "position": {
          "x": 630,
          "y": 630
        },
        "name": "Cofre oculto 1",
        "xp": 40
      },
      {
        "id": "cofre-2",
        "zone": "zona-2",
        "position": {
          "x": 2790,
          "y": 1170
        },
        "name": "Cofre oculto 2",
        "xp": 40
      }
    ],
    "victoryXp": 140
  },
  {
    "id": "bosque-fase-5",
    "bestiary": "forest",
    "name": "El santuario ancestral",
    "geometry": {
      "columns": 26,
      "rows": 14,
      "tileSize": 180,
      "walkable": [
        [
          1,
          4,
          7,
          8
        ],
        [
          9,
          1,
          8,
          11
        ],
        [
          18,
          2,
          7,
          10
        ],
        [
          8,
          7,
          1,
          2
        ],
        [
          17,
          5,
          1,
          2
        ]
      ],
      "obstacles": [
        [
          4,
          8,
          1,
          1
        ],
        [
          12,
          6,
          2,
          1
        ],
        [
          15,
          4,
          1,
          1
        ],
        [
          20,
          10,
          1,
          1
        ]
      ],
      "gates": [
        {
          "after": "zona-1",
          "tiles": [
            8,
            7,
            1,
            2
          ]
        },
        {
          "after": "zona-2",
          "tiles": [
            17,
            5,
            1,
            2
          ]
        }
      ]
    },
    "regions": [
      {
        "bounds": [
          0,
          0,
          26,
          14
        ],
        "motif": "runes",
        "palette": {
          "ground": "#243e44",
          "path": "#546169",
          "shade": "#162931",
          "moss": "#3a6668",
          "light": "#70b4a1",
          "accent": "#9cf0d3"
        }
      }
    ],
    "paths": [
      [
        {
          "x": 450,
          "y": 1530
        },
        {
          "x": 810,
          "y": 1530
        }
      ],
      [
        {
          "x": 810,
          "y": 1530
        },
        {
          "x": 810,
          "y": 1440
        },
        {
          "x": 1530,
          "y": 1440
        },
        {
          "x": 1890,
          "y": 1440
        },
        {
          "x": 1890,
          "y": 1350
        }
      ],
      [
        {
          "x": 1890,
          "y": 1350
        },
        {
          "x": 2340,
          "y": 1350
        }
      ],
      [
        {
          "x": 2340,
          "y": 1350
        },
        {
          "x": 2340,
          "y": 1080
        },
        {
          "x": 3150,
          "y": 1080
        },
        {
          "x": 3510,
          "y": 1080
        },
        {
          "x": 3510,
          "y": 1170
        }
      ],
      [
        {
          "x": 3510,
          "y": 1170
        },
        {
          "x": 3870,
          "y": 1170
        }
      ]
    ],
    "landmarks": [
      {
        "position": {
          "x": 3510,
          "y": 1170
        },
        "kind": "runes",
        "color": 8839115
      }
    ],
    "zones": [
      {
        "id": "zona-1",
        "name": "Sendero rúnico",
        "hint": "Mantén el grupo unido.",
        "checkpoint": {
          "x": 450,
          "y": 1530
        },
        "required": [
          "zona-1-grupo-1",
          "zona-1-grupo-2"
        ],
        "xp": 140,
        "life": 2.95,
        "damage": 0.4
      },
      {
        "id": "zona-2",
        "name": "Círculo de los guardianes",
        "hint": "Prioriza los sanadores.",
        "checkpoint": {
          "x": 1890,
          "y": 1350
        },
        "required": [
          "zona-2-grupo-1",
          "zona-2-grupo-2"
        ],
        "xp": 175,
        "life": 3.07,
        "damage": 0.415
      },
      {
        "id": "zona-3",
        "name": "Santuario ancestral",
        "hint": "Esquiva pulso, rayo y raíces del Guardián.",
        "checkpoint": {
          "x": 3510,
          "y": 1170
        },
        "required": [
          "zona-3-grupo-1",
          "zona-3-grupo-2"
        ],
        "xp": 275,
        "life": 3.19,
        "damage": 0.43
      }
    ],
    "encounters": [
      {
        "id": "zona-1-grupo-1",
        "zone": "zona-1",
        "position": {
          "x": 990,
          "y": 1170
        },
        "enemies": [
          "tank",
          "healer",
          "shooter",
          "basic"
        ]
      },
      {
        "id": "zona-1-grupo-2",
        "zone": "zona-1",
        "position": {
          "x": 990,
          "y": 1890
        },
        "enemies": [
          "tank",
          "healer",
          "tank",
          "basic"
        ]
      },
      {
        "id": "zona-2-grupo-1",
        "zone": "zona-2",
        "position": {
          "x": 2250,
          "y": 630
        },
        "enemies": [
          "healer",
          "tank",
          "shooter",
          "basic"
        ]
      },
      {
        "id": "zona-2-grupo-2",
        "zone": "zona-2",
        "position": {
          "x": 2610,
          "y": 1710
        },
        "enemies": [
          "tank",
          "healer",
          "healer",
          "shooter"
        ]
      },
      {
        "id": "zona-3-grupo-1",
        "zone": "zona-3",
        "position": {
          "x": 3870,
          "y": 630
        },
        "enemies": [
          "tank",
          "healer",
          "shooter"
        ]
      },
      {
        "id": "zona-3-grupo-2",
        "zone": "zona-3",
        "position": {
          "x": 4050,
          "y": 1530
        },
        "enemies": [],
        "boss": {
          "name": "Guardián del bosque",
          "appearance": "guardian",
          "archetype": "tank",
          "strategy": "guardian",
          "life": 3600,
          "soloRecovery": 1.5
        },
        "requires": [
          "zona-3-grupo-1"
        ]
      }
    ],
    "chests": [
      {
        "id": "cofre-1",
        "zone": "zona-1",
        "position": {
          "x": 630,
          "y": 990
        },
        "name": "Cofre oculto 1",
        "xp": 45
      },
      {
        "id": "cofre-2",
        "zone": "zona-2",
        "position": {
          "x": 2790,
          "y": 450
        },
        "name": "Cofre oculto 2",
        "xp": 45
      }
    ],
    "victoryXp": 170
  }
]
