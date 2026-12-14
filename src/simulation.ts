import { chainTargets, createCreature, MAX_LEVEL, populationFor, relation, steer, type Creature, type Rank, type Relation } from './creatures'
import { isImprint, JOURNEY, REALMS, type Imprint, type RealmId } from './realms'

export const WORLD_RADIUS = 120
export const CORE_RADIUS = 9
/**
 * Passage milestones in seconds: the voice enters, the world changes under the traveller, play resumes.
 * Nothing cuts: the old life has faded by `change`, and the renderer keeps replacing the backdrop after `end`.
 */
export const PASSAGE = { voice: .5, change: 2.4, end: 5 } as const
/**
 * The opening in seconds after the first touch: the light draws in, bursts, one grain is followed, the title
 * shows, and the first realm is already alive around that grain when the last of the burst fades at `end`.
 */
export const GENESIS = { bang: 1.4, follow: 2.6, title: 4.8, birth: 8, untitle: 9.2, end: 11 } as const
/** Pressing again hurries the opening up to this many times, without skipping any of it. */
const HURRY = 3.5
const IDLE_SECONDS = 8
/** Full-value meals per level. The fifth ripens the player for the core, so the opera has time to play. */
const GROWTH = [40, 22, 15, 12, 12] as const
/** Touches per level where nothing has to be hunted. */
const GENTLE_GROWTH = 28
const FRAME = 1 / 60
/** Hit-stop frames by rank, for a bite and for the last bite. Motes never stop time. */
const HOLD_BITE = [0, 0, 3, 4, 5] as const
const HOLD_KILL = [0, 2, 4, 7, 11] as const
const HOLD_HURT = 10
/** A swallowed body stays this long while it is drawn in. */
export const REMAINS_SECONDS = .34

export type Phase = 'waiting' | 'genesis' | 'playing' | 'collapse'
export type StardustInput = { x: number; y: number; dash: boolean; active: boolean }
export type StardustEvent =
  | { type: 'eat'; rank: number; x: number; y: number; combo: number }
  /** Same-step feedback for one bite. Power runs 0–1; dx and dy point along the blow. */
  | { type: 'hit'; rank: number; x: number; y: number; dx: number; dy: number; power: number; kill: boolean }
  | { type: 'dash'; x: number; y: number; dx: number; dy: number }
  | { type: 'level'; level: number }
  | { type: 'bite'; x: number; y: number; r: number; dx: number; dy: number }
  | { type: 'burst' | 'freeze' | 'ring' | 'pulse' | 'shatter'; x: number; y: number; r: number }
  /** An arc crosses the traveller. */
  | { type: 'zap'; x: number; y: number }
  /** The current of the storm imprint jumps between two places. */
  | { type: 'chain'; x: number; y: number; toX: number; toY: number }
  | { type: 'kindle' | 'bang' | 'birth' | 'ripe' | 'collapse' | 'voice' }
  | { type: 'title'; shown: boolean }
  /** The realm changed while the traveller was moved by dx, dy; everything on screen moves along. */
  | { type: 'reveal'; dx: number; dy: number }

/** Mist slows, crystals freeze pursuers, rings are expanding fronts, a pulse is a slow front that weighs on whoever it crosses. */
export type Field = { kind: 'mist' | 'crystal' | 'ring' | 'impact' | 'pulse'; x: number; y: number; r: number; age: number; life: number; seed: number; spent?: boolean }
/** A live connection; `power` eases between 0 and 1, so arcs never snap. */
export type Arc = { a: Creature; b: Creature; power: number; seed: number }
export const pulseFront = (field: Field) => field.r * (1 - (1 - field.age / field.life) ** 1.8)
const ARC_REACH = 11

export const playerRadius = (size: number) => 1.6 ** (size - 1)
/** The body grows 1.6 times per level and the view only 1.16, so growth shows on screen: 5% to 17% of its height. */
export const viewHeight = (size: number) => 42 * 1.16 ** (size - 1)

/** Distance from a point to the stretch between two others. */
function gapTo(x: number, y: number, a: Creature, b: Creature) {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(x - a.x - dx * t, y - a.y - dy * t)
}

