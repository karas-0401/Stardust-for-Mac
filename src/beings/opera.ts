import { add, bump, FAINT, FLAP, flat, JAW, lerp, PULSE, RIPPLE, ROLL, round, scatter, SECOND, SOFT, TAU, times, TINT, TRAIL, WHEEL, WHITE, type Beings, type Move, type Painter, type Vec } from '../strokes'

/** The outline of one pointed window pane between two radii. */
const pane = (a: number, half: number, near: number, far: number, z = 0): Vec[] => [flat(a, near, z), flat(a - half, lerp(near, far, .62), z), flat(a, far, z), flat(a + half, lerp(near, far, .62), z)]

// A house of song: strings, pipes, curtains and colored glass.
export const beings = {
  note({ orb, thread }) {
    orb([-.35, -.3, 0], .3); thread(8, t => [-.12 + .05 * t, -.3 + 1.15 * t, 0], .045)
    thread(10, t => [-.07 + .6 * t, .85 - .5 * t * t, 0], t => .1 * (1 - t) + .01, { skin: SECOND })
  },
  petal({ poly, orb }) {
    const spin: Move = [WHEEL, .24, 0, 0]
    times(4, (i, a) => poly(pane(a, .5, .2, 1.05), { width: .042, skin: i % 2 ? SECOND : TINT, move: spin }))
    orb([0, 0, 0], .17)
  },
  tuning({ thread, orb }) {
    // It remembers one note and trembles with it.
    for (const side of [1, -1]) {
      thread(20, t => t < .3 ? [-.4 - .28 * Math.cos(t / .3 * 1.571), side * .4 * Math.sin(t / .3 * 1.571), 0] : [-.4 + (t - .3) / .7 * 1.55, side * .4, 0], .04, { move: t => [RIPPLE, .18 * t * t, side * 1.6, 0] })
      orb([1.15, .4 * side, 0], .1, WHITE, [RIPPLE, .18, side * 1.6, 0])
    }
    thread(6, t => [-.68 - t * .85, 0, 0], .035, { skin: SECOND }); orb([-1.55, 0, 0], .14, SECOND)
  },
  ribbon({ thread, orb }) {
    const path = (t: number, off: number) => round(t * 8 + off, .42 * bump(t * .86 + .1), 1.1 - t * 2.9)
    thread(46, t => path(t, 0), t => .15 * bump(t * .88 + .08) + .008, { veil: true, skin: t => [t, 1.2], move: [ROLL, .4, 0, 0] })
    thread(46, t => path(t, Math.PI), .016, { skin: SOFT, move: [ROLL, .4, 0, 0] })
    orb([1.1, 0, 0], .18)
  },
  bellkin({ ring, orb, thread }) {
    const bell = (t: number) => [.9 - t * 1.5, .2 + .72 * t ** 2.2 + .16 * Math.sin(t * 2)] as const, swing = (t: number): Move => [PULSE, .16 * t, 0, 0]
    for (const t of [0, .45, .86, 1]) { const [x, r] = bell(t); ring([x, 0, 0], r, [1, 0, 0], { width: .022 + .02 * t, skin: t === .45 ? SECOND : TINT, move: swing(t) }) }
    times(6, (_, a) => thread(12, t => { const [x, r] = bell(t); return round(a, r, x) }, .014, { skin: SOFT, move: swing }))
    thread(8, t => [.4 - t * 1.35, 0, 0], .02, { move: t => [TRAIL, .2 * t, 0, 0] }); orb([-.98, 0, 0], .18, WHITE, [TRAIL, .2, 0, 0])
  },
  chandelier({ ring, orb, thread }) {
    // Light hangs from light.
    for (const [x, r, count] of [[.75, .42, 6], [.1, .85, 10], [-.6, .55, 8]]) {
      const turn: Move = [ROLL, x > 0 ? .16 : -.12, 0, 0]
      ring([x, 0, 0], r, [1, 0, 0], { width: .024, skin: SOFT, move: turn })
      times(count, (i, a) => { const p = round(a, r, x); thread(3, t => add(p, [-.28 * t, 0, 0]), .014, { skin: FAINT, move: turn }); orb(add(p, [-.32, 0, 0]), i % 2 ? .055 : .085, i % 2 ? SECOND : WHITE, turn) })
    }
    thread(4, t => [1.15 - t * 2.5, 0, 0], .016, { skin: SOFT }); orb([1.15, 0, 0], .15); orb([-1.4, 0, 0], .12, SECOND)
  },
  bellows({ poly, orb }) {
    // Folds that breathe in one by one.
    times(9, i => {
      const x = 1.05 - i * .32, wide = .78 - .035 * i, beat: Move = [PULSE, .28, -i * .55, .08]
      poly([[x, wide, 0], [x - .16, wide * .8, .3], [x - .16, -wide * .8, .3], [x, -wide, 0], [x - .16, -wide * .8, -.3], [x - .16, wide * .8, -.3]], { width: .026, skin: i % 3 ? [0, .7] : SECOND, move: beat })
      orb([x, wide, 0], .045, WHITE, beat); orb([x, -wide, 0], .045, WHITE, beat)
    })
    times(4, i => orb([.8 - i * .6, 0, 0], .1, i % 2 ? SECOND : WHITE))
  },
  rosette({ poly, ring, orb }) {
    // Glass with no wall around it.
    const spin: Move = [WHEEL, .09, 0, 0], back: Move = [WHEEL, -.07, 0, 0]
    times(10, (i, a) => { poly(pane(a, .24, .34, .86), { width: .024, skin: i % 2 ? SECOND : TINT, move: spin }); orb(flat(a, .62), .045, i % 2 ? WHITE : SECOND, spin) })
    times(10, (_, a) => ring(flat(a + TAU / 20, 1.06), .17, [0, 0, 1], { width: .02, skin: SOFT, move: back }))
    ring([0, 0, 0], 1.28, [0, 0, 1], { width: .03 }); ring([0, 0, 0], .26, [0, 0, 1], { width: .022, skin: SECOND }); orb([0, 0, 0], .14)
  },
  pipes({ thread, orb, ring }) {
    // Each one is as long as its note.
    times(9, i => {
      const y = (i - 4) * .27, long = 2.9 - .42 * Math.abs(i - 4) + .2 * (i % 2), head = .95 - .12 * Math.abs(i - 4), z = .22 * Math.cos(y * 1.2), sway = (t: number): Move => [TRAIL, .09 * t * t, i * .5, t]
      for (const off of [.09, -.09]) thread(12, t => [head - long * t, y + off * (1 - .4 * t), z], .016, { skin: i % 2 ? [1, .75] : [0, .8], move: sway })
      ring([head, y, z], .1, [1, 0, .4], { width: .02 }); orb([head - long, y, z], .05, i % 2 ? SECOND : WHITE, sway(1))
      orb([head - long * (.25 + .1 * (i % 3)), y, z], .055, WHITE, sway(.3))
    })
  },
  curtain({ thread, orb }) {
    // It rises, and behind it is another.
    const rail = (t: number): Vec => { const a = lerp(-1.35, 1.35, t); return [-.1 + Math.cos(a) * 1, Math.sin(a) * 1.45, 0] }
    thread(30, rail, .034)
    times(11, i => {
      const t = (i + .5) / 11, top = rail(t), long = 2.5 * (.55 + .45 * bump(t))
      const fold = (u: number): Vec => [top[0] - long * u, top[1] * (1 - .3 * u) + .09 * Math.sin(u * 5 + i), .2 * Math.sin(i * 1.7) * u]
      const move = (u: number): Move => [TRAIL, .16 * u * u, i * .55, u * 2]
      thread(18, fold, u => .15 * (.4 + .6 * bump(u * .7 + .2)), { veil: true, skin: [i % 3 ? i % 2 ? 1 : 0 : 2, .75], move })
      orb(fold(1), .05, i % 2 ? SECOND : WHITE, move(1)); if (i % 2) orb(top, .06)
    })
  },
  stave({ thread, orb, ring }) {
    // Five lines that were never ruled straight, and what was written on them.
    const line = (row: number) => (t: number): Vec => [1.3 - t * 4.1, (row - 2) * .24 * (.5 + bump(t * .9 + .05)), .12 * Math.sin(t * 6)]
    const move = (t: number): Move => [RIPPLE, .2 * bump(t * .8 + .1), 0, t * 5]
    times(5, row => thread(44, line(row), .014, { skin: row % 2 ? SOFT : [0, .8], move }))
    times(13, i => { const t = (i + .6) / 13.5, p = line(Math.floor(scatter(i + 2) * 5))(t); orb(p, .1, i % 3 ? i % 2 ? TINT : SECOND : WHITE, move(t)); if (i % 2) thread(3, u => add(p, [.07, (p[1] > 0 ? -.46 : .46) * u, 0]), .014, { skin: SECOND, move: move(t) }) })
    ring([1.35, 0, 0], .34, [1, 0, .35], { width: .03, move: [ROLL, .4, 0, 0] })
  },
  overture({ poly, ring, orb, thread, hair, both }) {
    // Guardian: the whole house takes flight. A rose window, two curtains, a train of pipes.
    const spin: Move = [WHEEL, .06, 0, 0], at = (p: Vec): Vec => p
    times(12, (i, a) => { poly(pane(a, .2, .3, .92).map(at), { width: .022, skin: i % 2 ? SECOND : TINT, move: spin }); orb(flat(a, .64), .05, i % 2 ? WHITE : SECOND, spin); ring(flat(a + TAU / 24, 1.1), .13, [0, 0, 1], { width: .016, skin: SOFT, move: spin }) })
    ring([0, 0, 0], 1.3, [0, 0, 1], { width: .032 }); ring([0, 0, 0], .24, [0, 0, 1], { width: .022, skin: SECOND }); orb([0, 0, 0], .18)
    both(side => {
      times(7, i => {
        const a = lerp(.3, 1.5, i / 6), root: Vec = [Math.cos(a + .6) * 1.3, side * Math.sin(a + .6) * 1.3, 0], long = 2.35 - i * .17
        const fold = (t: number): Vec => [root[0] - long * t * (.35 + .5 * i / 6), root[1] + side * long * t * (.85 - .55 * i / 6), .3 * bump(t)]
        const move = (t: number): Move => [FLAP, .4 * t, -i * .2, t]
        thread(18, fold, t => .15 * bump(t * .8 + .14), { veil: true, skin: [i % 3 ? i % 2 ? 1 : 0 : 2, .85], move }); orb(fold(1), .06, WHITE, move(1))
      })
      thread(14, t => [1.5 + .62 * Math.sin(t * 1.9), side * (.42 * bump(t * .9 + .1) + .05), 0], t => .07 * bump(t * .9 + .1) + .005, { veil: true, skin: WHITE, move: [JAW, .8 * side, 0, 1.45] })
    })
    times(7, i => { const y = (i - 3) * .2, { tip, move } = hair([-1.35, y, 0], [-1, y * .25, 0], 3 - .4 * Math.abs(i - 3), { phase: i * .6, sway: .09, width: .03, skin: [i % 2 ? 1 : 0, .9], steps: 26 }); ring(tip, .11, [1, 0, .5], { width: .02, move }); orb(tip, .05, WHITE, move) })
  },
} satisfies Beings

