export const HEAD = `#version 300 es
precision highp float;
`

export const SCREEN_VERTEX = `${HEAD}
out vec2 vUv;
void main() {
  vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(vUv * 2. - 1., 0, 1);
}`

/** Tileable noise, drawn once: soft, soft, ridged, fine. */
export const NOISE_FRAGMENT = `${HEAD}
in vec2 vUv;
out vec4 outColor;
uint mixBits(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; return x ^ (x >> 16); }
vec2 gradient(ivec2 cell, int period, uint seed) {
  ivec2 c = ((cell % period) + period) % period;
  uint h = mixBits(uint(c.x) + mixBits(uint(c.y) + mixBits(seed)));
  float a = float(h) / 4294967295. * 6.2831853;
  return vec2(cos(a), sin(a));
}
float noise(vec2 p, int period, uint seed) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
  float a = dot(gradient(i, period, seed), f);
  float b = dot(gradient(i + ivec2(1, 0), period, seed), f - vec2(1, 0));
  float c = dot(gradient(i + ivec2(0, 1), period, seed), f - vec2(0, 1));
  float d = dot(gradient(i + ivec2(1, 1), period, seed), f - vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 1.5;
}
vec4 layers(vec2 uv) {
  float soft = 0., other = 0., ridge = 0., fine = 0., gain = .5, weight = 1.;
  int period = 4;
  for (int i = 0; i < 7; i++) {
    vec2 p = uv * float(period);
    soft += gain * noise(p, period, uint(i) + 11u);
    other += gain * noise(p, period, uint(i) + 71u);
    float line = 1. - abs(noise(p, period, uint(i) + 131u));
    line *= line;
    ridge += gain * line * weight;
    weight = clamp(line * 1.6, 0., 1.);
    if (i > 1) fine += gain * 4. * noise(p, period, uint(i) + 191u);
    gain *= .5;
    period *= 2;
  }
  return vec4(soft * .5 + .5, other * .5 + .5, ridge, fine * .5 + .5);
}
void main() { outColor = layers(vUv); }`

/**
 * The backdrop grows with the player, one layer per level: 1 void, 2 mist, 3 structure, 4 color, 5 the lit stage.
 * A new level seeps outward from the player through a gradient wider than the view, never as an edge.
 */
export const STAGE = `
uniform vec4 uWave; // center, radius, softness
uniform vec2 uStage; // ahead of the front, behind it
float behind(vec2 world, float ragged) {
  return 1. - smoothstep(uWave.z - uWave.w, uWave.z, length(world - uWave.xy) + ragged * uWave.w);
}`

export const COPY_FRAGMENT = `${HEAD}
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uSource;
void main() { outColor = texture(uSource, vUv); }`

export const STAR_VERTEX = `${HEAD}${STAGE}
uniform vec2 uCamera, uShift;
uniform float uView, uAspect, uTime, uPixels;
uniform vec3 uHigh, uFood;
out vec4 vColor;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() {
  float id = float(gl_VertexID);
  float depth = mix(.06, .95, pow(hash(id + .3), 1.6));
  // Stars wrap around the view; nearer ones move and spread faster.
  float spread = mix(1., uView / 33., depth * .45);
  vec2 place = vec2(hash(id), hash(id + .7)) - (uCamera - uShift) * depth / (uView * vec2(uAspect, 1.));
  place = fract((place - .5) / spread + .5 + 100.) - .5;
  float twinkle = .65 + .35 * sin(uTime * (.4 + 1.4 * hash(id + 2.)) + id);
  float size = mix(.0032, .0095, pow(hash(id + 4.), 9.)) * (.7 + depth * .6);
  gl_Position = vec4(place * 2., 0, 1);
  gl_PointSize = max(1.2, size * uPixels);
  // A third of the stars are there from the start; the rest light up level by level, and color comes with them.
  float stage = mix(uStage.x, uStage.y, behind(uCamera + place * vec2(uAspect, 1.) * uView, 0.)), lit = (stage - 1.) * .25;
  float shown = smoothstep(0., .12, mix(.34, 1.12, lit) - hash(id + 9.));
  vColor = vec4(mix(vec3(.75, .85, 1.), mix(mix(vec3(.75, .85, 1.), uHigh, .4), uFood, step(.78, hash(id + 5.)) * .7), .2 + .8 * lit) * twinkle * (.8 + 1.2 * lit) * shown, 1);
}`

export const STAR_FRAGMENT = `${HEAD}
in vec4 vColor;
out vec4 outColor;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  outColor = vec4(vColor.rgb * exp(-d * d * 3.5) * (1. - smoothstep(.8, 1., d)), 0);
}`

