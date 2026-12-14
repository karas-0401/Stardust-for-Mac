import { add, bump, FAINT, FLAP, flat, lerp, PULSE, ROLL, round, scatter, SECOND, SOFT, TAU, times, TINT, TRAIL, WHEEL, WHITE, type Beings, type Move, type Painter, type Vec } from '../strokes'

const BREATH: Move = [PULSE, .16, 0, 0]

// Almost nothing: one gesture each, and room around it.
export const beings = {
  dew({ orb, ring }) { orb([0, 0, 0], .3); ring([0, 0, 0], .75, [.3, 0, 1], { width: .028, skin: SOFT, arc: .6 }) },
  fluff({ orb, thread }) {
    orb([-.5, 0, 0], .14)
    times(7, i => { const a = lerp(-.9, .9, i / 6), tip: Vec = [Math.cos(a) * 1.05 - .35, Math.sin(a) * .95, 0]; thread(4, t => [lerp(-.45, tip[0], t), tip[1] * t, 0], .022, { skin: SOFT }); orb(tip, .07, WHITE) })
  },
  bubble({ ring, orb }) {
    ring([0, 0, 0], .95, [0, .3, 1], { width: .03, move: [ROLL, .12, 0, 0] }); ring([0, 0, 0], .95, [1, .2, .3], { width: .013, skin: SOFT, move: [ROLL, .12, 0, 0] })
    orb([.3, .35, .4], .14, WHITE, [ROLL, .12, 0, 0])
  },
  feather({ thread, orb }) {
    const spine = (t: number): Vec => [1.1 - t * 2.6, .3 * Math.sin(t * 2.6), 0], move = (t: number): Move => [TRAIL, .16 * t * t, 0, t]
    thread(24, spine, t => .028 * (1 - t) + .006, { move }); orb(spine(0), .14)
    times(9, i => { const t = .12 + i * .085, root = spine(t), long = .55 * bump(t * .9 + .08); for (const side of [1, -1]) thread(8, u => add(root, [-.5 * u * long - .1 * u, side * long * u, 0]), u => .035 * bump(u * .8 + .14), { veil: true, skin: [i % 2, .85], move: move(t) }) })
  },
  leaflight({ thread, orb }) {
    // Two curves that close on nothing; the light has already moved on to the tip.
    for (const side of [1, -1]) thread(22, t => [1.1 - t * 2.3, side * .62 * bump(t) ** 1.3, 0], t => .07 * bump(t) + .008, { veil: true, skin: [side > 0 ? 0 : 1, 1.2], move: [FLAP, .3, 0, 0] })
    thread(12, t => [1 - t * 2.2, 0, 0], .012, { skin: FAINT }); orb([1.2, 0, 0], .15); orb([-1.2, 0, 0], .07, SECOND)
  },
  lotus({ thread, orb }) {
    for (const [count, long, lift, speed] of [[6, 1.25, .1, .04], [6, .85, .45, -.04]]) times(count, (i, a) => {
      const turn = a + lift, spin: Move = [WHEEL, speed, 0, 0]
      for (const side of [1, -1]) thread(16, t => add(flat(turn, .15 + t * long, lift * t * t), flat(turn + Math.PI / 2, side * .24 * bump(t))), .018, { skin: i % 2 ? SECOND : TINT, move: spin })
      orb(flat(turn, .15 + long, lift), .05, WHITE, spin)
    })
    orb([0, 0, .1], .2)
  },
  ripple({ ring, orb }) {
    // Something fell in, long ago.
    times(5, i => ring([0, 0, 0], .3 + i * .27, [.1, 0, 1], { width: .034 - .006 * i, skin: [i % 2, 1 - .16 * i], move: [PULSE, .22, -i * .9, 0] }))
    orb([0, 0, 0], .15)
  },
  lull({ thread, orb }) {
    // A hammock of light, rocking.
    times(5, i => { const deep = .35 + i * .28, sway: Move = [FLAP, .12, i * .4, 0]; thread(24, t => { const a = lerp(-1.45, 1.45, t); return [.6 - Math.cos(a) * deep * 1.3, Math.sin(a) * 1.15, .08 * i] }, t => .03 * bump(t) + .008, { skin: [i % 2, 1 - i * .12], move: sway }); orb([.6 - deep * 1.3, 0, .08 * i], .085 - .009 * i, i % 2 ? SECOND : WHITE, sway) })
    for (const side of [1, -1]) orb([.45, 1.16 * side, 0], .08)
  },
  loop({ orb, thread }) {
    // Veils joined at their ends, so it has neither front nor back.
    times(3, i => thread(56, t => { const a = t * TAU, twist = a * 4 / 3 + i * TAU / 3, r = 1.08 + .2 * Math.cos(twist); return flat(a, r, .24 * Math.sin(twist)) }, .07, { veil: true, skin: [i, .85], move: [WHEEL, .07, 0, 0] }))
    times(6, (i, a) => orb(flat(a, 1.08), i % 2 ? .05 : .08, i % 2 ? SECOND : WHITE, [WHEEL, .07, 0, 0]))
  },
  cirrus({ thread, orb }) {
    // Long thoughts, loosely kept together.
    times(6, i => {
      const y = (i - 2.5) * .34, head = .9 - .3 * scatter(i + 3), long = 3 + scatter(i) * .9
      const path = (t: number): Vec => [head - long * t, y + .16 * Math.sin(t * 4 + i * 1.3), .2 * Math.sin(i * 2)], move = (t: number): Move => [TRAIL, .14 * t, i * .7, t * 2]
      thread(26, path, t => .12 * bump(t * .9 + .05), { veil: true, skin: [i % 3, .75], move }); orb(path(.06), .06, i % 2 ? SECOND : WHITE, move(0))
    })
  },
  moonpool({ ring, thread, orb }) {
    // The moon and its reflection have changed places.
    const crescent = (way: number) => thread(30, t => { const a = lerp(-1.9, 1.9, t); return [way * (.15 + Math.cos(a) * .9), Math.sin(a) * .95, 0] }, t => .14 * bump(t) ** .8 + .006, { veil: true, skin: [way > 0 ? 0 : 1, 1.1], move: [WHEEL, .06, 0, 0] })
    crescent(1); crescent(-1)
    times(4, i => ring([-1.5 - i * .42, 0, 0], .5 * (1 - i * .17), [1, 0, .6], { width: .02, skin: i % 2 ? SOFT : SECOND, move: [PULSE, .18, -i * .7, 0] }))
    // Small lights rest on the horns of the crescents and leave the middle empty.
    for (const side of [1, -1]) orb([-.12 * side, .93 * side, 0], side > 0 ? .13 : .09, side > 0 ? WHITE : SECOND, [WHEEL, .06, 0, 0])
  },
  dream({ thread, ring, orb, hair }) {
    // Guardian of nothing: it only passes by.
    times(6, i => {
      const t = i / 5, r = .5 + .75 * bump(t * .8 + .12)
      times(2, k => thread(34, u => round(lerp(-1.3, 1.3, u) + k * Math.PI + i * .34, r, 1.3 - t * 3), u => .15 * bump(u), { veil: true, skin: [(i + k) % 3, .75], move: [PULSE, .14, -i * .6, 0] }))
    })
    for (const [r, speed] of [[1.75, .04], [2.15, -.03]]) ring([-.2, 0, 0], r, [.2, 0, 1], { width: .014, skin: SOFT, move: [WHEEL, speed, 0, 0] })
    times(5, i => orb([1 - i * .6, 0, 0], .18 - i * .018, i % 2 ? SECOND : WHITE, BREATH))
    times(5, i => { const y = (i - 2) * .3, { tip, move } = hair([-1.8, y, 0], [-1, y * .5, 0], 2.9 - .4 * Math.abs(i - 2), { veil: true, width: .13, phase: i * .8, sway: .13, skin: [i % 3, .7], steps: 24 }); orb(tip, .05, WHITE, move) })
  },
} satisfies Beings

