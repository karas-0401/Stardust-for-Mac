import { add, bump, FAINT, FLAP, flat, JAW, lerp, PULSE, RIPPLE, ROLL, round, SECOND, SOFT, TAU, times, TINT, WHEEL, WHITE, type Beings, type Move, type Painter, type Vec } from '../strokes'

// Rings, crystals and slow threads.
export const beings = {
  mote({ ring, orb, hair }) {
    ring([0, 0, 0], .78, [.35, 0, 1], { width: .075 })
    orb([0, 0, 0], .24)
    hair([-.76, 0, 0], [-1, .3, 0], .8, { width: .05, sway: .4, steps: 8 })
  },
  flake({ thread, orb }) {
    orb([0, 0, 0], .26)
    times(6, (i, a) => {
      const spin: Move = [WHEEL, .16, 0, 0], long = i % 2 ? .7 : 1.05
      thread(3, t => flat(a, .3 + t * (long - .3)), .05, { move: spin })
      orb(flat(a, long + .05), .1, SECOND, spin)
    })
  },
  twin({ ring, orb, thread }) {
    // Two rings share one endless thread.
    const spin: Move = [WHEEL, .34, 0, 0]
    thread(48, t => { const a = t * TAU; return [Math.sin(a) * 1.15, Math.sin(a * 2) * .5, Math.cos(a) * .3] }, .03, { skin: SOFT, move: spin })
    for (const side of [1, -1]) { ring([.72 * side, 0, 0], .34, [.2 * side, .3, 1], { width: .045, move: spin }); orb([.72 * side, 0, 0], .15, side > 0 ? WHITE : SECOND, spin) }
  },
  comet({ ring, orb, hair }) {
    orb([.35, 0, 0], .24)
    ring([.35, 0, 0], .52, [1, 0, .5], { width: .04 })
    times(3, (i, a) => {
      const { tip, move } = hair(add([.05, 0, 0], round(a + .5, .4)), add([-1, 0, 0], round(a + .5, .22)), 2.1 + i * .3, { phase: i * 2, width: .032 })
      ring(tip, .13, [.4, 0, 1], { width: .03, skin: SECOND, move })
    })
  },
  moonwing({ thread, orb, hair, both }) {
    // Two crescents beat around one light.
    orb([.1, 0, 0], .2)
    both(side => {
      thread(20, t => { const a = lerp(-2.1, 1.1, t); return [.25 + Math.sin(a) * .8 - .1, side * (.2 + Math.cos(a * .78 + .35) * .95), 0] }, t => .17 * bump(t) ** .8 + .006, { veil: true, skin: [0, 1.3], move: (_, p) => [FLAP, .75 * Math.abs(p[1]), 0, Math.abs(p[1]) * .6] })
      hair([-.1, .06 * side, 0], [-1, .2 * side, 0], 1.3, { phase: side, width: .028, skin: SECOND })
    })
  },
  lantern({ ring, orb, thread, hair }) {
    // Five hoops remember a bell that is not there.
    const bell = (t: number) => [.85 - t * 1.25, .95 * Math.sin(Math.min(1, t * .9 + .14) * 1.6)] as const
    times(5, i => { const t = i / 4, [x, r] = bell(t); ring([x, 0, 0], r, [1, 0, 0], { width: .022 + .01 * Number(i === 4), skin: [0, .45 + .16 * i], move: [PULSE, .22 * t, 0, .1 * t] }) })
    times(8, (i, a) => {
      if (i % 2 === 0) thread(14, t => { const [x, r] = bell(t); return round(a, r, x) }, .014, { skin: FAINT, move: t => [PULSE, .22 * t, 0, .1 * t] })
      hair(round(a, .93, -.4), add([-1, 0, 0], round(a, .1)), 1.3 + (i * 5 % 8) * .13, { phase: i * 1.1, width: .018, skin: SOFT })
      orb(round(a, .95, -.4), .06, WHITE, [PULSE, .22, 0, .1])
    })
    orb([.25, 0, 0], .26, SECOND)
  },
  harp({ thread, orb }) {
    // A crescent strung with light; the strings tremble one after another.
    const bow = (t: number): Vec => { const a = lerp(-1.75, 1.75, t); return [-.55 + Math.cos(a) * 1.25, Math.sin(a) * 1.25, .18 * Math.cos(a * 2)] }
    thread(36, bow, t => .13 * bump(t) ** .7 + .008, { veil: true, skin: [0, 1.25], move: (_, p) => [FLAP, .34 * Math.abs(p[1]), 0, Math.abs(p[1])] })
    times(7, i => {
      const t = lerp(.12, .88, i / 6), top = bow(t), root: Vec = [-1.35 - .3 * bump(i / 6), top[1] * .28, 0]
      thread(10, u => [lerp(top[0], root[0], u), lerp(top[1], root[1], u), lerp(top[2], root[2], u)], .014, { skin: SOFT, move: (u, p) => [RIPPLE, .13 * bump(u), i * 1.3, Math.abs(p[1])] })
      orb([lerp(top[0], root[0], .3 + .08 * (i % 3)), lerp(top[1], root[1], .3 + .08 * (i % 3)), 0], .065, i % 2 ? SECOND : WHITE)
    })
  },
  helix({ thread, orb }) {
    const strand = (t: number, half: number): Vec => round(t * TAU * 2.1 + half * Math.PI, .48 * Math.sqrt(bump(t * .92 + .04)), 1.3 - t * 4)
    const spin: Move = [ROLL, .45, 0, 0]
    for (const half of [0, 1]) thread(72, t => strand(t, half), .03, { skin: half ? SECOND : TINT, move: spin })
    times(13, i => {
      const t = (i + .5) / 13, a = strand(t, 0), b = strand(t, 1)
      thread(2, u => [a[0], lerp(a[1], b[1], u), lerp(a[2], b[2], u)], .012, { skin: FAINT, move: spin })
      orb(a, .07, WHITE, spin); orb(b, .07, WHITE, spin)
    })
  },
  halo({ ring, orb, hair }) {
    // A wheel of small rings sails around a slow gyroscope.
    ring([0, 0, 0], 1.12, [0, 0, 1], { width: .02, skin: SOFT, move: [WHEEL, .12, 0, 0] })
    times(12, (i, a) => {
      const spin: Move = [WHEEL, .12, 0, 0], c = flat(a, 1.12)
      ring(c, i % 3 ? .12 : .2, [Math.cos(a) * .5, Math.sin(a) * .5, 1], { width: .026, move: spin })
      orb(c, i % 3 ? .045 : .085, i % 3 ? SECOND : WHITE, spin)
    })
    ring([0, 0, 0], .46, [0, 1, 0], { width: .022, move: [ROLL, .6, 0, 0] })
    ring([0, 0, 0], .36, [.3, 0, 1], { width: .02, skin: SECOND, move: [ROLL, -.8, 1, 0] })
    orb([0, 0, 0], .16)
    for (const y of [-.4, 0, .4]) hair([-1.05, y, 0], [-1, y * .3, 0], 2 - Math.abs(y), { phase: y * 4, width: .022 })
  },
  kite({ thread, orb, hair, both }) {
    // Wings made only of their own ribs.
    const flap = (_: number, p: Vec): Move => [FLAP, .5 * (Math.abs(p[1]) / 2) ** 1.2 * 1.6, 0, Math.abs(p[1]) * .7]
    both(side => {
      thread(26, t => [.75 - 1.15 * t ** 1.8, side * (.08 + 2 * t), .1 * bump(t)], t => .05 * (1 - t) + .012, { move: flap })
      times(7, i => {
        const u = (i + 1) / 7.4, root: Vec = [.75 - 1.15 * u ** 1.8, side * (.08 + 2 * u), .1 * bump(u)], long = 1.35 * (1 - u) + .22
        const rib = (t: number): Vec => [root[0] - long * t, root[1] - side * .3 * t * t, root[2] - .06 * t]
        thread(12, rib, t => .085 * (1 - u * .6) * bump(t * .8 + .12), { veil: true, skin: [i % 2 ? 1 : 0, .6], move: flap })
        orb(rib(1), .05, WHITE, flap(0, rib(1)))
      })
    })
    times(3, i => orb([.5 - i * .42, 0, 0], .12 - i * .025, i ? SECOND : WHITE))
    hair([-.5, 0, 0], [-1, 0, 0], 2.5, { width: .028, sway: .1 })
  },
  dial({ ring, orb, thread, hair }) {
    // A clock without hours. Its circles disagree about the time.
    for (const [r, speed, width] of [[1.1, .1, .03], [.78, -.22, .018], [.42, .4, .026]]) ring([0, 0, 0], r, [0, 0, 1], { width, skin: r > 1 ? TINT : SOFT, move: [WHEEL, speed, 0, 0] })
    times(24, (i, a) => thread(2, t => flat(a, lerp(i % 6 ? 1 : .88, 1.1, t)), .018, { skin: i % 6 ? FAINT : TINT, move: [WHEEL, .1, 0, 0] }))
    times(5, (_, a) => orb(flat(a, .78), .07, SECOND, [WHEEL, -.22, 0, 0]))
    thread(8, t => flat(.4, t * 1.02), t => .04 * (1 - t) + .008, { skin: WHITE, move: [WHEEL, .9, 0, 0] })
    orb([0, 0, 0], .15)
    for (const side of [1, -1]) {
      const { tip, move } = hair([-.95, .5 * side, 0], [-1, .12 * side, -.1], 2.1, { phase: side * 1.4, width: .02, sway: .12 })
      ring(tip, .16, [0, 0, 1], { width: .025, move }); orb(tip, .06, WHITE, move)
    }
  },
  cathedral({ ring, orb, thread, hair, both }) {
    // Guardian: a nave of arches with lights walking through it.
    const wide = (t: number) => .16 + .98 * Math.sin(Math.min(1, t * .82 + .14) * Math.PI) ** .8, x = (t: number) => 1.5 - t * 4.6
    times(13, i => { const t = i / 12; ring([x(t), 0, 0], wide(t), [1, 0, .12], { width: .03 - .012 * t, skin: [0, i % 3 ? .42 : 1], move: [PULSE, .12, -i * .5, 0] }) })
    times(8, (i, a) => thread(40, t => round(a + .2, wide(t) * .99, x(t)), .011, { skin: i % 2 ? FAINT : SOFT, move: t => [PULSE, .12, -t * 6, 0] }))
    times(9, i => orb([x((i + .4) / 9), 0, 0], .15 * (1 - i * .07), i % 2 ? SECOND : WHITE))
    both(side => {
      for (const [k, long] of [[0, 1.9], [1, 1.4], [2, 1]]) {
        thread(20, t => [.5 - k * .85 - t * t * 1.25, side * (.95 - k * .1 + long * t), -.12 * t], t => .17 * bump(t * .84 + .12), { veil: true, skin: [1, .7], move: t => [FLAP, .46 * t, -k * .7, t] })
      }
      thread(16, t => { const a = lerp(-.2, 1.9, t); return [1.55 + Math.sin(a) * .5 - .1, side * (.1 + .46 * (1 - Math.cos(a)) * .75), 0] }, t => .075 * bump(t) + .006, { veil: true, skin: [2, 1], move: [JAW, .8 * side, 0, 1.5] })
      hair([-3, .1 * side, 0], [-1, .25 * side, 0], 1.7, { veil: true, width: .13, phase: side, skin: SOFT })
    })
  },
} satisfies Beings

