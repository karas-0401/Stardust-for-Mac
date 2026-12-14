import type { RealmId } from './realms'

/** Ranks set size and strength: 0 mote, 1 larva, 2 adult, 3 hunter, 4 guardian. */
export type Rank = 0 | 1 | 2 | 3 | 4

/** Reach before and behind the pivot in radii, then how a body swims. */
type Gait = Readonly<{
  front: number; back: number
  /** Limb beats, in radians per second at cruising speed. */
  tempo: number
  /** Side-to-side wave of the trunk in radii and its count along the body. */
  swim: number; waves: number
  /** Resting tilt toward the viewer, so rings open into ellipses. */
  tilt: number
  /** 1 pushes off with every beat, 0 glides. */
  thrust: number
}>
const gait = (front: number, back: number, tempo: number, swim = 0, waves = 1, tilt = 0, thrust = 0): Gait => ({ front, back, tempo, swim, waves, tilt, thrust })

/** Each realm has its own beings. The order within a realm follows rank. */
export const SPECIES = {
  mote: gait(.8, 1.6, 3, 0, 1, .2), flake: gait(1.1, 1.1, 2, 0, 1, .25),
  twin: gait(1.2, 1.2, 2.2, .05, .5, .2), comet: gait(.9, 2.6, 3, .08, .6, .2, .4), moonwing: gait(1, 1.5, 5, .05, .5, .2, .5),
  lantern: gait(.9, 2.6, 2.6, .05, .5, .42, 1), harp: gait(.8, 1.7, 3, .05, .5, .25, .5), helix: gait(1.3, 2.7, 3, .24, 1.1),
  halo: gait(1.3, 3, 2.4, .04, .5, .2), kite: gait(.8, 3, 2.3, .06, .5, .2, .3), dial: gait(1.1, 3, 2.2, .04, .5, .15), cathedral: gait(1.6, 4.8, 1.7, .22, .8, .1),
  ember: gait(1.1, 1.1, 3, 0, 1, .2), curl: gait(1, 1, 3, 0, 1, .2),
  galaxy: gait(1.2, 1.2, 2.6, .04, .5, .3), pod: gait(1.2, 2.2, 3.4, .08, .6, .15, .7), ladder: gait(1.3, 2.9, 3.6, .2, 1.1, .1),
  corona: gait(1.5, 1.5, 2.6, .04, .5, .3, .3), fan: gait(1, 1.5, 3, .06, .5, .2, .7), knot: gait(1.2, 1.2, 2.4, .05, .5, .2),
  cinder: gait(2.1, 4.5, 3, .3, 1.3), seven: gait(1.1, 2.6, 2.4, .05, .5, .2, .4), rift: gait(1.5, 2.9, 2.8, .12, .8, .1), phoenix: gait(1.9, 4, 2, .12, .7, .15, .3),
  speck: gait(1.1, 1.1, 2, 0, 1, .2), puff: gait(1, 1, 1.8, 0, 1, .25),
  pair: gait(1.1, 1.1, 2, 0, 1, .35), wisp: gait(1.1, 2.3, 2.8, .16, .9, .1), crumb: gait(1.1, 2.3, 2, .05, .5, .3),
  dune: gait(1.1, 1.7, 2.4, .08, .7, .35), hourglass: gait(1.3, 1.5, 2.2, .06, .5, .15), nest: gait(1.2, 1.2, 2.4, 0, 1, .2),
  orrery: gait(1.3, 3.2, 2.2, .06, .6, .35), stream: gait(1.5, 3.9, 2.8, .3, 1.2), swarm: gait(1.4, 3.2, 2.4, .1, .7, .1), cradle: gait(2, 4.3, 1.8, .14, .7, .3),
  pebble: gait(1, 1, 1.8, 0, 1, .2), chip: gait(1.1, 1.1, 2, 0, 1, .15),
  geode: gait(1.2, 1.2, 1.8, 0, 1, .25), prism: gait(1.1, 1.2, 2, 0, 1, .25), burr: gait(1.2, 1.2, 1.8, 0, 1, .1),
  strata: gait(1.1, 1.5, 1.9, .03, .5, .4), shellback: gait(1.1, 2.4, 2.4, .07, .6, .2, .4), cluster: gait(.9, 1.6, 2, .03, .5, .2),
  monolith: gait(1.3, 2.7, 1.8, .07, .6, .25), fissure: gait(1.5, 2.8, 2.2, .14, .8, .1), quarry: gait(1.4, 2.9, 2, .03, .5, .3), mountain: gait(2.3, 3.4, 1.5, .09, .6, .15),
  jolt: gait(1.1, 1.1, 3.4, 0, 1, .15), ion: gait(1, 1, 3.4, 0, 1, .2),
  fork: gait(1.3, 1.7, 3, .08, .6, .15), dyad: gait(1.1, 1.1, 3, 0, 1, .25), coil: gait(1.3, 1.7, 3.6, .12, .8, .1),
  triad: gait(1.3, 1.3, 2.8, 0, 1, .25), dipole: gait(1.1, 1.1, 2.8, .03, .5, .25), squall: gait(1.2, 1.9, 2.6, .05, .5, .2, .4),
  lattice: gait(1.4, 2.4, 2.4, .12, .8, .15), whip: gait(1.6, 4, 3.4, .3, 1.4), tower: gait(1.4, 2.9, 2.8, .1, .7, .3), tempest: gait(2.2, 5.5, 2, .18, .8, .2),
  note: gait(1, 1, 2.6, 0, 1, .15), petal: gait(1.1, 1.1, 2, 0, 1, .25),
  tuning: gait(1.2, 1.7, 3.4, .04, .5, .2), ribbon: gait(1.2, 2, 2.8, .18, 1, .1), bellkin: gait(1, 1.2, 2.6, .03, .5, .35, .8),
  chandelier: gait(1.2, 1.6, 2, .03, .5, .45), bellows: gait(1.2, 1.7, 2.8, .04, .5, .3, .7), rosette: gait(1.3, 1.3, 1.8, 0, 1, .25),
  pipes: gait(1.2, 2.2, 2.2, .05, .6, .25), curtain: gait(1.1, 2.6, 2.2, .06, .6, .2, .3), stave: gait(1.7, 2.9, 2.6, .18, 1, .25), overture: gait(2.2, 4.4, 1.7, .08, .6, .15, .3),
  dew: gait(.9, .9, 1.4, 0, 1, .2), fluff: gait(.9, .9, 1.6, 0, 1, .15),
  bubble: gait(1, 1, 1.6, 0, 1, .2), feather: gait(1.2, 1.8, 2, .07, .6, .2), leaflight: gait(1.2, 1.3, 1.9, .04, .5, .15, .3),
  lotus: gait(1.5, 1.5, 1.5, 0, 1, .4), ripple: gait(1.5, 1.5, 1.5, 0, 1, .5), lull: gait(1, 1.8, 1.7, .03, .5, .2),
  loop: gait(1.4, 1.4, 1.5, 0, 1, .35), cirrus: gait(1.1, 3.4, 1.7, .1, .7, .1), moonpool: gait(1.2, 3, 1.6, .05, .5, .2), dream: gait(2.1, 4.7, 1.3, .1, .6, .15),
} as const
export type Species = keyof typeof SPECIES

