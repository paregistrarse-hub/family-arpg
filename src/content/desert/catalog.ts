// Data-only staging catalogue; extend engine types before registering.
export const DESERT = {
  "version": 1,
  "id": "desert",
  "title": "Desierto perdido",
  "range": [
    17,
    24
  ],
  "unlock": {
    "requiresWorld": "water",
    "difficulty": "adventurer",
    "allFivePhases": true,
    "allParticipatingProfiles": true
  },
  "phases": [
    {
      "id": "desierto-fase-1",
      "name": "Las dunas del exilio",
      "biome": "dunes",
      "recommended": 17,
      "lootMin": 17,
      "lootMax": 18
    },
    {
      "id": "desierto-fase-2",
      "name": "El oasis de los espejismos",
      "biome": "oasis",
      "recommended": 18,
      "lootMin": 18,
      "lootMax": 20
    },
    {
      "id": "desierto-fase-3",
      "name": "La necrópolis de los escarabajos",
      "biome": "necropolis",
      "recommended": 20,
      "lootMin": 19,
      "lootMax": 22
    },
    {
      "id": "desierto-fase-4",
      "name": "El hormiguero de la reina",
      "biome": "hive",
      "recommended": 22,
      "lootMin": 21,
      "lootMax": 23
    },
    {
      "id": "desierto-fase-5",
      "name": "El templo del Faraón eterno",
      "biome": "temple",
      "recommended": 23,
      "lootMin": 23,
      "lootMax": 24
    }
  ],
  "maps": [
    {
      "id": "desierto-fase-1",
      "bestiary": "desert",
      "name": "Las dunas del exilio",
      "geometry": {
        "columns": 34,
        "rows": 18,
        "tileSize": 180,
        "walkable": [
          [
            1,
            3,
            9,
            13
          ],
          [
            11,
            1,
            10,
            14
          ],
          [
            22,
            5,
            11,
            12
          ],
          [
            10,
            8,
            1,
            3
          ],
          [
            21,
            8,
            1,
            3
          ]
        ],
        "obstacles": [
          [
            3,
            13,
            1,
            1
          ],
          [
            7,
            13,
            1,
            1
          ],
          [
            13,
            12,
            1,
            1
          ],
          [
            18,
            3,
            1,
            1
          ],
          [
            30,
            14,
            1,
            1
          ],
          [
            30,
            7,
            1,
            1
          ]
        ],
        "gates": [
          {
            "after": "zona-1",
            "tiles": [
              10,
              8,
              1,
              3
            ]
          },
          {
            "after": "zona-2",
            "tiles": [
              21,
              8,
              1,
              3
            ]
          }
        ]
      },
      "regions": [
        {
          "bounds": [
            0,
            0,
            34,
            18
          ],
          "motif": "dunes",
          "palette": {
            "ground": "#b37e45",
            "path": "#c8a05e",
            "shade": "#604227",
            "moss": "#837443",
            "light": "#f1c987",
            "accent": "#eb8b38"
          }
        }
      ],
      "paths": [
        [
          {
            "x": 630.0,
            "y": 1710.0
          },
          {
            "x": 1890.0,
            "y": 1710.0
          },
          {
            "x": 2250.0,
            "y": 1710.0
          }
        ],
        [
          {
            "x": 2250.0,
            "y": 1710.0
          },
          {
            "x": 3870.0,
            "y": 1710.0
          },
          {
            "x": 4230.0,
            "y": 1710.0
          }
        ]
      ],
      "landmarks": [
        {
          "position": {
            "x": 810.0,
            "y": 1890.0
          },
          "kind": "crystals",
          "color": 16238182
        },
        {
          "position": {
            "x": 3330.0,
            "y": 2250.0
          },
          "kind": "crystals",
          "color": 16238182
        },
        {
          "position": {
            "x": 5310.0,
            "y": 1890.0
          },
          "kind": "crystals",
          "color": 16238182
        }
      ],
      "zones": [
        {
          "id": "zona-1",
          "name": "El paso de las rocas",
          "hint": "Evita los peligros anunciados y explora los caminos laterales.",
          "checkpoint": {
            "x": 630.0,
            "y": 1710.0
          },
          "required": [
            "zona-1-patrulla-1",
            "zona-1-patrulla-2",
            "zona-1-patrulla-3"
          ],
          "xp": 1000,
          "life": 5.2,
          "damage": 0.68
        },
        {
          "id": "zona-2",
          "name": "Dunas errantes",
          "hint": "Prioriza los sanadores y los tiradores.",
          "checkpoint": {
            "x": 2250.0,
            "y": 1710.0
          },
          "required": [
            "zona-2-patrulla-1",
            "zona-2-patrulla-2",
            "zona-2-patrulla-3"
          ],
          "xp": 1200,
          "life": 5.45,
          "damage": 0.715
        },
        {
          "id": "zona-3",
          "name": "Campamento de avanzada",
          "hint": "Derrota las patrullas para desbloquear la última amenaza.",
          "checkpoint": {
            "x": 4230.0,
            "y": 1710.0
          },
          "required": [
            "zona-3-patrulla-1",
            "zona-3-patrulla-2",
            "zona-3-patrulla-3"
          ],
          "xp": 1400,
          "life": 5.7,
          "damage": 0.75
        }
      ],
      "encounters": [
        {
          "id": "zona-1-patrulla-1",
          "zone": "zona-1",
          "position": {
            "x": 1170.0,
            "y": 810.0
          },
          "enemies": [
            "basic",
            "shooter",
            "healer"
          ]
        },
        {
          "id": "zona-1-patrulla-2",
          "zone": "zona-1",
          "position": {
            "x": 1170.0,
            "y": 1890.0
          },
          "enemies": [
            "shooter",
            "healer",
            "tank"
          ]
        },
        {
          "id": "zona-1-patrulla-3",
          "zone": "zona-1",
          "position": {
            "x": 1170.0,
            "y": 1350.0
          },
          "enemies": [
            "healer",
            "tank",
            "basic"
          ]
        },
        {
          "id": "zona-2-patrulla-1",
          "zone": "zona-2",
          "position": {
            "x": 2970.0,
            "y": 1170.0
          },
          "enemies": [
            "shooter",
            "healer",
            "healer"
          ]
        },
        {
          "id": "zona-2-patrulla-2",
          "zone": "zona-2",
          "position": {
            "x": 2430.0,
            "y": 450.0
          },
          "enemies": [
            "healer",
            "tank",
            "tank"
          ]
        },
        {
          "id": "zona-2-patrulla-3",
          "zone": "zona-2",
          "position": {
            "x": 3510.0,
            "y": 2070.0
          },
          "enemies": [
            "tank",
            "basic",
            "basic"
          ]
        },
        {
          "id": "zona-3-patrulla-1",
          "zone": "zona-3",
          "position": {
            "x": 4950.0,
            "y": 2250.0
          },
          "enemies": [
            "healer",
            "tank",
            "healer"
          ]
        },
        {
          "id": "zona-3-patrulla-2",
          "zone": "zona-3",
          "position": {
            "x": 5490.0,
            "y": 1890.0
          },
          "enemies": [
            "tank",
            "basic",
            "tank"
          ]
        },
        {
          "id": "zona-3-patrulla-3",
          "zone": "zona-3",
          "position": {
            "x": 4770.0,
            "y": 1530.0
          },
          "enemies": [
            "basic",
            "shooter",
            "basic"
          ]
        }
      ],
      "chests": [
        {
          "id": "cofre-1",
          "zone": "zona-1",
          "position": {
            "x": 450.0,
            "y": 1350.0
          },
          "name": "Cofre de las dunas",
          "xp": 180
        },
        {
          "id": "cofre-3",
          "zone": "zona-3",
          "position": {
            "x": 4590.0,
            "y": 2790.0
          },
          "name": "Reliquia de la dinastía",
          "xp": 180
        }
      ],
      "victoryXp": 1150
    },
    {
      "id": "desierto-fase-2",
      "bestiary": "desert",
      "name": "El oasis de los espejismos",
      "geometry": {
        "columns": 27,
        "rows": 34,
        "tileSize": 180,
        "walkable": [
          [
            2,
            1,
            12,
            10
          ],
          [
            7,
            12,
            13,
            10
          ],
          [
            13,
            23,
            13,
            10
          ],
          [
            9,
            11,
            3,
            1
          ],
          [
            15,
            22,
            3,
            1
          ]
        ],
        "obstacles": [
          [
            11,
            8,
            1,
            1
          ],
          [
            11,
            3,
            1,
            1
          ],
          [
            9,
            19,
            1,
            1
          ],
          [
            15,
            30,
            1,
            1
          ]
        ],
        "gates": [
          {
            "after": "zona-1",
            "tiles": [
              9,
              11,
              3,
              1
            ]
          },
          {
            "after": "zona-2",
            "tiles": [
              15,
              22,
              3,
              1
            ]
          }
        ]
      },
      "regions": [
        {
          "bounds": [
            0,
            0,
            27,
            34
          ],
          "motif": "oasis",
          "palette": {
            "ground": "#857743",
            "path": "#b9ac68",
            "shade": "#535d3a",
            "moss": "#5c934c",
            "light": "#d5d78e",
            "accent": "#63bccc"
          }
        }
      ],
      "paths": [
        [
          {
            "x": 810.0,
            "y": 1170.0
          },
          {
            "x": 1890.0,
            "y": 2070.0
          },
          {
            "x": 1890.0,
            "y": 2430.0
          }
        ],
        [
          {
            "x": 1890.0,
            "y": 2430.0
          },
          {
            "x": 2970.0,
            "y": 4050.0
          },
          {
            "x": 2970.0,
            "y": 4410.0
          }
        ]
      ],
      "landmarks": [
        {
          "position": {
            "x": 1350.0,
            "y": 990.0
          },
          "kind": "crystals",
          "color": 16238182
        },
        {
          "position": {
            "x": 1710.0,
            "y": 3150.0
          },
          "kind": "crystals",
          "color": 16238182
        },
        {
          "position": {
            "x": 4050.0,
            "y": 4770.0
          },
          "kind": "crystals",
          "color": 16238182
        }
      ],
      "zones": [
        {
          "id": "zona-1",
          "name": "La fuente perdida",
          "hint": "Evita los peligros anunciados y explora los caminos laterales.",
          "checkpoint": {
            "x": 810.0,
            "y": 1170.0
          },
          "required": [
            "zona-1-patrulla-1",
            "zona-1-patrulla-2",
            "zona-1-patrulla-3"
          ],
          "xp": 1150,
          "life": 5.75,
          "damage": 0.755
        },
        {
          "id": "zona-2",
          "name": "Sendero de los espejismos",
          "hint": "Prioriza los sanadores y los tiradores.",
          "checkpoint": {
            "x": 1890.0,
            "y": 2430.0
          },
          "required": [
            "zona-2-patrulla-1",
            "zona-2-patrulla-2",
            "zona-2-patrulla-3"
          ],
          "xp": 1350,
          "life": 6.0,
          "damage": 0.79
        },
        {
          "id": "zona-3",
          "name": "El jardín sepultado",
          "hint": "Derrota las patrullas para desbloquear la última amenaza.",
          "checkpoint": {
            "x": 2970.0,
            "y": 4410.0
          },
          "required": [
            "zona-3-patrulla-1",
            "zona-3-patrulla-2",
            "zona-3-patrulla-3"
          ],
          "xp": 1550,
          "life": 6.25,
          "damage": 0.825
        }
      ],
      "encounters": [
        {
          "id": "zona-1-patrulla-1",
          "zone": "zona-1",
          "position": {
            "x": 990.0,
            "y": 630.0
          },
          "enemies": [
            "shooter",
            "shooter",
            "tank"
          ]
        },
        {
          "id": "zona-1-patrulla-2",
          "zone": "zona-1",
          "position": {
            "x": 1530.0,
            "y": 1350.0
          },
          "enemies": [
            "healer",
            "healer",
            "basic"
          ]
        },
        {
          "id": "zona-1-patrulla-3",
          "zone": "zona-1",
          "position": {
            "x": 990.0,
            "y": 1710.0
          },
          "enemies": [
            "tank",
            "tank",
            "shooter"
          ]
        },
        {
          "id": "zona-2-patrulla-1",
          "zone": "zona-2",
          "position": {
            "x": 1710.0,
            "y": 2970.0
          },
          "enemies": [
            "healer",
            "healer",
            "tank"
          ]
        },
        {
          "id": "zona-2-patrulla-2",
          "zone": "zona-2",
          "position": {
            "x": 2790.0,
            "y": 3330.0
          },
          "enemies": [
            "tank",
            "tank",
            "basic"
          ]
        },
        {
          "id": "zona-2-patrulla-3",
          "zone": "zona-2",
          "position": {
            "x": 3330.0,
            "y": 2610.0
          },
          "enemies": [
            "basic",
            "basic",
            "shooter"
          ]
        },
        {
          "id": "zona-3-patrulla-1",
          "zone": "zona-3",
          "position": {
            "x": 3870.0,
            "y": 4950.0
          },
          "enemies": [
            "tank",
            "tank",
            "tank"
          ]
        },
        {
          "id": "zona-3-patrulla-2",
          "zone": "zona-3",
          "position": {
            "x": 3690.0,
            "y": 5490.0
          },
          "enemies": [
            "basic",
            "basic",
            "basic"
          ]
        },
        {
          "id": "zona-3-patrulla-3",
          "zone": "zona-3",
          "position": {
            "x": 3150.0,
            "y": 4950.0
          },
          "enemies": [
            "shooter",
            "shooter",
            "shooter"
          ]
        }
      ],
      "chests": [
        {
          "id": "cofre-1",
          "zone": "zona-1",
          "position": {
            "x": 630.0,
            "y": 450.0
          },
          "name": "Cofre de las dunas",
          "xp": 220
        },
        {
          "id": "cofre-3",
          "zone": "zona-3",
          "position": {
            "x": 2790.0,
            "y": 4950.0
          },
          "name": "Reliquia de la dinastía",
          "xp": 220
        }
      ],
      "victoryXp": 1300
    },
    {
      "id": "desierto-fase-3",
      "bestiary": "desert",
      "name": "La necrópolis de los escarabajos",
      "geometry": {
        "columns": 36,
        "rows": 21,
        "tileSize": 180,
        "walkable": [
          [
            1,
            1,
            10,
            13
          ],
          [
            12,
            7,
            10,
            13
          ],
          [
            23,
            3,
            12,
            15
          ],
          [
            11,
            9,
            1,
            3
          ],
          [
            22,
            10,
            1,
            3
          ]
        ],
        "obstacles": [
          [
            8,
            11,
            1,
            1
          ],
          [
            3,
            11,
            1,
            1
          ],
          [
            14,
            17,
            1,
            1
          ],
          [
            25,
            5,
            1,
            1
          ],
          [
            32,
            15,
            1,
            1
          ]
        ],
        "gates": [
          {
            "after": "zona-1",
            "tiles": [
              11,
              9,
              1,
              3
            ]
          },
          {
            "after": "zona-2",
            "tiles": [
              22,
              10,
              1,
              3
            ]
          }
        ]
      },
      "regions": [
        {
          "bounds": [
            0,
            0,
            36,
            21
          ],
          "motif": "necropolis",
          "palette": {
            "ground": "#906a41",
            "path": "#b8915d",
            "shade": "#514035",
            "moss": "#6a8350",
            "light": "#d3ac72",
            "accent": "#52c7cf"
          }
        }
      ],
      "paths": [
        [
          {
            "x": 630.0,
            "y": 1350.0
          },
          {
            "x": 2070.0,
            "y": 1890.0
          },
          {
            "x": 2430.0,
            "y": 1890.0
          }
        ],
        [
          {
            "x": 2430.0,
            "y": 1890.0
          },
          {
            "x": 4050.0,
            "y": 2070.0
          },
          {
            "x": 4410.0,
            "y": 2070.0
          }
        ]
      ],
      "landmarks": [
        {
          "position": {
            "x": 630.0,
            "y": 1530.0
          },
          "kind": "runes",
          "color": 16238182
        },
        {
          "position": {
            "x": 2970.0,
            "y": 2430.0
          },
          "kind": "runes",
          "color": 16238182
        },
        {
          "position": {
            "x": 6030.0,
            "y": 2790.0
          },
          "kind": "runes",
          "color": 16238182
        }
      ],
      "zones": [
        {
          "id": "zona-1",
          "name": "La avenida funeraria",
          "hint": "Evita los peligros anunciados y explora los caminos laterales.",
          "checkpoint": {
            "x": 630.0,
            "y": 1350.0
          },
          "required": [
            "zona-1-patrulla-1",
            "zona-1-patrulla-2",
            "zona-1-patrulla-3"
          ],
          "xp": 1350,
          "life": 6.3,
          "damage": 0.83
        },
        {
          "id": "zona-2",
          "name": "Galería de los sarcófagos",
          "hint": "Prioriza los sanadores y los tiradores.",
          "checkpoint": {
            "x": 2430.0,
            "y": 1890.0
          },
          "required": [
            "zona-2-patrulla-1",
            "zona-2-patrulla-2",
            "zona-2-patrulla-3"
          ],
          "xp": 1550,
          "life": 6.55,
          "damage": 0.865
        },
        {
          "id": "zona-3",
          "name": "Patio del Guardián",
          "hint": "Derrota las patrullas para desbloquear la última amenaza.",
          "checkpoint": {
            "x": 4410.0,
            "y": 2070.0
          },
          "required": [
            "zona-3-patrulla-1",
            "zona-3-patrulla-2",
            "zona-3-patrulla-3"
          ],
          "xp": 1800,
          "life": 6.8,
          "damage": 0.9
        }
      ],
      "encounters": [
        {
          "id": "zona-1-patrulla-1",
          "zone": "zona-1",
          "position": {
            "x": 1710.0,
            "y": 1350.0
          },
          "enemies": [
            "healer",
            "shooter",
            "basic"
          ]
        },
        {
          "id": "zona-1-patrulla-2",
          "zone": "zona-1",
          "position": {
            "x": 810.0,
            "y": 450.0
          },
          "enemies": [
            "tank",
            "healer",
            "shooter"
          ]
        },
        {
          "id": "zona-1-patrulla-3",
          "zone": "zona-1",
          "position": {
            "x": 1170.0,
            "y": 1170.0
          },
          "enemies": [
            "basic",
            "tank",
            "healer"
          ]
        },
        {
          "id": "zona-2-patrulla-1",
          "zone": "zona-2",
          "position": {
            "x": 2970.0,
            "y": 2610.0
          },
          "enemies": [
            "tank",
            "healer",
            "basic"
          ]
        },
        {
          "id": "zona-2-patrulla-2",
          "zone": "zona-2",
          "position": {
            "x": 3330.0,
            "y": 3330.0
          },
          "enemies": [
            "basic",
            "tank",
            "shooter"
          ]
        },
        {
          "id": "zona-2-patrulla-3",
          "zone": "zona-2",
          "position": {
            "x": 3510.0,
            "y": 2790.0
          },
          "enemies": [
            "shooter",
            "basic",
            "healer"
          ]
        },
        {
          "id": "zona-3-patrulla-1",
          "zone": "zona-3",
          "position": {
            "x": 5670.0,
            "y": 1170.0
          },
          "enemies": [
            "basic",
            "tank",
            "basic"
          ]
        },
        {
          "id": "zona-3-patrulla-2",
          "zone": "zona-3",
          "position": {
            "x": 5850.0,
            "y": 1710.0
          },
          "enemies": [
            "shooter",
            "basic",
            "shooter"
          ]
        },
        {
          "id": "zona-3-patrulla-3",
          "zone": "zona-3",
          "position": {
            "x": 4950.0,
            "y": 2070.0
          },
          "enemies": [
            "healer"
          ],
          "boss": {
            "name": "Guardián del templo",
            "appearance": "temple-guardian",
            "strategy": "desert-guardian",
            "archetype": "tank",
            "life": 2900,
            "soloRecovery": 1.45
          },
          "requires": [
            "zona-3-patrulla-1",
            "zona-3-patrulla-2"
          ]
        }
      ],
      "chests": [
        {
          "id": "cofre-1",
          "zone": "zona-1",
          "position": {
            "x": 1710.0,
            "y": 450.0
          },
          "name": "Cofre de las dunas",
          "xp": 260
        },
        {
          "id": "cofre-3",
          "zone": "zona-3",
          "position": {
            "x": 5310.0,
            "y": 1530.0
          },
          "name": "Reliquia de la dinastía",
          "xp": 260
        }
      ],
      "victoryXp": 1450
    },
    {
      "id": "desierto-fase-4",
      "bestiary": "desert",
      "name": "El hormiguero de la reina",
      "geometry": {
        "columns": 26,
        "rows": 30,
        "tileSize": 180,
        "walkable": [
          [
            1,
            1,
            11,
            12
          ],
          [
            13,
            1,
            12,
            12
          ],
          [
            13,
            14,
            12,
            15
          ],
          [
            12,
            5,
            1,
            3
          ],
          [
            17,
            13,
            3,
            1
          ]
        ],
        "obstacles": [
          [
            9,
            3,
            1,
            1
          ],
          [
            3,
            10,
            1,
            1
          ],
          [
            22,
            10,
            1,
            1
          ],
          [
            22,
            3,
            1,
            1
          ],
          [
            22,
            16,
            1,
            1
          ],
          [
            15,
            16,
            1,
            1
          ]
        ],
        "gates": [
          {
            "after": "zona-1",
            "tiles": [
              12,
              5,
              1,
              3
            ]
          },
          {
            "after": "zona-2",
            "tiles": [
              17,
              13,
              3,
              1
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
            30
          ],
          "motif": "hive",
          "palette": {
            "ground": "#88522c",
            "path": "#ad7445",
            "shade": "#4b2e26",
            "moss": "#81652c",
            "light": "#d29b58",
            "accent": "#b16cf2"
          }
        }
      ],
      "paths": [
        [
          {
            "x": 630.0,
            "y": 1350.0
          },
          {
            "x": 2250.0,
            "y": 1170.0
          },
          {
            "x": 2610.0,
            "y": 1170.0
          }
        ],
        [
          {
            "x": 2610.0,
            "y": 1170.0
          },
          {
            "x": 3330.0,
            "y": 2430.0
          },
          {
            "x": 3330.0,
            "y": 2790.0
          }
        ]
      ],
      "landmarks": [
        {
          "position": {
            "x": 1530.0,
            "y": 630.0
          },
          "kind": "crystals",
          "color": 16238182
        },
        {
          "position": {
            "x": 4230.0,
            "y": 2070.0
          },
          "kind": "crystals",
          "color": 16238182
        },
        {
          "position": {
            "x": 4230.0,
            "y": 3870.0
          },
          "kind": "crystals",
          "color": 16238182
        }
      ],
      "zones": [
        {
          "id": "zona-1",
          "name": "Las cámaras de las obreras",
          "hint": "Evita los peligros anunciados y explora los caminos laterales.",
          "checkpoint": {
            "x": 630.0,
            "y": 1350.0
          },
          "required": [
            "zona-1-patrulla-1",
            "zona-1-patrulla-2",
            "zona-1-patrulla-3"
          ],
          "xp": 1550,
          "life": 6.85,
          "damage": 0.905
        },
        {
          "id": "zona-2",
          "name": "Sala de incubación",
          "hint": "Prioriza los sanadores y los tiradores.",
          "checkpoint": {
            "x": 2610.0,
            "y": 1170.0
          },
          "required": [
            "zona-2-patrulla-1",
            "zona-2-patrulla-2",
            "zona-2-patrulla-3"
          ],
          "xp": 1800,
          "life": 7.1,
          "damage": 0.94
        },
        {
          "id": "zona-3",
          "name": "Cámara de la reina",
          "hint": "Derrota las patrullas para desbloquear la última amenaza.",
          "checkpoint": {
            "x": 3330.0,
            "y": 2790.0
          },
          "required": [
            "zona-3-patrulla-1",
            "zona-3-patrulla-2",
            "zona-3-patrulla-3"
          ],
          "xp": 2100,
          "life": 7.35,
          "damage": 0.975
        }
      ],
      "encounters": [
        {
          "id": "zona-1-patrulla-1",
          "zone": "zona-1",
          "position": {
            "x": 990.0,
            "y": 810.0
          },
          "enemies": [
            "tank",
            "shooter",
            "shooter"
          ]
        },
        {
          "id": "zona-1-patrulla-2",
          "zone": "zona-1",
          "position": {
            "x": 1350.0,
            "y": 1890.0
          },
          "enemies": [
            "basic",
            "healer",
            "healer"
          ]
        },
        {
          "id": "zona-1-patrulla-3",
          "zone": "zona-1",
          "position": {
            "x": 450.0,
            "y": 810.0
          },
          "enemies": [
            "shooter",
            "tank",
            "tank"
          ]
        },
        {
          "id": "zona-2-patrulla-1",
          "zone": "zona-2",
          "position": {
            "x": 2610.0,
            "y": 1890.0
          },
          "enemies": [
            "basic",
            "healer",
            "shooter"
          ]
        },
        {
          "id": "zona-2-patrulla-2",
          "zone": "zona-2",
          "position": {
            "x": 3330.0,
            "y": 450.0
          },
          "enemies": [
            "shooter",
            "tank",
            "healer"
          ]
        },
        {
          "id": "zona-2-patrulla-3",
          "zone": "zona-2",
          "position": {
            "x": 3510.0,
            "y": 1710.0
          },
          "enemies": [
            "healer",
            "basic",
            "tank"
          ]
        },
        {
          "id": "zona-3-patrulla-1",
          "zone": "zona-3",
          "position": {
            "x": 3870.0,
            "y": 4950.0
          },
          "enemies": [
            "shooter",
            "tank",
            "shooter"
          ]
        },
        {
          "id": "zona-3-patrulla-2",
          "zone": "zona-3",
          "position": {
            "x": 2610.0,
            "y": 4770.0
          },
          "enemies": [
            "healer",
            "basic",
            "healer"
          ]
        },
        {
          "id": "zona-3-patrulla-3",
          "zone": "zona-3",
          "position": {
            "x": 3330.0,
            "y": 3690.0
          },
          "enemies": [
            "tank"
          ],
          "boss": {
            "name": "Reina gigante de las hormigas",
            "appearance": "ant-queen",
            "strategy": "desert-queen",
            "archetype": "healer",
            "life": 4100,
            "soloRecovery": 1.45
          },
          "requires": [
            "zona-3-patrulla-1",
            "zona-3-patrulla-2"
          ]
        }
      ],
      "chests": [
        {
          "id": "cofre-1",
          "zone": "zona-1",
          "position": {
            "x": 1170.0,
            "y": 1170.0
          },
          "name": "Cofre de las dunas",
          "xp": 300
        },
        {
          "id": "cofre-3",
          "zone": "zona-3",
          "position": {
            "x": 2970.0,
            "y": 4050.0
          },
          "name": "Reliquia de la dinastía",
          "xp": 300
        }
      ],
      "victoryXp": 1600
    },
    {
      "id": "desierto-fase-5",
      "bestiary": "desert",
      "name": "El templo del Faraón eterno",
      "geometry": {
        "columns": 26,
        "rows": 35,
        "tileSize": 180,
        "walkable": [
          [
            2,
            24,
            14,
            10
          ],
          [
            7,
            12,
            17,
            11
          ],
          [
            2,
            1,
            20,
            10
          ],
          [
            11,
            23,
            3,
            1
          ],
          [
            12,
            11,
            3,
            1
          ]
        ],
        "obstacles": [
          [
            13,
            31,
            1,
            1
          ],
          [
            4,
            31,
            1,
            1
          ],
          [
            21,
            14,
            1,
            1
          ],
          [
            21,
            20,
            1,
            1
          ],
          [
            19,
            3,
            1,
            1
          ],
          [
            4,
            3,
            1,
            1
          ]
        ],
        "gates": [
          {
            "after": "zona-1",
            "tiles": [
              11,
              23,
              3,
              1
            ]
          },
          {
            "after": "zona-2",
            "tiles": [
              12,
              11,
              3,
              1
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
            35
          ],
          "motif": "temple",
          "palette": {
            "ground": "#8d6b4a",
            "path": "#b49a67",
            "shade": "#584039",
            "moss": "#867441",
            "light": "#ecd297",
            "accent": "#63d6e5"
          }
        }
      ],
      "paths": [
        [
          {
            "x": 1710.0,
            "y": 5670.0
          },
          {
            "x": 2250.0,
            "y": 4230.0
          },
          {
            "x": 2250.0,
            "y": 3870.0
          }
        ],
        [
          {
            "x": 2250.0,
            "y": 3870.0
          },
          {
            "x": 2430.0,
            "y": 2070.0
          },
          {
            "x": 2430.0,
            "y": 1710.0
          }
        ]
      ],
      "landmarks": [
        {
          "position": {
            "x": 2250.0,
            "y": 4950.0
          },
          "kind": "runes",
          "color": 16238182
        },
        {
          "position": {
            "x": 2070.0,
            "y": 2610.0
          },
          "kind": "runes",
          "color": 16238182
        },
        {
          "position": {
            "x": 1350.0,
            "y": 990.0
          },
          "kind": "runes",
          "color": 16238182
        }
      ],
      "zones": [
        {
          "id": "zona-1",
          "name": "El pórtico solar",
          "hint": "Evita los peligros anunciados y explora los caminos laterales.",
          "checkpoint": {
            "x": 1710.0,
            "y": 5670.0
          },
          "required": [
            "zona-1-patrulla-1",
            "zona-1-patrulla-2",
            "zona-1-patrulla-3"
          ],
          "xp": 1750,
          "life": 7.4,
          "damage": 0.98
        },
        {
          "id": "zona-2",
          "name": "Salón de los jeroglíficos",
          "hint": "Prioriza los sanadores y los tiradores.",
          "checkpoint": {
            "x": 2250.0,
            "y": 3870.0
          },
          "required": [
            "zona-2-patrulla-1",
            "zona-2-patrulla-2",
            "zona-2-patrulla-3"
          ],
          "xp": 2050,
          "life": 7.65,
          "damage": 1.015
        },
        {
          "id": "zona-3",
          "name": "Trono del Sol Eterno",
          "hint": "Derrota las patrullas para desbloquear la última amenaza.",
          "checkpoint": {
            "x": 2430.0,
            "y": 1710.0
          },
          "required": [
            "zona-3-patrulla-1",
            "zona-3-patrulla-2",
            "zona-3-patrulla-3"
          ],
          "xp": 2450,
          "life": 7.9,
          "damage": 1.05
        }
      ],
      "encounters": [
        {
          "id": "zona-1-patrulla-1",
          "zone": "zona-1",
          "position": {
            "x": 2250.0,
            "y": 5130.0
          },
          "enemies": [
            "basic",
            "shooter",
            "healer"
          ]
        },
        {
          "id": "zona-1-patrulla-2",
          "zone": "zona-1",
          "position": {
            "x": 1170.0,
            "y": 4590.0
          },
          "enemies": [
            "shooter",
            "healer",
            "tank"
          ]
        },
        {
          "id": "zona-1-patrulla-3",
          "zone": "zona-1",
          "position": {
            "x": 1890.0,
            "y": 4590.0
          },
          "enemies": [
            "healer",
            "tank",
            "basic"
          ]
        },
        {
          "id": "zona-2-patrulla-1",
          "zone": "zona-2",
          "position": {
            "x": 2970.0,
            "y": 2970.0
          },
          "enemies": [
            "shooter",
            "healer",
            "healer"
          ]
        },
        {
          "id": "zona-2-patrulla-2",
          "zone": "zona-2",
          "position": {
            "x": 1890.0,
            "y": 2610.0
          },
          "enemies": [
            "healer",
            "tank",
            "tank"
          ]
        },
        {
          "id": "zona-2-patrulla-3",
          "zone": "zona-2",
          "position": {
            "x": 2970.0,
            "y": 3870.0
          },
          "enemies": [
            "tank",
            "basic",
            "basic"
          ]
        },
        {
          "id": "zona-3-patrulla-1",
          "zone": "zona-3",
          "position": {
            "x": 1350.0,
            "y": 450.0
          },
          "enemies": [
            "healer",
            "tank",
            "healer"
          ]
        },
        {
          "id": "zona-3-patrulla-2",
          "zone": "zona-3",
          "position": {
            "x": 2790.0,
            "y": 630.0
          },
          "enemies": [
            "tank",
            "basic",
            "tank"
          ]
        },
        {
          "id": "zona-3-patrulla-3",
          "zone": "zona-3",
          "position": {
            "x": 810.0,
            "y": 1530.0
          },
          "enemies": [
            "basic"
          ],
          "boss": {
            "name": "Faraón eterno",
            "appearance": "eternal-pharaoh",
            "strategy": "desert-pharaoh",
            "archetype": "caller",
            "life": 8100,
            "soloRecovery": 1.45
          },
          "requires": [
            "zona-3-patrulla-1",
            "zona-3-patrulla-2"
          ]
        }
      ],
      "chests": [
        {
          "id": "cofre-1",
          "zone": "zona-1",
          "position": {
            "x": 810.0,
            "y": 4950.0
          },
          "name": "Cofre de las dunas",
          "xp": 340
        },
        {
          "id": "cofre-3",
          "zone": "zona-3",
          "position": {
            "x": 1530.0,
            "y": 1350.0
          },
          "name": "Reliquia de la dinastía",
          "xp": 340
        }
      ],
      "victoryXp": 2000
    }
  ],
  "hazards": {
    "desierto-fase-1": [
      {
        "id": "desierto-fase-1-hazard-1",
        "kind": "sandstorm",
        "bounds": {
          "x": 810.0,
          "y": 2070.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 6600,
        "warningMs": 1400,
        "activeMs": 1400,
        "damage": 16,
        "damageCooldownMs": 1000,
        "strength": 60,
        "offsetMs": 0,
        "safeRouteRequired": true
      },
      {
        "id": "desierto-fase-1-hazard-2",
        "kind": "quicksand",
        "bounds": {
          "x": 2070.0,
          "y": 1170.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 0,
        "warningMs": 0,
        "activeMs": 0,
        "damage": 0,
        "damageCooldownMs": 1000,
        "strength": 0.55,
        "offsetMs": 1200,
        "safeRouteRequired": true
      },
      {
        "id": "desierto-fase-1-hazard-3",
        "kind": "sandstorm",
        "bounds": {
          "x": 4050.0,
          "y": 2610.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 6600,
        "warningMs": 1400,
        "activeMs": 1400,
        "damage": 16,
        "damageCooldownMs": 1000,
        "strength": 60,
        "offsetMs": 2400,
        "safeRouteRequired": true
      }
    ],
    "desierto-fase-2": [
      {
        "id": "desierto-fase-2-hazard-1",
        "kind": "quicksand",
        "bounds": {
          "x": 990.0,
          "y": 990.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 0,
        "warningMs": 0,
        "activeMs": 0,
        "damage": 0,
        "damageCooldownMs": 1000,
        "strength": 0.55,
        "offsetMs": 0,
        "safeRouteRequired": true
      },
      {
        "id": "desierto-fase-2-hazard-2",
        "kind": "mirage",
        "bounds": {
          "x": 2970.0,
          "y": 3510.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 6420,
        "warningMs": 1400,
        "activeMs": 1400,
        "damage": 0,
        "damageCooldownMs": 1000,
        "strength": 0,
        "offsetMs": 1200,
        "safeRouteRequired": true
      },
      {
        "id": "desierto-fase-2-hazard-3",
        "kind": "sandstorm",
        "bounds": {
          "x": 3510.0,
          "y": 4410.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 6420,
        "warningMs": 1400,
        "activeMs": 1400,
        "damage": 18,
        "damageCooldownMs": 1000,
        "strength": 60,
        "offsetMs": 2400,
        "safeRouteRequired": true
      }
    ],
    "desierto-fase-3": [
      {
        "id": "desierto-fase-3-hazard-1",
        "kind": "dart",
        "bounds": {
          "x": 810.0,
          "y": 2070.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 6240,
        "warningMs": 1400,
        "activeMs": 1400,
        "damage": 20,
        "damageCooldownMs": 1000,
        "strength": 0,
        "offsetMs": 0,
        "safeRouteRequired": true
      },
      {
        "id": "desierto-fase-3-hazard-2",
        "kind": "spikes",
        "bounds": {
          "x": 3510.0,
          "y": 1350.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 6240,
        "warningMs": 1400,
        "activeMs": 1400,
        "damage": 20,
        "damageCooldownMs": 1000,
        "strength": 0,
        "offsetMs": 1200,
        "safeRouteRequired": true
      },
      {
        "id": "desierto-fase-3-hazard-3",
        "kind": "dart",
        "bounds": {
          "x": 5310.0,
          "y": 2430.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 6240,
        "warningMs": 1400,
        "activeMs": 1400,
        "damage": 20,
        "damageCooldownMs": 1000,
        "strength": 0,
        "offsetMs": 2400,
        "safeRouteRequired": true
      }
    ],
    "desierto-fase-4": [
      {
        "id": "desierto-fase-4-hazard-1",
        "kind": "swarm",
        "bounds": {
          "x": 1350.0,
          "y": 990.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 6060,
        "warningMs": 1400,
        "activeMs": 1400,
        "damage": 22,
        "damageCooldownMs": 1000,
        "strength": 0,
        "offsetMs": 0,
        "safeRouteRequired": true
      },
      {
        "id": "desierto-fase-4-hazard-2",
        "kind": "quicksand",
        "bounds": {
          "x": 2610.0,
          "y": 270.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 0,
        "warningMs": 0,
        "activeMs": 0,
        "damage": 0,
        "damageCooldownMs": 1000,
        "strength": 0.55,
        "offsetMs": 1200,
        "safeRouteRequired": true
      },
      {
        "id": "desierto-fase-4-hazard-3",
        "kind": "swarm",
        "bounds": {
          "x": 2790.0,
          "y": 4590.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 6060,
        "warningMs": 1400,
        "activeMs": 1400,
        "damage": 22,
        "damageCooldownMs": 1000,
        "strength": 0,
        "offsetMs": 2400,
        "safeRouteRequired": true
      }
    ],
    "desierto-fase-5": [
      {
        "id": "desierto-fase-5-hazard-1",
        "kind": "spikes",
        "bounds": {
          "x": 2250.0,
          "y": 4590.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 5880,
        "warningMs": 1400,
        "activeMs": 1400,
        "damage": 24,
        "damageCooldownMs": 1000,
        "strength": 0,
        "offsetMs": 0,
        "safeRouteRequired": true
      },
      {
        "id": "desierto-fase-5-hazard-2",
        "kind": "sun-strike",
        "bounds": {
          "x": 2970.0,
          "y": 3150.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 5880,
        "warningMs": 1400,
        "activeMs": 1400,
        "damage": 24,
        "damageCooldownMs": 1000,
        "strength": 0,
        "offsetMs": 1200,
        "safeRouteRequired": true
      },
      {
        "id": "desierto-fase-5-hazard-3",
        "kind": "sandstorm",
        "bounds": {
          "x": 2790.0,
          "y": 990.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 5880,
        "warningMs": 1400,
        "activeMs": 1400,
        "damage": 24,
        "damageCooldownMs": 1000,
        "strength": 60,
        "offsetMs": 2400,
        "safeRouteRequired": true
      },
      {
        "id": "desierto-fase-5-hazard-4",
        "kind": "sun-strike",
        "bounds": {
          "x": 1710.0,
          "y": 630.0,
          "width": 360,
          "height": 360
        },
        "periodMs": 7400,
        "warningMs": 1500,
        "activeMs": 950,
        "damage": 25,
        "damageCooldownMs": 1000,
        "offsetMs": 2400,
        "safeRouteRequired": true
      }
    ]
  },
  "ambientCandidates": {
    "desierto-fase-1": [
      {
        "id": "desierto-fase-1-ambient-1-1",
        "zone": "zona-1",
        "position": {
          "x": 1530.0,
          "y": 1890.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-1-ambient-1-2",
        "zone": "zona-1",
        "position": {
          "x": 630.0,
          "y": 2070.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-1-ambient-1-3",
        "zone": "zona-1",
        "position": {
          "x": 1530.0,
          "y": 990.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-1-ambient-1-4",
        "zone": "zona-1",
        "position": {
          "x": 810.0,
          "y": 1170.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-1-ambient-2-1",
        "zone": "zona-2",
        "position": {
          "x": 2970.0,
          "y": 2250.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-1-ambient-2-2",
        "zone": "zona-2",
        "position": {
          "x": 2970.0,
          "y": 1530.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-1-ambient-2-3",
        "zone": "zona-2",
        "position": {
          "x": 3330.0,
          "y": 2430.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-1-ambient-2-4",
        "zone": "zona-2",
        "position": {
          "x": 3510.0,
          "y": 1710.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-1-ambient-3-1",
        "zone": "zona-3",
        "position": {
          "x": 4230.0,
          "y": 2250.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-1-ambient-3-2",
        "zone": "zona-3",
        "position": {
          "x": 5130.0,
          "y": 1710.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-1-ambient-3-3",
        "zone": "zona-3",
        "position": {
          "x": 4950.0,
          "y": 1170.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-1-ambient-3-4",
        "zone": "zona-3",
        "position": {
          "x": 5310.0,
          "y": 2250.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      }
    ],
    "desierto-fase-2": [
      {
        "id": "desierto-fase-2-ambient-1-1",
        "zone": "zona-1",
        "position": {
          "x": 1350.0,
          "y": 1710.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-2-ambient-1-2",
        "zone": "zona-1",
        "position": {
          "x": 2070.0,
          "y": 1170.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-2-ambient-1-3",
        "zone": "zona-1",
        "position": {
          "x": 630.0,
          "y": 810.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-2-ambient-1-4",
        "zone": "zona-1",
        "position": {
          "x": 1530.0,
          "y": 810.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-2-ambient-2-1",
        "zone": "zona-2",
        "position": {
          "x": 2430.0,
          "y": 3690.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-2-ambient-2-2",
        "zone": "zona-2",
        "position": {
          "x": 2610.0,
          "y": 2790.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-2-ambient-2-3",
        "zone": "zona-2",
        "position": {
          "x": 2970.0,
          "y": 2970.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-2-ambient-2-4",
        "zone": "zona-2",
        "position": {
          "x": 1530.0,
          "y": 2430.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-2-ambient-3-1",
        "zone": "zona-3",
        "position": {
          "x": 4410.0,
          "y": 4950.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-2-ambient-3-2",
        "zone": "zona-3",
        "position": {
          "x": 4410.0,
          "y": 5670.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-2-ambient-3-3",
        "zone": "zona-3",
        "position": {
          "x": 4050.0,
          "y": 5310.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-2-ambient-3-4",
        "zone": "zona-3",
        "position": {
          "x": 3150.0,
          "y": 5310.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      }
    ],
    "desierto-fase-3": [
      {
        "id": "desierto-fase-3-ambient-1-1",
        "zone": "zona-1",
        "position": {
          "x": 630.0,
          "y": 990.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-3-ambient-1-2",
        "zone": "zona-1",
        "position": {
          "x": 990.0,
          "y": 1530.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-3-ambient-1-3",
        "zone": "zona-1",
        "position": {
          "x": 450.0,
          "y": 1710.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-3-ambient-1-4",
        "zone": "zona-1",
        "position": {
          "x": 1170.0,
          "y": 810.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-3-ambient-2-1",
        "zone": "zona-2",
        "position": {
          "x": 2790.0,
          "y": 1530.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-3-ambient-2-2",
        "zone": "zona-2",
        "position": {
          "x": 2610.0,
          "y": 2430.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-3-ambient-2-3",
        "zone": "zona-2",
        "position": {
          "x": 2970.0,
          "y": 2070.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-3-ambient-2-4",
        "zone": "zona-2",
        "position": {
          "x": 2430.0,
          "y": 2790.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-3-ambient-3-1",
        "zone": "zona-3",
        "position": {
          "x": 6030.0,
          "y": 990.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-3-ambient-3-2",
        "zone": "zona-3",
        "position": {
          "x": 5130.0,
          "y": 2970.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-3-ambient-3-3",
        "zone": "zona-3",
        "position": {
          "x": 4950.0,
          "y": 1530.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-3-ambient-3-4",
        "zone": "zona-3",
        "position": {
          "x": 5490.0,
          "y": 810.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      }
    ],
    "desierto-fase-4": [
      {
        "id": "desierto-fase-4-ambient-1-1",
        "zone": "zona-1",
        "position": {
          "x": 990.0,
          "y": 450.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-4-ambient-1-2",
        "zone": "zona-1",
        "position": {
          "x": 1350.0,
          "y": 810.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-4-ambient-1-3",
        "zone": "zona-1",
        "position": {
          "x": 1890.0,
          "y": 990.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-4-ambient-1-4",
        "zone": "zona-1",
        "position": {
          "x": 1350.0,
          "y": 450.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-4-ambient-2-1",
        "zone": "zona-2",
        "position": {
          "x": 2790.0,
          "y": 1530.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-4-ambient-2-2",
        "zone": "zona-2",
        "position": {
          "x": 4050.0,
          "y": 1530.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-4-ambient-2-3",
        "zone": "zona-2",
        "position": {
          "x": 2970.0,
          "y": 2070.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-4-ambient-2-4",
        "zone": "zona-2",
        "position": {
          "x": 3690.0,
          "y": 990.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-4-ambient-3-1",
        "zone": "zona-3",
        "position": {
          "x": 3690.0,
          "y": 3510.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-4-ambient-3-2",
        "zone": "zona-3",
        "position": {
          "x": 3870.0,
          "y": 4590.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-4-ambient-3-3",
        "zone": "zona-3",
        "position": {
          "x": 2610.0,
          "y": 3330.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-4-ambient-3-4",
        "zone": "zona-3",
        "position": {
          "x": 3510.0,
          "y": 4230.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      }
    ],
    "desierto-fase-5": [
      {
        "id": "desierto-fase-5-ambient-1-1",
        "zone": "zona-1",
        "position": {
          "x": 1530.0,
          "y": 4950.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-5-ambient-1-2",
        "zone": "zona-1",
        "position": {
          "x": 2610.0,
          "y": 5130.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-5-ambient-1-3",
        "zone": "zona-1",
        "position": {
          "x": 1170.0,
          "y": 5850.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-5-ambient-1-4",
        "zone": "zona-1",
        "position": {
          "x": 630.0,
          "y": 4590.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-5-ambient-2-1",
        "zone": "zona-2",
        "position": {
          "x": 3870.0,
          "y": 3150.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-5-ambient-2-2",
        "zone": "zona-2",
        "position": {
          "x": 2070.0,
          "y": 3330.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-5-ambient-2-3",
        "zone": "zona-2",
        "position": {
          "x": 2970.0,
          "y": 2610.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-5-ambient-2-4",
        "zone": "zona-2",
        "position": {
          "x": 2070.0,
          "y": 2970.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-5-ambient-3-1",
        "zone": "zona-3",
        "position": {
          "x": 2070.0,
          "y": 1710.0
        },
        "speciesPool": [
          "mummy-priest",
          "armored-scarab"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-5-ambient-3-2",
        "zone": "zona-3",
        "position": {
          "x": 3510.0,
          "y": 990.0
        },
        "speciesPool": [
          "armored-scarab",
          "ant-soldier"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-5-ambient-3-3",
        "zone": "zona-3",
        "position": {
          "x": 2250.0,
          "y": 1350.0
        },
        "speciesPool": [
          "ant-soldier",
          "scorpion"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      },
      {
        "id": "desierto-fase-5-ambient-3-4",
        "zone": "zona-3",
        "position": {
          "x": 2430.0,
          "y": 450.0
        },
        "speciesPool": [
          "scorpion",
          "mummy-priest"
        ],
        "solo": true,
        "required": false,
        "wanderRadius": 150,
        "minPlayerSpawnDistance": 330,
        "xpFactor": 0.55,
        "respawn": false
      }
    ]
  },
  "terrain": {
    "dunes": {
      "floor": "floor-dunes",
      "edge": [
        "sand-edge",
        "sand-edge-right",
        "edge-corner"
      ],
      "obstacles": [
        "rock-spire",
        "boulder-group",
        "stone-arch",
        "sandstone-wall"
      ],
      "margin": [
        "palm-dry",
        "dead-tree",
        "cactus-group",
        "rock-large",
        "dune",
        "dune-wind"
      ],
      "scatter": [
        "sand-pebbles",
        "scattered-stones",
        "low-bush",
        "sand-ripple"
      ]
    },
    "oasis": {
      "floor": "floor-oasis",
      "edge": [
        "sand-edge",
        "edge-corner"
      ],
      "obstacles": [
        "oasis-grand",
        "oasis-falls",
        "oasis-pool",
        "boulder-group"
      ],
      "margin": [
        "palm-cluster",
        "palm-single",
        "oasis-reeds",
        "cactus-tall",
        "oasis-lilies"
      ],
      "scatter": [
        "rock-small",
        "low-bush",
        "scattered-stones"
      ]
    },
    "necropolis": {
      "floor": "floor-necropolis",
      "edge": [
        "sandstone-wall",
        "hieroglyph-wall"
      ],
      "obstacles": [
        "anubis-statue",
        "ruin-pillar",
        "ruin-arch-broken",
        "obelisk-blue"
      ],
      "margin": [
        "ruin-pillar-broken",
        "obelisk",
        "brazier",
        "skeleton-ribs",
        "ruin-arch"
      ],
      "scatter": [
        "scattered-stones",
        "scarab-relief",
        "skull-horns",
        "rock-small"
      ]
    },
    "hive": {
      "floor": "floor-hive",
      "edge": [
        "sand-edge-right",
        "edge-corner"
      ],
      "obstacles": [
        "ant-nest-large",
        "ant-nest-tower",
        "ant-nest-small",
        "rock-sand"
      ],
      "margin": [
        "ant-nest-large",
        "ant-nest-tall",
        "spires",
        "skeleton-ribs",
        "crystal-purple"
      ],
      "scatter": [
        "sand-pebbles",
        "scarab-relief",
        "rock-small"
      ]
    },
    "temple": {
      "floor": "floor-temple",
      "edge": [
        "hieroglyph-wall",
        "sandstone-wall"
      ],
      "obstacles": [
        "anubis-statue",
        "obelisk-blue",
        "ruin-pillar-tall",
        "crystal-tall"
      ],
      "margin": [
        "pharaoh-temple",
        "banner-purple",
        "brazier",
        "lantern-blue",
        "ruin-arch",
        "temple-steps"
      ],
      "scatter": [
        "scarab-relief",
        "scattered-stones",
        "crystal-purple"
      ]
    }
  },
  "bosses": {
    "desierto-fase-3": {
      "encounter": "zona-3-patrulla-3",
      "requires": [
        "zona-3-patrulla-1",
        "zona-3-patrulla-2"
      ],
      "appearance": "temple-guardian",
      "spawn": "on-unlock",
      "bodySolid": true,
      "hp": 2900,
      "pattern": "desert-guardian"
    },
    "desierto-fase-4": {
      "encounter": "zona-3-patrulla-3",
      "requires": [
        "zona-3-patrulla-1",
        "zona-3-patrulla-2"
      ],
      "appearance": "ant-queen",
      "spawn": "on-unlock",
      "bodySolid": true,
      "hp": 4100,
      "pattern": "desert-queen"
    },
    "desierto-fase-5": {
      "encounter": "zona-3-patrulla-3",
      "requires": [
        "zona-3-patrulla-1",
        "zona-3-patrulla-2"
      ],
      "appearance": "eternal-pharaoh",
      "spawn": "on-unlock",
      "bodySolid": true,
      "hp": 8100,
      "pattern": "desert-pharaoh"
    }
  },
  "patterns": {
    "desert-guardian": [
      {
        "id": "stone-spear",
        "warningMs": 1150,
        "activeMs": 650,
        "recoverMs": 1650,
        "shape": "lane",
        "fx": "dart"
      },
      {
        "id": "sand-wall",
        "warningMs": 1450,
        "activeMs": 1100,
        "recoverMs": 1700,
        "shape": "arc",
        "fx": "scarab-impact"
      }
    ],
    "desert-queen": [
      {
        "id": "royal-jaws",
        "warningMs": 1150,
        "activeMs": 650,
        "recoverMs": 1450,
        "shape": "cone",
        "fx": "charge-dust"
      },
      {
        "id": "hatch",
        "warningMs": 1700,
        "activeMs": 1000,
        "recoverMs": 1650,
        "shape": "summon",
        "maxAdds": 3,
        "fx": "ant-swarm"
      }
    ],
    "desert-pharaoh": [
      {
        "id": "sun-rays",
        "warningMs": 1600,
        "activeMs": 900,
        "recoverMs": 1450,
        "shape": "lane",
        "fx": "sun-strike"
      },
      {
        "id": "curse",
        "warningMs": 1350,
        "activeMs": 850,
        "recoverMs": 1500,
        "shape": "circle",
        "fx": "curse-glyph"
      },
      {
        "id": "storm",
        "warningMs": 1900,
        "activeMs": 1600,
        "recoverMs": 1900,
        "shape": "sector",
        "fx": "sandstorm",
        "healthThreshold": 0.45,
        "safeSectorRequired": true
      }
    ]
  },
  "roles": {
    "basic": "ant-soldier",
    "shooter": "scorpion",
    "healer": "mummy-priest",
    "caller": "mummy-priest",
    "tank": "armored-scarab",
    "charger": "armored-scarab",
    "swift": "sand-larva",
    "explosive": "scorpion"
  },
  "items": {
    "set": {
      "id": "eternal-dynasty",
      "name": "Dinastía eterna",
      "pieces": [
        "helmet",
        "armor",
        "gloves",
        "boots",
        "belt"
      ],
      "icons": [
        "dynasty-helmet",
        "dynasty-armor",
        "dynasty-gloves",
        "dynasty-boots",
        "dynasty-belt"
      ],
      "bonuses": {
        "2": {
          "defense": 3
        },
        "3": {
          "manaRegenMultiplier": 1.08
        },
        "5": {
          "specialDamageMultiplier": 1.1
        }
      },
      "notes": "Provisional balancing; existing 2/3/5 thresholds, avoid overcap; implement through actual effect contracts."
    },
    "legendaries": [
      {
        "id": "solar-sword",
        "name": "Espada solar",
        "class": "warrior",
        "kind": "sword",
        "effect": "Basic attack: a short solar arc deals 20% of basic damage to one additional nearby enemy; shared cooldown 2.5s, no recursion."
      },
      {
        "id": "horizon-bow",
        "name": "Arco del horizonte",
        "class": "archer",
        "kind": "bow",
        "effect": "One additional pierced target at 45% of basic damage, no guaranteed hit and no duplicate XP."
      },
      {
        "id": "dune-grimoire",
        "name": "Grimorio de las dunas",
        "class": "mage",
        "kind": "spellbook",
        "effect": "Successful basic hit applies a 15% slow for 1.5s to ordinary enemies, not bosses."
      },
      {
        "id": "ra-scepter",
        "name": "Cetro de Ra",
        "class": "summoner",
        "kind": "scepter",
        "effect": "Summoned allies deal 12% additional damage; preserve summon count and cap."
      }
    ]
  },
  "stars": [
    {
      "id": "desierto-intocable",
      "name": "Arenas sin huella",
      "mapId": "desierto-fase-3-heroic",
      "minPlayers": 1,
      "condition": "complete without trap damage",
      "level": 24
    },
    {
      "id": "desierto-equipo",
      "name": "Custodios de la colonia",
      "mapId": "desierto-fase-4-heroic",
      "minPlayers": 2,
      "condition": "both chests, zero team downs",
      "level": 24
    },
    {
      "id": "desierto-dominio",
      "name": "Dueños del sol",
      "mapId": "desierto-fase-5-heroic",
      "minPlayers": 1,
      "condition": "victory with zero downs and no specials during Pharaoh boss fight",
      "level": 24
    }
  ],
  "mastery": {
    "bonus": "5% mana regeneration",
    "allThree": true
  },
  "difficulties": {
    "adventurer": {
      "life": 1,
      "damage": 1,
      "xp": 1,
      "rareWeight": 1
    },
    "veteran": {
      "life": 1.25,
      "damage": 1.15,
      "xp": 1.25,
      "rareWeight": 1.5
    },
    "heroic": {
      "life": 1.6,
      "damage": 1.35,
      "xp": 1.5,
      "rareWeight": 2.25
    },
    "legendary": {
      "life": 2,
      "damage": 1.6,
      "xp": 2,
      "rareWeight": 3
    }
  }
} as const
export const DESERT_PHASES = DESERT.phases
export const DESERT_MAPS = DESERT.maps
export const DESERT_HAZARDS = DESERT.hazards
export const DESERT_AMBIENT = DESERT.ambientCandidates
export const DESERT_DIFFICULTIES = DESERT.difficulties
