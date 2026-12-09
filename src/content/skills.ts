import type { ClassId } from './characters.ts'
import { COMBAT_CLASSES, type Skill } from './combat.ts'

const ADVANCED: Record<ClassId, Skill[]> = {
  warrior: [
    { id: 'double-strike', name: 'Golpe doble', level: 5, kind: 'basic', shape: 'arc', damage: 17, range: 67,
      cooldown: 455, cost: 0, color: 0xffdf8f, repeats: { count: 2, interval: 115 }, description: 'Dos cortes sucesivos. Mantén al enemigo cerca.' },
    { id: 'shockwave', name: 'Onda expansiva', level: 5, kind: 'special', shape: 'bolt', damage: 49, range: 280,
      cooldown: 780, cost: 35, speed: 370, pierce: 2, projectileRadius: 19, color: 0xffbc8c, description: 'Onda frontal ancha que atraviesa hasta tres enemigos.' },
    { id: 'piercing-thrust', name: 'Estocada perforante', level: 20, kind: 'basic', shape: 'arc', damage: 24, range: 116,
      cooldown: 395, cost: 0, halfAngle: 0.27, color: 0xffedb5, description: 'Ataque lineal largo que alcanza a los enemigos alineados.' },
    { id: 'devastating-leap', name: 'Salto devastador', level: 20, kind: 'special', shape: 'leap', damage: 58, range: 157,
      radius: 73, delay: 210, cooldown: 900, cost: 39, color: 0xffaa67, description: 'Salto corto seguido de un impacto en el punto de aterrizaje. Respeta muros y distancia del equipo.' },
    { id: 'crushing-blow', name: 'Golpe aplastante', level: 40, kind: 'basic', shape: 'arc', damage: 49, range: 64,
      cooldown: 670, cost: 0, halfAngle: 0.7, slow: { factor: 0.65, duration: 720 }, color: 0xffb452, description: 'Golpe lento y corto que frena a los enemigos alcanzados.' },
    { id: 'steel-fury', name: 'Furia de acero', level: 40, kind: 'special', shape: 'buff', damage: 29, range: 66,
      cooldown: 850, cost: 45, buff: { duration: 4600, damage: 1.22, defense: 0.12 }, color: 0xff815c, description: 'Barrera ofensiva cercana y un refuerzo temporal del daño básico y la defensa.' },
  ],
  archer: [
    { id: 'double-arrow', name: 'Flecha doble', level: 5, kind: 'basic', shape: 'bolt', damage: 13, range: 390,
      cooldown: 395, cost: 0, speed: 650, projectiles: { count: 2, spread: 0.28 }, color: 0xb9f488, description: 'Dos flechas en abanico. A corta distancia ambas pueden impactar.' },
    { id: 'explosive-arrows', name: 'Flechas explosivas', level: 5, kind: 'special', shape: 'bolt', damage: 34, range: 360,
      cooldown: 780, cost: 37, radius: 49, speed: 560, projectiles: { count: 3, spread: 0.42 }, color: 0xffbd69, description: 'Tres flechas que explotan al impactar en enemigos. Premia acercarse para concentrar el daño.' },
    { id: 'piercing-arrow', name: 'Flecha perforante', level: 20, kind: 'basic', shape: 'bolt', damage: 18, range: 480,
      cooldown: 445, cost: 0, speed: 750, pierce: 3, color: 0x85eaa6, description: 'Flecha fina de largo alcance que atraviesa hasta cuatro enemigos.' },
    { id: 'root-trap', name: 'Trampa de raíces', level: 20, kind: 'special', shape: 'burst', damage: 32, range: 300,
      cooldown: 850, cost: 35, radius: 71, delay: 520, slow: { factor: 0, duration: 1600 }, color: 0x9cae63, description: 'Zona que tarda en activarse e inmoviliza a los enemigos alcanzados.' },
    { id: 'spectral-arrow', name: 'Flecha espectral', level: 40, kind: 'basic', shape: 'bolt', damage: 33, range: 500,
      cooldown: 555, cost: 0, speed: 880, slow: { factor: 0.76, duration: 720 }, color: 0xc1f7ff, description: 'Flecha muy rápida que frena al objetivo. Su cadencia es menor que la de Flecha rápida.' },
    { id: 'arrow-storm', name: 'Tormenta de flechas', level: 40, kind: 'special', shape: 'rain', damage: 19, range: 350,
      cooldown: 940, cost: 44, radius: 69, delay: 360, repeats: { count: 4, interval: 420 }, color: 0x72e0c3, description: 'Cuatro descargas en la misma zona. Rinde más si el grupo retiene a los enemigos.' },
  ],
  mage: [
    { id: 'ice-ray', name: 'Rayo de hielo', level: 5, kind: 'basic', shape: 'bolt', damage: 19, range: 380,
      cooldown: 465, cost: 0, speed: 790, slow: { factor: 0.58, duration: 1050 }, color: 0x9aefff, description: 'Impacto rápido y preciso que ralentiza.' },
    { id: 'ice-nova', name: 'Nova de hielo', level: 5, kind: 'special', shape: 'ring', damage: 42, range: 112,
      cooldown: 770, cost: 37, slow: { factor: 0.3, duration: 1420 }, color: 0xa2e7fa, description: 'Congela parcialmente a los enemigos cercanos sin apuntar a distancia.' },
    { id: 'electric-discharge', name: 'Descarga eléctrica', level: 20, kind: 'basic', shape: 'chain', damage: 27, range: 300,
      cooldown: 510, cost: 0, jumps: { count: 2, radius: 72, falloff: 0.65 }, color: 0xf6e48f, description: 'Descarga instantánea que salta a un segundo enemigo cercano con daño reducido.' },
    { id: 'chain-lightning', name: 'Cadena de rayos', level: 20, kind: 'special', shape: 'chain', damage: 58, range: 350,
      cooldown: 910, cost: 44, jumps: { count: 5, radius: 112, falloff: 0.83 }, color: 0xbacaff, description: 'Hasta cinco impactos enlazados. Los rayos no atraviesan obstáculos.' },
    { id: 'arcane-orb', name: 'Orbe arcano', level: 40, kind: 'basic', shape: 'bolt', damage: 24, range: 340,
      cooldown: 640, cost: 0, speed: 235, pierce: 2, projectileRadius: 11, radius: 40, color: 0xdb9eff, description: 'Orbe lento que atraviesa objetivos y expande el impacto a su alrededor.' },
    { id: 'meteor-shower', name: 'Lluvia de meteoritos', level: 40, kind: 'special', shape: 'burst', damage: 33, range: 320,
      cooldown: 1260, cost: 53, radius: 98, delay: 750, repeats: { count: 3, interval: 520 }, color: 0xffa675, description: 'Tres meteoritos en un área marcada. Su retardo exige anticipar el movimiento.' },
  ],
  summoner: [
    { id: 'spectral-claw', name: 'Garra espectral', level: 5, kind: 'basic', shape: 'arc', damage: 32, range: 84,
      cooldown: 460, cost: 0, slow: { factor: 0.73, duration: 630 }, color: 0xe9a4f3, description: 'Garra de corto alcance que ralentiza a varios objetivos.' },
    { id: 'summon-wolves', name: 'Invocación de lobos', level: 5, kind: 'special', shape: 'summon', damage: 13, range: 420,
      cooldown: 870, cost: 45, summon: { count: 2, life: 32, speed: 200, duration: 6100, interval: 580, range: 30 }, color: 0xa4c5fd, description: 'Dos lobos rápidos, frágiles y de cadencia alta. Útiles para perseguir enemigos.' },
    { id: 'ghost-orb', name: 'Orbe fantasmal', level: 20, kind: 'basic', shape: 'bolt', damage: 26, range: 360,
      cooldown: 570, cost: 0, speed: 330, pierce: 2, color: 0x98eee0, description: 'Orbe que atraviesa hasta tres enemigos en línea.' },
    { id: 'ancestral-golem', name: 'Gólem ancestral', level: 20, kind: 'special', shape: 'summon', damage: 29, range: 420,
      cooldown: 980, cost: 49, summon: { count: 1, life: 145, speed: 92, duration: 9700, interval: 1300, range: 43 }, color: 0xe8c98c, description: 'Un aliado resistente y lento que distrae al enemigo durante más tiempo.' },
    { id: 'wandering-souls', name: 'Almas errantes', level: 40, kind: 'basic', shape: 'bolt', damage: 12, range: 300,
      cooldown: 560, cost: 0, speed: 420, projectiles: { count: 3, spread: 0.56 }, color: 0xb8e6e9, description: 'Tres almas en abanico para cubrir varias trayectorias.' },
    { id: 'spirit-army', name: 'Ejército espiritual', level: 40, kind: 'special', shape: 'summon', damage: 12, range: 420,
      cooldown: 1050, cost: 55, summon: { count: 4, life: 29, speed: 152, duration: 5000, interval: 690, range: 34 }, color: 0xb4fff5, description: 'Cuatro aliados débiles de corta duración que presionan objetivos cercanos.' },
  ],
}

function skillsFor(role: ClassId): readonly Skill[] {
  const { basic, special } = COMBAT_CLASSES[role]
  return [basic, special, ...ADVANCED[role]]
}

export const SKILLS: Record<ClassId, readonly Skill[]> = {
  warrior: skillsFor('warrior'),
  archer: skillsFor('archer'),
  mage: skillsFor('mage'),
  summoner: skillsFor('summoner'),
}
