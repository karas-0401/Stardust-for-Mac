import { GENESIS } from './simulation'
import { HEAD } from './shaders'
import { TAU, unit, type Vec } from './strokes'

/**
 * The opening. Every grain of the burst is a function of time, so nothing is stored and any
 * moment can be drawn on its own. The camera falls in behind one grain, which becomes the traveller.
 */
export const GRAINS = 7000
/** Distance from the eye to the picture plane, in half picture heights. */
const LENS = 1.6
const FAR = 4.2, NEAR = .9
const ramp = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (t * 6 - 15) + 10) }
/** How far a grain of unit speed has come: thrown out fast, then coasting. */
const spread = (tau: number) => 1.6 * (1 - Math.exp(-tau * 1.1)) + .3 * tau

/** Everything the two passes need at `t` seconds after the touch. `seed` chooses the traveller's grain. */
export function flight(t: number, seed: number) {
  const tau = Math.max(0, t - GENESIS.bang), a = seed * TAU, way: Vec = unit([Math.cos(a) * .62, Math.sin(a) * .42, .8]), far = .85 * spread(tau)
  const you: Vec = [way[0] * far, way[1] * far, way[2] * far], near = ramp(GENESIS.follow, GENESIS.birth - .4, t)
  const eye: Vec = [you[0] * near, you[1] * near, FAR + (you[2] + NEAR - FAR) * near], scale = LENS / eye[2]
  return {
    tau, you, eye, near,
    /** 0 at the touch, 1 at the burst. */
    draw: Math.min(1, t / GENESIS.bang),
    /** Where the burst began, in half picture heights, and the size of one unit there. */
    origin: [-eye[0] * scale, -eye[1] * scale, scale] as const,
    /** How much of the picture still belongs to the opening. */
    cover: 1 - ramp(GENESIS.birth, GENESIS.end - .2, t),
  }
}

/** Light with no grains in it: the draw inward, the burst, its front and the cooling cloud. */
export const FIRE_FRAGMENT = `${HEAD}
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uNoise;
uniform vec3 uOrigin;
uniform float uAspect, uTau, uDraw, uCover, uSpread, uReduced, uSeedling;
const float TAU = 6.2831853;
void main() {
  vec2 p = ((vUv - .5) * 2. * vec2(uAspect, 1.) - uOrigin.xy) / uOrigin.z;
  float d = length(p), a = atan(p.y, p.x) / TAU;
  vec3 light = vec3(0);
  // Before the burst, faint threads fall into the point.
  if (uDraw < 1.) {
    float fall = uDraw * uDraw;
    float thread = pow(texture(uNoise, vec2(a * 6. + uSeedling, log(d + .05) * .3 + fall * .55)).b, 5.);
    float reach = mix(2.6, .25, fall);
    light += vec3(.75, .6, .45) * thread * smoothstep(0., .35, uDraw) * exp(-d / reach * 2.2) * smoothstep(.02, .3, d) * .8;
    light += vec3(1.2, .9, .6) * exp(-d * d * mix(30., 900., fall)) * fall * .9;
  } else {
    float size = uSpread, heat = exp(-uTau * .62), q = d / (size + .12);
    vec2 drift = texture(uNoise, p * .05 + uSeedling).rg - .5;
    float ray = texture(uNoise, vec2(a * 4. + drift.x * .5 + uSeedling, q * .2 - uTau * .012)).b;
    float cloud = texture(uNoise, p / (size + .6) * .33 + drift * .5 + uSeedling).r, knot = texture(uNoise, p / (size + .5) * .7 + drift).b;
    // Cooling runs from white through gold and rose to a violet that the first realm's dark takes over.
    vec3 ember = mix(vec3(.16, .1, .34), mix(vec3(.95, .2, .22), mix(vec3(1.5, .72, .2), vec3(1.5, 1.35, 1.2), smoothstep(.72, 1., heat)), smoothstep(.3, .8, heat)), smoothstep(.04, .4, heat));
    float body = exp(-q * q * 2.1) * smoothstep(.22, .8, cloud + .35 * heat);
    light += ember * body * (.25 + 1.5 * pow(knot, 3.) + 2.2 * heat * heat) * (.12 + heat * 1.3);
    light += ember * pow(ray, 5.) * exp(-q * 1.7) * (.15 + 2. * heat) * smoothstep(.0, .25, q);
    // The front runs ahead of everything and thins out.
    float front = d - size * 1.75, rim = exp(-front * front * 26. / (1. + uTau * 2.)) * exp(-uTau * 1.15);
    light += mix(vec3(.5, .75, 1.3), vec3(1.4, .9, .5), ray) * rim * (.3 + ray) * 1.1;
    // One flash, once. Reduced motion keeps only a glow.
    light += vec3(1.5, 1.35, 1.15) * exp(-uTau * 4.6) * smoothstep(0., .09, uTau) * mix(1.5, .25, uReduced) * (.06 + exp(-d * 1.25));
  }
  outColor = vec4(light * uCover, uCover);
}`

