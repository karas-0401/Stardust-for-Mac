/** Verlet ropes that trail behind the traveller, so turns and blows ripple through them. */
const STRANDS = 11, NODES = 22
const STEP = 1 / 60
const FLOATS = 5

type Body = { x: number; y: number; angle: number; r: number; level: number; time: number; /** Most strands this body grows. */ strands: number }

export function createTendrils() {
  const x = new Float32Array(STRANDS * NODES), y = new Float32Array(x.length)
  const ox = new Float32Array(x.length), oy = new Float32Array(x.length)
  const vertices = new Float32Array(STRANDS * (NODES * 2 + 2) * FLOATS)
  let pending = 0, settled = false

  /** Strands by level: a bare grain, one thread, then three, seven and eleven arms. */
  const COUNT = [0, 1, 3, 7, 11, 11] as const
  function shown(strand: number, { level, strands }: Pick<Body, 'level' | 'strands'>) {
    // The first thread waits for the membrane it hangs from.
    if (level < 1.6) return 0
    const whole = Math.min(4, Math.floor(level) - 1), count = COUNT[whole] + (COUNT[whole + 1] - COUNT[whole]) * (level - 1 - whole)
    return Math.min(1, Math.max(0, Math.min(count, strands) - strand))
  }
  const side = (strand: number) => (strand === 0 ? 0 : strand % 2 ? 1 : -1) * Math.ceil(strand / 2)
  const reach = (strand: number, body: Body) => (
    (.35 + body.level * .52) * (1.1 - Math.abs(side(strand)) * .1 + (strand % 3 === 0 ? .4 : 0)) * shown(strand, body)
  )
  function root(strand: number, body: Body) {
    const s = side(strand), c = Math.cos(body.angle), n = Math.sin(body.angle)
    const sac = Math.min(1, Math.max(0, body.level - 2))
    const lx = (-.36 - .38 * sac + Math.abs(s) * .09) * body.r, ly = s * .075 * body.r
    return [body.x + lx * c - ly * n, body.y + lx * n + ly * c]
  }

  function step(body: Body) {
    const back = body.angle + Math.PI
    for (let strand = 0; strand < STRANDS; strand++) {
      const base = strand * NODES, length = reach(strand, body) * body.r / (NODES - 1)
      const spread = back + side(strand) * .13, [rx, ry] = root(strand, body)
      for (let i = 1; i < NODES; i++) {
        const k = base + i, along = i / NODES
        const vx = (x[k] - ox[k]) * .93, vy = (y[k] - oy[k]) * .93
        ox[k] = x[k]; oy[k] = y[k]
        // A gentle current keeps resting arms alive.
        const wave = Math.sin(body.time * 2.3 + strand * 1.9 - along * 5) * body.r * .011 * along
        const push = body.r * .0035 * (1 - along)
        x[k] += vx + Math.cos(spread) * push - Math.sin(back) * wave
        y[k] += vy + Math.sin(spread) * push + Math.cos(back) * wave
      }
      x[base] = rx; y[base] = ry
      for (let pass = 0; pass < 5; pass++) {
        for (let i = 1; i < NODES; i++) {
          const a = base + i - 1, b = base + i
          const dx = x[b] - x[a], dy = y[b] - y[a], distance = Math.hypot(dx, dy) || 1
          const error = (distance - length) / distance * (i === 1 ? 1 : .5)
          x[b] -= dx * error; y[b] -= dy * error
          if (i > 1) { x[a] += dx * error; y[a] += dy * error }
        }
      }
    }
  }

  return {
    vertices, floats: FLOATS,
    reset() { settled = false },
    shift(dx: number, dy: number) {
      for (let i = 0; i < x.length; i++) { x[i] += dx; ox[i] += dx; y[i] += dy; oy[i] += dy }
    },
    update(body: Body, dt: number) {
      // A jump is a new place, not a movement the arms should follow.
      if (Math.hypot(x[0] - body.x, y[0] - body.y) > body.r * 8) settled = false
      if (!settled) {
        settled = true
        for (let strand = 0; strand < STRANDS; strand++) {
          const [rx, ry] = root(strand, body)
          for (let i = 0; i < NODES; i++) {
            const k = strand * NODES + i
            x[k] = ox[k] = rx - Math.cos(body.angle) * i * .01; y[k] = oy[k] = ry - Math.sin(body.angle) * i * .01
          }
        }
      }
      pending = Math.min(pending + dt, STEP * 4)
      while (pending >= STEP) { step(body); pending -= STEP }
    },
    /** Writes one triangle strip and returns its vertex count. */
    write(body: Body) {
      let count = 0
      const put = (px: number, py: number, across: number, along: number, strand: number) => {
        vertices.set([px, py, across, along, strand], count++ * FLOATS)
      }
      for (let strand = 0; strand < STRANDS; strand++) {
        const grown = shown(strand, body)
        if (grown <= 0) continue
        const base = strand * NODES, [rx, ry] = root(strand, body)
        // The drawn root follows the interpolated body, not the last rope step.
        const shiftX = rx - x[base], shiftY = ry - y[base]
        const wide = body.r * (strand % 3 === 0 ? .075 : .05) * grown
        for (let i = 0; i < NODES; i++) {
          const k = base + i, p = base + Math.max(0, i - 1), n = base + Math.min(NODES - 1, i + 1)
          const tx = x[n] - x[p], ty = y[n] - y[p], size = Math.hypot(tx, ty) || 1, along = i / (NODES - 1)
          const width = wide * ((1 - along) ** .7 * .9 + .06 + (along > .76 ? .7 * Math.sin((along - .76) / .24 * Math.PI) : 0))
          const px = x[k] + shiftX * (1 - along), py = y[k] + shiftY * (1 - along)
          const nx = -ty / size * width, ny = tx / size * width
          if (i === 0) put(px + nx, py + ny, 1, along, strand)
          put(px + nx, py + ny, 1, along, strand)
          put(px - nx, py - ny, -1, along, strand)
          if (i === NODES - 1) put(px - nx, py - ny, -1, along, strand)
        }
      }
      return count
    },
  }
}
