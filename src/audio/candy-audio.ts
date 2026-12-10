// Source assets are versioned once. Vite emits URLs; the mixer only fetches tracks on demand.
export const candyMusic = {
  'candy-bosque-de-regaliz': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/music/bosque-de-regaliz.ogg', import.meta.url).href,
  'candy-fortaleza-de-caramelo': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/music/fortaleza-de-caramelo.ogg', import.meta.url).href,
  'candy-golem-de-chocolate': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/music/golem-de-chocolate.ogg', import.meta.url).href,
  'candy-palacio-pesadillas-dulces': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/music/palacio-pesadillas-dulces.ogg', import.meta.url).href,
  'candy-praderas-de-azucar': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/music/praderas-de-azucar.ogg', import.meta.url).href,
  'candy-rey-pesadillas-dulces': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/music/rey-pesadillas-dulces.ogg', import.meta.url).href,
  'candy-rio-de-chocolate': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/music/rio-de-chocolate.ogg', import.meta.url).href,
  'candy-victoria-dulces': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/music/victoria-dulces.ogg', import.meta.url).href,
} as const
export const candySfx = {
  'candy-bruja-conjuro': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/bruja-conjuro.ogg', import.meta.url).href,
  'candy-bruja-curacion': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/bruja-curacion.ogg', import.meta.url).href,
  'candy-caramelo-fractura': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/caramelo-fractura.ogg', import.meta.url).href,
  'candy-checkpoint-dulces': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/checkpoint-dulces.ogg', import.meta.url).href,
  'candy-chocolate-burbuja': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/chocolate-burbuja.ogg', import.meta.url).href,
  'candy-chocolate-peligro': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/chocolate-peligro.ogg', import.meta.url).href,
  'candy-cofre-confiteria': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/cofre-confiteria.ogg', import.meta.url).href,
  'candy-golem-fractura': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/golem-fractura.ogg', import.meta.url).href,
  'candy-golem-onda': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/golem-onda.ogg', import.meta.url).href,
  'candy-golem-paso': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/golem-paso.ogg', import.meta.url).href,
  'candy-gominola-impacto-1': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/gominola-impacto-1.ogg', import.meta.url).href,
  'candy-gominola-impacto-2': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/gominola-impacto-2.ogg', import.meta.url).href,
  'candy-jarabe-aviso': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/jarabe-aviso.ogg', import.meta.url).href,
  'candy-jarabe-impacto': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/jarabe-impacto.ogg', import.meta.url).href,
  'candy-puerta-caramelo': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/puerta-caramelo.ogg', import.meta.url).href,
  'candy-recogida-legendaria': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/recogida-legendaria.ogg', import.meta.url).href,
  'candy-regaliz-disparo': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/regaliz-disparo.ogg', import.meta.url).href,
  'candy-regaliz-impacto': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/regaliz-impacto.ogg', import.meta.url).href,
  'candy-rey-aviso': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/rey-aviso.ogg', import.meta.url).href,
  'candy-rey-cetro': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/rey-cetro.ogg', import.meta.url).href,
  'candy-rey-fase-dos': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/rey-fase-dos.ogg', import.meta.url).href,
  'candy-unicornio-aviso': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/unicornio-aviso.ogg', import.meta.url).href,
  'candy-unicornio-embestida': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/unicornio-embestida.ogg', import.meta.url).href,
  'candy-unicornio-impacto': new URL('../../art-reference/candy-092/candidates-D01/assets/audio/sfx/unicornio-impacto.ogg', import.meta.url).href,
} as const

// Narrow, Candy-only mix. Integrated soundtrack varies by <0.4 LU; keep it
// unchanged. Prioritise gameplay warnings over louder, cosmetic cast/impact FX.
const candyCueMix = {
  'candy-rey-aviso': { gain: .74, priority: 5 },
  'candy-unicornio-aviso': { gain: .68, priority: 4 },
  'candy-jarabe-aviso': { gain: .62, priority: 4 },
  'candy-chocolate-peligro': { gain: .59, priority: 4 },
  'candy-rey-fase-dos': { gain: .63, priority: 5 },
  'candy-rey-cetro': { gain: .44, priority: 3 },
  'candy-bruja-conjuro': { gain: .34, priority: 2 },
  'candy-unicornio-embestida': { gain: .4, priority: 3 },
} satisfies Partial<Record<keyof typeof candySfx, {gain:number;priority:number}>>

export function candyCue(id: string): Readonly<{gain:number;priority:number}> | undefined {
  return Object.hasOwn(candyCueMix,id) ? candyCueMix[id as keyof typeof candyCueMix] : undefined
}
