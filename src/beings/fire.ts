import { bump, FLAP, flat, JAW, lerp, PULSE, RIPPLE, ROLL, round, SECOND, SOFT, TAU, times, TINT, WHEEL, WHITE, type Beings, type Move, type Painter, type Vec } from '../strokes'

// Spirals, flames and knots.
export const beings = {
  ember({ orb, thread }) {
    orb([0, 0, 0], .28)
    times(3, (_, a) => thread(12, t => flat(a + t * 1.5, .3 + t * .75), t => .085 * bump(t * .8 + .18), { veil: true, skin: [0, 1.5], move: [WHEEL, .5, 0, 0] }))
  },
  curl({ orb, thread }) {
    thread(24, t => flat(t * 7.2, .95 * (1 - t) ** .8 + .06), t => .065 * (1 - t * .4), { move: [WHEEL, -.36, 0, 0] })
    orb([0, 0, 0], .17); orb(flat(0, 1.02), .12, SECOND, [WHEEL, -.36, 0, 0])
  },
  galaxy({ orb, thread }) {
    orb([0, 0, 0], .24)
    const spin: Move = [WHEEL, .42, 0, 0]
    times(5, (i, a) => {
      const arm = (t: number) => flat(a - t * 2, .22 + t * .95, .12 * Math.sin(t * 3))
      thread(18, arm, t => .035 * (1 - t) + .012, { skin: i % 2 ? SECOND : TINT, move: spin })
      orb(arm(.55), .07, WHITE, spin); orb(arm(1), .05, WHITE, spin)
    })
  },
  pod({ orb, thread, hair }) {
    // An almond of light that never opens.
    for (const a of [0, 1, 2, 3]) thread(22, t => round(a / 4 * TAU + .78, .52 * bump(t), 1.15 - t * 2.2), .026, { skin: a % 2 ? SECOND : TINT, move: t => [PULSE, .3 * bump(t), 0, 0] })
    for (const [x, r] of [[.5, .14], [.05, .2], [-.42, .13]]) orb([x, 0, 0], r)
    hair([-1.05, 0, 0], [-1, 0, 0], 1.1, { width: .028 })
  },
  ladder({ orb, thread }) {
    // Diamonds holding hands.
    times(6, i => {
      const x = .95 - i * .68, r = .42 * (1 - i * .09), turn = i * .5
      thread(4, t => { const a = t * TAU; return [x + Math.cos(a) * .34, Math.sin(a) * r * Math.cos(turn), Math.sin(a) * r * Math.sin(turn)] }, .034, { skin: i % 2 ? SECOND : TINT, move: [ROLL, .28, i * .4, 0] })
      orb([x, 0, 0], .1 - i * .008)
    })
  },
  corona({ ring, orb, thread }) {
    // Loops of flame leave the ring and come home.
    ring([0, 0, 0], .5, [0, 0, 1], { width: .04 })
    orb([0, 0, 0], .2)
    times(9, (i, a) => {
      const long = i % 2 ? .72 : 1
      thread(18, t => { const s = t * Math.PI, r = .5 + Math.sin(s) * long, b = a + Math.cos(s) * .3; return flat(b, r, .25 * Math.sin(s)) }, .022, { skin: i % 2 ? SECOND : TINT, move: t => [RIPPLE, .2 * bump(t), i * 1.9, 0] })
      orb(flat(a, .5 + long, .25), .05, WHITE, [RIPPLE, .2, i * 1.9, 0])
    })
  },
  fan({ orb, thread, ring }) {
    orb([.7, 0, 0], .17); ring([.7, 0, 0], .32, [.4, 0, 1], { width: .03 })
    times(11, i => {
      const a = lerp(-1.15, 1.15, i / 10), long = 1.95 - .55 * Math.abs(a)
      const quill = (t: number): Vec => [.55 - Math.cos(a) * long * t, Math.sin(a) * long * t, .22 * bump(t) * Math.cos(a)]
      const move = (t: number): Move => [FLAP, .42 * t, Math.abs(a), t]
      thread(12, quill, t => (i % 2 ? .07 : .02) * bump(t * .8 + .14) + .008, { veil: i % 2 > 0, skin: i % 2 ? [1, .6] : SOFT, move })
      orb(quill(1), i % 2 ? .05 : .085, i % 2 ? WHITE : SECOND, move(1))
    })
  },
  knot({ orb, thread }) {
    // One line, no beginning.
    const path = (t: number): Vec => { const a = t * TAU; return [(Math.sin(a) + 2 * Math.sin(2 * a)) * .4, (Math.cos(a) - 2 * Math.cos(2 * a)) * .4, -Math.sin(3 * a) * .42] }
    const spin: Move = [ROLL, .4, 0, 0]
    thread(96, path, .042, { move: spin })
    times(9, i => orb(path(i / 9), i % 3 ? .055 : .1, i % 3 ? SECOND : WHITE, spin))
  },
  cinder({ orb, thread, hair, both }) {
    // A long body of shrinking triangles.
    times(12, i => {
      const x = 1.25 - i * .42, r = .56 * (1 - i * .065), tilt: Move = [ROLL, .2, -i * .45, 0]
      thread(3, t => { const a = t * TAU; return [x + .16 * Math.cos(a), Math.cos(a) * r, Math.sin(a) * r] }, .04 - i * .0018, { skin: [i % 3 ? 0 : 1, 1 - i * .04], move: tilt })
      orb([x, 0, 0], .085 - i * .004)
    })
    both(side => thread(16, t => [1.4 + .75 * Math.sin(t * 1.9), side * (.5 * bump(t * .9 + .1) + .04), 0], t => .07 * bump(t * .9 + .1) + .005, { veil: true, skin: [2, .9], move: [JAW, .75 * side, 0, 1.4] }))
    hair([-3.3, 0, 0], [-1, 0, 0], 1.2, { veil: true, width: .1 })
  },
  seven({ ring, orb, hair }) {
    // Seven lamps on seven leashes.
    ring([.5, 0, 0], .42, [.35, 0, 1], { width: .045 }); ring([.5, 0, 0], .6, [1, 0, .4], { width: .016, skin: SOFT, move: [ROLL, .5, 0, 0] })
    orb([.5, 0, 0], .2)
    times(7, i => {
      const a = lerp(-1.25, 1.25, i / 6)
      const { tip, move } = hair([.2, Math.sin(a) * .4, 0], [-Math.cos(a) * .8 - .25, Math.sin(a), .3 * Math.cos(a * 3)], 2.3 - .5 * Math.abs(a), { curl: [-.25, 0, 0], phase: i * .8, width: .026, sway: .17 })
      ring(tip, .2, [.3, .2, 1], { width: .032, skin: i % 2 ? SECOND : TINT, move }); orb(tip, .09, WHITE, move)
    })
  },
  rift({ thread, orb, ring, both }) {
    // Two blades of light with nothing between them.
    both(side => {
      for (const [scale, skin] of [[1, [0, 1.2]], [.66, [1, .8]]] as const) {
        thread(28, t => { const a = lerp(-1.5, 1.75, t); return [.25 + Math.sin(a) * 1.25 * scale, side * (.14 + Math.cos(a * .86) * .95 * scale), .12 * bump(t)] }, t => .15 * scale * bump(t) ** .8 + .006, { veil: true, skin, move: [JAW, .85 * side, 0, -1] })
      }
      times(4, i => orb([.35 - i * .4, side * (1.12 - i * .16), .1], .06, WHITE, [JAW, .85 * side, 0, -1]))
    })
    times(7, i => { const x = -.95 - i * .3; ring([x, 0, 0], .2 * (1 - i * .1), [1, 0, .4], { width: .026, skin: i % 2 ? SECOND : TINT }); orb([x, 0, 0], .06) })
  },
  phoenix({ ring, orb, thread, hair, both }) {
    // Guardian: a sun that learned to fly.
    ring([.6, 0, 0], .62, [0, 0, 1], { width: .03, move: [ROLL, .22, 0, 0] })
    ring([.6, 0, 0], .5, [0, 1, 0], { width: .022, skin: SECOND, move: [ROLL, -.35, 0, 0] })
    ring([.6, 0, 0], .74, [1, 0, .3], { width: .016, skin: SOFT })
    orb([.6, 0, 0], .28)
    both(side => {
      times(8, i => {
        const a = lerp(.15, 1.45, i / 7), long = 2.5 - i * .2
        const feather = (t: number): Vec => [.55 - Math.sin(a) * long * t * .9 + .55 * bump(t) * (1 - i / 9), side * (.5 + Math.cos(a) * long * t), .3 * bump(t)]
        const move = (t: number): Move => [FLAP, .52 * t, i * -.12, t * .9]
        thread(18, feather, t => .13 * bump(t * .82 + .12), { veil: true, skin: [i % 2 ? 1 : 0, .85], move })
        orb(feather(1), .065, WHITE, move(1))
      })
      thread(14, t => [1.3 + .62 * Math.sin(t * 1.9), side * (.36 * bump(t * .9 + .1) + .03), 0], t => .07 * bump(t * .9 + .1) + .005, { veil: true, skin: [2, 1], move: [JAW, .8 * side, 0, 1.3] })
    })
    times(6, i => orb([-.25 - i * .42, 0, 0], .12 - i * .012, i % 2 ? SECOND : WHITE))
    times(5, i => {
      const y = (i - 2) * .12, { tip, move } = hair([-.6, y, 0], [-1, y * 1.3, 0], 3.2 - Math.abs(i - 2) * .45, { veil: true, width: .11, phase: i * .7, sway: .13, skin: [i % 2 ? 1 : 0, .7], steps: 26 })
      ring(tip, .17, [.2, 0, 1], { width: .03, move }); orb(tip, .07, WHITE, move)
    })
  },
} satisfies Beings