export const CREATURE_VERTEX = `${HEAD}
layout(location = 0) in vec4 aPlace;  // x, y, radius, angle
layout(location = 1) in vec4 aState;  // kind, relation, seed, visibility
layout(location = 2) in vec4 aMotion; // velocity in radii, unused, unused
layout(location = 3) in vec4 aHit;    // flash, squash, blow direction, gape
uniform vec2 uCamera;
uniform float uView, uAspect;
out vec2 vPoint;
out vec2 vBox;
flat out vec4 vState;
flat out vec4 vMotion;
flat out vec4 vHit;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  vec3 reach = vec3(2.5);
  if (aState.x > 29.5) reach = vec3(2.1) * (1. + abs(aHit.y));
  else if (aState.x > 19.5) reach = vec3(3.2);
  vBox = corner;
  vPoint = vec2(corner.x < 0. ? -reach.x : reach.y, corner.y * reach.z);
  float c = cos(aPlace.w), s = sin(aPlace.w);
  vec2 world = aPlace.xy + mat2(c, s, -s, c) * vPoint * aPlace.z;
  gl_Position = vec4((world - uCamera) / (uView * .5) / vec2(uAspect, 1.), 0, 1);
  vState = aState;
  vMotion = aMotion;
  vHit = aHit;
}`

