import { compileProgram } from './compileProgram'
import { draw } from './anatomy'
import { NEBULA_FRAGMENT } from './backdrops'
import { flex, MAX_LEVEL, SPECIES, type Pose, type Creature, type Species } from './creatures'
import { FIRE_FRAGMENT, GRAIN_FRAGMENT, GRAIN_VERTEX, GRAINS, lights } from './genesis'
import { JOURNEY, REALMS, type Imprint, type Realm, type RealmId } from './realms'
import * as shaders from './shaders'
import { CORE_RADIUS, GENESIS, PASSAGE, pulseFront, REMAINS_SECONDS, WORLD_RADIUS, type Simulation, type StardustEvent } from './simulation'
import { VERTEX_FLOATS } from './strokes'
import { createTendrils } from './tendrils'

const MAX_BODIES = 160, BODY_FLOATS = 16
const MAX_SPARKS = 900, SPARK_FLOATS = 7
const MAX_ARCS = 64, ARC_FLOATS = 8
/** A chained current stays visible this long. */
const CURRENT_SECONDS = .7
const LIGHT_SIZE = 96
const GLOW_LEVELS = 5
const STARS = 620
/** Screen shake falls to zero in a straight line; springy decay reads as jelly. */
const SHAKE_SECONDS = .15
/** A new backdrop seeps across the view this slowly after a level. */
const SPREAD_SECONDS = 9
/** Share of the next backdrop that arrives bite by bite while growing toward it. */
const SEEP = .6
/** One realm replaces another over this time. */
const REPLACE_SECONDS = 9

/** Lower tiers drop nebula resolution first, then glow and sparks. */
const QUALITY = [
  { nebula: .5, glow: 5, sparks: 900 },
  { nebula: .36, glow: 5, sparks: 600 },
  { nebula: .25, glow: 4, sparks: 350 },
] as const

type Target = { texture: WebGLTexture; frame: WebGLFramebuffer; width: number; height: number }
type Program = { handle: WebGLProgram; uniforms: Map<string, WebGLUniformLocation | null> }
type Spark = { x: number; y: number; vx: number; vy: number; size: number; age: number; life: number; r: number; g: number; b: number; homing: boolean }

