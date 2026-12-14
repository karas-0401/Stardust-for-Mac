import * as calm from './beings/calm'
import * as dust from './beings/dust'
import * as fire from './beings/fire'
import * as ice from './beings/ice'
import * as opera from './beings/opera'
import * as rock from './beings/rock'
import * as storm from './beings/storm'
import type { Species } from './creatures'
import type { RealmId } from './realms'
import { painter, type Painter } from './strokes'

const BEINGS: Record<Species, (p: Painter) => void> = {
  ...dust.beings, ...ice.beings, ...fire.beings, ...rock.beings, ...storm.beings, ...opera.beings, ...calm.beings,
}
/**
 * What the traveller becomes in each realm. Every route starts as the same grain of dust around
 * the same core of light, so a new realm begins a new body without a seam.
 */
const ROUTES: Record<RealmId, (p: Painter) => void> = {
  dust: dust.route, ice: ice.route, fire: fire.route, rock: rock.route, storm: storm.route, opera: opera.route, calm: calm.route,
}

export type Body = { vertices: Float32Array; indices: Uint16Array }

/** `name` is a species, or a realm for the traveller's body there. */
export function draw(name: Species | RealmId): Body {
  const tools = painter()
  if (name in ROUTES) ROUTES[name as RealmId](tools)
  else BEINGS[name as Species](tools)
  return { vertices: new Float32Array(tools.vertices), indices: new Uint16Array(tools.indices) }
}