// Condensing: everything settles around the centre in sixes. Needles, bell, moon sails, snow crown.
export function route({ ring, orb, thread, hair, both, during }: Painter) {
  const slow: Move = [WHEEL, .07, 0, 0]
  during(1.4, 3.5, () => {
    ring([0, 0, 0], .74, [0, 0, 1], { width: .02, skin: SOFT, move: slow })
    times(6, (_, a) => { thread(4, t => flat(a, .62 + t * .42), t => .035 * (1 - t) + .008, { move: slow }); orb(flat(a, 1.08), .05, WHITE, slow) })
  })
  during(2.2, 99, () => {
    const bell = (t: number) => [-.1 - t * 1.15, .5 + .42 * Math.sin(t * 1.7)] as const
    times(4, i => { const t = i / 3, [x, r] = bell(t); ring([x, 0, 0], r, [1, 0, 0], { width: .02, skin: [0, .6 + .15 * i], move: [PULSE, .2 * t, 0, .12 * t] }) })
    times(6, (_, a) => {
      thread(14, t => { const [x, r] = bell(t); return round(a, r, x) }, .013, { skin: FAINT, move: t => [PULSE, .2 * t, 0, .12 * t] })
      orb(round(a, .92, -1.25), .05, WHITE, [PULSE, .2, 0, .12])
    })
    both(side => thread(14, t => { const a = lerp(.15, 1.7, t); return [.56 + .34 * Math.sin(a), side * (.06 + .44 * (1 - Math.cos(a)) * .62), 0] }, t => .05 * bump(t) + .005, { veil: true, skin: WHITE, move: [JAW, .7 * side, 0, .6] }))
  })
  during(3.15, 99, () => both(side => {
    const flap = (_: number, p: Vec): Move => [FLAP, .34 * Math.max(0, Math.abs(p[1]) - .4), 0, Math.abs(p[1]) * .7]
    const sail = (t: number): Vec => { const a = lerp(-.5, 2.5, t); return [.1 + Math.cos(a) * .82 - .1 * t, side * (.55 + Math.sin(a) * .5 + 1.05 * bump(t * .75)), .06] }
    thread(28, sail, t => .1 * bump(t) ** .7 + .006, { veil: true, skin: [1, 1.2], move: flap })
    times(6, i => {
      const t = lerp(.2, .9, i / 5), tip = sail(t), root: Vec = [.2 - i * .16, side * .5, 0], line = (u: number): Vec => [lerp(root[0], tip[0], u), lerp(root[1], tip[1], u), .06 * u]
      thread(8, line, .011, { skin: SOFT, move: flap })
      orb(line(.55 + .1 * (i % 2)), .04, i % 2 ? SECOND : WHITE, flap(0, line(.6)))
    })
  }))
  during(4.15, 99, () => {
    // The needles of the second level return as a whole snowflake.
    times(6, (_, a) => {
      thread(10, t => flat(a, 1.2 + t * .85, .1), t => .036 * (1 - t * .6), { move: slow })
      for (const [r, long] of [[1.48, .34], [1.76, .23]]) for (const lean of [.95, -.95]) thread(4, t => add(flat(a, r, .1), flat(a + lean, long * t)), .02, { skin: SECOND, move: slow })
      orb(flat(a, 2.1, .1), .07, WHITE, slow)
      thread(8, t => { const b = a + t * TAU / 6; return flat(b, 1.2 - .13 * bump(t), .1) }, .018, { skin: SOFT, move: slow })
    })
    times(5, i => {
      const y = (i - 2) * .26
      const { tip, move } = hair([-1.15, y, 0], [-1, y * .45, 0], 2.4 - Math.abs(i - 2) * .35, { veil: true, width: .12, phase: i * .8, sway: .13, skin: [i % 2 ? 1 : 0, .6], steps: 24 })
      orb(tip, .05, WHITE, move)
    })
    times(5, i => { const a = (i - 2) * .34; thread(6, t => flat(a, .62 + t * (.36 + .12 * bump((i + .5) / 5)), .3 * t), .014, { skin: SECOND }); orb(flat(a, 1.02 + .12 * bump((i + .5) / 5), .3), .045) })
  })
}