type Route = { front: number; back: number; swim: number; waves: number; tempo: number; tilt: number; strands: number; skin: Realm['high']; accent: Realm['high']; coat: number }
/** How the traveller carries the body of each realm, the two colors it is drawn in and where its pearl begins. */
const ROUTE: Record<RealmId, Route> = {
  dust: { front: 1.2, back: 1.8, swim: .04, waves: .5, tempo: 2, tilt: .42, strands: 0, skin: [.82, .78, .8], accent: [1.35, .74, .26], coat: .1 },
  ice: { front: 1, back: 2.6, swim: .05, waves: .5, tempo: 2.6, tilt: .12, strands: 5, skin: [.08, .62, 1.05], accent: [.62, .28, 1.25], coat: .7 },
  fire: { front: 1.2, back: 4.4, swim: .3, waves: 1.15, tempo: 3.6, tilt: .06, strands: 0, skin: [.82, .26, 1.15], accent: [1.6, .72, .12], coat: .05 },
  rock: { front: 1.3, back: 3.4, swim: .05, waves: .6, tempo: 2, tilt: .22, strands: 0, skin: [.3, .95, .62], accent: [.95, 1.2, .2], coat: .45 },
  storm: { front: 1.4, back: 3.6, swim: .1, waves: .8, tempo: 3.2, tilt: .2, strands: 0, skin: [.35, .72, 1.5], accent: [1.4, .3, 1], coat: .85 },
  opera: { front: 1.3, back: 4, swim: .12, waves: .8, tempo: 2.4, tilt: .16, strands: 1, skin: [1.3, .72, .32], accent: [.35, .55, 1.45], coat: .3 },
  calm: { front: 1.4, back: 3.9, swim: .08, waves: .6, tempo: 1.4, tilt: .3, strands: 0, skin: [.85, .8, .88], accent: [.6, 1, 1], coat: .6 },
}
/** The keepsake of a finished realm, carried as a small companion. */
const KEEPSAKE: Record<Imprint, Species> = { ice: 'flake', fire: 'ember', rock: 'chip', storm: 'jolt', opera: 'petal' }
const CAST = Object.keys(SPECIES) as Species[]
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Flattens on contact, overshoots once, then rests. */
const squash = (seconds: number, amount: number) => amount * Math.exp(-seconds * 11) * Math.cos(seconds * 21)
const blendRgb = (a: Realm['high'], b: Realm['high'], t: number) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)] as const
const ramp = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export async function createRenderer(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' })
  if (!gl) throw new Error('WebGL2 is unavailable')
  const hdr = Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))
  const programs = new Map<string, Program>()
  const textures = new Set<WebGLTexture>(), frames = new Set<WebGLFramebuffer>()
  const buffers: WebGLBuffer[] = [], arrays: WebGLVertexArrayObject[] = []

  const compile = async (name: string, vertex: string, fragment: string) => {
    programs.set(name, { handle: await compileProgram(gl, vertex, fragment, signal), uniforms: new Map() })
  }
  // A cancelled or failed start must not leave a live context behind.
  try {
    await Promise.all([
      compile('noise', shaders.SCREEN_VERTEX, shaders.NOISE_FRAGMENT),
      compile('nebula', shaders.SCREEN_VERTEX, NEBULA_FRAGMENT),
      compile('copy', shaders.SCREEN_VERTEX, shaders.COPY_FRAGMENT),
      compile('stars', shaders.STAR_VERTEX, shaders.STAR_FRAGMENT),
      compile('bodies', shaders.CREATURE_VERTEX, shaders.CREATURE_FRAGMENT),
      compile('beings', shaders.BEING_VERTEX, shaders.BEING_FRAGMENT),
      compile('tendrils', shaders.TENDRIL_VERTEX, shaders.TENDRIL_FRAGMENT),
      compile('sparks', shaders.PARTICLE_VERTEX, shaders.PARTICLE_FRAGMENT),
      compile('arcs', shaders.ARC_VERTEX, shaders.ARC_FRAGMENT),
      compile('genesis', shaders.SCREEN_VERTEX, FIRE_FRAGMENT),
      compile('grains', GRAIN_VERTEX, GRAIN_FRAGMENT),
      compile('down', shaders.SCREEN_VERTEX, shaders.DOWN_FRAGMENT),
      compile('up', shaders.SCREEN_VERTEX, shaders.UP_FRAGMENT),
      compile('composite', shaders.SCREEN_VERTEX, shaders.COMPOSITE_FRAGMENT),
    ])
  } catch (error) {
    for (const program of programs.values()) gl.deleteProgram(program.handle)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    throw error
  }

  let active: Program
  function select(name: string) { active = programs.get(name)!; gl!.useProgram(active.handle) }
  function at(name: string) {
    if (!active.uniforms.has(name)) active.uniforms.set(name, gl!.getUniformLocation(active.handle, name))
    return active.uniforms.get(name)!
  }
  const set = (name: string, ...v: number[]) => {
    if (v.length === 1) gl.uniform1f(at(name), v[0])
    else if (v.length === 2) gl.uniform2f(at(name), v[0], v[1])
    else if (v.length === 3) gl.uniform3f(at(name), v[0], v[1], v[2])
    else gl.uniform4f(at(name), v[0], v[1], v[2], v[3])
  }
  const bind = (name: string, unit: number, texture: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.uniform1i(at(name), unit)
  }

  function target(width: number, height: number, repeat = false): Target {
    const texture = gl!.createTexture(), frame = gl!.createFramebuffer()
    textures.add(texture); frames.add(frame)
    gl!.bindTexture(gl!.TEXTURE_2D, texture)
    const levels = repeat ? Math.floor(Math.log2(width)) + 1 : 1
    gl!.texStorage2D(gl!.TEXTURE_2D, levels, hdr ? gl!.RGBA16F : gl!.RGBA8, width, height)
    const wrap = repeat ? gl!.REPEAT : gl!.CLAMP_TO_EDGE
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, wrap)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, wrap)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, repeat ? gl!.LINEAR_MIPMAP_LINEAR : gl!.LINEAR)
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, frame)
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, texture, 0)
    return { texture, frame, width, height }
  }
  function release(item: Target) {
    gl!.deleteTexture(item.texture); gl!.deleteFramebuffer(item.frame)
    textures.delete(item.texture); frames.delete(item.frame)
  }
  const into = (item: Target | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, item?.frame ?? null)
    gl.viewport(0, 0, item?.width ?? canvas.width, item?.height ?? canvas.height)
  }
  const screen = gl.createVertexArray()
  arrays.push(screen)
  const cover = () => { gl.bindVertexArray(screen); gl.drawArrays(gl.TRIANGLES, 0, 3) }

  function instances(floats: number, count: number, sizes: readonly number[]) {
    const array = gl!.createVertexArray(), buffer = gl!.createBuffer()
    arrays.push(array); buffers.push(buffer)
    gl!.bindVertexArray(array)
    gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer)
    gl!.bufferData(gl!.ARRAY_BUFFER, floats * count * 4, gl!.DYNAMIC_DRAW)
    let offset = 0
    sizes.forEach((size, index) => {
      gl!.enableVertexAttribArray(index)
      gl!.vertexAttribPointer(index, size, gl!.FLOAT, false, floats * 4, offset * 4)
      gl!.vertexAttribDivisor(index, 1)
      offset += size
    })
    return { array, buffer, data: new Float32Array(floats * count) }
  }
  const bodies = instances(BODY_FLOATS, MAX_BODIES, [4, 4, 4, 4])
  const traveller = instances(BODY_FLOATS, 1, [4, 4, 4, 4])
  const tendrils = createTendrils()
  const ropes = { array: gl.createVertexArray(), buffer: gl.createBuffer() }
  arrays.push(ropes.array); buffers.push(ropes.buffer)
  gl.bindVertexArray(ropes.array)
  gl.bindBuffer(gl.ARRAY_BUFFER, ropes.buffer)
  gl.bufferData(gl.ARRAY_BUFFER, tendrils.vertices.byteLength, gl.DYNAMIC_DRAW)
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, tendrils.floats * 4, 0)
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, tendrils.floats * 4, 16)
  const sparkBuffer = instances(SPARK_FLOATS, MAX_SPARKS, [4, 3])
  const arcBuffer = instances(ARC_FLOATS, MAX_ARCS, [4, 4])
  /** Currents that have already jumped and are fading where they ran. */
  const currents: { x: number; y: number; toX: number; toY: number; age: number; seed: number }[] = []

  /** A being is drawn once, the first time its species appears. */
  const models = new Map<Species | RealmId, { array: WebGLVertexArrayObject; count: number }>()
  function model(species: Species | RealmId) {
    let entry = models.get(species)
    if (!entry) {
      const { vertices, indices } = draw(species)
      const array = gl!.createVertexArray(), points = gl!.createBuffer(), order = gl!.createBuffer()
      arrays.push(array); buffers.push(points, order)
      gl!.bindVertexArray(array)
      gl!.bindBuffer(gl!.ARRAY_BUFFER, points); gl!.bufferData(gl!.ARRAY_BUFFER, vertices, gl!.STATIC_DRAW)
      gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, order); gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, indices, gl!.STATIC_DRAW)
      let offset = 0
      for (const [index, size] of [3, 3, 4, 2, 4, 2].entries()) {
        gl!.enableVertexAttribArray(index)
        gl!.vertexAttribPointer(index, size, gl!.FLOAT, false, VERTEX_FLOATS * 4, offset * 4)
        offset += size
      }
      entry = { array, count: indices.length }
      models.set(species, entry)
    }
    return entry
  }

  const noise = target(1024, 1024, true)
  into(noise)
  select('noise'); cover()
  gl.bindTexture(gl.TEXTURE_2D, noise.texture)
  gl.generateMipmap(gl.TEXTURE_2D)

  // World-space light the player has released by eating.
  const light = new Uint8Array(LIGHT_SIZE * LIGHT_SIZE)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  const lightMap = () => {
    const texture = gl!.createTexture()
    textures.add(texture)
    gl!.bindTexture(gl!.TEXTURE_2D, texture)
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.R8, LIGHT_SIZE, LIGHT_SIZE, 0, gl!.RED, gl!.UNSIGNED_BYTE, light)
    for (const [key, value] of [[gl!.TEXTURE_MIN_FILTER, gl!.LINEAR], [gl!.TEXTURE_MAG_FILTER, gl!.LINEAR],
      [gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE], [gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE]]) gl!.texParameteri(gl!.TEXTURE_2D, key, value)
    return texture
  }
  // The realm being left keeps its own map until it has been replaced.
  let lightTexture = lightMap(), formerLight = lightMap()
  /** What is on screen follows `light`, so a meal glows outward instead of switching on. */
  const glowing = new Float32Array(light.length), shownLight = new Uint8Array(light.length)
  let lightDirty = false
  function brighten(x: number, y: number, radius: number, amount: number) {
    const cell = WORLD_RADIUS * 2.6 / LIGHT_SIZE
    const cx = x / cell + LIGHT_SIZE / 2, cy = y / cell + LIGHT_SIZE / 2, reach = Math.ceil(radius / cell * 2)
    for (let j = Math.max(0, Math.floor(cy - reach)); j < Math.min(LIGHT_SIZE, cy + reach); j++) {
      for (let i = Math.max(0, Math.floor(cx - reach)); i < Math.min(LIGHT_SIZE, cx + reach); i++) {
        const distance = Math.hypot(i + .5 - cx, j + .5 - cy) * cell / radius
        const index = j * LIGHT_SIZE + i
        light[index] = Math.min(255, light[index] + amount * 255 * Math.exp(-distance * distance * 1.4))
      }
    }
    lightDirty = true
  }

  let scene: Target, nebula: Target
  let glow: Target[] = []
  let quality = 0, sized = ''
  function resize() {
    const key = `${canvas.width}x${canvas.height}@${quality}`
    if (key === sized) return
    if (sized) for (const item of [scene, nebula, ...glow]) release(item)
    sized = key
    const { width, height } = canvas
    scene = target(width, height)
    const scale = QUALITY[quality].nebula
    nebula = target(Math.max(2, Math.round(width * scale)), Math.max(2, Math.round(height * scale)))
    glow = Array.from({ length: GLOW_LEVELS }, (_, i) => target(Math.max(2, width >> (i + 1)), Math.max(2, height >> (i + 1))))
  }

  const sparks: Spark[] = []
  function burst(x: number, y: number, count: number, options: { speed: number; size: number; life: number; color: readonly number[]; homing?: boolean; aim?: number; cone?: number }) {
    for (let i = 0; i < count && sparks.length < QUALITY[quality].sparks; i++) {
      const angle = options.aim === undefined ? Math.random() * Math.PI * 2
        : options.aim + (Math.random() + Math.random() - 1) * (options.cone ?? 1)
      const speed = options.speed * (.25 + Math.random())
      const tint = .7 + Math.random() * .6
      sparks.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        size: options.size * (.5 + Math.random()), age: 0, life: options.life * (.6 + Math.random() * .8),
        r: options.color[0] * tint, g: options.color[1] * tint, b: options.color[2] * tint, homing: options.homing ?? false,
      })
    }
  }

  /** The realm being left, still drawn where it was while the new one covers it. */
  let former: { realm: Realm; dx: number; dy: number; age: number; stage: number } | null = null
  /** Stars have no place in the world, so a passage moves them along with the view. */
  const shift = { x: 0, y: 0 }
  let frost = 0, flame = 0
  const carried = { rock: 0, storm: 0, opera: 0 }
  /** The backdrop's stage, 1–5: `ahead` of the spreading front and `now` behind it. */
  const ground = { ahead: 1, now: 1, age: SPREAD_SECONDS }
  function growGround(simulation: Simulation, dt: number, reduced: boolean) {
    const { player, state, camera } = simulation
    const target = player.level + (player.level < MAX_LEVEL ? player.growth * SEEP : 0)
    if (target - ground.now > 1.5) { ground.now = target; ground.age = SPREAD_SECONDS }
    ground.now += (target - ground.now) * (1 - Math.exp(-dt * .45))
    ground.age = Math.min(SPREAD_SECONDS, ground.age + dt)
    const t = ground.age / SPREAD_SECONDS, spreading = t < 1
    // A bloom shows the whole realm at once, then lets it sink back to the player's own stage.
    const bloom = 1 + (MAX_LEVEL - 1) * Math.min(1, state.bloom)
    const reach = camera.view * .5 * Math.hypot(1, state.aspect), soft = reach * 1.6
    const level = reduced && spreading ? mix(ground.ahead, ground.now, ramp(0, 1, t)) : ground.now
    return {
      ahead: Math.max(bloom, spreading && !reduced ? ground.ahead : level), behind: Math.max(bloom, level),
      radius: mix(-soft, reach + soft * 1.8, t * t * (3 - 2 * t)), soft,
    }
  }

  const shake = { left: 0, strength: 0, x: 0, y: 0 }
  function jolt(strength: number, x: number, y: number) {
    if (shake.left > 0 && strength < shake.strength * shake.left / SHAKE_SECONDS) return
    shake.left = SHAKE_SECONDS; shake.strength = strength; shake.x = x; shake.y = y
  }

  let leaving: Realm = REALMS[JOURNEY[0]]
  function react(event: StardustEvent, simulation: Simulation) {
    const { player, camera } = simulation, realm = simulation.realm()
    if (event.type === 'hit') {
      const aim = Math.atan2(event.dy, event.dx), view = camera.view
      // Shards fly along the blow; a thinner spray kicks back toward the mouth.
      burst(event.x, event.y, Math.round(4 + event.power * 40), { speed: view * (.18 + event.power * .5), size: view * .0065, life: .65, color: realm.food, aim, cone: .75 })
      if (event.rank > 0) {
        burst(event.x, event.y, Math.round(event.power * 18), { speed: view * .3, size: view * .005, life: .4, color: [1.4, 1.4, 1.5], aim: aim + Math.PI, cone: 1.1 })
        jolt(.002 + event.power * .011, event.dx, event.dy)
      }
    } else if (event.type === 'dash') {
      burst(event.x, event.y, 16, { speed: camera.view * .3, size: camera.view * .007, life: .5, color: realm.high, aim: Math.atan2(-event.dy, -event.dx), cone: .6 })
    } else if (event.type === 'eat') {
      brighten(event.x, event.y, 9 + event.rank * 4 + player.level * 2, .34)
      burst(event.x, event.y, 7 + event.rank * 5, { speed: camera.view * .16, size: camera.view * .008, life: .8, color: realm.food, homing: true })
      burst(event.x, event.y, 3 + event.rank * 3, { speed: camera.view * .07, size: camera.view * .013, life: 1.5, color: realm.high })
    } else if (event.type === 'level' || event.type === 'ripe') {
      if (event.type === 'level') { ground.ahead = ground.now; ground.now = event.level; ground.age = 0 }
      brighten(player.x, player.y, 34, .7)
      burst(player.x, player.y, 70, { speed: camera.view * .34, size: camera.view * .009, life: 1.5, color: realm.high })
      burst(player.x, player.y, 36, { speed: camera.view * .2, size: camera.view * .014, life: 1.9, color: realm.accent })
    } else if (event.type === 'bite') {
      burst(event.x, event.y, 60, { speed: camera.view * .6, size: camera.view * .009, life: 1.1, color: realm.threat, aim: Math.atan2(event.dy, event.dx), cone: 1.2 })
      jolt(.016, event.dx, event.dy)
    } else if (event.type === 'burst' || event.type === 'ring') {
      jolt(.006, 0, 1)
      burst(event.x, event.y, 34, { speed: event.r * 1.5, size: camera.view * .011, life: .9, color: realm.high })
    } else if (event.type === 'freeze') {
      burst(event.x, event.y, 18, { speed: event.r * 1.4, size: camera.view * .008, life: 1.1, color: REALMS.ice.high })
    } else if (event.type === 'shatter') {
      // The plates fly off; nothing of the body is lost yet.
      burst(event.x, event.y, 26, { speed: event.r * 4, size: camera.view * .009, life: 1, color: realm.high })
      jolt(.005, 0, 1)
    } else if (event.type === 'pulse') {
      burst(event.x, event.y, 14, { speed: event.r * 1.6, size: camera.view * .008, life: 1.6, color: realm.accent })
    } else if (event.type === 'zap') {
      burst(event.x, event.y, 22, { speed: camera.view * .4, size: camera.view * .007, life: .7, color: realm.high })
      jolt(.006, 1, 0)
    } else if (event.type === 'chain') {
      currents.push({ x: event.x, y: event.y, toX: event.toX, toY: event.toY, age: 0, seed: Math.random() })
    } else if (event.type === 'collapse') {
      // The life of this realm comes apart into drifting light.
      for (const creature of simulation.creatures) {
        burst(creature.x, creature.y, 3 + creature.rank * 5, { speed: camera.view * .06, size: camera.view * .009, life: 3.4, color: creature.rank % 2 ? realm.food : realm.high })
      }
    } else if (event.type === 'reveal') {
      former = { realm: leaving, dx: event.dx, dy: event.dy, age: 0, stage: ground.now }
      ;[lightTexture, formerLight] = [formerLight, lightTexture]
      light.fill(0); glowing.fill(0); lightDirty = true
      ground.ahead = ground.now = 1; ground.age = SPREAD_SECONDS
      shift.x += event.dx; shift.y += event.dy
      tendrils.shift(event.dx, event.dy)
      for (const spark of sparks) { spark.x += event.dx; spark.y += event.dy }
      currents.length = 0
    } else if (event.type === 'birth') {
      light.fill(0); glowing.fill(0); lightDirty = true
      ground.ahead = ground.now = 1; ground.age = SPREAD_SECONDS
      former = null
      sparks.length = 0
      tendrils.reset()
      currents.length = 0
    }
  }

  function moveSparks(simulation: Simulation, dt: number) {
    const { player } = simulation
    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i]
      spark.age += dt
      if (spark.age > spark.life) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue }
      const drag = Math.exp(-dt * 2.1)
      spark.vx *= drag; spark.vy *= drag
      if (spark.homing && spark.age > .14) {
        const pull = 1 - Math.exp(-dt * 7 * spark.age / spark.life)
        spark.x += (player.x - spark.x) * pull; spark.y += (player.y - spark.y) * pull
      }
      spark.x += spark.vx * dt; spark.y += spark.vy * dt
    }
  }

  let playerKnown = 1
  /** The route being worn, and the traveller's own flexing; neither affects play. */
  let form: RealmId = JOURNEY[0], faced = 0
  const pose: Pose = { spin: 0, bend: [0, 0, 0, 0], pitch: 0, roll: 0, beat: 0, seed: .3 }
  function drawScene(simulation: Simulation, blend: number, dt: number, reduced: boolean) {
    const { player, camera, creatures, remains, fields, arcs, state, imprints } = simulation
    const arriving = simulation.realm()
    leaving = arriving
    if (former && (former.age += dt) > REPLACE_SECONDS) former = null
    const replaced = former ? former.age / REPLACE_SECONDS : 1, t = ramp(0, 1, replaced)
    const was = former?.realm ?? arriving
    /** Creatures, stars and sparks change color together with the backdrop. */
    const realm = {
      id: arriving.id, high: blendRgb(was.high, arriving.high, t), mid: blendRgb(was.mid, arriving.mid, t), accent: blendRgb(was.accent, arriving.accent, t),
      food: blendRgb(was.food, arriving.food, t), threat: blendRgb(was.threat, arriving.threat, t), neutral: blendRgb(was.neutral, arriving.neutral, t),
    }
    const passing = state.phase === 'collapse' && !former ? state.phaseTime : -1
    const alive = passing < 0 ? 1 : 1 - ramp(0, PASSAGE.change - .2, passing)
    const view = mix(camera.pview, camera.view, blend)
    shake.left = Math.max(0, shake.left - dt)
    const power = reduced ? 0 : view * shake.strength * shake.left / SHAKE_SECONDS
    const along = (Math.random() * 1.4 - .4) * power, across = (Math.random() - .5) * power
    const cx = mix(camera.px, camera.x, blend) + shake.x * along - shake.y * across
    const cy = mix(camera.py, camera.y, blend) + shake.y * along + shake.x * across
    const aspect = canvas.width / canvas.height, time = state.time
    const frame = () => { set('uCamera', cx, cy); set('uView', view); set('uAspect', aspect) }

    if (lightDirty) {
      gl!.bindTexture(gl!.TEXTURE_2D, lightTexture)
      const ease = 1 - Math.exp(-dt * 1.1)
      let rest = 0
      for (let i = 0; i < light.length; i++) {
        glowing[i] += (light[i] - glowing[i]) * ease
        shownLight[i] = glowing[i] + .5
        rest = Math.max(rest, light[i] - glowing[i])
      }
      gl!.texSubImage2D(gl!.TEXTURE_2D, 0, 0, 0, LIGHT_SIZE, LIGHT_SIZE, gl!.RED, gl!.UNSIGNED_BYTE, shownLight)
      lightDirty = rest > .5
    }
    const growing = growGround(simulation, dt, reduced)
    const stage = () => {
      gl!.uniform4f(at('uWave'), mix(player.px, player.x, blend), mix(player.py, player.y, blend), growing.radius, growing.soft)
      set('uStage', growing.ahead, growing.behind)
    }
    gl!.disable(gl!.BLEND)
    into(nebula)
    select('nebula')
    bind('uNoise', 0, noise.texture)
    set('uView', view); set('uAspect', aspect); set('uWorld', WORLD_RADIUS); set('uTime', time)
    const backdrop = (place: Realm, map: WebGLTexture, dx: number, dy: number, show: number) => {
      set('uCamera', cx - dx, cy - dy); bind('uLight', 1, map); set('uShow', show); set('uForm', place.form)
      set('uDeep', ...place.deep); set('uMid', ...place.mid); set('uHigh', ...place.high); set('uAccent', ...place.accent)
      cover()
    }
    if (former) {
      set('uBloom', 0); set('uStage', former.stage, former.stage); gl!.uniform4f(at('uWave'), 0, 0, 0, 1)
      backdrop(former.realm, formerLight, former.dx, former.dy, 1)
      gl!.enable(gl!.BLEND)
      gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA)
    }
    stage(); set('uBloom', state.bloom)
    backdrop(arriving, lightTexture, 0, 0, former ? replaced : 1)
    gl!.disable(gl!.BLEND)

    into(scene)
    select('copy'); bind('uSource', 0, nebula.texture); cover()
    gl!.enable(gl!.BLEND)
    gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA)
    select('stars'); frame(); stage()
    set('uTime', time); set('uPixels', canvas.height); set('uShift', shift.x, shift.y)
    set('uHigh', ...realm.high); set('uFood', ...realm.food)
    gl!.bindVertexArray(screen)
    gl!.drawArrays(gl!.POINTS, 0, STARS)

    let count = 0
    const data = bodies.data
    const add = (x: number, y: number, r: number, angle: number, kind: number, link: number, seed: number, shown: number, vx = 0, vy = 0, frozen = 0, charge = 0, flash = 0, flat = 0, blow = 0, gape = 0) => {
      if (count >= MAX_BODIES) return
      const pad = r * 3.2
      if (Math.abs(x - cx) > view * aspect / 2 + pad || Math.abs(y - cy) > view / 2 + pad) return
      data.set([x, y, r, angle, kind, link, seed, shown, vx, vy, frozen, charge, flash, flat, blow, gape], count++ * BODY_FLOATS)
    }
    for (const field of fields) {
      const life = field.age / field.life, fade = ramp(0, .12, life) * (1 - ramp(.55, 1, life)) * alive
      if (field.kind === 'impact') add(field.x, field.y, field.r, 0, 13, life, field.seed, 1)
      else if (field.kind === 'pulse') add(field.x, field.y, Math.max(.01, pulseFront(field)), 0, 15, 0, field.seed, (1 - life) ** 1.2 * ramp(0, .1, life) * alive)
      else if (field.kind === 'ring') add(field.x, field.y, Math.max(.01, field.r * (1 - (1 - life) ** 3)), 0, 12, 0, field.seed, (1 - life) ** 1.5)
      else add(field.x, field.y, field.r * (field.kind === 'mist' ? .8 + life * .5 : 1), field.seed * 6.28, field.kind === 'mist' ? 10 : 11, 0, field.seed, fade)
    }
    const ready = Number(player.ripe)
    playerKnown += (ready - playerKnown) * .04
    // A swallowed core folds into the traveller; the next one is already waiting in the new realm.
    const fold = passing < 0 ? 0 : ramp(0, PASSAGE.change - .4, passing)
    if (fold < 1) add(player.x * fold, player.y * fold, CORE_RADIUS * (1 + .04 * Math.sin(time * 1.3)) * (1 - fold), 0, 20, playerKnown, 0, former ? t : 1)
    const herd: { creature: Creature; x: number; y: number; r: number; link: number; shown: number; squash: number; blow: number }[] = []
    const gather = (creature: Creature, r: number, link: number, shown: number, flat: number) => {
      const x = mix(creature.px, creature.x, blend), y = mix(creature.py, creature.y, blend), { front, back } = SPECIES[creature.species]
      const pad = r * (Math.max(front, back) + 1)
      if (shown <= 0 || Math.abs(x - cx) > view * aspect / 2 + pad || Math.abs(y - cy) > view / 2 + pad) return
      if (creature.shell) add(x, y, r, creature.angle, 14, link, creature.seed, shown)
      add(x, y, r, creature.angle, 40, link, creature.seed, shown, 0, 0, 0, 0, 0, 0, 0, creature.gape)
      herd.push({ creature, x, y, r, link, shown, squash: flat, blow: creature.strike })
    }
    for (const creature of creatures) {
      const link = simulation.relate(creature.rank)
      gather(creature, creature.r, link === 'food' ? 1 : link === 'threat' ? -1 : 0, ramp(0, creature.rank ? 1.6 : .9, creature.age) * alive, squash(creature.struck, .34))
    }
    for (const { creature, age } of remains) {
      // Swallowed bodies stretch thin as they are drawn in.
      const t = age / REMAINS_SECONDS
      gather(creature, Math.max(.01, creature.r * (1 - t * t)), 1, 1 - t ** 3, .34 - t * .85)
    }
    // Large bodies first: small ones swim in front of them.
    herd.sort((a, b) => b.r - a.r)
    const size = player.r * mix(.55, 1, ramp(1, 3, player.size))
    /** Finished realms stay along as small lights in orbit. */
    const companion = (i: number) => {
      const turn = time * .5 + i / Math.max(1, imprints.length) * Math.PI * 2, far = size * 1.75
      return { turn, x: mix(player.px, player.x, blend) + Math.cos(turn) * far, y: mix(player.py, player.y, blend) + Math.sin(turn) * far * .8 }
    }
    const flicker = player.shield > 0 && !reduced ? .75 + .25 * Math.sin(time * 11) : 1
    // Every route is the same dust at its smallest, so that is where one gives way to the next.
    if (form !== arriving.id && (!former || player.size < 1.35)) form = arriving.id
    const route = ROUTE[form], pace = Math.hypot(player.vx, player.vy)
    if (dt > 0) {
      const step = Math.atan2(Math.sin(player.angle - faced), Math.cos(player.angle - faced))
      faced = player.angle
      pose.spin += (step / dt - pose.spin) * (1 - Math.exp(-dt * 9))
      flex(pose, pose.spin * .22, step, dt, { back: route.back * player.r, limit: Math.min(.95, .3 * route.back), pace, tempo: route.tempo, tilt: route.tilt, agile: 5, cruise: view * .16 })
    }
    const body = {
      strands: route.strands,
      x: mix(player.px, player.x, blend), y: mix(player.py, player.y, blend), angle: player.angle,
      r: player.r, level: player.size, time,
    }
    tendrils.update(body, dt)
    {
      const c = Math.cos(-player.angle), s = Math.sin(-player.angle), scale = 1 / (view * .36)
      traveller.data.set([body.x, body.y, player.r, player.angle, 30, 0, player.seed, flicker,
        (player.vx * c - player.vy * s) * scale, (player.vx * s + player.vy * c) * scale, 0, 0,
        player.flash, squash(player.struck, player.hurt > 0 ? .34 : .16), player.strike - player.angle, player.gape])
    }
    select('bodies'); frame()
    bind('uNoise', 0, noise.texture)
    set('uTime', time); set('uLevel', player.size); set('uRoute', REALMS[form].form)
    const frosted = realm.id === 'ice' ? Math.max(Number(imprints.includes('ice')), state.lit * .8) : Number(imprints.includes('ice'))
    const burning = realm.id === 'fire' ? Math.max(Number(imprints.includes('fire')), state.lit) : Number(imprints.includes('fire'))
    frost += (frosted - frost) * (1 - Math.exp(-dt * .9)); flame += (burning - flame) * (1 - Math.exp(-dt * .9))
    for (const name of ['rock', 'storm', 'opera'] as const) carried[name] += (Number(imprints.includes(name)) - carried[name]) * (1 - Math.exp(-dt * .9))
    set('uCarried', carried.rock, carried.storm, carried.opera)
    set('uFrost', frost); set('uFlame', flame)
    set('uHurt', player.hurt); set('uReduced', Number(reduced))
    set('uFood', ...realm.food); set('uThreat', ...realm.threat); set('uNeutral', ...realm.neutral)
    set('uHigh', ...realm.high); set('uMid', ...realm.mid); set('uAccent', ...realm.accent)
    gl!.bindVertexArray(bodies.array)
    gl!.bindBuffer(gl!.ARRAY_BUFFER, bodies.buffer)
    gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, data, 0, count * BODY_FLOATS)
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, count)

    {
      let links = 0
      const link = (x: number, y: number, toX: number, toY: number, power: number, danger: number, seed: number) => {
        if (links >= MAX_ARCS || power <= .01) return
        arcBuffer.data.set([x, y, toX, toY, power, danger, seed, Math.min(view * .06, .5 + Math.hypot(toX - x, toY - y) * .14)], links++ * ARC_FLOATS)
      }
      for (const { a, b, power, seed } of arcs) {
        const harmless = simulation.relate(Math.max(a.rank, b.rank)) === 'food'
        link(mix(a.px, a.x, blend), mix(a.py, a.y, blend), mix(b.px, b.x, blend), mix(b.py, b.y, blend), power * alive * (harmless ? .55 : 1.1) * ramp(0, 1.2, Math.min(a.age, b.age)), Number(!harmless), seed)
      }
      for (let i = currents.length - 1; i >= 0; i--) {
        const current = currents[i]
        current.age += dt
        if (current.age > CURRENT_SECONDS) { currents.splice(i, 1); continue }
        link(current.x, current.y, current.toX, current.toY, 1.6 * ramp(0, .08, current.age) * (1 - current.age / CURRENT_SECONDS) ** 1.5, 0, current.seed)
      }
      // The storm's keepsake stays tied to the traveller by a thread of its own.
      if (carried.storm > .02) {
        const i = imprints.indexOf('storm'), at = companion(i < 0 ? 0 : i)
        link(mix(player.px, player.x, blend), mix(player.py, player.y, blend), at.x, at.y, carried.storm * .5, 0, player.seed)
      }
      if (links) {
        select('arcs'); frame(); bind('uNoise', 0, noise.texture)
        set('uTime', time); set('uPixels', canvas.height)
        set('uFood', ...realm.food); set('uThreat', ...realm.threat); set('uHigh', ...realm.high)
        gl!.bindVertexArray(arcBuffer.array)
        gl!.bindBuffer(gl!.ARRAY_BUFFER, arcBuffer.buffer)
        gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, arcBuffer.data, 0, links * ARC_FLOATS)
        gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, links)
      }
    }
    {
      select('beings'); frame()
      set('uPearl', 0); set('uLevel', 0)
      set('uPixels', canvas.height); set('uReduced', Number(reduced))
      set('uFood', ...realm.food); set('uThreat', ...realm.threat); set('uNeutral', ...realm.neutral)
      set('uHigh', ...realm.high); set('uAccent', ...realm.accent)
      for (const { creature, x, y, r, link, shown, squash, blow } of herd) {
        const { front, back, swim, waves } = SPECIES[creature.species], shape = model(creature.species)
        set('uPlace', x, y, r, creature.angle)
        set('uCoat', CAST.indexOf(creature.species) * .618)
        set('uBend', ...creature.bend)
        set('uPose', creature.pitch, creature.roll, creature.beat, creature.gape)
        set('uGait', front, back, swim, waves)
        set('uBlow', squash, blow, reduced ? 0 : creature.charge)
        set('uState', link, creature.seed, shown, creature.flash)
        set('uTouch', Math.min(1, Math.max(0, creature.frozen)), creature.charge, creature.beat)
        gl!.bindVertexArray(shape.array)
        gl!.drawElements(gl!.TRIANGLES, shape.count, gl!.UNSIGNED_SHORT, 0)
      }
    }

    const strip = tendrils.write(body)
    select('tendrils'); frame()
    set('uTime', time); set('uFrost', frost); set('uFlame', flame); set('uShown', flicker)
    set('uFood', ...realm.food); set('uAccent', ...realm.accent)
    gl!.bindVertexArray(ropes.array)
    gl!.bindBuffer(gl!.ARRAY_BUFFER, ropes.buffer)
    gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, tendrils.vertices, 0, strip * tendrils.floats)
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, strip)
    {
      const shape = model(form)
      select('beings')
      set('uNeutral', ...route.skin); set('uAccent', ...route.accent); set('uPearl', .16); set('uCoat', route.coat)
      set('uLevel', player.size)
      set('uPlace', body.x, body.y, size, player.angle)
      set('uBend', ...pose.bend); set('uPose', pose.pitch, pose.roll, pose.beat, player.gape)
      set('uGait', route.front, route.back, route.swim, route.waves)
      set('uBlow', squash(player.struck, player.hurt > 0 ? .34 : .16), player.strike, 0)
      set('uState', 0, 0, flicker, player.flash); set('uTouch', 0, 0, pose.beat)
      gl!.bindVertexArray(shape.array)
      gl!.drawElements(gl!.TRIANGLES, shape.count, gl!.UNSIGNED_SHORT, 0)
      imprints.forEach((name, i) => {
        const { x, y, turn } = companion(i), keep = model(KEEPSAKE[name])
        set('uNeutral', ...ROUTE[name].skin); set('uAccent', ...ROUTE[name].accent)
        set('uPlace', x, y, size * .15, turn)
        set('uBend', 0, 0, 0, 0); set('uPose', .2, 0, time * 2, 0); set('uBlow', 0, 0, 0)
        gl!.bindVertexArray(keep.array)
        gl!.drawElements(gl!.TRIANGLES, keep.count, gl!.UNSIGNED_SHORT, 0)
      })
    }
    select('bodies')
    gl!.bindVertexArray(traveller.array)
    gl!.bindBuffer(gl!.ARRAY_BUFFER, traveller.buffer)
    gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, traveller.data)
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, 1)

    if (sparks.length) {
      sparks.forEach((spark, i) => {
        const life = spark.age / spark.life
        sparkBuffer.data.set([spark.x, spark.y, spark.size * (1 - life * .5), ramp(0, .08, life) * (1 - life) ** 1.4, spark.r, spark.g, spark.b], i * SPARK_FLOATS)
      })
      select('sparks'); frame()
      gl!.bindVertexArray(sparkBuffer.array)
      gl!.bindBuffer(gl!.ARRAY_BUFFER, sparkBuffer.buffer)
      gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, sparkBuffer.data, 0, sparks.length * SPARK_FLOATS)
      gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, sparks.length)
    }

    gl!.disable(gl!.BLEND)
  }

  /** The opening lies over the first realm and gives way to it from within. */
  function drawGenesis(t: number, seed: number, reduced: boolean) {
    into(scene)
    gl!.enable(gl!.BLEND)
    gl!.bindVertexArray(screen)
    const values = Object.entries(lights(t, seed))
    for (const name of ['genesis', 'grains']) {
      select(name)
      for (const [key, value] of values) if (at(key)) set(key, ...value)
      set('uAspect', canvas.width / canvas.height)
      if (name === 'genesis') {
        gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA)
        bind('uNoise', 0, noise.texture); set('uReduced', Number(reduced))
        cover()
      } else {
        set('uPixels', canvas.height)
        gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, GRAINS >> quality)
      }
    }
    gl!.disable(gl!.BLEND)
  }

  function spreadGlow() {
    const levels = QUALITY[quality].glow
    select('down')
    for (let i = 0; i < levels; i++) {
      const source = i ? glow[i - 1] : scene
      into(glow[i])
      bind('uSource', 0, source.texture)
      set('uTexel', 1 / source.width, 1 / source.height); set('uThreshold', i ? 0 : .75)
      cover()
    }
    select('up')
    gl!.enable(gl!.BLEND)
    gl!.blendFunc(gl!.ONE, gl!.ONE)
    for (let i = levels - 1; i > 0; i--) {
      into(glow[i - 1])
      bind('uSource', 0, glow[i].texture)
      set('uTexel', 1 / glow[i].width, 1 / glow[i].height)
      cover()
    }
    gl!.disable(gl!.BLEND)
  }

  return {
    react,
    setQuality(value: number) { quality = Math.min(QUALITY.length - 1, Math.max(0, value)) },
    get quality() { return quality },
    get sparks() { return sparks.length },
    render(simulation: Simulation, blend: number, dt: number, reduced: boolean) {
      if (gl.isContextLost()) return
      resize()
      const { state, player } = simulation, opening = state.genesis < Infinity
      // The opening runs on the simulation's clock, interpolated like everything else.
      const t = opening ? Math.max(0, state.genesis - (1 - blend) / 60 * state.hurry) : Infinity
      const draw = Math.min(1, t / GENESIS.bang)
      const pulse = .75 + .25 * Math.sin(state.time * 1.6)
      const seed = state.phase === 'waiting' ? pulse : opening ? (pulse + .9 * draw * draw) * Math.exp(-Math.max(0, t - GENESIS.bang) * 5) : 0
      // Debris hangs in the air with the hit stop.
      moveSparks(simulation, simulation.player.hold > 0 ? dt * .15 : dt)
      if (state.phase === 'playing' || state.phase === 'collapse') drawScene(simulation, blend, dt, reduced)
      else { into(scene); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT) }
      if (opening) drawGenesis(t, player.seed, reduced)
      spreadGlow()
      const realm = simulation.realm()
      into(null)
      select('composite')
      bind('uScene', 0, scene.texture); bind('uGlow', 1, glow[0].texture)
      set('uAspect', canvas.width / canvas.height); set('uTime', state.time); set('uGlowGain', .34)
      set('uSeed', seed); set('uFood', ...realm.food)
      cover()
    },
    /** Reading a pixel waits for the GPU; finish() alone may return early. */
    finish() { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)) },
    dispose() {
      for (const program of programs.values()) gl.deleteProgram(program.handle)
      for (const texture of textures) gl.deleteTexture(texture)
      for (const frame of frames) gl.deleteFramebuffer(frame)
      for (const buffer of buffers) gl.deleteBuffer(buffer)
      for (const array of arrays) gl.deleteVertexArray(array)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
