import { add, bump, FAINT, flat, JAW, lerp, PULSE, ROLL, round, scatter, SECOND, SOFT, TAU, times, TINT, WHEEL, WHITE, type Beings, type Move, type Painter, type Vec } from '../strokes'

// Loose grains held together by nothing but attraction. No hard edges, and hardly a line.
export const beings = {
  speck({ orb }) {
    // One grain and the two that could not leave it.
    orb([0, 0, 0], .26)
    orb(flat(.4, .8), .12, SECOND, [WHEEL, .6, 0, 0]); orb(flat(2.9, .95), .08, TINT, [WHEEL, .6, 0, 0])
  },
  puff({ orb }) {
    times(7, (i, a) => orb(flat(a, .55 + .25 * scatter(i), .3 * scatter(i + 9) - .15), .1 + .07 * scatter(i + 3), i % 3 ? TINT : WHITE, [WHEEL, -.25, 0, 0]))
  },
  pair({ orb, thread }) {
    // Two grains fall around each other and never meet.
    const spin: Move = [WHEEL, .5, 0, 0]
    for (const side of [1, -1]) {
      orb([.62 * side, 0, 0], .2, side > 0 ? WHITE : SECOND, spin)
      times(7, i => orb(flat((side > 0 ? 0 : Math.PI) - .3 - i * .26, .62 + i * .06), .075 - i * .008, SOFT, spin))
    }
    thread(20, t => flat(t * TAU, .62), .012, { skin: FAINT, move: spin })
  },
  wisp({ orb }) {
    times(15, i => {
      const t = i / 14
      orb([1 - t * 3.1, .34 * Math.sin(t * 7) * t, .3 * Math.cos(t * 7) * t], .2 * (1 - t) + .04, i % 4 ? i % 2 ? TINT : SECOND : WHITE, [ROLL, .5, 0, 0])
    })
  },
  crumb({ orb, thread }) {
    // A ring with a piece missing; the piece follows behind.
    times(13, i => orb(flat(.5 + i * .4, .9 + .08 * scatter(i)), .06 + .07 * scatter(i + 20), i % 4 ? TINT : WHITE, [WHEEL, .14, 0, 0]))
    thread(20, t => flat(.5 + t * 4.8, .9), .011, { skin: FAINT, move: [WHEEL, .14, 0, 0] })
    times(3, i => orb([-1.5 - i * .34, .14 * (i - 1), 0], .1 - i * .02, SECOND))
  },
  dune({ orb, thread }) {
    // Ripples left in sand by a wind that has gone.
    times(5, row => {
      const y = (row - 2) * .4, long = 1 - .13 * Math.abs(row - 2) ** 1.5
      const path = (t: number): Vec => [.95 * long - t * 2.5 * long, y + .16 * Math.sin(t * 8 + row * .9), .25 * Math.cos(t * 5 + row)]
      const move = (t: number): Move => [PULSE, .16, row * .6 - t * 3, 0]
      thread(24, path, .01, { skin: FAINT, move })
      times(9, i => { const t = (i + .5) / 9; orb(path(t), .04 + .07 * bump(t), (i + row) % 4 ? (i + row) % 2 ? TINT : SECOND : WHITE, move(t)) })
    })
  },
  hourglass({ orb, thread }) {
    // Grains pass a narrow waist, from what was to what will be.
    const wide = (t: number) => .1 + .8 * Math.abs(t * 2 - 1) ** 1.3, spin: Move = [ROLL, .28, 0, 0]
    times(6, (i, a) => {
      const path = (t: number) => round(a + t * 1.6, wide(t), 1.15 - t * 2.5)
      thread(26, path, .01, { skin: FAINT, move: spin })
      times(7, k => { const t = (k + .5) / 7; orb(path(t), .045 + .05 * Math.abs(t * 2 - 1), (k + i) % 3 ? TINT : SECOND, spin) })
    })
    times(5, i => orb([.5 - i * .27, 0, 0], .08, WHITE))
  },
  nest({ orb, thread }) {
    // Arcs that have agreed on a centre but not on a direction.
    times(7, i => {
      const lean = scatter(i + 4) * 3, turn = scatter(i + 14) * TAU, r = .62 + .5 * scatter(i + 24)
      const path = (t: number): Vec => { const a = turn + t * 3.6; return [Math.cos(a) * r, Math.sin(a) * r * Math.cos(lean), Math.sin(a) * r * Math.sin(lean)] }
      const spin: Move = [ROLL, i % 2 ? .2 : -.26, 0, 0]
      thread(22, path, t => .016 * bump(t) + .004, { skin: SOFT, move: spin })
      times(6, k => orb(path(k / 5), .035 + .05 * bump(k / 5), k % 3 ? TINT : WHITE, spin))
    })
    orb([0, 0, 0], .18, SECOND)
  },
  orrery({ orb, ring }) {
    // A model of a system nobody has found yet.
    orb([0, 0, 0], .2)
    for (const [r, speed, lean] of [[.5, .5, .1], [.84, -.3, .45], [1.2, .18, -.3]]) {
      const spin: Move = [WHEEL, speed, 0, 0]
      ring([0, 0, 0], r, [lean, 0, 1], { width: .011, skin: FAINT, move: spin })
      times(Math.round(r * 16), (i, a) => orb(flat(a, r, -lean * Math.cos(a) * r), .03 + .03 * scatter(i), SOFT, spin))
      orb([r, 0, -lean * r], .12, SECOND, spin)
    }
    times(8, i => orb([-1.5 - i * .24, .1 * Math.sin(i * 1.3), 0], .08 - i * .008, i % 3 ? TINT : WHITE))
  },
  stream({ orb, thread }) {
    // Three rivers of dust in one bed.
    times(3, (n, a) => {
      const path = (t: number) => round(a + t * 5.5, .42 * bump(t * .84 + .12) ** .7, 1.4 - t * 5.2)
      thread(50, path, .012, { skin: n ? FAINT : SOFT, move: [ROLL, .3, 0, 0] })
      times(17, i => { const t = (i + .3 * n) / 17; orb(path(t), .035 + .075 * bump(t) * scatter(i * 3 + n), i % 5 ? i % 2 ? TINT : SECOND : WHITE, [ROLL, .3, 0, 0]) })
    })
  },
  swarm({ orb }) {
    // Too many to count, yet one.
    times(58, i => {
      const x = 1 - 2 * (i + .5) / 58, a = i * 2.39996, r = Math.sqrt(1 - x * x)
      orb(round(a, r * .85, x * 1.25), .028 + .06 * scatter(i), i % 6 ? i % 2 ? TINT : SECOND : WHITE, [ROLL, .22, 0, 0])
    })
    times(9, i => orb([-1.5 - i * .2, .3 * Math.sin(i * 2.2), .3 * Math.cos(i * 1.7)], .07 - i * .005, SOFT))
  },
  cradle({ orb, thread, both }) {
    // Guardian: a whole galaxy, still young enough to sway.
    orb([.3, 0, 0], .3); orb([.3, 0, 0], .16, SECOND)
    const spin: Move = [WHEEL, .16, 0, 0]
    times(4, (_, a) => {
      const arm = (t: number) => flat(a - t * 2.5, .35 + t * 1.55, .16 * Math.sin(t * 4))
      thread(26, arm, t => .018 * (1 - t) + .005, { skin: FAINT, move: spin })
      times(15, i => { const t = (i + .5) / 15; orb(add(arm(t), [.1 * scatter(i) - .05, .1 * scatter(i + 8) - .05, 0]), .11 * (1 - t) * (.4 + .6 * scatter(i + 2)) + .028, i % 4 ? i % 2 ? TINT : SECOND : WHITE, spin) })
    })
    times(22, i => { const t = i / 21; orb([-1.2 - t * 3, .5 * Math.sin(t * 9) * (1 - t * .6), .4 * Math.cos(t * 9) * (1 - t * .6)], .1 * (1 - t) + .03, i % 5 ? TINT : WHITE, [ROLL, .24, 0, 0]) })
    both(side => times(8, i => { const t = i / 7; orb([1.55 + .75 * Math.sin(t * 1.9), side * (.08 + .52 * bump(t * .9 + .1)), 0], .035 + .05 * bump(t), i % 2 ? WHITE : TINT, [JAW, .8 * side, 0, 1.5]) }))
  },
} satisfies Beings