/**
 * Letting go: the only route that runs backward. The traveller arrives whole, size five, and
 * every level takes something away: first the veils, then the outlines, then the last lights.
 */
export function route({ thread, ring, orb, hair, during }: Painter) {
  const slow: Move = [WHEEL, .05, 0, 0], petal = (a: number, t: number, side: number, far: number, lift: number) => add(flat(a, .6 + t * far, lift * t), flat(a + Math.PI / 2, side * .34 * bump(t ** .8)))
  during(3.95, 99, () => {
    times(8, (i, a) => thread(14, t => flat(a, .68 + t * 1.2, .3 * t), t => .24 * bump(t ** .8) + .004, { veil: true, skin: [i % 3, .75], move: slow }))
    times(5, i => { const y = (i - 2) * .32; hair([-1.3, y, 0], [-1, y * .5, 0], 2.6 - .35 * Math.abs(i - 2), { veil: true, width: .15, phase: i * .8, sway: .14, skin: [i % 3, .65], steps: 24 }) })
  })
  during(2.85, 99, () => {
    times(8, (i, a) => { for (const side of [1, -1]) thread(16, t => petal(a, t, side, 1.3, .3), .013, { skin: i % 2 ? SECOND : TINT, move: slow }) })
    ring([0, 0, 0], .62, [0, 0, 1], { width: .014, skin: SOFT, move: slow }); ring([0, 0, -.1], 2.15, [0, 0, 1], { width: .011, skin: SOFT, move: slow })
  })
  during(1.75, 99, () => times(8, (i, a) => {
    orb(flat(a, 1.95, .3), .06, WHITE, slow); orb(flat(a + TAU / 16, 1.3, .1), .045, SECOND, slow); orb(flat(a, .8), .035, i % 2 ? TINT : WHITE, slow)
  }))
}
