import { add, bump, FAINT, flat, JAW, lerp, PULSE, RIPPLE, ROLL, round, scatter, SECOND, SOFT, TAU, times, TINT, TRAIL, WHEEL, WHITE, type Beings, type Move, type Painter, type Vec } from '../strokes'

// Points of light and the charge between them.
export const beings = {
  jolt({ bolt, orb }) {
    orb([0, 0, 0], .22)
    times(4, (i, a) => bolt(flat(a, .2), flat(a + .3, 1.05), .13, i * 7, { corners: 4, width: .05, move: [WHEEL, .3, 0, 0] }))
  },
  ion({ ring, orb }) {
    orb([0, 0, 0], .2)
    ring([0, 0, 0], .82, [.9, .2, .5], { width: .04, move: [ROLL, .8, 0, 0] }); ring([0, 0, 0], .82, [-.9, .2, .5], { width: .04, skin: SECOND, move: [ROLL, -.6, 0, 0] })
  },
  fork({ bolt, orb }) {
    // One road, then two, then four.
    const split: Vec = [.1, 0, 0]
    bolt([1.15, 0, 0], split, .1, 3, { corners: 4, width: .05 }); orb([1.15, 0, 0], .18)
    for (const side of [1, -1]) {
      const next: Vec = [-.65, .42 * side, .1 * side]
      bolt(split, next, .1, 11 + side, { corners: 4, width: .038 })
      for (const k of [.35, 1]) { const tip: Vec = [-1.5, (.2 + k * .62) * side, -.15 * side]; bolt(next, tip, .1, 17 + side + k * 4, { corners: 4, width: .026, skin: SECOND }); orb(tip, .07) }
    }
  },
  dyad({ bolt, orb }) {
    // Neither of them knows which one began.
    const spin: Move = [WHEEL, .3, 0, 0]
    for (const side of [1, -1]) orb([.85 * side, 0, 0], .24, side > 0 ? WHITE : SECOND, spin)
    times(3, i => bolt([.8, 0, 0], [-.8, 0, 0], .16 + .07 * i, i * 13 + 2, { corners: 7, width: .03 - .007 * i, skin: i ? SOFT : TINT, move: spin }))
  },
  coil({ thread, orb }) {
    thread(90, t => round(t * TAU * 5, .5 * bump(t * .84 + .08) ** .6, 1 - t * 2.4), .026, { skin: t => [t, 1], move: [ROLL, .7, 0, 0] })
    orb([1.15, 0, 0], .17); orb([-1.55, 0, 0], .12, SECOND)
  },
  triad({ bolt, orb }) {
    const spin: Move = [WHEEL, .16, 0, 0], corner = (i: number) => flat(i / 3 * TAU, 1.05)
    times(3, i => {
      bolt(corner(i), corner(i + 1), .1, i * 11, { corners: 7, width: .034, move: spin }); bolt(corner(i), corner(i + 1), .18, i * 11 + 5, { corners: 7, width: .014, skin: SECOND, move: spin })
      orb(corner(i), .17, i ? SECOND : WHITE, spin); bolt(corner(i), [0, 0, 0], .07, i * 5 + 40, { corners: 4, width: .012, skin: SOFT, move: spin })
    })
    orb([0, 0, 0], .14)
  },
  dipole({ thread, orb }) {
    // The lines are real; what they lean on is not.
    times(5, i => {
      for (const side of [1, -1]) {
        const r = .4 + i * .34
        thread(26, t => { const a = t * Math.PI; return [Math.cos(a) * .5 * (1 + .55 * Math.sin(a) * i * .5), side * Math.sin(a) * r, .12 * i * Math.sin(a) * side] }, .03 - i * .004, { skin: [i % 2 ? 1 : 0, 1 - i * .12], move: t => [RIPPLE, .1 * bump(t), i * 1.1, 0] })
        orb([0, side * r, .12 * i * side], .05, i % 2 ? SECOND : WHITE, [RIPPLE, .1, i * 1.1, 0])
      }
    })
    orb([.52, 0, 0], .17); orb([-.52, 0, 0], .17, SECOND)
  },
  squall({ thread, bolt, orb }) {
    // A small weather of its own.
    const brow = (t: number): Vec => { const a = lerp(-1.6, 1.6, t); return [.2 + Math.cos(a) * .75 + .13 * Math.abs(Math.sin(t * 12.6)), Math.sin(a) * 1.1, 0] }
    thread(44, brow, .04); thread(44, t => add(brow(t), [-.2, 0, .18]), .018, { skin: SOFT })
    times(6, i => {
      const root = add(brow((i + .5) / 6), [-.22, 0, 0]), tip: Vec = [-1.25 - .5 * scatter(i), root[1] * 1.15, .2 * (scatter(i + 4) - .5)]
      bolt(root, tip, .13, i * 9, { corners: 5, width: .026, skin: i % 2 ? SECOND : TINT, move: (_, p) => [RIPPLE, .08, i, p[0]] }); orb(tip, .065, WHITE, [RIPPLE, .08, i, tip[0]])
    })
  },
  lattice({ bolt, orb }) {
    // A constellation that has not been given a story.
    const stars = Array.from({ length: 11 }, (_, i): Vec => { const x = 1.2 - i * .34; return [x, (i % 2 ? 1 : -1) * (.25 + .85 * scatter(i + 3)) * bump(i / 11 + .12), .5 * (scatter(i + 23) - .5)] })
    stars.forEach((star, i) => {
      for (const step of [1, 2]) if (stars[i + step]) bolt(star, stars[i + step], step === 1 ? .07 : .04, i * 5 + step, { corners: 5, width: step === 1 ? .026 : .011, skin: step === 1 ? i % 2 ? SECOND : TINT : FAINT, move: [ROLL, .1, 0, 0] })
      orb(star, i % 3 ? .09 : .15, i % 3 ? SECOND : WHITE, [ROLL, .1, 0, 0])
    })
  },
  whip({ poly, orb, ring }) {
    // All of it is tail.
    const joints = Array.from({ length: 19 }, (_, i): Vec => [1.1 - i * .27, (i % 2 ? 1 : -1) * .3 * bump(i / 18 * .86 + .1), .12 * Math.sin(i)])
    const move = (_: number, p: Vec): Move => [TRAIL, .1 * Math.max(0, .6 - p[0]), 0, -p[0]]
    poly(joints, { closed: false, width: .036, move }); poly(joints.map(p => [p[0] - .1, -p[1] * 1.4, p[2]] as const), { closed: false, width: .013, skin: SECOND, move })
    joints.forEach((p, i) => { if (i % 2 === 0) orb(p, .1 - i * .003, i % 4 ? SECOND : WHITE, move(0, p)) })
    ring([1.2, 0, 0], .4, [1, 0, .5], { width: .03, move: [ROLL, .6, 0, 0] })
  },
  tower({ ring, bolt, orb }) {
    // Every ring hands the light to the next.
    times(8, i => {
      const x = 1.05 - i * .46, r = .3 + .42 * bump(i / 8 + .1), beat: Move = [PULSE, .18, -i * .8, 0]
      ring([x, 0, 0], r, [1, 0, .2], { width: .03 - .002 * i, skin: i % 2 ? SECOND : TINT, move: beat })
      if (i < 7) times(2, (k, a) => bolt(round(a + i * 1.1, r, x), round(a + i * 1.1 + .6, r * .95, x - .46), .07, i * 6 + k, { corners: 4, width: .015, skin: SOFT, move: beat }))
      times(2, (k, a) => { const root = round(a + i * 1.7, r, x), tip = round(a + i * 1.7 + .3, r + .5, x - .35); bolt(root, tip, .08, i * 8 + k + 70, { corners: 4, width: .014, skin: SECOND, move: beat }); orb(tip, .045, WHITE, beat) })
    })
    orb([1.15, 0, 0], .2)
  },
  tempest({ bolt, orb, thread, hair, both }) {
    // Guardian: the eye was never there, only the turning. Arms of cloud, a mane of charge.
    const spin: Move = [WHEEL, .2, 0, 0]
    times(5, (i, a) => {
      const arm = (t: number) => flat(a - t * 2.2, .35 + t * 1.25, .2 * Math.sin(t * 3))
      thread(26, arm, t => .11 * bump(t * .8 + .12) + .008, { veil: true, skin: [i % 2 ? 1 : 0, .9], move: spin })
      orb(arm(1), .08, WHITE, spin); orb(arm(.5), .06, SECOND, spin)
      bolt(flat(a, .3), flat(a - .5, 1.75), .14, i * 17, { corners: 7, width: .022, move: spin })
    })
    orb([0, 0, 0], .28)
    times(8, i => {
      const x = -1.2 - i * .4, r = .55 * (1 - i * .09)
      both(side => { bolt([x, 0, 0], [x - .45, side * (r + .35), 0], .1, i * 9 + side, { corners: 5, width: .022, skin: i % 2 ? SECOND : TINT, move: [RIPPLE, .12, -i * .6, 0] }); orb([x - .45, side * (r + .35), 0], .05, WHITE, [RIPPLE, .12, -i * .6, 0]) })
      orb([x, 0, 0], .13 - i * .01, i % 2 ? SECOND : WHITE)
    })
    both(side => {
      thread(14, t => [1.35 + .78 * Math.sin(t * 1.9), side * (.5 * bump(t * .9 + .1) + .05), 0], t => .075 * bump(t * .9 + .1) + .005, { veil: true, skin: WHITE, move: [JAW, .8 * side, 0, 1.3] })
      hair([-4.2, .05 * side, 0], [-1, .3 * side, 0], 1.3, { phase: side, width: .024 })
    })
  },
} satisfies Beings