/** Gathering: loose grains fall toward each other. A pair, a ring, rings within rings, a small galaxy. */
export function route({ orb, thread, both, during }: Painter) {
  during(1.4, 3.4, () => {
    const spin: Move = [WHEEL, .42, 0, 0]
    for (const start of [0, Math.PI]) {
      orb(flat(start, .92), .13, start ? SECOND : WHITE, spin)
      times(9, i => orb(flat(start - .22 - i * .2, .92 + i * .025), .06 - i * .005, SOFT, spin))
    }
  })
  during(2.2, 99, () => {
    times(34, (i, a) => orb(flat(a + .1 * scatter(i), .92 + .12 * scatter(i + 40), .1 * scatter(i + 80) - .05), .022 + .045 * scatter(i + 9) ** 2, i % 5 ? i % 2 ? TINT : SECOND : WHITE, [WHEEL, .12, 0, 0]))
    // Two drifts of grains stand where a mouth would be.
    both(side => times(6, i => { const a = lerp(.12, .95, i / 5); orb(flat(side * a, 1.22), .02 + .035 * bump(i / 5), WHITE, [JAW, .6 * side, 0, .5]) }))
  })
  during(3.15, 99, () => {
    for (const [r, lean, speed, count] of [[1.28, 1.05, .2, 34], [1.62, -.85, -.15, 42]]) {
      const place = (a: number): Vec => [Math.cos(a) * r, Math.sin(a) * r * Math.cos(lean), Math.sin(a) * r * Math.sin(lean)]
      thread(50, t => place(t * TAU), .007, { skin: FAINT, move: [ROLL, speed, 0, 0] })
      times(count, (i, a) => orb(place(a), .02 + .05 * scatter(i + r * 9) ** 2, i % 6 ? i % 2 ? TINT : SECOND : WHITE, [ROLL, speed, 0, 0]))
    }
  })
  during(4.15, 99, () => times(3, (n, a) => {
    const arm = (t: number) => flat(a - t * 2.7, 1.15 + t * 1.5, .2 * Math.sin(t * 5 + n))
    thread(30, arm, t => .02 * (1 - t) + .004, { skin: SOFT, move: [WHEEL, .12, 0, 0] })
    times(24, i => {
      const t = (i + .5) / 24, loose = .1 + .16 * t
      orb(add(arm(t), [loose * (scatter(i + n * 30) - .5), loose * (scatter(i + n * 30 + 9) - .5), 0]), .02 + .07 * (1 - t) * scatter(i + 5), i % 5 ? i % 2 ? TINT : SECOND : WHITE, [WHEEL, .12, 0, 0])
    })
  }))
}
