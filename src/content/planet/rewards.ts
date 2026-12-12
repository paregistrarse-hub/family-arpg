export const PLANET_LEGENDARIES = [
  { id:'ion-edge',kind:'sword',name:'Filo de iones',cooldown:1800,description:'El primer impacto básico efectivo propaga un 25 % de su daño a un enemigo visible cercano. Recarga: 1,8 s.' },
  { id:'quasar-bow',kind:'bow',name:'Arco de quásar',cooldown:1800,description:'El tercer básico consecutivo contra el mismo enemigo en 2,5 s inflige un 35 % más. Recarga: 1,8 s.' },
  { id:'singularity-grimoire',kind:'spellbook',name:'Grimorio de singularidad',cooldown:2200,description:'El primer impacto especial efectivo propaga un 20 % del daño a hasta dos enemigos visibles a 75 px. Recarga: 2,2 s.' },
  { id:'imperial-scepter',kind:'scepter',name:'Cetro de mando imperial',cooldown:1800,description:'Un básico efectivo potencia un 25 % el siguiente ataque de una invocación durante 1,8 s.' },
] as const
export type PlanetLegendary=typeof PLANET_LEGENDARIES[number]
export const ASTRAL_SET={id:'astral-aegis',name:'Égida astral',pieces:['helmet','armor','gloves','boots','belt']} as const