export const GRAIN_VERTEX = `${HEAD}
uniform vec3 uEye, uYou;
uniform float uAspect, uTau, uNear, uCover, uSpread, uBefore, uPixels, uSeedling;
out vec2 vPoint;
flat out float vStretch;
flat out vec3 vLight;
const float LENS = ${LENS.toFixed(2)};
float hash(float n) { return fract(sin(n * 91.3458 + uSeedling * 17.) * 47453.5453); }
vec3 place(vec3 way, float speed, float id, float far, float tau) {
  vec3 p = way * speed * far;
  // Slow eddies gather the grains into threads.
  return p + far * .13 * sin(way.yzx * 6. + way.zxy * 4. + uSeedling * 9. + tau * .12) * (.4 + hash(id + 5.));
}
void main() {
  float id = float(gl_InstanceID);
  vec3 p, q;
  float size, h = hash(id + 3.);
  bool mine = gl_InstanceID == 0;
  if (mine) { p = uYou; q = p; size = mix(.004, .0068, uNear); }
  else {
    float z = hash(id) * 2. - 1., a = hash(id + .5) * 6.2831853;
    vec3 way = vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z);
    // Lobes: whole directions of the burst run faster than others.
    float lobe = .72 + .34 * sin(way.x * 4.1 + uSeedling * 20.) * sin(way.y * 3.7 + 2.) + .2 * sin(way.z * 5. + uSeedling * 8.);
    float speed = mix(.12, 1.25, pow(hash(id + 1.), .62)) * lobe;
    p = place(way, speed, id, uSpread, uTau); q = place(way, speed, id, uBefore, uTau);
    size = mix(.0022, .0085, pow(hash(id + 2.), 5.));
  }
  p -= uEye; q -= uEye;
  float depth = max(-p.z, .02), behind = max(-q.z, .02);
  vec2 here = p.xy * LENS / depth, before = q.xy * LENS / behind;
  float r = max(size * LENS / depth, 1.3 / uPixels) * 2.6;
  vec2 trail = here - before;
  float span = min(length(trail), .5);
  vec2 way = span > 1e-5 ? normalize(trail) : vec2(1, 0), corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  vec2 at = here + way * (corner.x > 0. ? r : -r - span) + vec2(-way.y, way.x) * corner.y * r;
  vStretch = span / r;
  vPoint = vec2(corner.x > 0. ? 1. : -1. - vStretch, corner.y);
  float heat = exp(-uTau * mix(.42, .8, h));
  vec3 cold = h < .5 ? vec3(.42, .46, .85) : h < .8 ? vec3(.72, .36, .6) : vec3(.95, .62, .3);
  vec3 tint = mix(cold, mix(vec3(1.5, .62, .2), vec3(1.5, 1.35, 1.2), smoothstep(.55, 1., heat)), smoothstep(.05, .5, heat));
  // Grains about to touch the lens fade instead of popping out.
  float clear = smoothstep(.08, .45, -p.z);
  float light = (.35 + 1.5 * heat) * clear * uCover * (.65 + .35 * sin(uTau * (1. + h * 2.) + id)) / (1. + vStretch * .22);
  vLight = mine ? mix(tint, vec3(1.05, 1.1, 1.35), uNear) * uCover * mix(.8, 1.7, uNear) : tint * light;
  gl_Position = -p.z < .03 || uTau <= 0. ? vec4(2, 2, 2, 1) : vec4(at / vec2(uAspect, 1.), 0, 1);
}`

export const GRAIN_FRAGMENT = `${HEAD}
in vec2 vPoint;
flat in float vStretch;
flat in vec3 vLight;
out vec4 outColor;
void main() {
  float along = vPoint.x > 0. ? vPoint.x : min(0., vPoint.x + vStretch), d = along * along + vPoint.y * vPoint.y;
  if (d > 1.) discard;
  float tail = 1. - smoothstep(0., 1., -vPoint.x / (vStretch + 1.)) * step(.05, vStretch);
  outColor = vec4(vLight * (exp(-d * 5.) - .0067 + exp(-d * 34.) * 1.4) * tail, 0);
}`

/** Uniforms shared by both passes, so the renderer does not repeat the timing. */
export function lights(t: number, seed: number) {
  const { tau, you, eye, near, draw, origin, cover } = flight(t, seed)
  return {
    uTau: [tau], uDraw: [draw], uCover: [cover], uSpread: [spread(tau)], uBefore: [spread(Math.max(0, tau - .03))], uNear: [near], uSeedling: [seed],
    uOrigin: origin, uEye: eye, uYou: you,
  }
}
