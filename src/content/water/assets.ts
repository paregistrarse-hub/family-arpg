// Runtime event and UI crop tables from the verified water package manifests.
export const audioMapping = {
  "current": "water-current",
  "algae": "water-algae",
  "geyser-warning": "water-geyser-warning",
  "geyser": "water-geyser",
  "whirlpool-warning": "water-whirlpool-warning",
  "whirlpool": "water-whirlpool",
  "jelly-warning": "water-jelly-warning",
  "jelly": "water-jelly-zap",
  "basic": "water-axolotl",
  "shooter": "water-fish-shot",
  "healer": "water-shaman-heal",
  "summon": "water-shaman-summon",
  "tank": "water-crab-charge",
  "crab-captain": "water-captain-warning",
  "shark": "water-shark-charge",
  "kraken-warning": "water-kraken-warning",
  "kraken-impact": "water-kraken-slam",
  "kraken-beam": "water-kraken-beam",
  "chest": "water-chest",
  "checkpoint": "water-checkpoint",
  "portal": "water-portal"
} as const

export const hazardArt = {
  "current": {
    "active": "current-strong"
  },
  "algae": {
    "active": "algae-patch"
  },
  "geyser": {
    "idle": "geyser-idle",
    "warning": "geyser-build",
    "active": "geyser-active"
  },
  "whirlpool": {
    "idle": "whirlpool-idle",
    "warning": "warning-ring",
    "active": "whirlpool-active"
  },
  "jelly": {
    "idle": "jelly-warning",
    "warning": "jelly-warning",
    "active": "jelly-active"
  }
} as const

export const bossEffects = {
  "claw-sweep": "splash-medium",
  "shell-charge": "wave",
  "tidal-charge": "wave",
  "trident-strike": "water-impact",
  "tentacle-slam": "splash-large",
  "abyss-beam": "wave",
  "abyss-whirlpool": "whirlpool-active"
} as const

export const roleArt = {
  "basic": "axolotl",
  "shooter": "archerfish",
  "healer": "jelly-shaman",
  "tank": "crab",
  "summoned": "jellyling"
} as const

export const waterMusicIds = [
  "water-reef",
  "water-kelp",
  "water-ruins",
  "water-abyss",
  "water-temple",
  "water-boss"
] as const

export const waterSoundIds = [
  "water-current",
  "water-algae",
  "water-geyser-warning",
  "water-geyser",
  "water-whirlpool-warning",
  "water-whirlpool",
  "water-jelly-warning",
  "water-jelly-zap",
  "water-axolotl",
  "water-fish-shot",
  "water-shaman-heal",
  "water-shaman-summon",
  "water-crab-charge",
  "water-captain-warning",
  "water-shark-charge",
  "water-kraken-warning",
  "water-kraken-slam",
  "water-kraken-beam",
  "water-chest",
  "water-checkpoint",
  "water-portal"
] as const

export const uiCrops = {
  "phase-card-1": [
    2,
    2,
    256,
    180
  ],
  "phase-card-2": [
    262,
    2,
    256,
    180
  ],
  "phase-card-3": [
    2,
    186,
    256,
    180
  ],
  "phase-card-4": [
    262,
    186,
    256,
    180
  ],
  "phase-card-5": [
    2,
    370,
    256,
    180
  ],
  "world-banner": [
    262,
    370,
    51,
    85
  ],
  "ui-divider": [
    317,
    370,
    260,
    37
  ]
} as const

export const uiSize = [
  768,
  552
] as const

export const itemsCrops = {
  "legend-abyss-grimoire": [
    2,
    2,
    112,
    112
  ],
  "legend-coral-bow": [
    118,
    2,
    112,
    112
  ],
  "legend-current-scepter": [
    234,
    2,
    112,
    112
  ],
  "legend-tide-sword": [
    350,
    2,
    112,
    112
  ],
  "reef-amulet": [
    2,
    118,
    112,
    112
  ],
  "reef-armor": [
    118,
    118,
    112,
    112
  ],
  "reef-boots": [
    234,
    118,
    112,
    112
  ],
  "reef-gloves": [
    350,
    118,
    112,
    112
  ],
  "reef-helmet": [
    2,
    234,
    112,
    112
  ]
} as const

export const itemsSize = [
  512,
  348
] as const

export const interactivesCrops = {
  "portal": [
    2,
    2,
    125,
    97
  ],
  "gate-open": [
    131,
    2,
    85,
    96
  ],
  "gate-closed": [
    220,
    2,
    92,
    91
  ],
  "shrine-active": [
    316,
    2,
    102,
    85
  ],
  "shrine-cleared": [
    2,
    103,
    102,
    84
  ],
  "shrine-inactive": [
    108,
    103,
    102,
    82
  ],
  "sign-current": [
    214,
    103,
    54,
    65
  ],
  "chest-open": [
    272,
    103,
    78,
    60
  ],
  "sign-arrow": [
    354,
    103,
    54,
    60
  ],
  "sign-rune": [
    412,
    103,
    54,
    57
  ],
  "chest-closed": [
    2,
    191,
    78,
    54
  ],
  "clam-open": [
    84,
    191,
    43,
    45
  ],
  "clam-closed": [
    131,
    191,
    53,
    42
  ]
} as const

export const interactivesSize = [
  512,
  247
] as const
