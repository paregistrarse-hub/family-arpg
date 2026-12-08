/** Balance provisional de la aldea Alpha. Mantener el dominio libre de UI y almacenamiento. */
export const VILLAGE_ALPHA = {
  title: 'Aldea del Umbral',
  startingGold: 0,
  maxGold: 1_000_000_000,
  rewards: { normal: 2, miniboss: 20, boss: 40, chest: 10, victory: 25 },
  merchant: {
    stockSize: 6,
    basePrice: 12,
    levelPrice: 5,
    rarityMultiplier: { common: 1, uncommon: 2, rare: 4, epic: 8, legendary: 16 },
    sellDivisor: 3,
    stockRarities: ['common', 'uncommon'],
  },
  forge: { maxUpgrade: 5, basePrice: 12, levelPrice: 3, stepMultiplier: 2 },
  background: { path: 'art/enrichment/village.webp', width: 960, height: 480 },
  goldIcon: 'art/village/gold.svg',
  stations: [
    { id: 'merchant', label: 'Mercader', x: 222, y: 310 },
    { id: 'portal', label: 'Portal al Bosque', x: 480, y: 291 },
    { id: 'forge', label: 'Herrero', x: 749, y: 310 },
  ],
} as const
