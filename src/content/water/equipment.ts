// Only a candidate design budget; do not alter Forest definitions or existing rarity meaning.
export const WATER_ITEMS={
 legendary:[
  {id:'tide-sword',kind:'sword',name:'Espada de la marea',icon:'legend-tide-sword',effect:'tidal-cut',chance:.25,bonusDamage:.40,radius:78},
  {id:'coral-bow',kind:'bow',name:'Arco de coral',icon:'legend-coral-bow',effect:'coral-pierce',extraTargets:1,bonusDamage:.45},
  {id:'abyss-grimoire',kind:'spellbook',name:'Grimorio abisal',icon:'legend-abyss-grimoire',effect:'abyss-pulse',radius:65,bonusDamage:.35},
  {id:'current-scepter',kind:'scepter',name:'Cetro de las corrientes',icon:'legend-current-scepter',effect:'current-summon',speedMultiplier:1.15,intervalMultiplier:.88}
 ],set:{id:'ancestral-reef',name:'Arrecife ancestral',pieces:[{kind:'helmet',icon:'reef-helmet'},{kind:'armor',icon:'reef-armor'},{kind:'gloves',icon:'reef-gloves'},{kind:'boots',icon:'reef-boots'},{kind:'amulet',icon:'reef-amulet'}],bonuses:[{pieces:2,life:8},{pieces:3,defense:.04},{pieces:5,recovery:.75}]}
} as const

export const WATER_MASTERY_HASTE = .05