/** Linking: the body is points apart, and only the arcs make it one. A line, a triangle, a constellation, a web. */
export function route({ bolt, orb, ring, both, during }: Painter) {
  during(1.4, 2.9, () => {
    const spin: Move = [WHEEL, .2, 0, 0]
    for (const side of [1, -1]) { orb([1 * side, 0, 0], .13, side > 0 ? WHITE : SECOND, spin); bolt([.32 * side, 0, 0], [.94 * side, 0, 0], .09, side + 5, { corners: 5, width: .024, move: spin }) }
  })
  during(2.2, 3.8, () => {
    const spin: Move = [WHEEL, .12, 0, 0], corner = (i: number) => flat(i / 3 * TAU, 1.12)
    times(3, i => { orb(corner(i), .12, i ? SECOND : WHITE, spin); bolt(corner(i), corner(i + 1), .11, i * 9, { corners: 7, width: .024, skin: i % 2 ? SECOND : TINT, move: spin }) })
  })
  during(2.2, 99, () => both(side => {
    bolt([.5, .12 * side, 0], [1.25, .42 * side, 0], .05, side + 60, { corners: 4, width: .02, skin: WHITE, move: [JAW, .8 * side, 0, .5] })
    bolt([1.25, .42 * side, 0], [1.5, .06 * side, 0], .04, side + 70, { corners: 3, width: .016, skin: WHITE, move: [JAW, .8 * side, 0, .5] })
  }))
  // Seven stars on slow orbits: partners in an arc turn at one speed, so it never tears.
  const star = (i: number): Vec => { const a = i / 7 * TAU + .3 * scatter(i); return flat(a, 1.2 + .42 * scatter(i + 8), .7 * (scatter(i + 15) - .5)) }
  during(3.15, 99, () => times(7, i => {
    const spin: Move = [WHEEL, .07, 0, 0]
    orb(star(i), i % 3 ? .07 : .11, i % 3 ? SECOND : WHITE, spin)
    bolt(star(i), star((i + 1) % 7), .1, i * 12, { corners: 7, width: .02, skin: i % 2 ? SECOND : TINT, move: spin })
    bolt(flat(i / 7 * TAU, .5), star(i), .07, i * 12 + 50, { corners: 5, width: .011, skin: SOFT, move: spin })
    if (i % 2) ring(star(i), .17, [.4, .2, 1], { width: .012, skin: SOFT, move: spin })
  }))
  during(4.15, 99, () => {
    const spin: Move = [WHEEL, .07, 0, 0], node = (ringIndex: number, i: number): Vec => flat((i + ringIndex * .5) / 12 * TAU, 1.75 + ringIndex * .5 + .08 * scatter(i + ringIndex * 20), -.12 * ringIndex)
    times(12, i => {
      bolt(node(0, i), node(0, i + 1), .05, i * 4, { corners: 4, width: .014, skin: TINT, move: spin })
      bolt(node(0, i), node(1, i), .06, i * 4 + 60, { corners: 4, width: .014, skin: SECOND, move: spin }); bolt(node(1, i), node(0, i + 1), .05, i * 4 + 90, { corners: 4, width: .009, skin: SOFT, move: spin })
      orb(node(0, i), .035, SECOND, spin); orb(node(1, i), i % 3 ? .04 : .075, WHITE, spin)
    })
    // The web drags five loose threads behind it.
    times(5, i => {
      const y = (i - 2) * .42, joints = Array.from({ length: 4 }, (_, k): Vec => [-1.7 - k * .62, y * (1 + k * .18) + .14 * (scatter(i * 5 + k) - .5), 0]), sway = (_: number, p: Vec): Move => [TRAIL, .09 * (-1.5 - p[0]), i, -p[0]]
      times(3, k => bolt(joints[k], joints[k + 1], .08, i * 20 + k * 3, { corners: 4, width: .02 - .004 * k, skin: k % 2 ? SECOND : TINT, move: sway }))
      orb(joints[3], .06, WHITE, sway(0, joints[3]))
    })
  })
}
