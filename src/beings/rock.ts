import { add, bump, FAINT, FLAP, flat, JAW, lerp, PULSE, ROLL, round, scatter, SECOND, SOFT, TAU, times, TINT, WHEEL, WHITE, type Beings, type Move, type Painter, type Vec } from '../strokes'

/** Corners of a regular outline around the body axis. */
const hoop = (sides: number, r: number, x: number, turn = 0) => Array.from({ length: sides }, (_, i) => round(turn + i / sides * TAU, r, x))
/** An elongated crystal seen from the side, from `root` to its tip. */
const shard = (root: Vec, way: Vec, across: Vec, wide: number): Vec[] => [root, add(add(root, way, .3), across, wide), add(root, way), add(add(root, way, .3), across, -wide)]

// Straight edges, facets and gaps with light behind them.
export const beings = {
  pebble({ poly, orb }) {
    poly([flat(.3, .95), flat(2.2, .8), flat(4.4, .9)], { width: .06, move: [WHEEL, .2, 0, 0] })
    orb([0, 0, 0], .22)
  },
  chip({ poly, orb }) {
    const spin: Move = [ROLL, .7, 0, 0]
    poly([[1, 0, 0], [0, .42, 0], [-1, 0, 0], [0, -.42, 0]], { width: .055, move: spin })
    poly([[1, 0, 0], [0, 0, .42], [-1, 0, 0], [0, 0, -.42]], { width: .035, skin: SECOND, move: spin })
    orb([0, 0, 0], .16)
  },
  geode({ poly, orb, thread }) {
    // Plain outside, bright teeth within.
    poly(Array.from({ length: 7 }, (_, i) => flat(i / 7 * TAU, 1 + .12 * scatter(i))), { width: .045, move: [WHEEL, .1, 0, 0] })
    times(14, (i, a) => thread(2, t => flat(a, .88 - t * (.28 + .26 * scatter(i + 5))), t => .07 * (1 - t) + .006, { skin: i % 2 ? SECOND : TINT, move: [WHEEL, .1, 0, 0] }))
    orb([0, 0, 0], .2)
  },
  prism({ poly, orb }) {
    const spin: Move = [ROLL, .42, 0, 0], front = hoop(3, .62, .95), back = hoop(3, .62, -1)
    poly(front, { width: .035, move: spin }); poly(back, { width: .03, skin: SECOND, move: spin })
    times(3, i => poly([front[i], back[i]], { closed: false, width: .026, skin: SOFT, move: spin }))
    times(3, i => orb([.6 - i * .6, 0, 0], .13 - i * .02, i === 1 ? SECOND : WHITE))
  },
  burr({ thread, orb }) {
    // A quiet thing that grew points so as to be left alone.
    times(18, i => {
      const x = 1 - 2 * (i + .5) / 18, a = i * 2.39996, r = Math.sqrt(1 - x * x), spin: Move = [ROLL, .3, 0, 0]
      thread(2, t => round(a, r * (.36 + t * .78), x * (.36 + t * .78)), t => .05 * (1 - t) + .008, { skin: i % 3 ? TINT : SECOND, move: spin })
      orb(round(a, r * 1.16, x * 1.16), .035, WHITE, spin)
    })
    orb([0, 0, 0], .3)
  },
  strata({ poly, orb }) {
    // Ages of stone, each turned a little from the last.
    times(8, i => {
      const t = i / 7
      poly(hoop(6, .42 + .5 * bump(t * .8 + .14), .95 - t * 2.3, i * .22), { width: .036 - .014 * t, skin: i % 3 ? [0, .95 - .35 * t] : SECOND, move: [ROLL, .12, i * .1, 0] })
    })
    times(4, i => orb([.6 - i * .52, 0, 0], .11, i % 2 ? SECOND : WHITE))
  },
  shellback({ thread, poly, orb, hair, both }) {
    // Plates ride on the light and never touch it.
    times(6, i => {
      const x = .85 - i * .4, r = .88 * bump(i / 7 + .16)
      const arch = (t: number) => round(lerp(-1.45, 1.45, t) + Math.PI / 2, r, x - .3 * Math.abs(t - .5))
      thread(16, arch, t => .13 * bump(t * .8 + .1) + .01, { veil: true, skin: [i % 2 ? 1 : 0, 1.1], move: [PULSE, .2, -i * .6, 0] })
      poly([arch(.08), [x - .42, 0, r * .5], arch(.92)], { closed: false, width: .014, skin: SOFT, move: [PULSE, .2, -i * .6, 0] })
    })
    times(5, i => orb([.8 - i * .44, 0, -.05], .13 - i * .014, i % 2 ? SECOND : WHITE))
    both(side => hair([-1.2, .16 * side, 0], [-1, .2 * side, 0], 1.1, { phase: side, width: .024 }))
  },
  cluster({ poly, orb }) {
    // Crystals that all point away from the same thought.
    times(9, i => {
      const a = lerp(-1.35, 1.35, i / 8), long = 1.15 + .75 * scatter(i + 2), out: Vec = [-Math.cos(a) * long, Math.sin(a) * long, .5 * (scatter(i + 11) - .5)]
      poly(shard([.5, 0, 0], out, [Math.sin(a), Math.cos(a), 0], .1 + .05 * scatter(i)), { width: .022, skin: i % 2 ? SECOND : TINT, move: [PULSE, .1, i * .8, 0] })
      orb(add([.5, 0, 0], out), .05, WHITE, [PULSE, .1, i * .8, 0])
    })
    orb([.6, 0, 0], .24)
  },
  monolith({ poly, orb }) {
    // Doors standing in a row, with nothing on either side.
    times(7, i => {
      const x = 1.2 - i * .62, high = 1.05 - .1 * Math.abs(i - 2), wide = .4 - .035 * i, lift = .1 * Math.sin(i * 1.9), turn: Move = [ROLL, .1, i * .42, 0]
      poly([[x, wide, high + lift], [x, -wide, high + lift], [x - .1, -wide, -high * .7 + lift], [x - .1, wide, -high * .7 + lift]], { width: .032 - .002 * i, skin: i % 2 ? SECOND : TINT, move: turn })
      orb([x, 0, 0], .11 - i * .009, i % 3 ? SECOND : WHITE)
    })
  },
  fissure({ poly, orb, thread, both }) {
    // A crack swims by; the stone around it is missing.
    const edge = (i: number, side: number): Vec => [1.4 - i * .36, side * (.1 + .62 * bump(i / 11 + .06) * (.65 + .6 * scatter(i + side * 7))), .12 * (scatter(i + 3) - .5)]
    both(side => {
      poly(Array.from({ length: 12 }, (_, i) => edge(i, side)), { closed: false, width: .042, move: (_, p) => [JAW, p[0] > 0 ? .5 * side : 0, 0, -.4] })
      times(5, i => { const at = edge(i * 2 + 1, side); thread(2, t => add(at, [-.16 * t, side * (.2 + .34 * scatter(i + 40)) * t, 0]), t => .03 * (1 - t) + .006, { skin: SECOND }) })
    })
    times(10, i => orb([1.1 - i * .36, .06 * Math.sin(i * 2), 0], .05 + .11 * bump(i / 10 + .08), i % 3 ? i % 2 ? TINT : SECOND : WHITE, [PULSE, .1, -i * .5, 0]))
  },
  quarry({ poly, orb, hair }) {
    // Broken pieces keep the shape of the ring they came from.
    times(9, (i, a) => {
      const far = 1.12 + .1 * scatter(i), spin: Move = [WHEEL, .14, 0, 0], c = flat(a, far), out = flat(a, .26), side = flat(a + Math.PI / 2, .24 + .08 * scatter(i + 6))
      poly([add(c, out), add(c, side), add(c, out, -1), add(c, side, -1)].map((p, k) => add(p, [0, 0, .16 * (k % 2 ? 1 : -1)])), { width: .03, skin: i % 3 ? TINT : SECOND, move: spin })
      orb(c, .06, i % 3 ? SECOND : WHITE, spin)
    })
    poly(hoop(5, .42, 0), { width: .022, skin: SOFT, move: [ROLL, .5, 0, 0] })
    orb([0, 0, 0], .2)
    for (const y of [-.35, .35]) hair([-1.15, y, 0], [-1, y * .3, 0], 1.7, { phase: y * 5, width: .02, sway: .1 })
  },
  mountain({ poly, orb, thread, both }) {
    // Guardian: a mountain that let go of the ground.
    const r = (t: number) => .24 + 1 * bump(t * .78 + .12) ** .9, x = (t: number) => 1.5 - t * 4.4
    times(9, i => { const t = i / 8; poly(hoop(7, r(t), x(t), i * .18), { width: .034 - .016 * t, skin: i % 3 ? [0, .75] : TINT, move: [ROLL, .045, i * .06, 0] }) })
    // Ridges run from layer to layer.
    times(7, (_, a) => poly(Array.from({ length: 9 }, (_, i) => round(a + i * .18, r(i / 8), x(i / 8))), { closed: false, width: .012, skin: FAINT, move: [ROLL, .045, 0, 0] }))
    times(9, i => orb([x((i + .4) / 9), 0, 0], .17 - i * .011, i % 2 ? SECOND : WHITE))
    both(side => {
      times(6, i => {
        const root: Vec = [.75 - i * .55, side * (r((i + 1) / 8) + .12), 0], long = 1.25 - .13 * i
        poly(shard(root, [-.75 * long, side * long, .2], [.8, side * .6, 0], .13), { width: .024, skin: i % 2 ? SECOND : TINT, move: [FLAP, .2, -i * .5, 0] })
        orb(add(root, [-.75 * long, side * long, .2]), .06, WHITE, [FLAP, .2, -i * .5, 0])
      })
      thread(4, t => [1.5 + .8 * t, side * (.12 + .5 * bump(t * .86 + .12)), 0], t => .08 * bump(t * .9 + .1) + .006, { veil: true, skin: WHITE, move: [JAW, .8 * side, 0, 1.4] })
    })
  },
} satisfies Beings

