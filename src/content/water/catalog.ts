// Wildverse v0.9: original water campaign data, generated and statically checked.
export const WATER_PHASES = [
  {
    "name": "La costa de los ajolotes",
    "biome": "reef",
    "recommended": 9,
    "lootMin": 9,
    "lootMax": 10,
    "id": "agua-fase-1"
  },
  {
    "name": "El arrecife luminoso",
    "biome": "kelp",
    "recommended": 10,
    "lootMin": 10,
    "lootMax": 12,
    "id": "agua-fase-2"
  },
  {
    "name": "El puerto naufragado",
    "biome": "ruins",
    "recommended": 12,
    "lootMin": 12,
    "lootMax": 13,
    "id": "agua-fase-3"
  },
  {
    "name": "La fosa del tiburón",
    "biome": "abyss",
    "recommended": 14,
    "lootMin": 13,
    "lootMax": 15,
    "id": "agua-fase-4"
  },
  {
    "name": "El templo del Kraken",
    "biome": "temple",
    "recommended": 15,
    "lootMin": 15,
    "lootMax": 16,
    "id": "agua-fase-5"
  }
] as const

export const WATER_MAPS = [
  {
    "id": "agua-fase-1",
    "bestiary": "water",
    "name": "La costa de los ajolotes",
    "geometry": {
      "columns": 30,
      "rows": 16,
      "tileSize": 180,
      "walkable": [
        [
          1,
          4,
          8,
          9
        ],
        [
          10,
          2,
          9,
          10
        ],
        [
          20,
          5,
          9,
          9
        ],
        [
          9,
          7,
          1,
          2
        ],
        [
          19,
          7,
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
          7,
          10,
          1,
          1
        ],
        [
          13,
          4,
          2,
          1
        ],
        [
          16,
          8,
          1,
          2
        ],
        [
          23,
          6,
          1,
          2
        ],
        [
          26,
          11,
          1,
          1
        ]
      ],
      "gates": [
        {
          "after": "zona-1",
          "tiles": [
            9,
            7,
            1,
            2
          ]
        },
        {
          "after": "zona-2",
          "tiles": [
            19,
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
          30,
          16
        ],
        "motif": "reef",
        "palette": {
          "ground": "#777b5c",
          "path": "#b2a57a",
          "shade": "#224858",
          "moss": "#508b86",
          "light": "#d0d39a",
          "accent": "#f7a878"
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
          "x": 630,
          "y": 1530
        },
        {
          "x": 810,
          "y": 1530
        },
        {
          "x": 990,
          "y": 1530
        },
        {
          "x": 1170,
          "y": 1530
        },
        {
          "x": 1350,
          "y": 1530
        },
        {
          "x": 1530,
          "y": 1530
        },
        {
          "x": 1710,
          "y": 1530
        },
        {
          "x": 1890,
          "y": 1530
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
          "x": 2250,
          "y": 1530
        },
        {
          "x": 2430,
          "y": 1530
        },
        {
          "x": 2610,
          "y": 1530
        },
        {
          "x": 2790,
          "y": 1530
        },
        {
          "x": 2790,
          "y": 1350
        },
        {
          "x": 2970,
          "y": 1350
        },
        {
          "x": 3150,
          "y": 1350
        },
        {
          "x": 3330,
          "y": 1350
        },
        {
          "x": 3510,
          "y": 1350
        },
        {
          "x": 3690,
          "y": 1350
        },
        {
          "x": 3870,
          "y": 1350
        },
        {
          "x": 3870,
          "y": 1530
        }
      ],
      [
        {
          "x": 3870,
          "y": 1530
        },
        {
          "x": 4050,
          "y": 1530
        },
        {
          "x": 4230,
          "y": 1530
        },
        {
          "x": 4410,
          "y": 1530
        },
        {
          "x": 4590,
          "y": 1530
        },
        {
          "x": 4590,
          "y": 1710
        },
        {
          "x": 4590,
          "y": 1890
        },
        {
          "x": 4590,
          "y": 2070
        },
        {
          "x": 4590,
          "y": 2250
        },
        {
          "x": 4770,
          "y": 2250
        }
      ],
      [
        {
          "x": 450,
          "y": 1530
        },
        {
          "x": 450,
          "y": 1350
        },
        {
          "x": 450,
          "y": 1170
        },
        {
          "x": 450,
          "y": 990
        }
      ],
      [
        {
          "x": 3870,
          "y": 1530
        },
        {
          "x": 4050,
          "y": 1530
        },
        {
          "x": 4230,
          "y": 1530
        },
        {
          "x": 4410,
          "y": 1530
        },
        {
          "x": 4590,
          "y": 1530
        },
        {
          "x": 4770,
          "y": 1530
        },
        {
          "x": 4950,
          "y": 1530
        },
        {
          "x": 4950,
          "y": 1710
        },
        {
          "x": 4950,
          "y": 1890
        },
        {
          "x": 4950,
          "y": 2070
        },
        {
          "x": 4950,
          "y": 2250
        },
        {
          "x": 4950,
          "y": 2430
        }
      ]
    ],
    "landmarks": [
      {
        "position": {
          "x": 3870,
          "y": 1530
        },
        "kind": "crystals",
        "color": 16230520
      }
    ],
    "zones": [
      {
        "id": "zona-1",
        "name": "La orilla luminosa",
        "hint": "Sigue las flechas de la corriente; conserva la formación.",
        "checkpoint": {
          "x": 450,
          "y": 1530
        },
        "required": [
          "zona-1-grupo-1",
          "zona-1-grupo-2",
          "zona-1-grupo-3"
        ],
        "xp": 190,
        "life": 3.35,
        "damage": 0.45
      },
      {
        "id": "zona-2",
        "name": "El jardín de coral",
        "hint": "Prioriza los peces arqueros.",
        "checkpoint": {
          "x": 2070,
          "y": 1530
        },
        "required": [
          "zona-2-grupo-1",
          "zona-2-grupo-2",
          "zona-2-grupo-3"
        ],
        "xp": 225,
        "life": 3.45,
        "damage": 0.462
      },
      {
        "id": "zona-3",
        "name": "El paso de las mareas",
        "hint": "Usa las corrientes para alcanzar el claro.",
        "checkpoint": {
          "x": 3870,
          "y": 1530
        },
        "required": [
          "zona-3-grupo-1",
          "zona-3-grupo-2",
          "zona-3-grupo-3"
        ],
        "xp": 260,
        "life": 3.55,
        "damage": 0.474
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
          "x": 1350,
          "y": 1170
        },
        "enemies": [
          "basic",
          "healer",
          "shooter"
        ]
      },
      {
        "id": "zona-1-grupo-3",
        "zone": "zona-1",
        "position": {
          "x": 990,
          "y": 2070
        },
        "enemies": [
          "basic",
          "basic",
          "tank"
        ]
      },
      {
        "id": "zona-2-grupo-1",
        "zone": "zona-2",
        "position": {
          "x": 2430,
          "y": 1350
        },
        "enemies": [
          "basic",
          "basic",
          "tank"
        ]
      },
      {
        "id": "zona-2-grupo-2",
        "zone": "zona-2",
        "position": {
          "x": 3150,
          "y": 990
        },
        "enemies": [
          "shooter",
          "shooter",
          "basic"
        ]
      },
      {
        "id": "zona-2-grupo-3",
        "zone": "zona-2",
        "position": {
          "x": 2970,
          "y": 1890
        },
        "enemies": [
          "tank",
          "basic",
          "healer"
        ]
      },
      {
        "id": "zona-3-grupo-1",
        "zone": "zona-3",
        "position": {
          "x": 4230,
          "y": 1890
        },
        "enemies": [
          "tank",
          "basic",
          "healer"
        ]
      },
      {
        "id": "zona-3-grupo-2",
        "zone": "zona-3",
        "position": {
          "x": 4950,
          "y": 1530
        },
        "enemies": [
          "basic",
          "shooter",
          "healer",
          "tank"
        ]
      },
      {
        "id": "zona-3-grupo-3",
        "zone": "zona-3",
        "position": {
          "x": 4770,
          "y": 2250
        },
        "enemies": [
          "basic",
          "basic",
          "shooter"
        ]
      }
    ],
    "chests": [
      {
        "id": "cofre-1",
        "zone": "zona-1",
        "position": {
          "x": 450,
          "y": 990
        },
        "name": "Tesoro de la marea",
        "xp": 80
      },
      {
        "id": "cofre-2",
        "zone": "zona-3",
        "position": {
          "x": 4950,
          "y": 2430
        },
        "name": "Cofre del arrecife",
        "xp": 80
      }
    ],
    "victoryXp": 240
  },
  {
    "id": "agua-fase-2",
    "bestiary": "water",
    "name": "El arrecife luminoso",
    "geometry": {
      "columns": 30,
      "rows": 16,
      "tileSize": 180,
      "walkable": [
        [
          1,
          2,
          8,
          12
        ],
        [
          10,
          5,
          9,
          9
        ],
        [
          20,
          1,
          9,
          12
        ],
        [
          9,
          8,
          1,
          2
        ],
        [
          19,
          6,
          1,
          2
        ]
      ],
      "obstacles": [
        [
          3,
          5,
          2,
          2
        ],
        [
          7,
          11,
          1,
          1
        ],
        [
          13,
          8,
          1,
          2
        ],
        [
          16,
          6,
          1,
          1
        ],
        [
          23,
          4,
          2,
          1
        ],
        [
          26,
          8,
          1,
          2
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
            19,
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
          30,
          16
        ],
        "motif": "kelp",
        "palette": {
          "ground": "#3c6559",
          "path": "#769779",
          "shade": "#173e44",
          "moss": "#3a8167",
          "light": "#8ac3a1",
          "accent": "#b3dc61"
        }
      }
    ],
    "paths": [
      [
        {
          "x": 450,
          "y": 1710
        },
        {
          "x": 630,
          "y": 1710
        },
        {
          "x": 810,
          "y": 1710
        },
        {
          "x": 990,
          "y": 1710
        },
        {
          "x": 1170,
          "y": 1710
        },
        {
          "x": 1350,
          "y": 1710
        },
        {
          "x": 1530,
          "y": 1710
        },
        {
          "x": 1710,
          "y": 1710
        },
        {
          "x": 1890,
          "y": 1710
        },
        {
          "x": 2070,
          "y": 1710
        }
      ],
      [
        {
          "x": 2070,
          "y": 1710
        },
        {
          "x": 2250,
          "y": 1710
        },
        {
          "x": 2250,
          "y": 1530
        },
        {
          "x": 2250,
          "y": 1350
        },
        {
          "x": 2430,
          "y": 1350
        },
        {
          "x": 2610,
          "y": 1350
        },
        {
          "x": 2790,
          "y": 1350
        },
        {
          "x": 2970,
          "y": 1350
        },
        {
          "x": 3150,
          "y": 1350
        },
        {
          "x": 3330,
          "y": 1350
        },
        {
          "x": 3510,
          "y": 1350
        },
        {
          "x": 3690,
          "y": 1350
        },
        {
          "x": 3870,
          "y": 1350
        }
      ],
      [
        {
          "x": 3870,
          "y": 1350
        },
        {
          "x": 4050,
          "y": 1350
        },
        {
          "x": 4230,
          "y": 1350
        },
        {
          "x": 4410,
          "y": 1350
        },
        {
          "x": 4590,
          "y": 1350
        },
        {
          "x": 4770,
          "y": 1350
        },
        {
          "x": 4950,
          "y": 1350
        },
        {
          "x": 4950,
          "y": 1530
        },
        {
          "x": 4950,
          "y": 1710
        },
        {
          "x": 4950,
          "y": 1890
        },
        {
          "x": 4950,
          "y": 2070
        }
      ],
      [
        {
          "x": 450,
          "y": 1710
        },
        {
          "x": 450,
          "y": 1530
        },
        {
          "x": 450,
          "y": 1350
        },
        {
          "x": 450,
          "y": 1170
        },
        {
          "x": 450,
          "y": 990
        },
        {
          "x": 450,
          "y": 810
        },
        {
          "x": 450,
          "y": 630
        },
        {
          "x": 450,
          "y": 450
        }
      ],
      [
        {
          "x": 3870,
          "y": 1350
        },
        {
          "x": 4050,
          "y": 1350
        },
        {
          "x": 4230,
          "y": 1350
        },
        {
          "x": 4410,
          "y": 1350
        },
        {
          "x": 4590,
          "y": 1350
        },
        {
          "x": 4770,
          "y": 1350
        },
        {
          "x": 4950,
          "y": 1350
        },
        {
          "x": 5130,
          "y": 1350
        },
        {
          "x": 5130,
          "y": 1170
        },
        {
          "x": 5130,
          "y": 990
        },
        {
          "x": 5130,
          "y": 810
        },
        {
          "x": 5130,
          "y": 630
        },
        {
          "x": 5130,
          "y": 450
        },
        {
          "x": 5130,
          "y": 270
        }
      ]
    ],
    "landmarks": [
      {
        "position": {
          "x": 3870,
          "y": 1350
        },
        "kind": "crystals",
        "color": 11787361
      }
    ],
    "zones": [
      {
        "id": "zona-1",
        "name": "Bosque de algas",
        "hint": "Evita deslizarte contra obstáculos.",
        "checkpoint": {
          "x": 450,
          "y": 1710
        },
        "required": [
          "zona-1-grupo-1",
          "zona-1-grupo-2",
          "zona-1-grupo-3"
        ],
        "xp": 235,
        "life": 3.67,
        "damage": 0.485
      },
      {
        "id": "zona-2",
        "name": "La arboleda flotante",
        "hint": "Busca terreno firme para atacar.",
        "checkpoint": {
          "x": 2070,
          "y": 1710
        },
        "required": [
          "zona-2-grupo-1",
          "zona-2-grupo-2",
          "zona-2-grupo-3"
        ],
        "xp": 270,
        "life": 3.77,
        "damage": 0.497
      },
      {
        "id": "zona-3",
        "name": "El arrecife de los tiradores",
        "hint": "Elimina al chamán antes de sus aliados.",
        "checkpoint": {
          "x": 3870,
          "y": 1350
        },
        "required": [
          "zona-3-grupo-1",
          "zona-3-grupo-2",
          "zona-3-grupo-3"
        ],
        "xp": 305,
        "life": 3.87,
        "damage": 0.509
      }
    ],
    "encounters": [
      {
        "id": "zona-1-grupo-1",
        "zone": "zona-1",
        "position": {
          "x": 990,
          "y": 630
        },
        "enemies": [
          "basic",
          "healer",
          "shooter"
        ]
      },
      {
        "id": "zona-1-grupo-2",
        "zone": "zona-1",
        "position": {
          "x": 1170,
          "y": 1530
        },
        "enemies": [
          "basic",
          "basic",
          "tank"
        ]
      },
      {
        "id": "zona-1-grupo-3",
        "zone": "zona-1",
        "position": {
          "x": 810,
          "y": 2250
        },
        "enemies": [
          "shooter",
          "shooter",
          "basic"
        ]
      },
      {
        "id": "zona-2-grupo-1",
        "zone": "zona-2",
        "position": {
          "x": 2250,
          "y": 1170
        },
        "enemies": [
          "shooter",
          "shooter",
          "basic"
        ]
      },
      {
        "id": "zona-2-grupo-2",
        "zone": "zona-2",
        "position": {
          "x": 2790,
          "y": 2070
        },
        "enemies": [
          "tank",
          "basic",
          "healer"
        ]
      },
      {
        "id": "zona-2-grupo-3",
        "zone": "zona-2",
        "position": {
          "x": 3150,
          "y": 1710
        },
        "enemies": [
          "basic",
          "shooter",
          "healer",
          "tank"
        ]
      },
      {
        "id": "zona-3-grupo-1",
        "zone": "zona-3",
        "position": {
          "x": 4050,
          "y": 630
        },
        "enemies": [
          "basic",
          "shooter",
          "healer",
          "tank"
        ]
      },
      {
        "id": "zona-3-grupo-2",
        "zone": "zona-3",
        "position": {
          "x": 4590,
          "y": 1170
        },
        "enemies": [
          "basic",
          "basic",
          "shooter"
        ]
      },
      {
        "id": "zona-3-grupo-3",
        "zone": "zona-3",
        "position": {
          "x": 4950,
          "y": 2070
        },
        "enemies": [
          "basic",
          "healer",
          "shooter"
        ]
      }
    ],
    "chests": [
      {
        "id": "cofre-1",
        "zone": "zona-1",
        "position": {
          "x": 450,
          "y": 450
        },
        "name": "Tesoro de la marea",
        "xp": 100
      },
      {
        "id": "cofre-2",
        "zone": "zona-3",
        "position": {
          "x": 5130,
          "y": 270
        },
        "name": "Cofre del arrecife",
        "xp": 100
      }
    ],
    "victoryXp": 340
  },
  {
    "id": "agua-fase-3",
    "bestiary": "water",
    "name": "El puerto naufragado",
    "geometry": {
      "columns": 30,
      "rows": 16,
      "tileSize": 180,
      "walkable": [
        [
          1,
          4,
          8,
          10
        ],
        [
          10,
          1,
          9,
          12
        ],
        [
          20,
          4,
          9,
          10
        ],
        [
          9,
          6,
          1,
          2
        ],
        [
          19,
          9,
          1,
          2
        ]
      ],
      "obstacles": [
        [
          4,
          9,
          1,
          2
        ],
        [
          7,
          5,
          1,
          1
        ],
        [
          13,
          3,
          2,
          1
        ],
        [
          16,
          8,
          1,
          2
        ],
        [
          23,
          7,
          2,
          1
        ],
        [
          26,
          11,
          1,
          1
        ]
      ],
      "gates": [
        {
          "after": "zona-1",
          "tiles": [
            9,
            6,
            1,
            2
          ]
        },
        {
          "after": "zona-2",
          "tiles": [
            19,
            9,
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
          30,
          16
        ],
        "motif": "ruins",
        "palette": {
          "ground": "#405767",
          "path": "#81959a",
          "shade": "#1c344b",
          "moss": "#397c77",
          "light": "#9bb9bd",
          "accent": "#e0bf76"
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
          "x": 630,
          "y": 1350
        },
        {
          "x": 810,
          "y": 1350
        },
        {
          "x": 990,
          "y": 1350
        },
        {
          "x": 1170,
          "y": 1350
        },
        {
          "x": 1350,
          "y": 1350
        },
        {
          "x": 1530,
          "y": 1350
        },
        {
          "x": 1710,
          "y": 1350
        },
        {
          "x": 1890,
          "y": 1350
        },
        {
          "x": 2070,
          "y": 1350
        }
      ],
      [
        {
          "x": 2070,
          "y": 1350
        },
        {
          "x": 2250,
          "y": 1350
        },
        {
          "x": 2430,
          "y": 1350
        },
        {
          "x": 2610,
          "y": 1350
        },
        {
          "x": 2790,
          "y": 1350
        },
        {
          "x": 2970,
          "y": 1350
        },
        {
          "x": 3150,
          "y": 1350
        },
        {
          "x": 3330,
          "y": 1350
        },
        {
          "x": 3330,
          "y": 1530
        },
        {
          "x": 3330,
          "y": 1710
        },
        {
          "x": 3510,
          "y": 1710
        },
        {
          "x": 3690,
          "y": 1710
        },
        {
          "x": 3870,
          "y": 1710
        },
        {
          "x": 3870,
          "y": 1890
        }
      ],
      [
        {
          "x": 3870,
          "y": 1890
        },
        {
          "x": 4050,
          "y": 1890
        },
        {
          "x": 4230,
          "y": 1890
        },
        {
          "x": 4410,
          "y": 1890
        },
        {
          "x": 4590,
          "y": 1890
        },
        {
          "x": 4770,
          "y": 1890
        },
        {
          "x": 4950,
          "y": 1890
        }
      ],
      [
        {
          "x": 450,
          "y": 1350
        },
        {
          "x": 450,
          "y": 1530
        },
        {
          "x": 450,
          "y": 1710
        },
        {
          "x": 450,
          "y": 1890
        },
        {
          "x": 450,
          "y": 2070
        },
        {
          "x": 450,
          "y": 2250
        },
        {
          "x": 450,
          "y": 2430
        }
      ],
      [
        {
          "x": 3870,
          "y": 1890
        },
        {
          "x": 4050,
          "y": 1890
        },
        {
          "x": 4230,
          "y": 1890
        },
        {
          "x": 4410,
          "y": 1890
        },
        {
          "x": 4590,
          "y": 1890
        },
        {
          "x": 4770,
          "y": 1890
        },
        {
          "x": 4950,
          "y": 1890
        },
        {
          "x": 5130,
          "y": 1890
        },
        {
          "x": 5130,
          "y": 2070
        },
        {
          "x": 5130,
          "y": 2250
        },
        {
          "x": 5130,
          "y": 2430
        }
      ]
    ],
    "landmarks": [
      {
        "position": {
          "x": 3870,
          "y": 1890
        },
        "kind": "runes",
        "color": 14729078
      }
    ],
    "zones": [
      {
        "id": "zona-1",
        "name": "Restos del muelle",
        "hint": "Los géiseres avisan antes de expulsar agua.",
        "checkpoint": {
          "x": 450,
          "y": 1350
        },
        "required": [
          "zona-1-grupo-1",
          "zona-1-grupo-2",
          "zona-1-grupo-3"
        ],
        "xp": 280,
        "life": 3.99,
        "damage": 0.52
      },
      {
        "id": "zona-2",
        "name": "Las ruinas de la marea",
        "hint": "Cruza la ruina durante la fase segura.",
        "checkpoint": {
          "x": 2070,
          "y": 1350
        },
        "required": [
          "zona-2-grupo-1",
          "zona-2-grupo-2",
          "zona-2-grupo-3"
        ],
        "xp": 315,
        "life": 4.09,
        "damage": 0.532
      },
      {
        "id": "zona-3",
        "name": "El patio del capitán",
        "hint": "Derrota al capitán después de despejar el patio.",
        "checkpoint": {
          "x": 3870,
          "y": 1890
        },
        "required": [
          "zona-3-grupo-1",
          "zona-3-grupo-2",
          "zona-3-grupo-3"
        ],
        "xp": 455,
        "life": 4.19,
        "damage": 0.544
      }
    ],
    "encounters": [
      {
        "id": "zona-1-grupo-1",
        "zone": "zona-1",
        "position": {
          "x": 810,
          "y": 1170
        },
        "enemies": [
          "basic",
          "basic",
          "tank"
        ]
      },
      {
        "id": "zona-1-grupo-2",
        "zone": "zona-1",
        "position": {
          "x": 1350,
          "y": 1530
        },
        "enemies": [
          "shooter",
          "shooter",
          "basic"
        ]
      },
      {
        "id": "zona-1-grupo-3",
        "zone": "zona-1",
        "position": {
          "x": 1170,
          "y": 2250
        },
        "enemies": [
          "tank",
          "basic",
          "healer"
        ]
      },
      {
        "id": "zona-2-grupo-1",
        "zone": "zona-2",
        "position": {
          "x": 2250,
          "y": 810
        },
        "enemies": [
          "tank",
          "basic",
          "healer"
        ]
      },
      {
        "id": "zona-2-grupo-2",
        "zone": "zona-2",
        "position": {
          "x": 2790,
          "y": 1170
        },
        "enemies": [
          "basic",
          "shooter",
          "healer",
          "tank"
        ]
      },
      {
        "id": "zona-2-grupo-3",
        "zone": "zona-2",
        "position": {
          "x": 3150,
          "y": 2070
        },
        "enemies": [
          "basic",
          "basic",
          "shooter"
        ]
      },
      {
        "id": "zona-3-grupo-1",
        "zone": "zona-3",
        "position": {
          "x": 4050,
          "y": 990
        },
        "enemies": [
          "basic",
          "basic",
          "shooter"
        ]
      },
      {
        "id": "zona-3-grupo-2",
        "zone": "zona-3",
        "position": {
          "x": 4770,
          "y": 1170
        },
        "enemies": [
          "basic",
          "healer",
          "shooter"
        ]
      },
      {
        "id": "zona-3-grupo-3",
        "zone": "zona-3",
        "position": {
          "x": 4950,
          "y": 1890
        },
        "enemies": [
          "basic",
          "shooter"
        ],
        "boss": {
          "name": "Capitán del arrecife",
          "appearance": "crab-captain",
          "archetype": "tank",
          "life": 2400
        },
        "requires": [
          "zona-3-grupo-1",
          "zona-3-grupo-2"
        ]
      }
    ],
    "chests": [
      {
        "id": "cofre-1",
        "zone": "zona-1",
        "position": {
          "x": 450,
          "y": 2430
        },
        "name": "Tesoro de la marea",
        "xp": 120
      },
      {
        "id": "cofre-2",
        "zone": "zona-3",
        "position": {
          "x": 5130,
          "y": 2430
        },
        "name": "Cofre del arrecife",
        "xp": 120
      }
    ],
    "victoryXp": 440
  },
  {
    "id": "agua-fase-4",
    "bestiary": "water",
    "name": "La fosa del tiburón",
    "geometry": {
      "columns": 30,
      "rows": 16,
      "tileSize": 180,
      "walkable": [
        [
          1,
          3,
          8,
          11
        ],
        [
          10,
          2,
          9,
          11
        ],
        [
          20,
          3,
          9,
          11
        ],
        [
          9,
          5,
          1,
          2
        ],
        [
          19,
          8,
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
          6,
          10,
          2,
          1
        ],
        [
          13,
          4,
          1,
          2
        ],
        [
          16,
          10,
          1,
          1
        ],
        [
          23,
          5,
          1,
          2
        ],
        [
          26,
          11,
          1,
          1
        ]
      ],
      "gates": [
        {
          "after": "zona-1",
          "tiles": [
            9,
            5,
            1,
            2
          ]
        },
        {
          "after": "zona-2",
          "tiles": [
            19,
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
          30,
          16
        ],
        "motif": "abyss",
        "palette": {
          "ground": "#2b3857",
          "path": "#535c85",
          "shade": "#161c3b",
          "moss": "#45537c",
          "light": "#8292c0",
          "accent": "#d3a1f2"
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
          "x": 630,
          "y": 1170
        },
        {
          "x": 810,
          "y": 1170
        },
        {
          "x": 990,
          "y": 1170
        },
        {
          "x": 1170,
          "y": 1170
        },
        {
          "x": 1350,
          "y": 1170
        },
        {
          "x": 1530,
          "y": 1170
        },
        {
          "x": 1710,
          "y": 1170
        },
        {
          "x": 1890,
          "y": 1170
        },
        {
          "x": 2070,
          "y": 1170
        }
      ],
      [
        {
          "x": 2070,
          "y": 1170
        },
        {
          "x": 2250,
          "y": 1170
        },
        {
          "x": 2430,
          "y": 1170
        },
        {
          "x": 2610,
          "y": 1170
        },
        {
          "x": 2790,
          "y": 1170
        },
        {
          "x": 2970,
          "y": 1170
        },
        {
          "x": 3150,
          "y": 1170
        },
        {
          "x": 3330,
          "y": 1170
        },
        {
          "x": 3330,
          "y": 1350
        },
        {
          "x": 3330,
          "y": 1530
        },
        {
          "x": 3510,
          "y": 1530
        },
        {
          "x": 3690,
          "y": 1530
        },
        {
          "x": 3870,
          "y": 1530
        },
        {
          "x": 3870,
          "y": 1710
        }
      ],
      [
        {
          "x": 3870,
          "y": 1710
        },
        {
          "x": 4050,
          "y": 1710
        },
        {
          "x": 4230,
          "y": 1710
        },
        {
          "x": 4410,
          "y": 1710
        },
        {
          "x": 4590,
          "y": 1710
        },
        {
          "x": 4770,
          "y": 1710
        },
        {
          "x": 4950,
          "y": 1710
        }
      ],
      [
        {
          "x": 450,
          "y": 1170
        },
        {
          "x": 450,
          "y": 1350
        },
        {
          "x": 450,
          "y": 1530
        },
        {
          "x": 450,
          "y": 1710
        },
        {
          "x": 450,
          "y": 1890
        },
        {
          "x": 450,
          "y": 2070
        },
        {
          "x": 450,
          "y": 2250
        },
        {
          "x": 450,
          "y": 2430
        }
      ],
      [
        {
          "x": 3870,
          "y": 1710
        },
        {
          "x": 4050,
          "y": 1710
        },
        {
          "x": 4230,
          "y": 1710
        },
        {
          "x": 4410,
          "y": 1710
        },
        {
          "x": 4590,
          "y": 1710
        },
        {
          "x": 4770,
          "y": 1710
        },
        {
          "x": 4950,
          "y": 1710
        },
        {
          "x": 5130,
          "y": 1710
        },
        {
          "x": 5130,
          "y": 1530
        },
        {
          "x": 5130,
          "y": 1350
        },
        {
          "x": 5130,
          "y": 1170
        },
        {
          "x": 5130,
          "y": 990
        },
        {
          "x": 5130,
          "y": 810
        },
        {
          "x": 5130,
          "y": 630
        }
      ]
    ],
    "landmarks": [
      {
        "position": {
          "x": 3870,
          "y": 1710
        },
        "kind": "runes",
        "color": 13869554
      }
    ],
    "zones": [
      {
        "id": "zona-1",
        "name": "La gruta de las medusas",
        "hint": "Sal de los círculos de medusas cuando avisen.",
        "checkpoint": {
          "x": 450,
          "y": 1170
        },
        "required": [
          "zona-1-grupo-1",
          "zona-1-grupo-2",
          "zona-1-grupo-3"
        ],
        "xp": 325,
        "life": 4.31,
        "damage": 0.555
      },
      {
        "id": "zona-2",
        "name": "El abismo bioluminiscente",
        "hint": "Resiste la atracción del remolino.",
        "checkpoint": {
          "x": 2070,
          "y": 1170
        },
        "required": [
          "zona-2-grupo-1",
          "zona-2-grupo-2",
          "zona-2-grupo-3"
        ],
        "xp": 360,
        "life": 4.41,
        "damage": 0.567
      },
      {
        "id": "zona-3",
        "name": "La cámara del tiburón",
        "hint": "Esquiva la embestida del tiburón.",
        "checkpoint": {
          "x": 3870,
          "y": 1710
        },
        "required": [
          "zona-3-grupo-1",
          "zona-3-grupo-2",
          "zona-3-grupo-3"
        ],
        "xp": 514,
        "life": 4.51,
        "damage": 0.579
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
          "shooter",
          "shooter",
          "basic"
        ]
      },
      {
        "id": "zona-1-grupo-2",
        "zone": "zona-1",
        "position": {
          "x": 1350,
          "y": 1530
        },
        "enemies": [
          "tank",
          "basic",
          "healer"
        ]
      },
      {
        "id": "zona-1-grupo-3",
        "zone": "zona-1",
        "position": {
          "x": 810,
          "y": 2250
        },
        "enemies": [
          "basic",
          "shooter",
          "healer",
          "tank"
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
          "basic",
          "shooter",
          "healer",
          "tank"
        ]
      },
      {
        "id": "zona-2-grupo-2",
        "zone": "zona-2",
        "position": {
          "x": 2790,
          "y": 1350
        },
        "enemies": [
          "basic",
          "basic",
          "shooter"
        ]
      },
      {
        "id": "zona-2-grupo-3",
        "zone": "zona-2",
        "position": {
          "x": 3150,
          "y": 2070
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
          "x": 4050,
          "y": 2070
        },
        "enemies": [
          "basic",
          "healer",
          "shooter"
        ]
      },
      {
        "id": "zona-3-grupo-2",
        "zone": "zona-3",
        "position": {
          "x": 4770,
          "y": 990
        },
        "enemies": [
          "basic",
          "basic",
          "tank"
        ]
      },
      {
        "id": "zona-3-grupo-3",
        "zone": "zona-3",
        "position": {
          "x": 4950,
          "y": 1710
        },
        "enemies": [
          "basic",
          "shooter"
        ],
        "boss": {
          "name": "Tiburón mutante",
          "appearance": "shark",
          "archetype": "charger",
          "life": 3300
        },
        "requires": [
          "zona-3-grupo-1",
          "zona-3-grupo-2"
        ]
      }
    ],
    "chests": [
      {
        "id": "cofre-1",
        "zone": "zona-1",
        "position": {
          "x": 450,
          "y": 2430
        },
        "name": "Tesoro de la marea",
        "xp": 140
      },
      {
        "id": "cofre-2",
        "zone": "zona-3",
        "position": {
          "x": 5130,
          "y": 630
        },
        "name": "Cofre del arrecife",
        "xp": 140
      }
    ],
    "victoryXp": 540
  },
  {
    "id": "agua-fase-5",
    "bestiary": "water",
    "name": "El templo del Kraken",
    "geometry": {
      "columns": 30,
      "rows": 16,
      "tileSize": 180,
      "walkable": [
        [
          1,
          2,
          8,
          12
        ],
        [
          10,
          3,
          9,
          10
        ],
        [
          20,
          2,
          9,
          12
        ],
        [
          9,
          9,
          1,
          2
        ],
        [
          19,
          7,
          1,
          2
        ]
      ],
      "obstacles": [
        [
          4,
          5,
          2,
          1
        ],
        [
          7,
          11,
          1,
          1
        ],
        [
          13,
          5,
          1,
          1
        ],
        [
          16,
          9,
          1,
          2
        ],
        [
          23,
          4,
          1,
          1
        ],
        [
          26,
          11,
          1,
          1
        ]
      ],
      "gates": [
        {
          "after": "zona-1",
          "tiles": [
            9,
            9,
            1,
            2
          ]
        },
        {
          "after": "zona-2",
          "tiles": [
            19,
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
          30,
          16
        ],
        "motif": "temple",
        "palette": {
          "ground": "#414366",
          "path": "#7778a7",
          "shade": "#1b2548",
          "moss": "#4d638f",
          "light": "#a8b8e3",
          "accent": "#e2c47c"
        }
      }
    ],
    "paths": [
      [
        {
          "x": 450,
          "y": 1890
        },
        {
          "x": 630,
          "y": 1890
        },
        {
          "x": 810,
          "y": 1890
        },
        {
          "x": 990,
          "y": 1890
        },
        {
          "x": 1170,
          "y": 1890
        },
        {
          "x": 1350,
          "y": 1890
        },
        {
          "x": 1530,
          "y": 1890
        },
        {
          "x": 1710,
          "y": 1890
        },
        {
          "x": 1890,
          "y": 1890
        },
        {
          "x": 2070,
          "y": 1890
        }
      ],
      [
        {
          "x": 2070,
          "y": 1890
        },
        {
          "x": 2250,
          "y": 1890
        },
        {
          "x": 2430,
          "y": 1890
        },
        {
          "x": 2610,
          "y": 1890
        },
        {
          "x": 2790,
          "y": 1890
        },
        {
          "x": 2790,
          "y": 1710
        },
        {
          "x": 2790,
          "y": 1530
        },
        {
          "x": 2970,
          "y": 1530
        },
        {
          "x": 3150,
          "y": 1530
        },
        {
          "x": 3330,
          "y": 1530
        },
        {
          "x": 3510,
          "y": 1530
        },
        {
          "x": 3690,
          "y": 1530
        },
        {
          "x": 3870,
          "y": 1530
        }
      ],
      [
        {
          "x": 3870,
          "y": 1530
        },
        {
          "x": 4050,
          "y": 1530
        },
        {
          "x": 4230,
          "y": 1530
        },
        {
          "x": 4410,
          "y": 1530
        },
        {
          "x": 4590,
          "y": 1530
        },
        {
          "x": 4770,
          "y": 1530
        },
        {
          "x": 4770,
          "y": 1710
        }
      ],
      [
        {
          "x": 450,
          "y": 1890
        },
        {
          "x": 450,
          "y": 1710
        },
        {
          "x": 450,
          "y": 1530
        },
        {
          "x": 450,
          "y": 1350
        },
        {
          "x": 450,
          "y": 1170
        },
        {
          "x": 450,
          "y": 990
        },
        {
          "x": 450,
          "y": 810
        },
        {
          "x": 450,
          "y": 630
        },
        {
          "x": 450,
          "y": 450
        }
      ],
      [
        {
          "x": 3870,
          "y": 1530
        },
        {
          "x": 4050,
          "y": 1530
        },
        {
          "x": 4230,
          "y": 1530
        },
        {
          "x": 4410,
          "y": 1530
        },
        {
          "x": 4590,
          "y": 1530
        },
        {
          "x": 4770,
          "y": 1530
        },
        {
          "x": 4950,
          "y": 1530
        },
        {
          "x": 5130,
          "y": 1530
        },
        {
          "x": 5130,
          "y": 1710
        },
        {
          "x": 5130,
          "y": 1890
        },
        {
          "x": 5130,
          "y": 2070
        },
        {
          "x": 5130,
          "y": 2250
        },
        {
          "x": 5130,
          "y": 2430
        }
      ]
    ],
    "landmarks": [
      {
        "position": {
          "x": 3870,
          "y": 1530
        },
        "kind": "runes",
        "color": 14861436
      }
    ],
    "zones": [
      {
        "id": "zona-1",
        "name": "La puerta del tridente",
        "hint": "Coordina el avance con tu equipo.",
        "checkpoint": {
          "x": 450,
          "y": 1890
        },
        "required": [
          "zona-1-grupo-1",
          "zona-1-grupo-2",
          "zona-1-grupo-3"
        ],
        "xp": 370,
        "life": 4.63,
        "damage": 0.59
      },
      {
        "id": "zona-2",
        "name": "El corredor de las mareas",
        "hint": "No te detengas sobre los géiseres.",
        "checkpoint": {
          "x": 2070,
          "y": 1890
        },
        "required": [
          "zona-2-grupo-1",
          "zona-2-grupo-2",
          "zona-2-grupo-3"
        ],
        "xp": 405,
        "life": 4.73,
        "damage": 0.602
      },
      {
        "id": "zona-3",
        "name": "El trono abisal",
        "hint": "Sal de las zonas de impacto y aprovecha las pausas del Kraken.",
        "checkpoint": {
          "x": 3870,
          "y": 1530
        },
        "required": [
          "zona-3-grupo-1",
          "zona-3-grupo-2",
          "zona-3-grupo-3"
        ],
        "xp": 572,
        "life": 4.83,
        "damage": 0.614
      }
    ],
    "encounters": [
      {
        "id": "zona-1-grupo-1",
        "zone": "zona-1",
        "position": {
          "x": 990,
          "y": 630
        },
        "enemies": [
          "tank",
          "basic",
          "healer"
        ]
      },
      {
        "id": "zona-1-grupo-2",
        "zone": "zona-1",
        "position": {
          "x": 1350,
          "y": 1350
        },
        "enemies": [
          "basic",
          "shooter",
          "healer",
          "tank"
        ]
      },
      {
        "id": "zona-1-grupo-3",
        "zone": "zona-1",
        "position": {
          "x": 810,
          "y": 2250
        },
        "enemies": [
          "basic",
          "basic",
          "shooter"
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
          "basic",
          "shooter"
        ]
      },
      {
        "id": "zona-2-grupo-2",
        "zone": "zona-2",
        "position": {
          "x": 2790,
          "y": 1350
        },
        "enemies": [
          "basic",
          "healer",
          "shooter"
        ]
      },
      {
        "id": "zona-2-grupo-3",
        "zone": "zona-2",
        "position": {
          "x": 3150,
          "y": 2070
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
          "x": 4050,
          "y": 810
        },
        "enemies": [
          "basic",
          "basic",
          "tank"
        ]
      },
      {
        "id": "zona-3-grupo-2",
        "zone": "zona-3",
        "position": {
          "x": 4770,
          "y": 990
        },
        "enemies": [
          "shooter",
          "shooter",
          "basic"
        ]
      },
      {
        "id": "zona-3-grupo-3",
        "zone": "zona-3",
        "position": {
          "x": 4770,
          "y": 1710
        },
        "enemies": [],
        "boss": {
          "name": "Kraken maldito",
          "appearance": "kraken",
          "archetype": "tank",
          "life": 5600,
          "strategy": "kraken",
          "soloRecovery": 1.5
        },
        "requires": [
          "zona-3-grupo-1",
          "zona-3-grupo-2"
        ]
      }
    ],
    "chests": [
      {
        "id": "cofre-1",
        "zone": "zona-1",
        "position": {
          "x": 450,
          "y": 450
        },
        "name": "Tesoro de la marea",
        "xp": 160
      },
      {
        "id": "cofre-2",
        "zone": "zona-3",
        "position": {
          "x": 5130,
          "y": 2430
        },
        "name": "Cofre del arrecife",
        "xp": 160
      }
    ],
    "victoryXp": 640
  }
] as const

export const WATER_HAZARDS = {
  "agua-fase-1": [
    {
      "id": "agua-fase-1-hazard-1",
      "kind": "current",
      "bounds": {
        "x": 1170.0,
        "y": 1620.0,
        "width": 540,
        "height": 360
      },
      "vector": {
        "x": 1,
        "y": 0
      },
      "strength": 54,
      "periodMs": 0,
      "warningMs": 0,
      "activeMs": 0,
      "offsetMs": 0,
      "damage": 0,
      "damageCooldownMs": 1000
    },
    {
      "id": "agua-fase-1-hazard-2",
      "kind": "current",
      "bounds": {
        "x": 2610.0,
        "y": 1080.0,
        "width": 540,
        "height": 360
      },
      "vector": {
        "x": 0,
        "y": 1
      },
      "strength": 45,
      "periodMs": 0,
      "warningMs": 0,
      "activeMs": 0,
      "offsetMs": 1100,
      "damage": 0,
      "damageCooldownMs": 1000
    },
    {
      "id": "agua-fase-1-hazard-3",
      "kind": "current",
      "bounds": {
        "x": 4590.0,
        "y": 1620.0,
        "width": 540,
        "height": 360
      },
      "vector": {
        "x": -1,
        "y": 0
      },
      "strength": 65,
      "periodMs": 0,
      "warningMs": 0,
      "activeMs": 0,
      "offsetMs": 2200,
      "damage": 0,
      "damageCooldownMs": 1000
    }
  ],
  "agua-fase-2": [
    {
      "id": "agua-fase-2-hazard-1",
      "kind": "algae",
      "bounds": {
        "x": 1170.0,
        "y": 1170.0,
        "width": 540,
        "height": 540
      },
      "vector": {
        "x": 0,
        "y": 0
      },
      "strength": 0,
      "periodMs": 0,
      "warningMs": 0,
      "activeMs": 0,
      "offsetMs": 0,
      "damage": 0,
      "damageCooldownMs": 1000
    },
    {
      "id": "agua-fase-2-hazard-2",
      "kind": "current",
      "bounds": {
        "x": 2250.0,
        "y": 1980.0,
        "width": 540,
        "height": 360
      },
      "vector": {
        "x": 1,
        "y": 0
      },
      "strength": 58,
      "periodMs": 0,
      "warningMs": 0,
      "activeMs": 0,
      "offsetMs": 1100,
      "damage": 0,
      "damageCooldownMs": 1000
    },
    {
      "id": "agua-fase-2-hazard-3",
      "kind": "algae",
      "bounds": {
        "x": 4590.0,
        "y": 1890.0,
        "width": 540,
        "height": 540
      },
      "vector": {
        "x": 0,
        "y": 0
      },
      "strength": 0,
      "periodMs": 0,
      "warningMs": 0,
      "activeMs": 0,
      "offsetMs": 2200,
      "damage": 0,
      "damageCooldownMs": 1000
    }
  ],
  "agua-fase-3": [
    {
      "id": "agua-fase-3-hazard-1",
      "kind": "geyser",
      "bounds": {
        "x": 1080.0,
        "y": 1440.0,
        "width": 360,
        "height": 360
      },
      "vector": {
        "x": 0,
        "y": -1
      },
      "strength": 70,
      "periodMs": 6200,
      "warningMs": 1300,
      "activeMs": 900,
      "offsetMs": 0,
      "damage": 13,
      "damageCooldownMs": 1000
    },
    {
      "id": "agua-fase-3-hazard-2",
      "kind": "current",
      "bounds": {
        "x": 2430.0,
        "y": 1080.0,
        "width": 540,
        "height": 360
      },
      "vector": {
        "x": 1,
        "y": 0
      },
      "strength": 65,
      "periodMs": 0,
      "warningMs": 0,
      "activeMs": 0,
      "offsetMs": 1100,
      "damage": 0,
      "damageCooldownMs": 1000
    },
    {
      "id": "agua-fase-3-hazard-3",
      "kind": "geyser",
      "bounds": {
        "x": 4500.0,
        "y": 1980.0,
        "width": 360,
        "height": 360
      },
      "vector": {
        "x": 0,
        "y": 1
      },
      "strength": 85,
      "periodMs": 6200,
      "warningMs": 1300,
      "activeMs": 900,
      "offsetMs": 2200,
      "damage": 13,
      "damageCooldownMs": 1000
    }
  ],
  "agua-fase-4": [
    {
      "id": "agua-fase-4-hazard-1",
      "kind": "jelly",
      "bounds": {
        "x": 1260.0,
        "y": 1080.0,
        "width": 360,
        "height": 360
      },
      "vector": {
        "x": 0,
        "y": 0
      },
      "strength": 0,
      "periodMs": 5600,
      "warningMs": 1500,
      "activeMs": 2200,
      "offsetMs": 0,
      "damage": 15,
      "damageCooldownMs": 1000
    },
    {
      "id": "agua-fase-4-hazard-2",
      "kind": "whirlpool",
      "bounds": {
        "x": 2700.0,
        "y": 1620.0,
        "width": 360,
        "height": 360
      },
      "vector": {
        "x": 0,
        "y": 0
      },
      "strength": 75,
      "periodMs": 7600,
      "warningMs": 1500,
      "activeMs": 2200,
      "offsetMs": 1100,
      "damage": 15,
      "damageCooldownMs": 1000
    },
    {
      "id": "agua-fase-4-hazard-3",
      "kind": "jelly",
      "bounds": {
        "x": 4500.0,
        "y": 1800.0,
        "width": 360,
        "height": 360
      },
      "vector": {
        "x": 0,
        "y": 0
      },
      "strength": 0,
      "periodMs": 5600,
      "warningMs": 1500,
      "activeMs": 2200,
      "offsetMs": 2200,
      "damage": 15,
      "damageCooldownMs": 1000
    }
  ],
  "agua-fase-5": [
    {
      "id": "agua-fase-5-hazard-1",
      "kind": "current",
      "bounds": {
        "x": 1170.0,
        "y": 1620.0,
        "width": 540,
        "height": 360
      },
      "vector": {
        "x": 1,
        "y": 0
      },
      "strength": 65,
      "periodMs": 0,
      "warningMs": 0,
      "activeMs": 0,
      "offsetMs": 0,
      "damage": 0,
      "damageCooldownMs": 1000
    },
    {
      "id": "agua-fase-5-hazard-2",
      "kind": "geyser",
      "bounds": {
        "x": 2700.0,
        "y": 1260.0,
        "width": 360,
        "height": 360
      },
      "vector": {
        "x": 0,
        "y": -1
      },
      "strength": 80,
      "periodMs": 6200,
      "warningMs": 1300,
      "activeMs": 900,
      "offsetMs": 1100,
      "damage": 17,
      "damageCooldownMs": 1000
    },
    {
      "id": "agua-fase-5-hazard-3",
      "kind": "whirlpool",
      "bounds": {
        "x": 4500.0,
        "y": 1260.0,
        "width": 360,
        "height": 360
      },
      "vector": {
        "x": 0,
        "y": 0
      },
      "strength": 85,
      "periodMs": 7600,
      "warningMs": 1500,
      "activeMs": 2200,
      "offsetMs": 2200,
      "damage": 17,
      "damageCooldownMs": 1000
    },
    {
      "id": "agua-fase-5-hazard-4",
      "kind": "jelly",
      "bounds": {
        "x": 4680.0,
        "y": 2160.0,
        "width": 360,
        "height": 360
      },
      "vector": {
        "x": 0,
        "y": 0
      },
      "strength": 0,
      "periodMs": 5600,
      "warningMs": 1500,
      "activeMs": 2200,
      "offsetMs": 3300,
      "damage": 17,
      "damageCooldownMs": 1000
    }
  ]
} as const

export const WATER_DIFFICULTIES = {
  "adventurer": {
    "name": "Aventurero",
    "life": 1,
    "damage": 1,
    "xp": 1,
    "rareWeight": 1
  },
  "veteran": {
    "name": "Veterano",
    "life": 1.25,
    "damage": 1.15,
    "xp": 1.25,
    "rareWeight": 1.5
  },
  "heroic": {
    "name": "Heroico",
    "life": 1.6,
    "damage": 1.35,
    "xp": 1.5,
    "rareWeight": 2.25
  },
  "legendary": {
    "name": "Legendario",
    "life": 2,
    "damage": 1.6,
    "xp": 2,
    "rareWeight": 3
  }
} as const