export function createSimulation(random: () => number = Math.random) {
  const creatures: Creature[] = []
  const fields: Field[] = []
  const remains: { creature: Creature; age: number }[] = []
  const arcs: Arc[] = []
  let events: StardustEvent[] = []
  /** Place in JOURNEY. */
  let stop = 0
  const player = {
    x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, r: 1, angle: 0,
    level: 1, growth: 0,
    /** Fed enough at the last level to enter the core. */
    ripe: false,
    /** Displayed size, easing toward level and growth. */
    size: 1,
    combo: 0, comboTime: 0, shield: 0, slow: 0, zap: 0, dashing: false, hurt: 0,
    hold: 0, flash: 0, struck: 9, strike: 0,
    /** Mouth: opens toward food, snaps shut on a bite. */
    gape: 0,
    seed: random(),
  }
  const camera = { x: 0, y: 0, px: 0, py: 0, view: viewHeight(1), pview: viewHeight(1) }
  const imprints: Imprint[] = []
  const state = {
    phase: 'waiting' as Phase, time: 0, phaseTime: 0, idle: 0, drifting: false,
    /** Light gathered in this realm, 0–1. */
    lit: 0, bloom: 0, aspect: 16 / 9, grace: 0,
    /** Seconds a new realm stays in full bloom, so it has replaced the old one before it dims. */
    linger: 0,
    /** Seconds the old body keeps folding before a gentle realm lets the whole one unfold. */
    fold: 0,
    /** Seconds since the first touch while the opening lasts, then Infinity; `hurry` is its pace. */
    genesis: Infinity, hurry: 1,
  }
  let trail = 0
  let quarry: Creature | null = null
  const emit = (event: StardustEvent) => { events.push(event) }
  const realm = () => REALMS[JOURNEY[stop]]
  const next = () => REALMS[JOURNEY[(stop + 1) % JOURNEY.length]]
  const relate = (rank: number): Relation => realm().gentle ? 'food' : relation(rank, player.level)
  const progress = () => player.level + (player.level < MAX_LEVEL ? player.growth : 0)
  /** Body size for a stage of growth; a gentle realm runs it backward, from whole to one grain. */
  const sizeFor = (stage: number) => !realm().gentle ? stage : state.fold > 0 ? 1 : MAX_LEVEL + 1 - stage
  /** A tall phone screen sees wider, so the broad level-five bodies are never cut at its sides. */
  const framing = (size: number) => viewHeight(size) * Math.max(1, .62 / state.aspect)
  const reach = () => camera.view * .5 * Math.hypot(1, state.aspect)

  function populate(everywhere: boolean) {
    const target = populationFor(realm().id, player.level)
    const inner = everywhere ? player.r * 5 : reach() + 3, outer = reach() * 1.55 + 6
    for (let rank = 0; rank < target.length; rank++) {
      let missing = target[rank] - creatures.filter(creature => creature.rank === rank).length
      let attempts = 0
      while (missing > 0 && attempts++ < 24) {
        const angle = random() * Math.PI * 2
        const safe = relate(rank) === 'threat' ? Math.max(inner, reach() * .75) : inner
        const distance = safe + random() * Math.max(2, outer - safe)
        const x = player.x + Math.cos(angle) * distance, y = player.y + Math.sin(angle) * distance
        if (Math.hypot(x, y) > WORLD_RADIUS || Math.hypot(x, y) < CORE_RADIUS * 1.8) continue
        // Motes drift in short arcs, so one pass becomes a phrase.
        const group = rank === 0 ? Math.min(missing, 5) : 1
        const bend = random() * Math.PI * 2
        for (let i = 0; i < group; i++) {
          const along = bend + i * .34
          creatures.push(createCreature(realm().id, rank as Rank, x + Math.cos(along) * i * 1.35, y + Math.sin(along) * i * 1.35, random, creatures))
        }
        missing -= group
      }
    }
  }

  /** `flowing` keeps body, speed and view as they are, so a passage has no visible jump. */
  function enterRealm(index: number, flowing = false) {
    stop = index
    creatures.length = fields.length = remains.length = arcs.length = 0
    player.hold = player.flash = player.gape = 0; player.struck = 9
    const angle = random() * Math.PI * 2
    const dx = Math.cos(angle) * 84 - player.x, dy = Math.sin(angle) * 84 - player.y
    player.x += dx; player.px += dx; player.y += dy; player.py += dy
    camera.x += dx; camera.px += dx; camera.y += dy; camera.py += dy
    player.level = 1; player.growth = 0; player.ripe = false
    player.combo = 0; player.shield = 0; player.slow = 0; player.zap = 0; player.hurt = 0
    state.bloom = 1; state.grace = 9
    state.linger = flowing ? 7.5 : 0
    state.fold = flowing && realm().gentle ? 5 : 0
    if (flowing) { state.grace = 12; return { dx, dy } }
    player.vx = player.vy = 0; player.size = sizeFor(1); player.r = playerRadius(player.size)
    camera.x = camera.px = player.x; camera.y = camera.py = player.y
    state.lit = 0
    camera.view = framing(1)
    populate(true)
    // Opens on the whole realm, then closes in on the one small traveller.
    camera.view = camera.pview = framing(MAX_LEVEL) * 1.35
    return { dx, dy }
  }

  /** Between realms the traveller keeps gliding, and the life around it thins out. */
  function glide(input: StardustInput, dt: number) {
    const pace = viewHeight(player.size) * .16, ease = 1 - Math.exp(-dt * 1.6)
    player.vx += (input.x * pace - player.vx) * ease; player.vy += (input.y * pace - player.vy) * ease
    player.x += player.vx * dt; player.y += player.vy * dt
    if (Math.hypot(player.vx, player.vy) > pace * .1) {
      const turn = Math.atan2(player.vy, player.vx) - player.angle
      player.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 2.5))
    }
    player.hold = player.flash = 0; player.struck += dt; player.gape *= Math.exp(-dt * 6)
    const around = { x: player.x, y: player.y, r: player.r, level: player.level, speed: pace, safe: true, gentle: false }
    for (const creature of creatures) {
      steer(creature, around, state.time, dt)
      creature.x += creature.vx * dt; creature.y += creature.vy * dt
    }
    for (let i = fields.length - 1; i >= 0; i--) if ((fields[i].age += dt) > fields[i].life) fields.splice(i, 1)
    connect(dt)
    remains.length = 0
  }

  /** One bite: the largest prey takes several and is knocked away in between. */
  function strike(index: number, speed: number) {
    const creature = creatures[index]
    if (creature.stun > 0 || creature.hold > 0) return
    const dx = creature.x - player.x, dy = creature.y - player.y, distance = Math.hypot(dx, dy) || 1
    const nx = dx / distance, ny = dy / distance
    const top = !realm().gentle && creature.rank === player.level - 1
    const heavy = player.dashing && imprints.includes('rock')
    let damage = !top ? 9 : heavy ? 3 : player.dashing ? 2 : 1
    if (creature.shell) {
      creature.shell = false
      // A shell takes the whole bite, unless the traveller carries stone of its own.
      if (top && !heavy) damage = 0
      emit({ type: 'shatter', x: creature.x, y: creature.y, r: creature.r })
    }
    creature.bites -= damage
    const kill = creature.bites <= 0
    const power = top ? Math.min(1, (kill ? .2 : .1) + creature.rank * (kill ? .2 : .13)) : .05 + creature.rank * .03
    const hold = !top ? 0 : (kill ? HOLD_KILL : HOLD_BITE)[creature.rank] * FRAME
    const x = creature.x - nx * creature.r * .5, y = creature.y - ny * creature.r * .5
    player.hold = Math.max(player.hold, hold)
    player.struck = 0; player.strike = Math.atan2(ny, nx); player.gape = 0
    creature.hold = hold; creature.flash = creature.rank ? 1 : 0
    creature.struck = 0; creature.strike = Math.atan2(ny, nx)
    if (creature.rank > 0) fields.push({ kind: 'impact', x, y, r: creature.r * (kill ? 1.9 : 1.2), age: 0, life: kill ? .3 : .2, seed: random() })
    emit({ type: 'hit', rank: creature.rank, x, y, dx: nx, dy: ny, power, kill })
    if (kill) { eat(index); return }
    // Released when the hit stop ends: the prey flies off, while its weight stops the player short.
    creature.vx = nx * speed * 3.4; creature.vy = ny * speed * 3.4
    creature.stun = .34
    player.vx = player.vx * .2 + nx * speed * .25; player.vy = player.vy * .2 + ny * speed * .25
  }

  function eat(index: number, chained = false) {
    const creature = creatures[index]
    creatures.splice(index, 1)
    remains.push({ creature, age: 0 })
    player.combo = player.comboTime > 0 ? player.combo + 1 : 1
    player.comboTime = 1.6
    const gap = player.level - 1 - creature.rank
    const meal = realm().gentle ? creature.rank ? 1.4 : .7 : gap <= 0 ? 1 : gap === 1 ? .45 : .15
    player.growth += meal * (chained ? .35 : 1) / (realm().gentle ? GENTLE_GROWTH : GROWTH[player.level - 1])
    if (!chained && imprints.includes('storm') && !realm().gentle) {
      const food = creatures.filter(other => other.doom === 0 && other.age >= 0 && relate(other.rank) === 'food')
      let from = creature
      chainTargets(creature, food, player.r * 5 + 4).forEach((other, i) => {
        other.doom = .12 * (i + 1)
        emit({ type: 'chain', x: from.x, y: from.y, toX: other.x, toY: other.y })
        from = other
      })
    }
    emit({ type: 'eat', rank: creature.rank, x: creature.x, y: creature.y, combo: player.combo })
    if (player.level < MAX_LEVEL && player.growth >= 1) {
      player.level++; player.growth = 0
      state.grace = Math.max(state.grace, 2.5)
      emit({ type: 'level', level: player.level })
    } else {
      player.growth = Math.min(1, player.growth)
      if (player.growth === 1 && !player.ripe) { player.ripe = true; emit({ type: 'ripe' }) }
    }
    if (imprints.includes('fire') && !realm().gentle && player.combo % 6 === 0) {
      fields.push({ kind: 'ring', x: player.x, y: player.y, r: player.r * 7, age: 0, life: .9, seed: random() })
      for (const other of creatures) {
        const dx = other.x - player.x, dy = other.y - player.y, distance = Math.hypot(dx, dy) || 1
        if (distance < player.r * 8 && relate(other.rank) === 'threat') {
          other.hunt = -5; other.vx += dx / distance * 24; other.vy += dy / distance * 24
        }
      }
      emit({ type: 'ring', x: player.x, y: player.y, r: player.r * 7 })
    }
  }

  function bite(creature: Creature) {
    const dx = player.x - creature.x, dy = player.y - creature.y, distance = Math.hypot(dx, dy) || 1
    const push = camera.view * .7
    player.vx = dx / distance * push; player.vy = dy / distance * push
    player.level = Math.max(1, player.level - 1); player.ripe = false
    player.growth = player.level === 1 ? player.growth * .5 : .35
    player.shield = 2.8; player.hurt = 1; player.combo = 0
    player.hold = HOLD_HURT * FRAME; player.flash = 1; player.struck = 0; player.strike = Math.atan2(dy, dx)
    creature.hold = HOLD_HURT * FRAME; creature.gape = 0
    fields.push({ kind: 'impact', x: player.x - dx / distance * player.r * .5, y: player.y - dy / distance * player.r * .5, r: player.r * 2.6, age: 0, life: .34, seed: random() })
    creature.hunt = -5
    emit({ type: 'bite', x: player.x, y: player.y, r: player.r, dx: dx / distance, dy: dy / distance })
  }

  /** Where the traveller wanders when nobody is steering. */
  function drift(): { x: number; y: number } {
    let tx = -player.x, ty = -player.y
    if (!player.ripe) {
      // Staying with one target stops the traveller from dithering between two.
      if (quarry && (!creatures.includes(quarry) || relate(quarry.rank) !== 'food')) quarry = null
      let best = quarry ? Math.hypot(quarry.x - player.x, quarry.y - player.y) * .45 : Infinity
      if (quarry) { tx = quarry.x - player.x; ty = quarry.y - player.y }
      for (const creature of creatures) {
        if (relate(creature.rank) !== 'food') continue
        const dx = creature.x - player.x, dy = creature.y - player.y
        const cost = Math.hypot(dx, dy) * (creature.rank === player.level - 1 || realm().gentle ? .7 : 1.4)
        if (cost < best) { best = cost; tx = dx; ty = dy; quarry = creature }
      }
    }
    const length = Math.hypot(tx, ty) || 1
    return { x: tx / length * .8, y: ty / length * .8 }
  }

  function skills(creature: Creature, dt: number) {
    if (!creature.gift || creature.gift === 'arc' || creature.frozen > 0) return
    const distance = Math.hypot(player.x - creature.x, player.y - creature.y)
    if (creature.gift === 'pulse') {
      // Radiation keeps its own slow time, whoever is near. The glow before it is the warning.
      if (creature.charge > 0) {
        creature.charge += dt / 1.3
        if (creature.charge < 1) return
        creature.charge = 0; creature.cooldown = 11 + creature.seed * 7
        fields.push({ kind: 'pulse', x: creature.x, y: creature.y, r: creature.r * 4.4, age: 0, life: 2.4, seed: random() })
        emit({ type: 'pulse', x: creature.x, y: creature.y, r: creature.r })
      } else if (creature.cooldown === 0 && distance < reach() * .9) creature.charge = .01
      return
    }
    if (creature.gift === 'mist') {
      if (creature.cooldown === 0 && distance < reach() * 1.3) {
        fields.push({ kind: 'mist', x: creature.x, y: creature.y, r: creature.r * 2.1, age: 0, life: 4.5, seed: random() })
        creature.cooldown = 1.5 + random()
      }
      return
    }
    // Startled fire creatures glow first, then push everything away.
    if (creature.charge > 0) {
      creature.charge += dt / .75
      if (creature.charge < 1) return
      creature.charge = 0; creature.cooldown = 6 + random() * 3
      const r = creature.r * 4.2
      fields.push({ kind: 'ring', x: creature.x, y: creature.y, r, age: 0, life: .8, seed: random() })
      emit({ type: 'burst', x: creature.x, y: creature.y, r })
      if (distance < r) {
        const push = camera.view * .5 * (1 - distance / r * .5)
        player.vx += (player.x - creature.x) / (distance || 1) * push
        player.vy += (player.y - creature.y) / (distance || 1) * push
      }
    } else if (creature.cooldown === 0 && distance < creature.r * 2.4 + player.r) creature.charge = .01
  }

  /** Neighbours with a charge hold on to the nearest of their kind; crossing the line of a stronger pair stings. */
  function connect(dt: number) {
    const charged = creatures.filter(creature => creature.gift === 'arc' && creature.age >= 0 && creature.frozen <= 0)
    const held = new Set<Arc>()
    for (const a of charged) {
      let nearest: Creature | null = null, best = ARC_REACH
      for (const b of charged) {
        const distance = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r
        if (a !== b && distance < best) { best = distance; nearest = b }
      }
      if (!nearest) continue
      const other = nearest
      let arc = arcs.find(entry => (entry.a === a && entry.b === other) || (entry.a === other && entry.b === a))
      if (!arc) { arc = { a, b: other, power: 0, seed: random() }; arcs.push(arc) }
      held.add(arc)
    }
    for (let i = arcs.length - 1; i >= 0; i--) {
      const arc = arcs[i]
      arc.power += (Number(held.has(arc)) - arc.power) * (1 - Math.exp(-dt * 2.4))
      if ((!held.has(arc) && arc.power < .04) || !creatures.includes(arc.a) || !creatures.includes(arc.b)) arcs.splice(i, 1)
    }
  }

  function play(input: StardustInput, dt: number) {
    state.idle = input.active ? 0 : state.idle + dt
    state.drifting = state.idle > IDLE_SECONDS
    state.grace = Math.max(0, state.grace - dt)
    if (state.linger <= 0) state.bloom *= Math.exp(-dt * .34)
    // Hit stop is local: only the two bodies pause, never the realm or the score.
    const own = player.hold > 0 ? 0 : dt
    player.hold = Math.max(0, player.hold - dt)
    player.flash = Math.max(0, player.flash - dt / .08)
    player.struck += own
    const goal = state.drifting ? drift() : input
    const strength = Math.min(1, Math.hypot(goal.x, goal.y))
    const speed = viewHeight(player.size) * .36
    const dashing = !state.drifting && input.dash && strength > .05
    if (dashing && !player.dashing && player.hold <= 0) {
      const nx = goal.x / strength, ny = goal.y / strength
      player.vx += nx * speed * .9; player.vy += ny * speed * .9
      emit({ type: 'dash', x: player.x, y: player.y, dx: nx, dy: ny })
    }
    player.dashing = dashing
    player.slow = Math.max(0, player.slow - dt * 2)
    player.zap = Math.max(0, player.zap - dt)
    const pace = speed * (player.dashing ? 1.75 : 1) * (1 - .45 * player.slow)
    const ease = 1 - Math.exp(-own * (player.hurt > .4 ? 1.5 : 4.6))
    player.vx += (goal.x * pace - player.vx) * ease
    player.vy += (goal.y * pace - player.vy) * ease
    player.x += player.vx * own; player.y += player.vy * own
    if (player.dashing) player.growth = Math.max(0, player.growth - dt * .035)
    if (strength > .05) {
      const target = Math.atan2(player.vy, player.vx)
      player.angle += Math.atan2(Math.sin(target - player.angle), Math.cos(target - player.angle)) * (1 - Math.exp(-dt * 5))
    }
    player.comboTime = Math.max(0, player.comboTime - dt)
    player.shield = Math.max(0, player.shield - dt)
    player.hurt = Math.max(0, player.hurt - dt * 1.4)

    const fromCore = Math.hypot(player.x, player.y) || 1
    if (fromCore > WORLD_RADIUS) {
      const pull = (fromCore - WORLD_RADIUS) * dt * 3
      player.x -= player.x / fromCore * pull; player.y -= player.y / fromCore * pull
    }
    if (player.ripe) {
      if (fromCore < 55) {
        const pull = (1 - fromCore / 55) * 20 * dt
        player.x -= player.x / fromCore * pull; player.y -= player.y / fromCore * pull
      }
      if (fromCore < CORE_RADIUS * .8) {
        state.phase = 'collapse'; state.phaseTime = 0
        emit({ type: 'collapse' })
        return
      }
    } else if (fromCore < CORE_RADIUS + player.r * 1.5) {
      const push = (CORE_RADIUS + player.r * 1.5 - fromCore) * dt * 6
      player.x += player.x / fromCore * push; player.y += player.y / fromCore * push
    }

    if (player.dashing && imprints.includes('ice') && (trail += dt) > .13) {
      trail = 0
      fields.push({ kind: 'crystal', x: player.x - player.vx * .05, y: player.y - player.vy * .05, r: player.r * .9, age: 0, life: 2.6, seed: random() })
    }

    const safe = state.drifting || state.grace > 0 || player.shield > 0
    const surroundings = { x: player.x, y: player.y, r: player.r, level: player.level, speed, safe, gentle: Boolean(realm().gentle) }
    const limit = reach() * 1.9 + 12
    let appetite = 0
    for (let i = creatures.length - 1; i >= 0; i--) {
      const creature = creatures[i]
      steer(creature, surroundings, state.time, dt)
      if (creature.age < 0) continue
      skills(creature, dt)
      const dx = player.x - creature.x, dy = player.y - creature.y
      const distance = Math.hypot(dx, dy) || 1
      const kind = relate(creature.rank)
      if (kind === 'food') {
        const pull = player.r * 2 + creature.r
        appetite = Math.max(appetite, 1 - Math.max(0, distance - creature.r * .5 - player.r) / (player.r * 1.6))
        if (distance < pull && creature.hold <= 0 && creature.stun <= 0 && player.hold <= 0) {
          const draw = (1 - distance / pull) * speed * 1.5 * dt
          creature.x += dx / distance * draw; creature.y += dy / distance * draw
        }
        if (distance < player.r * .95 + creature.r * .5) {
          const count = creatures.length
          strike(i, speed)
          if (creatures.length < count) continue
        }
      } else if (kind === 'threat' && !safe && creature.frozen <= 0 && distance < creature.r * .8 + player.r * .5) bite(creature)
      if (creature.hold <= 0) { creature.x += creature.vx * dt; creature.y += creature.vy * dt }
      const centre = Math.hypot(creature.x, creature.y) || 1
      // Everything stays where the player can reach it: off the core, inside the rim.
      const near = CORE_RADIUS + player.r * 2 + creature.r, rim = WORLD_RADIUS - creature.r
      if (centre < near || centre > rim) {
        const correction = ((centre < near ? near : rim) - centre) * Math.min(1, dt * 4) / centre
        creature.x += creature.x * correction; creature.y += creature.y * correction
      }
      if (distance > limit) creatures.splice(i, 1)
    }

    // Beings the current has reached go one after another.
    for (const creature of creatures.filter(entry => entry.doom > 0)) {
      if ((creature.doom -= dt) > 0) continue
      creature.doom = 0; creature.hold = .05; creature.flash = 1
      const index = creatures.indexOf(creature)
      if (index >= 0) eat(index, true)
    }
    connect(dt)
    if (!safe && player.zap <= 0) {
      const arc = arcs.find(({ a, b, power }) => power > .6 && relate(Math.max(a.rank, b.rank)) !== 'food' && gapTo(player.x, player.y, a, b) < player.r * .5)
      if (arc) {
        const pace = Math.hypot(player.vx, player.vy) || 1
        player.vx = -player.vx / pace * speed * .9; player.vy = -player.vy / pace * speed * .9
        player.slow = 1; player.zap = 1.6; player.flash = .6; player.combo = 0
        emit({ type: 'zap', x: player.x, y: player.y })
      }
    }

    player.gape += (Math.max(0, appetite) - player.gape) * (1 - Math.exp(-own * 14))
    for (let i = remains.length - 1; i >= 0; i--) {
      const rest = remains[i]
      // The body hangs for the hit stop, then is drawn into the mouth.
      if (rest.creature.hold > 0) { rest.creature.hold -= dt; rest.creature.flash = Math.max(0, rest.creature.flash - dt / .07); continue }
      rest.age += dt; rest.creature.struck += dt
      const pull = 1 - Math.exp(-dt * 13)
      rest.creature.x += (player.x - rest.creature.x) * pull; rest.creature.y += (player.y - rest.creature.y) * pull
      if (rest.age > REMAINS_SECONDS) remains.splice(i, 1)
    }

    for (let i = fields.length - 1; i >= 0; i--) {
      const field = fields[i]
      field.age += dt
      if (field.age > field.life) { fields.splice(i, 1); continue }
      if (field.kind === 'mist' && !state.drifting && Math.hypot(player.x - field.x, player.y - field.y) < field.r + player.r * .3) {
        player.slow = Math.min(1, player.slow + dt * 5)
      } else if (field.kind === 'pulse' && !field.spent && !safe) {
        if (Math.abs(Math.hypot(player.x - field.x, player.y - field.y) - pulseFront(field)) < player.r * .6) {
          field.spent = true
          player.slow = 1; player.growth = Math.max(0, player.growth - .04)
        }
      } else if (field.kind === 'crystal') {
        for (const creature of creatures) {
          if (creature.frozen <= 0 && relate(creature.rank) === 'threat'
            && Math.hypot(creature.x - field.x, creature.y - field.y) < creature.r + field.r) {
            creature.frozen = 3
            emit({ type: 'freeze', x: creature.x, y: creature.y, r: creature.r })
          }
        }
      }
    }
    if (fields.length > 40) fields.splice(0, fields.length - 40)
    populate(false)
  }

  function step(input: StardustInput, dt: number) {
    state.time += dt
    state.linger = Math.max(0, state.linger - dt)
    player.px = player.x; player.py = player.y
    camera.px = camera.x; camera.py = camera.y; camera.pview = camera.view
    for (const creature of creatures) { creature.px = creature.x; creature.py = creature.y }
    for (const { creature } of remains) { creature.px = creature.x; creature.py = creature.y }
    if (state.phase === 'waiting') return
    if (state.genesis < Infinity) {
      const before = state.genesis, hurried = input.dash && before > GENESIS.bang + .6 && state.phase === 'genesis'
      state.hurry += ((hurried ? HURRY : 1) - state.hurry) * (1 - Math.exp(-dt * 3))
      state.genesis += dt * state.hurry
      const passed = (at: number) => before < at && state.genesis >= at
      if (passed(GENESIS.bang)) emit({ type: 'bang' })
      if (passed(GENESIS.title)) emit({ type: 'title', shown: true })
      if (passed(GENESIS.untitle)) emit({ type: 'title', shown: false })
      if (passed(GENESIS.birth)) {
        state.phase = 'playing'; state.idle = 0
        enterRealm(stop)
        // The first life starts in near darkness, at the distance the opening leaves it; later realms open in full bloom.
        state.bloom = .2; state.grace = 12
        camera.view = camera.pview = framing(1) * 1.2
        emit({ type: 'birth' })
      }
      if (state.genesis >= GENESIS.end) state.genesis = Infinity
      if (state.phase === 'genesis') return
    }
    if (state.phase === 'collapse') {
      const before = state.phaseTime
      state.phaseTime += dt
      const passed = (at: number) => before < at && state.phaseTime >= at
      glide(input, dt)
      if (passed(PASSAGE.voice)) emit({ type: 'voice' })
      if (passed(PASSAGE.change)) {
        const gained = realm().id
        if (isImprint(gained) && !imprints.includes(gained)) imprints.push(gained)
        if (imprints.length > 3) imprints.shift()
        emit({ type: 'reveal', ...enterRealm((stop + 1) % JOURNEY.length, true) })
      }
      if (state.phaseTime >= PASSAGE.end) {
        state.phase = 'playing'; state.idle = 0
        populate(true)
        // New life surfaces one by one instead of all at once.
        for (const creature of creatures) creature.age = -random() * 5
      }
    } else play(input, dt)

    state.fold = Math.max(0, state.fold - dt)
    const stage = progress(), size = sizeFor(stage)
    // After a passage the body folds back into dust slowly, and in a gentle realm it unfolds as slowly.
    player.size += (size - player.size) * (1 - Math.exp(-dt * (state.bloom > .15 && (size < player.size || realm().gentle) ? .6 : 2.2)))
    player.r = playerRadius(player.size)
    state.lit += ((stage - 1) / (MAX_LEVEL - 1) - state.lit) * (1 - Math.exp(-dt * 1.1))
    camera.view += (framing(player.size) - camera.view) * (1 - Math.exp(-dt * (state.bloom > .15 ? .85 : 1.5)))
    const follow = 1 - Math.exp(-dt * 3.6)
    camera.x += (player.x + player.vx * .16 - camera.x) * follow
    camera.y += (player.y + player.vy * .16 - camera.y) * follow
  }

  enterRealm(0)
  return {
    player, camera, creatures, remains, fields, arcs, imprints, state, step, realm, next, relate,
    drain() { const list = events; events = []; return list },
    begin() {
      if (state.phase !== 'waiting') return
      state.phase = 'genesis'; state.genesis = 0; state.hurry = 1
      emit({ type: 'kindle' })
    },
    /** Debug entry points only. */
    jump(realmId: RealmId, level: number) {
      state.phase = 'playing'; state.genesis = Infinity
      enterRealm(JOURNEY.indexOf(realmId))
      player.level = Math.min(MAX_LEVEL, Math.max(1, level)); player.size = sizeFor(player.level)
      player.r = playerRadius(player.size); camera.view = framing(player.size)
      state.bloom = 0; state.lit = (player.level - 1) / (MAX_LEVEL - 1)
      creatures.length = 0
      populate(true)
    },
  }
}

export type Simulation = ReturnType<typeof createSimulation>