/** Kinds: 10 mist, 11 crystal, 12 ring, 13 impact, 14 shell, 15 pulse, 20 core, 30 player, 40 the shadow and quills around an animal. */
export const CREATURE_FRAGMENT = `${HEAD}
in vec2 vPoint;
in vec2 vBox;
flat in vec4 vState;
flat in vec4 vMotion;
flat in vec4 vHit;
out vec4 outColor;
uniform sampler2D uNoise;
uniform float uTime, uLevel, uFrost, uFlame, uHurt, uView, uPixels, uReduced, uRoute;
uniform vec3 uCarried; // how strongly the imprints of rock, storm and opera show
uniform vec3 uFood, uThreat, uNeutral, uHigh, uMid, uAccent;
const float TAU = 6.2831853;

float px; // one screen pixel in local units
float line(float d, float w) { float e = max(w, px * .75); return (1. - smoothstep(e * .35, e + px * .6, abs(d))) * min(1., w / e + .35); }
float fill(float d) { return 1. - smoothstep(-px, px, d); }
vec3 pearl(float t) { return .5 + .46 * cos(TAU * (t + vec3(0., .33, .62))); }

// Every body returns light in rgb and cover in a.
// Soft-body toolkit. Local space: the head points along +x and a body is about one unit wide.
float ellipse(vec2 p, vec2 r) { float k = length(p / r); return k * (k - 1.) / max(length(p / (r * r)), .001); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
vec4 over(vec4 below, vec4 above) { return vec4(below.rgb * (1. - above.a) + above.rgb, 1. - (1. - below.a) * (1. - above.a)); }
// Translucent flesh: thin bright rim, dark deep middle, veins and an oily film.
vec4 flesh(float d, vec2 p, vec3 tint, float seed) {
  float inside = fill(d), depth = clamp(-d * 2.4, 0., 1.), thin = (1. - depth) * (1. - depth);
  float vein = texture(uNoise, p * .42 + seed * 3.).b;
  vec3 light = inside * (tint * (.09 + .42 * thin) + mix(tint, uAccent * 1.3, .6) * .6 * pow(vein, 4.));
  light += mix(tint, uAccent, .75) * inside * depth * .2;
  light += pearl(depth * .9 + seed + p.x * .25 - uTime * .04) * inside * thin * .2;
  light += tint * line(d, .032) * .85 + tint * exp(-max(d, 0.) * 6.) * .13;
  return vec4(light, inside * (.5 + .3 * depth));
}
float spot(vec2 p, float r) { return exp(-dot(p, p) / (r * r)); }

// What the core of light looks like on the later routes, numbered by the form of their realm.
vec3 core(vec2 p, float d, float size, float seed) {
  vec3 light = vec3(0);
  float a = atan(p.y, p.x);
  if (uRoute < 2.5) {
    // Dust: grains on loose orbits, never quite a ring.
    for (int i = 0; i < 11; i++) {
      float n = float(i), far = size * (.38 + .6 * fract(n * .618 + seed)), turn = n * 2.4 + uTime * (.9 - .05 * n);
      light += mix(vec3(1.2, .72, .3), vec3(1., 1., 1.15), fract(n * .37)) * spot(p - far * vec2(cos(turn), sin(turn) * (.75 + .25 * fract(n * .77))), .035 + .02 * fract(n * .51)) * 1.2;
    }
  } else if (uRoute < 3.5) {
    // Stone: light behind a shell of facets, strongest along the cracks.
    float facet = cos(TAU / 5. * .5) / cos(mod(a + uTime * .1, TAU / 5.) - TAU / 10.);
    float rim = length(p) - size * .9 * facet, crack = pow(texture(uNoise, p * .55 + seed * 3.).b, 7.);
    light += vec3(.75, 1.1, .2) * line(rim, .016) + mix(vec3(.9, 1.2, .25), vec3(.6, .25, 1.3), smoothstep(.2, .9, d)) * crack * 1.7 * fill(rim);
    light += vec3(.6, .3, 1.2) * line(length(p) - size * .52 * facet, .012) * .7;
  } else if (uRoute < 4.5) {
    // Storm: three points and whatever passes between them.
    for (int i = 0; i < 3; i++) {
      float n = float(i), from = n * TAU / 3. + uTime * .3, to = from + TAU / 3.;
      vec2 u = size * .85 * vec2(cos(from), sin(from)), v = size * .85 * vec2(cos(to), sin(to)), w = v - u;
      float t = clamp(dot(p - u, w) / dot(w, w), 0., 1.), stray = (texture(uNoise, vec2(t * .5 + n * .3, uTime * .05)).r - .5) * .5 * size * sin(t * 3.14159);
      light += mix(vec3(.4, .85, 1.8), vec3(1.3, .25, .95), n * .4) * line(dot(p - u - w * t, normalize(vec2(-w.y, w.x))) - stray, .014) * step(.001, t) * step(t, .999) + vec3(1.2) * spot(p - u, .06);
    }
  } else if (uRoute < 5.5) {
    // Opera: eight panes of every color.
    float slice = a / TAU * 8. + uTime * .03, cell = abs(fract(slice) - .5) * 2.;
    float petal = length(p) - size * (.62 + .36 * sqrt(1. - cell * cell * .92));
    light += pearl(floor(slice) * .125) * 1.15 * (line(petal, .016) + .4 * fill(petal) * smoothstep(1., .5, cell) * smoothstep(.2, .6, d));
  } else {
    // Calm: one breath of light, wider than it is bright.
    light += mix(vec3(1., .75, .8), vec3(.6, 1., 1.05), .5 + .5 * sin(uTime * .3)) * (exp(-d * d * 1.2) * .4 + line(length(p) - size * (1.02 + .05 * sin(uTime * .8)), .012) * .45);
  }
  return light;
}

// The part of the traveller that never changes: a grain, then a membrane, then a core of light.
// Everything around it is drawn in strokes and belongs to the realm.
vec4 traveller(vec2 p, float seed) {
  float level = uLevel, gape = vHit.w;
  float cell = smoothstep(1.35, 1.95, level), lit = smoothstep(1.5, 2.1, level), body = smoothstep(2.1, 2.9, level);
  float scale = mix(.55, 1., smoothstep(1., 3., level));
  p /= scale; px /= scale;
  float speed = clamp(length(vMotion.xy), 0., 1.6), beat = sin(uTime * (3.2 + speed * 2.));
  // Fast swimming stretches the body along its path.
  p.x /= 1. + speed * .07; p.y *= 1. + speed * .05;
  // The body stays cool in every realm, so it never melts into a warm nebula.
  vec3 skin = mix(vec3(.2, .22, .8), vec3(.05, .5, .85), uFrost * .6);
  vec3 warm = mix(vec3(1.15, .45, .12), vec3(1.4, .25, .06), uFlame);
  vec4 color = vec4(0);
  float bell = ellipse(p, vec2(.6, .57 + .02 * beat) * mix(.5, mix(1., .86, body), cell));
  color = over(color, flesh(bell, p, skin, seed) * cell * mix(1., .7, body));
  // Level 1: an uneven grain, pale so it never passes for warm food. Every meal adds a speck to its orbit, until a membrane
  // closes around them and the grain becomes the heart.
  float bare = 1. - cell;
  if (bare > 0.) {
    float crust = .2 + .05 * sin(atan(p.y, p.x) * 3. + seed * 20.) + .03 * sin(atan(p.y, p.x) * 7. + seed * 50.);
    color.rgb += (vec3(1.05, 1.1, 1.35) * fill(length(p) - crust) * (.6 + .9 * texture(uNoise, p * .6 + seed).b) + (skin + .12) * (spot(p, .6) * .75 + line(length(p) - .78 - .04 * beat, .02) * .55)) * bare;
    color.a = max(color.a, fill(length(p) - crust) * bare);
  }
  for (int i = 0; i < 8; i++) {
    float n = float(i), shown = clamp((level - 1.) * 11. - n, 0., 1.) * (1. - body);
    if (shown <= 0.) continue;
    float a = n * 2.4 + uTime * (.9 - n * .06), orbit = mix(.46 + .07 * mod(n, 3.), .4, cell);
    color.rgb += mix(warm, pearl(n * .21), .5) * (spot(p - orbit * vec2(cos(a), sin(a)), .05) * 1.9 + spot(p - orbit * vec2(cos(a), sin(a)), .14) * .25) * shown;
  }
  // The grain, now a core of light. No dark centre and no ring around it, so it never reads as an eye.
  // Ice crosses three orbits into a six-petalled star; fire winds three arms into a spiral; core() draws the rest.
  if (lit > 0.) {
    float size = mix(.36, .44, body) * lit * (1. + .04 * beat + .16 * gape) * (1. - .25 * uHurt), d = length(p) / size;
    vec3 glow = (skin + .12) * exp(-d * d * 2.2) * .8;
    if (uRoute < .5) {
      for (int i = 0; i < 3; i++) {
        float turn = uTime * .16 + float(i) * TAU / 6., along = uTime * (.8 + float(i) * .17) + float(i) * 2.1;
        vec2 q = p * rot(turn), orbit = size * vec2(1., .3 + .05 * sin(uTime * .7 + float(i)));
        vec3 tint = mix(vec3(.12, .85, 1.1), uAccent + .2, float(i) * .3);
        glow += tint * line(ellipse(q, orbit), .014) * .95 + vec3(1.1) * spot(q - orbit * vec2(cos(along), sin(along)), .035);
      }
    } else if (uRoute > 1.5) glow += core(p, d, size, seed);
    else {
      float wind = atan(p.y, p.x) * 3. + 5. * log(d + .12) - uTime * 1.5, arm = pow(.5 + .5 * sin(wind), 5.);
      glow += mix(vec3(1.5, .62, .1), vec3(1., .3, 1.1), smoothstep(.2, 1., d)) * arm * smoothstep(.08, .3, d) * (1. - smoothstep(.6, 1.1, d)) * 1.2;
    }
    glow += vec3(1.15, 1.2, 1.35) * (spot(p, size * .2) * 1.6 + spot(p, size * .5) * .35);
    color = over(color, vec4(glow * lit, .55 * exp(-d * d * 1.6) * lit));
  }
  // Stone lets the light inside show through the skin; the opera lights a circle of small panes around the core.
  if (uCarried.x > 0.) color.rgb += vec3(.6, .95, .22) * uCarried.x * lit * (.16 * exp(-dot(p, p) * 5.) + .5 * pow(texture(uNoise, p * .4 + seed * 5.).b, 8.) * fill(bell));
  if (uCarried.z > 0.) {
    float slice = atan(p.y, p.x) / TAU * 12. - uTime * .05, cell = abs(fract(slice) - .5) * 2., r = length(p);
    color.rgb += pearl(floor(slice) / 12. + .1) * smoothstep(.9, .5, cell) * exp(-pow((r - .6) * 22., 2.)) * .75 * uCarried.z * lit;
  }
  return color;
}

vec4 heart(vec2 p, float ready) {
  float d = length(p), a = atan(p.y, p.x);
  float flow = texture(uNoise, vec2(a / TAU * 3., d * .22 - uTime * .025)).b;
  float swirl = texture(uNoise, p * .22 + vec2(uTime * .01, 0)).r;
  vec3 tint = mix(uMid * 1.4 + .08, uFood * 1.15, ready);
  float disc = 1. - smoothstep(.55, 1., d);
  vec3 light = tint * disc * (.25 + 1.1 * swirl * swirl) + mix(uHigh * .7, uFood, ready) * exp(-d * d * 7.) * (.5 + .9 * ready) + exp(-d * d * 38.) * (.5 + ready);
  light += tint * pow(flow, 2.5) * exp(-max(d - .8, 0.) * 1.7) * smoothstep(.6, 1., d) * (.5 + .7 * ready);
  for (int i = 0; i < 3; i++) light += tint * line(d - 1.2 - float(i) * .34 - .03 * sin(a * (5. + float(i)) + uTime), .012) * (.35 + .4 * ready);
  return vec4(light * (1. - smoothstep(2.5, 3.15, d)), disc * .7);
}

void main() {
  vec2 p = vPoint;
  px = length(vec2(dFdx(p.x), dFdy(p.x)));
  float kind = vState.x, relation = vState.y, seed = vState.z, shown = vState.w, d = length(p);
  vec4 color;
  // A blow flattens a body along its direction and widens it across.
  if (kind > 29.5) {
    vec2 blow = vec2(cos(vHit.z), sin(vHit.z)), across = vec2(-blow.y, blow.x);
    p = blow * dot(p, blow) / (1. - vHit.y) + across * dot(p, across) / (1. + vHit.y);
  }
  if (kind > 39.5) {
    float threat = clamp(-relation, 0., 1.), gape = vHit.w;
    vec3 light = vec3(0);
    if (threat > 0.) {
      // Danger has a shape as well as a color: thin cold quills that lean, flicker and
      // grow denser when the jaws open. They gather at the head and bend back with the swimming.
      vec2 swept = p + vec2(.35 * d * d * .5, 0);
      float a = atan(swept.y, swept.x), quill = texture(uNoise, vec2(a / TAU * 5. + seed, d * .05 - uTime * .05)).b;
      float front = smoothstep(2.6, .5, abs(a) + .5 * quill);
      float reach = smoothstep(.85, 1.2, d) * (1. - smoothstep(1.15, 1.65 + .7 * gape, d)) * front;
      light = uThreat * (pow(quill, 4.) * 1.1 + .04) * reach * (.4 + .2 * sin(uTime * 5.) + .8 * gape);
    }
    // A soft shadow keeps outlines legible over a bright nebula.
    color = vec4(light, exp(-d * d * 1.1) * .5);
  } else if (kind > 29.5) {
    color = traveller(p, seed);
    float size = mix(.5, 1., smoothstep(1., 3., uLevel));
    // Open bodies need a deeper shade behind them as the nebula brightens.
    float open = smoothstep(2.5, 5., uLevel);
    color.a = max(color.a, exp(-d * d * mix(1.3, .75, open) / (size * size)) * mix(.5, .68, open) * size);
    color.rgb = mix(color.rgb, vec3(1.9, 1.4, 1.5) * color.a + color.rgb, vHit.x * mix(1., .35, uReduced));
  } else if (kind > 19.5) color = heart(p, relation);
  else if (kind < 10.5) {
    float puff = texture(uNoise, p * .16 + seed * 7. + uTime * .006).r;
    float mass = exp(-d * d * 1.1) * smoothstep(.28, .75, puff);
    color = vec4(vec3(.32, .62, .95) * mass * .5, mass * .22);
  } else if (kind < 11.5) {
    float shard = 0.;
    for (int i = 0; i < 5; i++) {
      float a = float(i) * 1.37 + seed * 9.;
      vec2 q = rot(-a) * p;
      shard += line(max(abs(q.y) - .13 * (1. - q.x), max(-q.x, q.x - .95)), .025);
    }
    color = vec4(vec3(.5, 1.1, 1.4) * shard * .55 + vec3(.2, .5, .8) * exp(-d * d * 3.) * .2, 0);
  } else if (kind < 12.5) {
    float front = abs(d - 1.);
    float rough = texture(uNoise, vec2(atan(p.y, p.x) / TAU * 4. + seed, uTime * .05)).b;
    color = vec4((uHigh + .2) * (exp(-front * front * 260.) + exp(-max(1. - d, 0.) * 5.) * step(d, 1.) * .3 * rough) * .9, 0);
  } else if (kind > 14.5) {
    // Radiation: a wide, soft front with a fluorescent lip, slow enough to swim away from.
    float gap = d - 1., rough = texture(uNoise, vec2(atan(p.y, p.x) / TAU * 5. + seed, d * .12 - uTime * .02)).b;
    color = vec4((uHigh * .55 * exp(-gap * gap * 420.) + uAccent * exp(-max(-gap, 0.) * 5.) * step(gap, 0.) * (.12 + .5 * rough * rough)) , 0);
  } else if (kind > 13.5) {
    // Shell: straight stone plates, each at its own distance, that ride around the body without touching it.
    float slice = atan(p.y, p.x) / TAU * 6. + uTime * .04 + seed * 6., cell = abs(fract(slice) - .5) * 2.;
    float bow = (1.14 + .16 * fract(sin(floor(mod(slice, 6.)) * 12.9 + seed * 40.) * 437.5)) / cos(cell * TAU / 12.);
    float plate = smoothstep(.86, .8, cell), vein = texture(uNoise, p * .3 + seed * 4.).b;
    vec3 tint = mix(uNeutral * 1.3, uHigh * .6, .35);
    color = vec4(tint * plate * (line(d - bow, .03) + line(d - bow - .17, .018) * .7 + smoothstep(.1, .0, abs(d - bow - .085) - .04) * (.12 + pow(vein, 5.) * .7)), plate * .25 * smoothstep(.12, .05, abs(d - bow - .085))) * .72;
  } else {
    // Impact: a torn star of light, then a thin ring. Progress arrives in relation.
    float t = relation, a = atan(p.y, p.x), tear = texture(uNoise, vec2(a / TAU * 5. + seed * 3., .37)).b;
    float burst = exp(-d * (2.6 + t * 9.) / (.35 + 1.5 * tear * tear)) * (1. - t);
    float wave = d - mix(.3, 1.7, 1. - (1. - t) * (1. - t));
    color = vec4((uFood + .7) * burst * 2.2 + (uHigh + .3) * exp(-wave * wave * 240.) * (1. - t) * .9, 0);
  }
  float edge = kind > 19.5 ? smoothstep(.86, 1., max(abs(vBox.x), abs(vBox.y))) : smoothstep(2.2, 2.5, d);
  outColor = color * shown * (1. - edge);
}`