const HABITAT: Record<RealmId, readonly (readonly Species[])[]> = {
  ice: [['mote', 'flake'], ['twin', 'comet', 'moonwing'], ['lantern', 'harp', 'helix'], ['halo', 'kite', 'dial'], ['cathedral']],
  fire: [['ember', 'curl'], ['galaxy', 'pod', 'ladder'], ['corona', 'fan', 'knot'], ['cinder', 'seven', 'rift'], ['phoenix']],
  dust: [['speck', 'puff'], ['pair', 'wisp', 'crumb'], ['dune', 'hourglass', 'nest'], ['orrery', 'stream', 'swarm'], ['cradle']],
  rock: [['pebble', 'chip'], ['geode', 'prism', 'burr'], ['strata', 'shellback', 'cluster'], ['monolith', 'fissure', 'quarry'], ['mountain']],
  storm: [['jolt', 'ion'], ['fork', 'dyad', 'coil'], ['triad', 'dipole', 'squall'], ['lattice', 'whip', 'tower'], ['tempest']],
  opera: [['note', 'petal'], ['tuning', 'ribbon', 'bellkin'], ['chandelier', 'bellows', 'rosette'], ['pipes', 'curtain', 'stave'], ['overture']],
  calm: [['dew', 'fluff'], ['bubble', 'feather', 'leaflight'], ['lotus', 'ripple', 'lull'], ['loop', 'cirrus', 'moonpool'], ['dream']],
}
/** Skills: cold mist, a startled flare, a slow ring of radiation, arcs between neighbours. The opera deals out all four. */
export type Gift = 'mist' | 'flare' | 'pulse' | 'arc'
const GIFTS: Record<RealmId, readonly (Gift | null)[]> = {
  dust: [], ice: ['mist'], fire: ['flare'], rock: ['pulse', null], storm: ['arc'], opera: ['mist', 'flare', 'pulse', 'arc'], calm: [],
}
/** Share of larger beings that wear a shell, which takes the first bite. */
const SHELLED: Partial<Record<RealmId, number>> = { rock: .7, opera: .25 }
export const speciesOf = (realm: RealmId) => HABITAT[realm].flat()
/** Fastest steady turn by rank, in radians per second: large bodies need room. */
const AGILITY = [2.6, 3.2, 2.5, 1.9, 1.15] as const
/** Bites needed while a rank is the largest the player can eat. */
const TOUGHNESS = [1, 1, 2, 3, 4] as const

