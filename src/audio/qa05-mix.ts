/** QA05: presentation-only audio profile. Original files remain available. */
const SOFT_IDS = new Set<string>([
  "arrow-1",
  "arrow-2",
  "arrow-special",
  "magic-1",
  "magic-2",
  "magic-special",
  "spirit-1",
  "spirit-2",
  "summon",
  "sword-1",
  "sword-2",
  "sword-special",
  "plant-shot",
  "water-fish-shot",
  "desert-poison-shot",
  "candy-regaliz-disparo",
  "candy-bruja-conjuro",
  "prehistoria-dilo-spit",
  "prehistoria-titan-long-shot"
])
const MUSIC_GAIN: Readonly<Record<string, number>> = {
  "boss": 0.5888,
  "desert-boss": 0.6607,
  "desert-dunes": 0.631,
  "desert-hive": 0.5821,
  "desert-necropolis": 0.6683,
  "desert-oasis": 0.6095,
  "desert-temple": 0.6095,
  "forest": 0.5248,
  "village": 0.5129,
  "water-abyss": 0.5957,
  "water-boss": 0.6839,
  "water-kelp": 0.5309,
  "water-reef": 0.5248,
  "water-ruins": 0.5559,
  "water-temple": 0.5689,
  "prehistoria-anquilosaurio-igneo": 0.86,
  "prehistoria-canon-meteoro": 0.8414,
  "prehistoria-dimetrodon-alfa": 0.86,
  "prehistoria-pantano-ambar": 0.8128,
  "prehistoria-rey-prehistoria": 0.86,
  "prehistoria-rio-magmatico": 0.86,
  "prehistoria-trono-prehistoria": 0.8222,
  "prehistoria-valle-helechos": 0.8128,
  "prehistoria-victoria-prehistoria": 0.8222,
  "candy-bosque-de-regaliz": 0.8511,
  "candy-fortaleza-de-caramelo": 0.861,
  "candy-golem-de-chocolate": 0.881,
  "candy-palacio-pesadillas-dulces": 0.861,
  "candy-praderas-de-azucar": 0.8511,
  "candy-rey-pesadillas-dulces": 0.871,
  "candy-rio-de-chocolate": 0.8414,
  "candy-victoria-dulces": 0.8222
}

export function qa05SfxPath(path: string): string | undefined {
  const match = /^sfx\/([a-z0-9-]+)\.ogg$/.exec(path)
  return match && SOFT_IDS.has(match[1]!) ? `qa05/sfx/${match[1]}.ogg` : undefined
}

/** Missing/corrupt optional override must never prevent original playback. */
export async function qa05LoadOverride<T>(path: string, load: (relative: string) => Promise<T | undefined>): Promise<T | undefined> {
  const override = qa05SfxPath(path)
  if (!override) return undefined
  try { return await load(override) } catch { return undefined }
}

export function qa05SoftVoice(id: string, priority: number): boolean {
  return priority < 3 && SOFT_IDS.has(id)
}

/** Attenuate only incoming repeated combat voices, not warning/feedback voices.
 * No voice suppression, new timer, node, or change in event cadence. */
export function qa05VoiceScale(activeSoftVoices: number): number {
  return Math.max(.5, 1 / Math.sqrt(1 + Math.max(0, activeSoftVoices)))
}

export function qa05MusicGain(id: string, original: number): number {
  return Object.hasOwn(MUSIC_GAIN, id) ? MUSIC_GAIN[id]! : original
}
