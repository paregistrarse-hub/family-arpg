export const SPECIES = {
  tiger: { name: 'Tigre', pixels: [
    '.11....11.', '1231111321', '.11311311.', '1131111311', '3113113113',
    '2113113112', '3221111223', '.22233222.', '..222222..', '...2222...',
  ] },
  monkey: { name: 'Mono', pixels: [
    '...1111...', '..111111..', '.11222211.', '1122222211', '1223223221',
    '1222222221', '.12233221.', '.12222221.', '..111111..', '...1111...',
  ] },
  panda: { name: 'Panda', pixels: [
    '33......33', '333....333', '3322222233', '.22222222.', '2222222222',
    '2233223322', '2232222322', '.22233222.', '..222222..', '...2222...',
  ] },
  dragon: { name: 'Dragón', pixels: [
    '.2......2.', '.21....12.', '.11111111.', '1111111111', '.11311311.',
    '.11111111.', '..122221..', '..123321..', '...2222...', '....11....',
  ] },
} as const

export const CLASSES = {
  warrior: { name: 'Guerrero' },
  archer: { name: 'Arquero' },
  mage: { name: 'Mago' },
  summoner: { name: 'Invocador' },
} as const

export const COLORS = [
  ['Jade', '#67edbc'], ['Azul', '#7db8ff'], ['Dorado', '#f4ca77'], ['Coral', '#ff8b89'],
  ['Lila', '#c4a4fd'], ['Turquesa', '#60dedf'], ['Verde lima', '#bcdf72'], ['Rosa', '#f2a4cf'],
] as const

export type SpeciesId = keyof typeof SPECIES
export type ClassId = keyof typeof CLASSES

export function portraitPixels(species: SpeciesId, color: string, draw: (x: number, y: number, fill: string) => void): void {
  const palette = { '1': color, '2': '#f0e2c6', '3': '#253144' }
  for (const [y, row] of SPECIES[species].pixels.entries()) {
    for (const [x, pixel] of [...row].entries()) {
      if (pixel === '1' || pixel === '2' || pixel === '3') draw(x, y, palette[pixel])
    }
  }
}
