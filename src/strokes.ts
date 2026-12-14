/**
 * Beings drawn with light: threads, rings, orbs and thin veils, never skin.
 * Rest pose in body radii: x runs toward the head, y to the left and z to the back.
 * The vertex shader lays x along the living spine and turns every stroke toward the viewer.
 */
export type Vec = readonly [number, number, number]
/** Tone (0 relation tint, 1 second color, 2 white light) and brightness. */
export type Skin = readonly [number, number]
/** Kind, weight, phase and lag of a moving part. */
export type Move = readonly [number, number, number, number]
export type Vary<T> = T | ((t: number, at: Vec) => T)
export type Style = { skin?: Vary<Skin>; move?: Vary<Move>; veil?: boolean }

export const VERTEX_FLOATS = 18
export const TAU = Math.PI * 2
const LINE = 0, ORB = 1, VEIL = 2
export const FLAP = 1, RIPPLE = 2, PULSE = 3, JAW = 5, TRAIL = 6, ROLL = 7, WHEEL = 8
export const STILL: Move = [0, 0, 0, 0]
export const THIN = .022

export const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: Vec): Vec => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const bump = (t: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, t)))
const at = <T>(value: Vary<T>, t: number, point: Vec) => typeof value === 'function' ? (value as (t: number, at: Vec) => T)(t, point) : value
export const times = (count: number, make: (i: number, turn: number) => void) => { for (let i = 0; i < count; i++) make(i, i / count * TAU) }
/** A fixed random number from 0 to 1, so every drawing is repeatable. */
export const scatter = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
/** A direction around the body axis. */
export const round = (a: number, r = 1, x = 0): Vec => [x, Math.cos(a) * r, Math.sin(a) * r]
/** A direction in the plane of the back, which always half faces the viewer. */
export const flat = (a: number, r = 1, z = 0): Vec => [Math.cos(a) * r, Math.sin(a) * r, z]

export function painter() {
  const vertices: number[] = [], indices: number[] = []
  /** Levels between which the strokes being drawn exist; only the traveller grows. */
  let born = -9, gone = 99
  const during = (from: number, until: number, make: () => void) => { born = from; gone = until; make(); born = -9; gone = 99 }
  const push = (point: Vec, tangent: Vec, across: number, along: number, width: number, kind: number, skin: Skin, move: Move) => {
    vertices.push(...point, ...tangent, across, along, width, kind, ...skin, ...move, born, gone)
  }
  const corners = (base: number) => { indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3) }

  /** One stroke along a path. A veil is a wide, nearly clear stroke with lit edges. */
  function thread(steps: number, path: (t: number) => Vec, width: number | ((t: number) => number) = THIN, { skin = [0, 1], move = STILL, veil = false }: Style = {}) {
    const base = vertices.length / VERTEX_FLOATS
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, point = path(t), tangent = unit(add(path(t + .002), path(t - .002), -1))
      for (const across of [-1, 1]) push(point, tangent, across, t, typeof width === 'number' ? width : Math.max(.001, width(t)), veil ? VEIL : LINE, at(skin, t, point), at(move, t, point))
    }
    for (let i = 0; i < steps; i++) corners(base + i * 2)
  }

  /** A hoop around `axis`; `arc` below 1 leaves it open. */
  function ring(centre: Vec, radius: number, axis: Vec = [1, 0, 0], style: Style & { width?: number | ((t: number) => number); arc?: number; from?: number } = {}) {
    const ahead = unit(axis), side = unit(cross(Math.abs(ahead[2]) > .9 ? [1, 0, 0] : [0, 0, 1], ahead)), top = cross(ahead, side)
    const { arc = 1, from = 0 } = style
    thread(Math.max(14, Math.round((18 + radius * 30) * arc)), t => {
      const a = from + t * TAU * arc
      return add(add(centre, side, Math.cos(a) * radius), top, Math.sin(a) * radius)
    }, style.width ?? THIN, style)
  }

  function orb(centre: Vec, radius: number, skin: Skin = [2, 1], move: Vary<Move> = STILL) {
    const base = vertices.length / VERTEX_FLOATS
    for (const along of [-1, 1]) for (const across of [-1, 1]) push(centre, [1, 0, 0], across, along, radius, ORB, skin, at(move, 0, centre))
    corners(base)
  }

  /** A trailing hair that sways more toward its tip. Returns the tip and its motion. */
  function hair(root: Vec, direction: Vec, length: number, style: { curl?: Vec; sway?: number; phase?: number; skin?: Skin; width?: number; veil?: boolean; steps?: number } = {}) {
    const { curl = [0, 0, 0], sway = .16, phase = 0, skin = [0, .8], width = THIN, veil = false, steps = 18 } = style, out = unit(direction)
    const path = (t: number) => add(add(root, out, t * length), curl, t * t * length)
    const move = (t: number): Move => [TRAIL, sway * t ** 1.4 * length, phase, t * 3]
    thread(steps, path, veil ? t => width * bump(t * .86 + .1) : t => width * (1 - .6 * t), { skin, move, veil })
    return { tip: path(1), move: move(1) }
  }
  /** Straight strokes through `points`. */
  function poly(points: readonly Vec[], { closed = true, width = THIN, ...style }: Style & { closed?: boolean; width?: number } = {}) {
    const sides = closed ? points.length : points.length - 1
    thread(sides * 2, t => {
      const u = Math.min(sides, Math.max(0, t * sides)), i = Math.min(sides - 1, Math.floor(u))
      const a = points[i], b = points[(i + 1) % points.length]
      return [lerp(a[0], b[0], u - i), lerp(a[1], b[1], u - i), lerp(a[2], b[2], u - i)]
    }, width, style)
  }
  /** A frozen discharge from `a` to `b`: `jag` is how far its corners stray. */
  function bolt(a: Vec, b: Vec, jag: number, seed: number, { corners: count = 6, ...style }: Style & { corners?: number; width?: number } = {}) {
    poly(Array.from({ length: count + 1 }, (_, i) => {
      const stray = i % count ? jag : 0, p: Vec = [lerp(a[0], b[0], i / count), lerp(a[1], b[1], i / count), lerp(a[2], b[2], i / count)]
      return add(p, [scatter(seed + i) - .5, scatter(seed + i + 31) - .5, scatter(seed + i + 67) - .5], stray * 2)
    }), { closed: false, ...style })
  }
  const both = (make: (side: 1 | -1) => void) => { make(1); make(-1) }
  return { vertices, indices, thread, poly, bolt, ring, orb, hair, both, during }
}
export type Painter = ReturnType<typeof painter>

export const WHITE: Skin = [2, 1], SOFT: Skin = [0, .55], TINT: Skin = [0, 1], SECOND: Skin = [1, .9], FAINT: Skin = [0, .3]

/** The drawings of one realm, by species. */
export type Beings = Record<string, (p: Painter) => void>