export type Creature = {
  rank: Rank
  species: Species
  gift: Gift | null
  /** A whole shell; the first bite only breaks it. */
  shell: boolean
  /** Seconds until a chained current takes this being, 0 when none is coming. */
  doom: number
  x: number; y: number
  /** Position at the previous step, for interpolation. */
  px: number; py: number
  vx: number; vy: number
  r: number
  angle: number
  seed: number
  age: number
  /** Seconds of ice left. */
  frozen: number
  /** Fire wind-up, 0 when calm. */
  charge: number
  cooldown: number
  /** Positive while chasing, negative while tired. */
  hunt: number
  bites: number
  /** Seconds of local hit stop, then of helpless drifting. */
  hold: number
  stun: number
  flash: number
  /** Seconds since the last bite and its direction; drives the squash. */
  struck: number
  strike: number
  /** Turning speed, and the headings of the head and three trunk joints relative to `angle`. */
  spin: number
  bend: [number, number, number, number]
  /** Tilt out of the picture and lean into a turn. */
  pitch: number; roll: number
  /** Phase of fins, limbs and bells. */
  beat: number
  gape: number
}

export const MAX_LEVEL = 5
export const RANK_RADIUS = [.38, .95, 1.75, 3.05, 5.2] as const
const DRIFT_SPEED = [.5, 1.6, 2.2, 3.6, 4.5] as const

/** Population per player level, by rank. */
type Census = readonly (readonly number[])[]
const POPULATION: Census = [
  [46, 5, 2, 0, 0],
  [24, 18, 5, 2, 0],
  [12, 10, 14, 4, 0],
  [10, 8, 12, 11, 1],
  [8, 8, 12, 12, 1],
]
const OWN_POPULATION: Partial<Record<RealmId, Census>> = {
  // The first realm teaches one thing at a time: eating, then company, then distance.
  dust: [[50, 0, 0, 0, 0], [26, 18, 3, 0, 0], [14, 11, 13, 2, 0], [10, 8, 12, 9, 0], [8, 8, 12, 12, 1]],
  calm: Array(5).fill([24, 12, 8, 5, 1]),
}

export type Relation = 'food' | 'peer' | 'threat'
export const relation = (rank: number, level: number): Relation => (
  rank < level ? 'food' : rank === level ? 'peer' : 'threat'
)