/**
 * Beings drawn with strokes of light. The rest pose lies along x; this bends it along the path
 * the head has swum. The back faces half up the picture and half toward the viewer, so a turn
 * rolls the body over continuously, and every stroke widens toward the viewer, never edge-on.
 */
export const BEING_VERTEX = `${HEAD}
layout(location = 0) in vec3 aPoint;
layout(location = 1) in vec3 aTangent;
layout(location = 2) in vec4 aStroke; // across, along, half width, kind: 0 line, 1 orb, 2 veil
layout(location = 3) in vec2 aSkin;   // tone, brightness
layout(location = 4) in vec4 aMove;   // kind, weight, phase, lag
layout(location = 5) in vec2 aLife;   // levels at which the stroke grows and fades
uniform vec4 uPlace; // x, y, radius, heading
uniform vec4 uBend;  // headings of the head and three trunk joints, relative to the pivot
uniform vec4 uPose;  // pitch, roll, beat, gape
uniform vec4 uGait;  // front, back, swim, waves
uniform vec3 uBlow;  // squash, direction, swell
uniform vec2 uCamera;
uniform float uView, uAspect, uPixels, uLevel;
out vec3 vStroke;      // across and along in radii, distance walked along the body
out vec3 vKind;          // kind, half width, one pixel
out vec2 vSkin;
out float vAlong;
const float TAU = 6.2831853;
const vec3 ABOVE = vec3(0., .65, .76);

float grown;
float heading(float x) {
  if (x > 0.) return uBend.x * smoothstep(0., 1., x / uGait.x);
  float u = min(-x / uGait.y, 1.) * 3.;
  return u < 1. ? uBend.y * u : u < 2. ? mix(uBend.y, uBend.z, u - 1.) : mix(uBend.z, uBend.w, u - 2.);
}
vec3 ahead(float x) {
  float a = uPlace.w + heading(x), pitch = uPose.x;
  return vec3(cos(a) * cos(pitch), sin(a) * cos(pitch), sin(pitch));
}
vec2 turn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
vec3 live(vec3 p) {
  float beat = uPose.z, kind = aMove.x, weight = aMove.y, phase = aMove.z, lag = aMove.w;
  // New parts unfold from the body instead of appearing beside it.
  p *= vec3(mix(.55, 1., grown), vec2(mix(.12, 1., grown)));
  if (kind > .5 && kind < 1.5) p.yz = turn(p.yz, (p.y < 0. ? -1. : 1.) * weight * sin(beat + phase - lag));
  else if (kind > 1.5 && kind < 2.5) p.z += weight * sin(beat * 1.4 + phase - lag);
  else if (kind > 2.5 && kind < 3.5) { float squeeze = pow(.5 + .5 * sin(beat + phase), 2.); p.yz *= 1. - weight * squeeze; p.x -= lag * squeeze; }
  else if (kind > 4.5 && kind < 5.5) p.xy = vec2(lag, 0.) + turn(p.xy - vec2(lag, 0.), weight * (.05 * sin(beat * .5) + .62 * uPose.w));
  else if (kind > 5.5 && kind < 6.5) { p.y += weight * sin(beat * .55 + phase - lag); p.z += weight * cos(beat * .43 + phase * 1.7 - lag); }
  else if (kind > 6.5 && kind < 7.5) p.yz = turn(p.yz, weight * beat + phase);
  else if (kind > 7.5) p.xy = turn(p.xy, weight * beat + phase);

  // Walk the spine from the pivot to this section.
  vec3 spine = vec3(0);
  float stride = p.x / 8.;
  for (int i = 0; i < 8; i++) spine += ahead((float(i) + .5) * stride) * stride;
  vec3 front = ahead(p.x);
  vec3 up = normalize(ABOVE - front * dot(ABOVE, front)), side = cross(up, front);
  float c = cos(uPose.y), s = sin(uPose.y);
  vec3 leaned = side * c + up * s; up = up * c - side * s; side = leaned;
  // The trunk wave grows toward the tail.
  float along = (uGait.x - p.x) / (uGait.x + uGait.y);
  spine += side * sin(uPose.z - along * uGait.w * TAU) * uGait.z * (.12 + along * along * 1.1);
  vec3 world = (spine + side * p.y + up * p.z) * (1. + uBlow.z * .16);
  // A blow flattens a body along its direction and widens it across.
  vec2 blow = vec2(cos(uBlow.y), sin(uBlow.y)), across = vec2(-blow.y, blow.x);
  world.xy = blow * dot(world.xy, blow) * (1. - uBlow.x) + across * dot(world.xy, across) * (1. + uBlow.x);
  return world;
}
void main() {
  grown = smoothstep(aLife.x, aLife.x + .8, uLevel) * (1. - smoothstep(aLife.y - .7, aLife.y, uLevel));
  float px = uView / uPixels / uPlace.z, width = aStroke.z * mix(.4, 1., grown), kind = aStroke.w;
  vec3 here = live(aPoint);
  // Nearer strokes are a little larger and brighter; that is all the perspective they need.
  float near = 1. + clamp(here.z, -1.5, 1.5) * .22;
  vec2 offset;
  if (kind > .5 && kind < 1.5) {
    float reach = width * 3.2 * near + px * 2.;
    offset = aStroke.xy * reach;
    vStroke = vec3(aStroke.xy * reach, aPoint.x);
  } else {
    vec2 way = live(aPoint + aTangent * .03).xy - here.xy;
    way = length(way) > 1e-5 ? normalize(way) : vec2(1, 0);
    float reach = kind > 1.5 ? width * near + px : width * near * 3. + px * 2.;
    offset = vec2(-way.y, way.x) * aStroke.x * reach;
    vStroke = vec3(aStroke.x * reach, 0., aPoint.x);
  }
  vKind = vec3(kind, width * near, px);
  vSkin = aSkin * vec2(1., near * grown);
  vAlong = aStroke.y;
  vec2 place = uPlace.xy + (here.xy + offset) * uPlace.z;
  gl_Position = vec4((place - uCamera) / (uView * .5) / vec2(uAspect, 1.), 0, 1);
}`