// Burning: the body keeps lengthening behind the core. Flames, chained tail, thorns, a mane of prominences.
export function route({ ring, orb, thread, hair, both, during }: Painter) {
  during(1.4, 3.5, () => times(3, (_, a) => thread(14, t => flat(a + t * 1.7, .55 + t * .5), t => .06 * bump(t * .82 + .16), { veil: true, skin: [0, 1.3], move: [WHEEL, .4, 0, 0] })))
  // Links appear from the neck backward, so the tail is always the newest part.
  times(13, i => {
    const x = -.62 - i * .3, r = .42 * (1 - i * .062), tilt: Move = [ROLL, .24, -i * .5, 0]
    during(2.1 + i * .2, 99, () => {
      thread(4, t => { const a = t * TAU; return [x + .2 * Math.cos(a), Math.sin(a) * r, 0] }, .028 - i * .001, { skin: [i % 3 ? 0 : 1, 1], move: tilt })
      orb([x, 0, 0], .07 - i * .0035, i % 2 ? SECOND : WHITE)
    })
  })
  during(2.2, 99, () => both(side => thread(16, t => [.46 + .62 * Math.sin(t * 2), side * (.34 * bump(t * .88 + .12) + .03), 0], t => .055 * bump(t * .9 + .1) + .005, { veil: true, skin: WHITE, move: [JAW, .85 * side, 0, .5] })))
  during(3.15, 99, () => both(side => {
    times(8, i => {
      const x = -.6 - i * .4, long = .95 * (1 - i * .075)
      const thorn = (t: number): Vec => [x - .62 * long * t * t - .12 * t, side * (.3 * (1 - i * .07) + long * .72 * t ** .8), .12 * bump(t)]
      const move = (t: number): Move => [FLAP, .34 * t, -i * .62, t]
      thread(12, thorn, t => .075 * bump(t * .82 + .14), { veil: true, skin: [i % 2 ? 1 : 0, .85], move })
      orb(thorn(1), .04, WHITE, move(1))
    })
    // Horns curl back over the head.
    thread(18, t => flat(side * (.75 + t * 1.75), .56 + t * .52 - t * t * .16, .25 * t), t => .045 * (1 - t) + .008, { skin: SECOND })
  }))
  during(4.15, 99, () => {
    times(11, i => {
      const a = lerp(-2.35, 2.35, i / 10), long = i % 2 ? .62 : .88
      const loop = (t: number): Vec => { const k = t * Math.PI; return flat(a + Math.cos(k) * .17, .62 + Math.sin(k) * long, .22 * Math.sin(k)) }
      thread(18, loop, .016, { skin: i % 2 ? SECOND : TINT, move: t => [RIPPLE, .16 * bump(t), i * 1.7, 0] })
      orb(loop(.5), .045, WHITE, [RIPPLE, .16, i * 1.7, 0])
    })
    times(5, i => {
      const y = (i - 2) * .34, { tip, move } = hair([-4.2, 0, 0], [-1, y, 0], 1.35 - Math.abs(i - 2) * .18, { veil: true, width: .1, phase: 2, sway: .12, skin: [i % 2 ? 1 : 0, 1] })
      ring(tip, .1, [.2, 0, 1], { width: .02, move }); orb(tip, .04, WHITE, move)
    })
    both(side => hair([.8, .2 * side, 0], [.5, .8 * side, .1], 1.9, { curl: [-.95, 0, 0], phase: side, width: .018, skin: WHITE }))
  })
}