export const populationFor = (realm: RealmId, level: number) => (OWN_POPULATION[realm] ?? POPULATION)[level - 1]

export function createCreature(realm: RealmId, rank: Rank, x: number, y: number, random: () => number, alive: readonly Creature[] = []): Creature {
  // The least common animal of a rank comes next, so every realm shows its whole cast.
  const crowd = (species: Species) => alive.reduce((sum, creature) => sum + Number(creature.species === species), 0) + random() * .9
  const species = HABITAT[realm][rank].map(name => ({ name, count: crowd(name) })).sort((a, b) => a.count - b.count)[0].name
  const gifts = GIFTS[realm], gift = gifts.length ? gifts[Math.floor(random() * gifts.length)] : null
  return {
    // Only larger beings have skills, but even larvae carry an arc.
    rank, species, gift: rank > 1 || (rank === 1 && gift === 'arc') ? gift : null,
    shell: rank > 1 && random() < (SHELLED[realm] ?? 0), doom: 0,
    x, y, px: x, py: y, vx: 0, vy: 0,
    r: RANK_RADIUS[rank] * (.9 + random() * .2),
    angle: random() * Math.PI * 2, seed: random(), age: 0,
    frozen: 0, charge: 0, cooldown: 2 + random() * 3, hunt: 0,
    bites: TOUGHNESS[rank], hold: 0, stun: 0, flash: 0, struck: 9, strike: 0, gape: 0,
    spin: 0, bend: [0, 0, 0, 0], pitch: SPECIES[species].tilt, roll: 0, beat: random() * 40,
  }
}

type Surroundings = {
  x: number; y: number; r: number
  level: number
  /** World units the player covers per second. */
  speed: number
  /** No hunting during grace periods and drifting. */
  safe: boolean
  /** Everything may be touched, and nothing runs. */
  gentle: boolean
}

/** Steers one creature. Skills are resolved by the simulation. */
export function steer(creature: Creature, player: Surroundings, time: number, dt: number) {
  creature.age += dt
  creature.cooldown = Math.max(0, creature.cooldown - dt)
  creature.flash = Math.max(0, creature.flash - dt / .07)
  if (creature.hold > 0) { creature.hold -= dt; return }
  creature.struck += dt
  if (creature.stun > 0) {
    creature.stun -= dt
    const friction = Math.exp(-dt * 5)
    creature.vx *= friction; creature.vy *= friction
    return
  }
  if (creature.frozen > 0) {
    creature.frozen -= dt
    creature.vx *= .9; creature.vy *= .9
    return
  }
  const dx = player.x - creature.x, dy = player.y - creature.y
  const distance = Math.hypot(dx, dy) || 1
  const kind = player.gentle ? 'food' : relation(creature.rank, player.level)
  // Hunters open their jaws as they close in.
  const hungry = kind === 'threat' && creature.hunt > 0 ? Math.max(.35, 1 - distance / (creature.r * 5)) : 0
  creature.gape += (hungry - creature.gape) * (1 - Math.exp(-dt * 6))
  const wander = creature.seed * 40 + time * (.22 + creature.seed * .2)
  const heading = Math.sin(wander) * 2.4 + Math.sin(wander * .37 + 2) * 2.6 + creature.seed * 6.28
  let speed: number = DRIFT_SPEED[creature.rank]
  let tx = Math.cos(heading), ty = Math.sin(heading)

  if (kind === 'food' && !player.gentle && creature.rank > 0 && distance < player.r * 3.4) {
    // Prey notices late and swims slower than the player, so every chase pays off.
    tx = tx * .4 - dx / distance; ty = ty * .4 - dy / distance
    speed = player.speed * .34
  } else if (kind === 'peer' && distance < (player.r + creature.r) * 1.9) {
    tx -= dx / distance * 1.5; ty -= dy / distance * 1.5
    speed *= 1.5
  } else if (kind === 'threat') {
    const reach = creature.r * 5 + player.r * 3
    if (creature.hunt < 0) creature.hunt = Math.min(0, creature.hunt + dt)
    else if (!player.safe && distance < reach) {
      creature.hunt += dt
      tx = dx / distance; ty = dy / distance
      speed = player.speed * .64
      if (creature.hunt > 3.2) creature.hunt = -4.5
    } else creature.hunt = 0
  }
  const { thrust } = SPECIES[creature.species]
  speed *= 1 + thrust * .55 * Math.sin(creature.beat - 1)
  const length = Math.hypot(tx, ty) || 1
  const ease = 1 - Math.exp(-dt * (creature.rank === 0 ? 1.2 : 2.6))
  creature.vx += (tx / length * speed - creature.vx) * ease
  creature.vy += (ty / length * speed - creature.vy) * ease
  swim(creature, Math.atan2(creature.vy, creature.vx), dt)
}

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value))