export const BEING_FRAGMENT = `${HEAD}
in vec3 vStroke;
in vec3 vKind;
in vec2 vSkin;
in float vAlong;
out vec4 outColor;
uniform vec4 uState; // relation, seed, visibility, flash
uniform vec3 uTouch; // frozen, charge, beat
uniform float uReduced, uCoat, uPearl;
uniform vec3 uFood, uThreat, uNeutral, uHigh, uAccent;
const float TAU = 6.2831853;
vec3 pearl(float t) { return .5 + .46 * cos(TAU * (t + vec3(0., .33, .62))); }
void main() {
  float kind = vKind.x, width = vKind.y, px = vKind.z, seed = uState.y;
  vec3 tint = mix(mix(uNeutral * 1.3, uFood, clamp(uState.x, 0., 1.)), uThreat, clamp(-uState.x, 0., 1.));
  tint = mix(tint, uHigh * 1.9, uTouch.y * uTouch.y);
  vec3 second = uPearl > 0. ? uAccent : mix(tint, mix(uAccent, pearl(uCoat + seed * .12), .6) * 1.3, .6), white = tint * .7 + .75;
  vec3 c = vSkin.x < 1. ? mix(tint, second, vSkin.x) : mix(second, white, vSkin.x - 1.);
  // Only the traveller carries every color at once.
  c = mix(c, pearl(vStroke.z * .22 + vSkin.x * .3 - uTouch.z * .03) * 1.15 + c * .35, uPearl);
  // Light walks from the head to the tail, so a body is never lit all at once.
  float walk = pow(.5 + .5 * sin(vStroke.z * 1.5 + uTouch.z * .5 + seed * 20.), 5.);
  float lamp = vSkin.y * (.72 + 1.1 * walk + .5 * uTouch.y);
  if (uPearl > 0.) lamp = min(lamp, 1.5) * .82;
  float light, cover;
  if (kind > .5 && kind < 1.5) {
    float d = length(vStroke.xy), r = max(width, px * .8);
    float disc = 1. - smoothstep(r - px, r + px, d), halo = exp(-d * d / (r * r) * .75);
    light = disc * (.8 + .5 * walk) + halo * .42; cover = disc * .85 + halo * .2;
    c = mix(c, vec3(1.25), disc * (.25 + .45 * walk));
    light *= 1. - smoothstep(2.4, 3.2, d / r);
  } else if (kind > 1.5) {
    // A veil is almost nothing: a breath of color between two lit edges.
    float a = abs(vStroke.x), edge = smoothstep(width - max(width * .3, px * 2.), width, a) * (1. - smoothstep(width - px * .5, width + px, a));
    float inside = 1. - smoothstep(width - px * .5, width + px, a);
    light = inside * (.24 + .16 * walk) + edge * .55; cover = inside * .34 + edge * .3;
  } else {
    float d = abs(vStroke.x), w = max(width, px * .62), thin = mix(.5, 1., min(1., width / w));
    float core = 1. - smoothstep(w - px * .6, w + px * .6, d), halo = exp(-d * d / (w * w) * .55) * .3;
    light = (core + halo) * thin; cover = core * .7 * thin + halo * .2;
    c = mix(c, vec3(1.1), core * walk * .35);
  }
  vec3 color = c * light * lamp * 1.25;
  if (uTouch.x > 0.) color = mix(color, vec3(.5, .95, 1.25) * dot(color, vec3(.5)), uTouch.x);
  color = mix(color, vec3(2.2) * light, uState.w * mix(1., .35, uReduced));
  outColor = vec4(color, cover * min(1., vSkin.y * 1.3)) * uState.z;
}`

