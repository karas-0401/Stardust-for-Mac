export const REALM_IDS = ['dust', 'ice', 'fire', 'rock', 'storm', 'opera', 'calm'] as const
export type RealmId = typeof REALM_IDS[number]
/** Realms whose power stays with the traveller, shown as a keepsake in orbit. */
export type Imprint = Exclude<RealmId, 'dust' | 'calm'>
type Rgb = readonly [number, number, number]

/** Colors are linear light; values above 1 feed the glow. */
export type Realm = Readonly<{
  id: RealmId
  /** Backdrop in backdrops.ts: 0 veils, 1 filaments, 2 dust lanes, 3 strata, 4 thunderheads, 5 drapery, 6 haze. */
  form: number
  /** Nothing hunts or flees here, and the traveller grows smaller instead of larger. */
  gentle?: boolean
  deep: Rgb
  mid: Rgb
  high: Rgb
  accent: Rgb
  /** Creature light: food is warm, threats are cold. */
  food: Rgb
  threat: Rgb
  neutral: Rgb
  /** MIDI notes for consecutive bites. */
  notes: readonly number[]
  /** Grid for bite notes, in seconds: a quarter of a beat, or half an eighth in six-eight. */
  grid: number
  /** Loop length of the movements, in seconds. */
  period: number
}>

export const REALMS: Readonly<Record<RealmId, Realm>> = {
  dust: {
    id: 'dust', form: 2,
    deep: [.012, .012, .016], mid: [.17, .165, .18], high: [.85, .8, .74], accent: [.75, .42, .14],
    food: [1.2, .68, .26], threat: [.12, .26, 1.15], neutral: [.46, .47, .54],
    notes: [69, 72, 74, 76, 79, 81, 84, 86, 88], grid: .175, period: 16 * 4 * .7,
  },
  ice: {
    id: 'ice', form: 0,
    deep: [.005, .012, .07], mid: [.015, .2, .6], high: [.3, 1.15, 1.2], accent: [.5, .12, .95],
    food: [1.15, .42, .13], threat: [.1, .2, 1.35], neutral: [.2, .52, .6],
    notes: [69, 72, 74, 76, 79, 81, 84, 86, 88], grid: 60 / 66 / 4, period: 16 * 3 * 60 / 66,
  },
  fire: {
    id: 'fire', form: 1,
    deep: [.05, .003, .024], mid: [.68, .04, .04], high: [1.9, .42, .05], accent: [.85, .05, .5],
    food: [1.25, .68, .2], threat: [.03, .42, 1.2], neutral: [.62, .12, .3],
    notes: [69, 72, 74, 77, 76, 81, 82, 84, 88], grid: .15, period: 24 * 1.8,
  },
  rock: {
    id: 'rock', form: 3,
    deep: [.004, .026, .022], mid: [.02, .24, .15], high: [.8, 1.15, .1], accent: [.42, .1, .9],
    food: [1.3, .5, .18], threat: [.2, .2, 1.4], neutral: [.28, .52, .4],
    notes: [67, 69, 71, 74, 76, 79, 81, 83, 86], grid: 60 / 112 / 4, period: 16 * 5 * 60 / 112,
  },
  storm: {
    id: 'storm', form: 4,
    deep: [.018, .006, .06], mid: [.2, .03, .36], high: [.35, .75, 1.9], accent: [1.15, .08, .7],
    food: [1.3, .66, .2], threat: [.08, .5, 1.5], neutral: [.5, .46, .78],
    notes: [66, 69, 71, 74, 76, 78, 81, 83, 86], grid: 60 / 132 / 4, period: 24 * 4 * 60 / 132,
  },
  opera: {
    id: 'opera', form: 5,
    deep: [.034, .008, .028], mid: [.42, .045, .13], high: [1.5, .78, .24], accent: [.16, .34, 1.15],
    food: [1.3, .7, .26], threat: [.08, .38, 1.35], neutral: [.58, .36, .52],
    notes: [69, 71, 74, 76, 78, 81, 83, 86, 88], grid: .1875, period: 16 * 4 * .75,
  },
  calm: {
    id: 'calm', form: 6, gentle: true,
    deep: [.03, .022, .06], mid: [.46, .13, .27], high: [.14, .62, .7], accent: [.95, .68, .42],
    food: [1.2, .66, .46], threat: [.3, .5, 1.1], neutral: [.6, .62, .66],
    notes: [67, 69, 71, 74, 76, 79, 81, 83, 86], grid: .25, period: 16 * 3,
  },
}

/** The first round. A gentle nebula follows every third realm; the second one ends in the grain the next dust begins with. */
export const JOURNEY: readonly RealmId[] = ['dust', 'ice', 'fire', 'calm', 'rock', 'storm', 'opera', 'calm']
export const isImprint = (id: RealmId): id is Imprint => id !== 'dust' && id !== 'calm'