/** Turns a body the way a swimmer does: the head looks first, the trunk follows the path joint by joint. */
export function swim(creature: Creature, target: number, dt: number) {
  const { back, tempo, tilt } = SPECIES[creature.species]
  const pace = Math.hypot(creature.vx, creature.vy)
  const turn = Math.atan2(Math.sin(target - creature.angle), Math.cos(target - creature.angle))
  const agile = AGILITY[creature.rank]
  creature.spin += (clamp(turn * 2.6, agile) - creature.spin) * (1 - Math.exp(-dt * 4.5))
  const step = creature.spin * dt
  creature.angle += step
  flex(creature, turn, step, dt, { back: back * creature.r, limit: Math.min(.95, .3 * back), pace, tempo, tilt, agile, cruise: DRIFT_SPEED[creature.rank] })
}

export type Pose = Pick<Creature, 'spin' | 'bend' | 'pitch' | 'roll' | 'beat' | 'seed'>
type Build = { back: number; limit: number; pace: number; tempo: number; tilt: number; agile: number; cruise: number }
/** Carries a change of heading down the body and leans it into the turn. Shared with the traveller. */
export function flex(pose: Pose, turn: number, step: number, dt: number, { back, limit, pace, tempo, tilt, agile, cruise }: Build) {
  const { bend } = pose
  // Long bodies fold tighter than round ones.
  bend[0] += (clamp(turn * .6, limit * .8) - bend[0]) * (1 - Math.exp(-dt * 5))
  // A joint takes over the heading in front of it after the body has swum that far.
  const follow = 1 - Math.exp(-dt * Math.min(5, Math.max(1.5, pace * 3 / back)))
  let before = 0
  for (let i = 1; i < 4; i++) {
    bend[i] -= step
    bend[i] += (before - bend[i]) * follow
    bend[i] = before + clamp(bend[i] - before, limit)
    before = bend[i]
  }
  const effort = Math.min(1, Math.abs(pose.spin) / agile), lean = pose.seed < .5 ? -1 : 1
  const ease = 1 - Math.exp(-dt * 3)
  pose.roll += (clamp(pose.spin * .5, .8) + Math.sin(pose.beat * .21 + pose.seed * 9) * .16 - pose.roll) * ease
  // Sharp turns pass through depth, so the body shows its back or belly on the way round.
  pose.pitch += (tilt + effort * effort * .6 * lean + Math.sin(pose.beat * .13 + pose.seed * 20) * .1 - pose.pitch) * ease
  pose.beat += dt * tempo * (.65 + .5 * Math.min(2, pace / cruise) + effort * .5)
}

/**
 * Storm imprint: when one being is eaten, the current jumps on and takes a few more.
 * `food` holds every other being the traveller may eat; `reach` is how far the current carries.
 * Returns the ones it takes, in the order it reaches them.
 */
export function chainTargets(eaten: Creature, food: readonly Creature[], reach: number): Creature[] {
  // TODO(human): decide how the current travels. This plain version takes the three nearest to the bite.
  const distance = (creature: Creature) => Math.hypot(creature.x - eaten.x, creature.y - eaten.y)
  return food.filter(creature => distance(creature) < reach).sort((a, b) => distance(a) - distance(b)).slice(0, 3)
}