/** Simulated arms of the traveller: a ribbon with beads of light. */
export const TENDRIL_VERTEX = `${HEAD}
layout(location = 0) in vec4 aPlace; // x, y, across, along
layout(location = 1) in float aStrand;
uniform vec2 uCamera;
uniform float uView, uAspect;
out vec2 vRibbon;
flat out float vStrand;
void main() {
  gl_Position = vec4((aPlace.xy - uCamera) / (uView * .5) / vec2(uAspect, 1.), 0, 1);
  vRibbon = aPlace.zw;
  vStrand = aStrand;
}`

export const TENDRIL_FRAGMENT = `${HEAD}
in vec2 vRibbon;
flat in float vStrand;
out vec4 outColor;
uniform float uTime, uFrost, uFlame, uShown;
uniform vec3 uFood, uAccent;
void main() {
  float across = vRibbon.x, along = vRibbon.y;
  vec3 skin = mix(vec3(.22, .25, .85), vec3(.06, .55, .9), uFrost * .6);
  skin = mix(skin, vec3(1., .2, .1), uFlame * .5 * along);
  skin = mix(skin, uAccent + .1, .35 * along);
  float body = exp(-across * across * 5.), rim = exp(-pow(abs(across) - .62, 2.) * 60.);
  float bead = pow(max(0., cos(along * 44.)), 14.) * exp(-across * across * 4.);
  float travel = .35 + 1.5 * pow(max(0., sin(along * 5. - uTime * 2.6 + vStrand * 1.7)), 8.);
  float tip = smoothstep(.8, .92, along) * exp(-across * across * 2.5);
  vec3 light = skin * (body * .34 + rim * .42) + (uFood + .3) * bead * travel + (uFood + .35) * tip * 1.6;
  outColor = vec4(light, body * .4) * uShown * (1. - .35 * along);
}`