/** Harmony: every level brings back an organ of an earlier realm, until together they make a rose window. */
export function route({ poly, bolt, ring, orb, thread, hair, both, during }: Painter) {
  const slow: Move = [WHEEL, .06, 0, 0]
  // Ice: the six needles.
  during(1.4, 99, () => times(6, (_, a) => { thread(4, t => flat(a, .62 + t * .42), t => .034 * (1 - t) + .007, { move: slow }); orb(flat(a, 1.08), .045, WHITE, slow) }))
  // Fire: the chained tail.
  during(2.2, 99, () => {
    times(9, i => { const x = -1.2 - i * .3, r = .32 * (1 - i * .075); poly([[x + .2, 0, 0], [x, r, 0], [x - .2, 0, 0], [x, -r, 0]], { width: .022, skin: i % 2 ? SECOND : TINT, move: [ROLL, .24, -i * .5, 0] }); orb([x, 0, 0], .05 - i * .003) })
    both(side => thread(14, t => [.62 + .6 * Math.sin(t * 1.9), side * (.36 * bump(t * .88 + .12) + .03), 0], t => .05 * bump(t * .9 + .1) + .005, { veil: true, skin: WHITE, move: [JAW, .8 * side, 0, .6] }))
  })
  // Rock and storm: floating plates, joined by arcs.
  during(3.15, 99, () => times(8, (i, a) => {
    const far = 1.38, spin: Move = [WHEEL, -.05, 0, 0], next = a + TAU / 8
    poly([flat(a, far - .14), flat(a - .13, far, .1), flat(a, far + .2), flat(a + .13, far, -.1)], { width: .02, skin: i % 2 ? SECOND : TINT, move: spin })
    bolt(flat(a + .15, far), flat(next - .15, far), .05, i * 7, { corners: 5, width: .013, skin: SOFT, move: spin })
  }))
  // Together: a window with depth, its outer panes leaning back.
  during(4.15, 99, () => {
    times(12, (i, a) => {
      poly(pane(a, .16, 1.62, 2.2, .12), { width: .024, skin: i % 2 ? SECOND : TINT, move: slow })
      thread(6, t => flat(a, lerp(1.7, 2.12, t), .12), t => .07 * bump(t), { veil: true, skin: [i % 3, .9], move: slow })
      const c = flat(a + TAU / 24, 2.36, -.14)
      ring(c, .2, [Math.cos(a) * .4, Math.sin(a) * .4, 1], { width: .016, skin: i % 2 ? TINT : SECOND, move: slow }); orb(c, .055, WHITE, slow)
      thread(8, t => flat(a + t * TAU / 12, 1.6 - .07 * bump(t), .12), .014, { skin: SOFT, move: slow })
    })
    ring([0, 0, -.2], 2.62, [0, 0, 1], { width: .02, skin: SOFT, move: slow })
    times(5, i => { const y = (i - 2) * .3, { tip, move } = hair([-2.4, y, 0], [-1, y * .5, 0], 1.7 - .22 * Math.abs(i - 2), { veil: true, width: .11, phase: i * .8, sway: .12, skin: [i % 3, .7] }); orb(tip, .05, WHITE, move) })
  })
}