/** Splitting: the shell keeps breaking and shows more light. Shards, a cracked sphere, floating plates, an open geode. */
export function route({ poly, bolt, orb, thread, both, during }: Painter) {
  during(1.4, 3.4, () => times(5, (i, a) => {
    const spin: Move = [WHEEL, .1, 0, 0], c = flat(a, .86)
    poly([add(c, flat(a, .22)), add(c, flat(a + 1.9, .2)), add(c, flat(a + 3.6, .2))], { width: .026, skin: i % 2 ? SECOND : TINT, move: spin })
  }))
  during(2.2, 99, () => {
    // Two belts of corners joined by cracks make the sphere.
    const front = hoop(5, .78, .42), back = hoop(5, .78, -.42, TAU / 10), turn: Move = [ROLL, .12, 0, 0]
    poly(front, { width: .02, move: turn }); poly(back, { width: .02, move: turn })
    times(5, i => {
      poly([front[i], back[i], front[(i + 1) % 5]], { closed: false, width: .014, skin: SOFT, move: turn })
      bolt(front[i], [.94, 0, 0], .05, i * 9, { corners: 4, width: .012, skin: SECOND, move: turn })
      bolt(back[i], [-.94, 0, 0], .05, i * 9 + 4, { corners: 4, width: .012, skin: SECOND, move: turn })
    })
    both(side => thread(4, t => [.66 + .6 * t, side * (.06 + .4 * bump(t * .86 + .12)), 0], t => .05 * bump(t * .9 + .1) + .005, { veil: true, skin: WHITE, move: [JAW, .75 * side, 0, .55] }))
  })
  during(3.15, 99, () => times(10, (i, a) => {
    // Plates drift off the sphere and keep its curve.
    const far = 1.42 + .12 * scatter(i), lift = i % 2 ? .42 : -.42, spin: Move = [WHEEL, i % 2 ? .08 : -.06, 0, 0], at = (turn: number, reach: number, z: number) => flat(a + turn, reach, z)
    poly([at(-.2, far, lift - .1), at(0, far + .12, lift + .16), at(.22, far, lift + .04), at(.05, far - .1, lift - .2)], { width: .022, skin: i % 3 ? TINT : SECOND, move: spin })
    orb(at(.02, far, lift), .035, WHITE, spin)
  }))
  during(4.15, 99, () => {
    both(side => {
      // The geode opens: two half shells lean back, lined with crystals.
      const open: Move = [FLAP, .16, 0, 0], rim = (t: number): Vec => { const a = lerp(-.6, 2.5, t); return [.15 + Math.cos(a) * 1.75, side * (.75 + Math.sin(a) * 1.25), .2 * Math.sin(a)] }
      const corners = Array.from({ length: 8 }, (_, i) => rim(i / 7))
      poly(corners, { closed: false, width: .034, move: open })
      poly(corners.map(p => add(p, [p[0] * .13, side * .16, .1])), { closed: false, width: .016, skin: SOFT, move: open })
      times(13, i => {
        const root = rim((i + .5) / 13), inward: Vec = [-(root[0] - .15) * (.22 + .2 * scatter(i)), -(root[1] - side * .6) * (.22 + .2 * scatter(i)), 0]
        thread(2, t => add(root, inward, t), t => .055 * (1 - t) + .006, { skin: i % 2 ? SECOND : WHITE, move: open })
      })
    })
    times(7, i => { const x = -1.15 - i * .36; poly(hoop(5, .26 * (1 - i * .1), x, i * .3), { width: .018, skin: i % 2 ? SECOND : TINT, move: [ROLL, .25, i * .4, 0] }); orb([x, 0, 0], .05 - i * .004) })
  })
}