export const PARTICLE_VERTEX = `${HEAD}
layout(location = 0) in vec4 aPlace; // x, y, size, light
layout(location = 1) in vec3 aColor;
uniform vec2 uCamera;
uniform float uView, uAspect;
out vec2 vPoint;
flat out vec4 vColor;
void main() {
  vPoint = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  gl_Position = vec4((aPlace.xy + vPoint * aPlace.z - uCamera) / (uView * .5) / vec2(uAspect, 1.), 0, 1);
  vColor = vec4(aColor, aPlace.w);
}`

export const PARTICLE_FRAGMENT = `${HEAD}
in vec2 vPoint;
flat in vec4 vColor;
out vec4 outColor;
void main() {
  float d = dot(vPoint, vPoint);
  if (d > 1.) discard;
  outColor = vec4(vColor.rgb * vColor.a * (exp(-d * 4.) - .018 + exp(-d * 30.) * 1.6), 0);
}`

/** An arc between two beings: a wandering thread that crawls instead of flickering. */
export const ARC_VERTEX = `${HEAD}
layout(location = 0) in vec4 aEnds; // both ends in the world
layout(location = 1) in vec4 aLook; // power, danger, seed, width
uniform vec2 uCamera;
uniform float uView, uAspect;
out vec2 vPlace; // along 0 to 1, across in widths
flat out vec4 vLook;
flat out vec2 vSize; // length in widths, one pixel in widths
uniform float uPixels;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, (gl_VertexID >> 1) * 2 - 1), way = aEnds.zw - aEnds.xy;
  float span = max(length(way), .001);
  way /= span;
  vec2 world = mix(aEnds.xy, aEnds.zw, corner.x) + vec2(-way.y, way.x) * corner.y * aLook.w;
  vPlace = corner;
  vLook = aLook;
  vSize = vec2(span / aLook.w, uView / uPixels / aLook.w);
  gl_Position = vec4((world - uCamera) / (uView * .5) / vec2(uAspect, 1.), 0, 1);
}`

