import { REALM_IDS } from './realms'
import { createRenderer } from './renderer'
import { createSimulation } from './simulation'

const step = 1 / 60
const frameMs = 1000 / 30
const input = { x: 0, y: 0, dash: false, active: false }
const canvas = document.querySelector('canvas')!
const lifetime = new AbortController()
const simulation = createSimulation()
let renderer: Awaited<ReturnType<typeof createRenderer>> | undefined
let origin: number | undefined, lastSlot = -1, failed = false

function sizeCanvas() {
  const width = Math.max(2, innerWidth), height = Math.max(2, innerHeight)
  // Multi-display hosts pass the dimensions of the shared canvas here.
  const scale = Math.min(devicePixelRatio, 2, 2560 / Math.max(width, height), Math.sqrt(3_000_000 / (width * height)))
  const w = Math.round(width * scale), h = Math.round(height * scale)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  simulation.state.aspect = w / h
}

function dispose() {
  lifetime.abort()
  renderer?.dispose()
  renderer = undefined
}

function fail() {
  failed = true
  dispose()
}

async function start() {
  const created = await createRenderer(canvas, lifetime.signal)
  if (lifetime.signal.aborted) { created.dispose(); return }
  renderer = created
  sizeCanvas()
  if (Math.random() < .08 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    simulation.begin()
  } else {
    // Seed the existing simulation once. No debug controls or player input.
    const realm = REALM_IDS[Math.floor(Math.random() * REALM_IDS.length)]
    simulation.jump(realm, 1 + Math.floor(Math.random() * 3))
  }
}

// ScreenSaverView owns the clock. A hidden WebKit document may never get RAFs.
function frame() {
  if (failed) return -1
  if (!renderer) return 0
  const now = performance.now()
  origin ??= now
  // Quantize the native timer's small delivery jitter. Advance two original
  // simulation ticks per slot, with at most 100 ms of catch-up after a stall.
  const slot = Math.round((now - origin) / frameMs)
  if (slot <= lastSlot) return 0
  const steps = 2 * Math.min(3, slot - lastSlot)
  lastSlot = slot
  sizeCanvas()
  for (let i = 0; i < steps; i++) {
    // Skip the game's idle delay, including after each passage.
    simulation.state.idle = 60
    simulation.step(input, step)
  }
  for (const event of simulation.drain()) renderer.react(event, simulation)
  // Use the game's reduced-motion path to suppress shake and flicker.
  renderer.render(simulation, 1, steps * step, true)
  return 1
}

canvas.addEventListener('webglcontextlost', fail, { signal: lifetime.signal })
window.addEventListener('pagehide', dispose, { signal: lifetime.signal })
Object.assign(window, { stardust: { frame, dispose } })
void start().catch(fail)