export const ARC_FRAGMENT = `${HEAD}
in vec2 vPlace;
flat in vec4 vLook;
flat in vec2 vSize;
out vec4 outColor;
uniform sampler2D uNoise;
uniform float uTime;
uniform vec3 uFood, uThreat, uHigh;
void main() {
  float t = vPlace.x, pinned = sin(t * 3.14159), power = vLook.x;
  vec3 light = vec3(0), tint = mix(mix(uHigh, uFood, .35), uThreat + uHigh * .35, vLook.y);
  for (int i = 0; i < 2; i++) {
    float n = float(i), at = t * vSize.x * .055 + vLook.z * 7. + n * .37;
    // Two octaves of drift; corners come from the ridges of the noise.
    float path = (texture(uNoise, vec2(at, uTime * .021 + n * .4)).r - .5) * 1.5 + (texture(uNoise, vec2(at * 3.7, uTime * .045 + n)).a - .5) * .55;
    float d = abs(vPlace.y - clamp(path, -.75, .75) * pinned), w = mix(.045, .022, n);
    light += (tint * (exp(-d * d * 60.) * .22 + smoothstep(w + vSize.y, w, d)) + vec3(.6) * smoothstep(w * .6 + vSize.y, w * .4, d)) * mix(1., .5, n);
  }
  float walk = .65 + .6 * pow(.5 + .5 * sin(t * 9. - uTime * 2.2 + vLook.z * 20.), 4.);
  outColor = vec4(light * walk * power * (1. - smoothstep(.8, 1., abs(vPlace.y))), 0);
}`

export const DOWN_FRAGMENT = `${HEAD}
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uThreshold;
vec3 tap(vec2 o) { return min(texture(uSource, vUv + o * uTexel).rgb, vec3(12.)); }
void main() {
  vec3 c = tap(vec2(0)) * .25;
  c += (tap(vec2(-1, -1)) + tap(vec2(1, -1)) + tap(vec2(-1, 1)) + tap(vec2(1, 1))) * .125;
  c += (tap(vec2(-2, 0)) + tap(vec2(2, 0)) + tap(vec2(0, -2)) + tap(vec2(0, 2))) * .0625;
  float peak = max(c.r, max(c.g, c.b));
  c *= mix(1., smoothstep(uThreshold * .6, uThreshold * 1.6, peak), step(.001, uThreshold));
  outColor = vec4(c, 1);
}`

export const UP_FRAGMENT = `${HEAD}
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uSource;
uniform vec2 uTexel;
void main() {
  vec3 c = texture(uSource, vUv).rgb * .25;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i < 2 ? -1. : 1., (i & 1) == 0 ? -1. : 1.);
    c += texture(uSource, vUv + o * uTexel).rgb * .1875;
  }
  outColor = vec4(c * .82, 1);
}`

export const COMPOSITE_FRAGMENT = `${HEAD}
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uScene, uGlow;
uniform float uAspect, uTime, uSeed, uGlowGain;
uniform vec3 uFood;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 view(vec2 uv) { return texture(uScene, uv).rgb + texture(uGlow, uv).rgb * uGlowGain; }
void main() {
  vec2 c = (vUv - .5) * vec2(uAspect, 1.);
  float d = length(c);
  vec3 color = view(vUv);
  // The seed: the one light before the first touch.
  if (uSeed > 0.) {
    float beat = 1. + .12 * sin(uTime * 3.);
    vec3 tint = mix(uFood, vec3(1.1), .4);
    color += tint * uSeed * (exp(-d * d * 26000. / beat) * 5. + exp(-d * 52.) * .85 + exp(-d * 9.) * .10
      + exp(-abs(c.y) * 900.) * exp(-abs(c.x) * 16.) * .5);
  }
  color *= 1. - .42 * smoothstep(.35, 1.05, d);
  color = max(mix(vec3(dot(color, vec3(.25, .6, .15))), color, 1.16), 0.) * .86;
  color = (color * (2.51 * color + .03)) / (color * (2.43 * color + .59) + .14);
  color = pow(clamp(color, 0., 1.), vec3(1. / 2.2));
  color += (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) / 255. * 2.2;
  outColor = vec4(color, 1);
}`
