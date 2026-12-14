import { HEAD, STAGE } from './shaders'

/** One function per realm. Each takes what has grown so far: mist, structure, color and the lit stage. */
export const NEBULA_FRAGMENT = `${HEAD}${STAGE}
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uNoise, uLight;
uniform vec2 uCamera;
uniform float uView, uAspect, uWorld, uTime, uForm, uBloom, uShow;
uniform vec3 uDeep, uMid, uHigh, uAccent;

// Hanging veils: noise stretched along one axis, folded by a slower field.
vec3 veils(vec2 g, vec2 far, vec4 grown) {
  vec4 slow = texture(uNoise, far * .31 + vec2(uTime * .0016, -uTime * .001));
  vec2 fold = (slow.rg - .5) * .55;
  vec2 p = g * .36 + fold;
  vec4 body = texture(uNoise, p + vec2(0, uTime * .0012));
  float curtain = texture(uNoise, vec2(p.x * 2.3 + p.y * .5 + fold.y, p.y * .34 + uTime * .002)).b;
  float thread = texture(uNoise, vec2(p.x * 5.2 + fold.x * 2., p.y * .6 - uTime * .003)).b;
  float mass = smoothstep(.34, .78, body.r * .65 + slow.r * .45);
  float lilac = smoothstep(.48, .74, slow.g);
  vec3 color = uDeep * (.5 + 1.4 * slow.r) * (.45 + .55 * grown.x);
  color += uMid * mass * mix(.55, .35 + .9 * curtain, grown.y) * grown.x;
  color += uHigh * pow(clamp(curtain * .95, 0., 1.), 4.) * mass * 1.1 * grown.y;
  color += uHigh * pow(clamp(thread * .95, 0., 1.), 7.) * mass * .4 * grown.z;
  color += uAccent * lilac * (.2 + 1.1 * mass * curtain) * grown.z;
  // Level 5: an aurora hangs across the realm like a raised curtain.
  if (grown.w > 0.) {
    float hem = g.y + .2 * sin(g.x * 3.1 + uTime * .05) + (slow.r - .5) * .9;
    float fall = smoothstep(-.03, .02, hem) * exp(-max(hem, 0.) * 4.5);
    float fall2 = smoothstep(-.03, .02, hem + .55) * exp(-max(hem + .55, 0.) * 5.5);
    float pleat = texture(uNoise, vec2(g.x * 2.6 + slow.g * .7 + uTime * .004, .31 + hem * .05)).b;
    color += (mix(uHigh, uAccent * 1.5, clamp(hem * 3., 0., 1.)) * fall + mix(uAccent * 1.4, uHigh, .3) * fall2) * (.15 + pleat * pleat * 1.2) * grown.w;
  }
  return color * (.72 + .5 * body.a);
}

// Wound filaments: ridges dragged around the core.
vec3 filaments(vec2 g, vec2 far, vec4 grown) {
  float r = length(g) + .12;
  float turn = .55 / r - uTime * .004;
  mat2 wind = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  vec4 slow = texture(uNoise, far * .3 + uTime * .001);
  vec2 p = wind * g * .40 + (slow.rg - .5) * .42;
  vec4 body = texture(uNoise, p);
  vec4 fine = texture(uNoise, p * 2.3 + (body.rg - .5) * .25 + uTime * .0015);
  float mass = smoothstep(.36, .74, body.r * .6 + slow.g * .5);
  float strand = pow(clamp(body.b * 1.02, 0., 1.), 3.5), hair = pow(clamp(fine.b, 0., 1.), 5.);
  vec3 color = uDeep * (.4 + 1.6 * slow.r) * (.45 + .55 * grown.x);
  color += uMid * mass * mix(.3, .25 + fine.r * .9, .5 * grown.y + .5 * grown.z) * grown.x;
  color += uHigh * strand * (.2 + 1.2 * mass) * 1.05 * (.55 * grown.y + .45 * grown.w);
  color += (uHigh + vec3(.2, .35, .15)) * hair * mass * .75 * grown.z;
  color += uAccent * smoothstep(.46, .72, slow.r) * (.2 + .9 * strand + .4 * fine.g) * grown.z;
  // Level 5: burning arches rise in rings around the core.
  if (grown.w > 0.) {
    float ring = r * 3.4 + (body.g - .5) * 1.1 + (slow.g - .5) * .8 - uTime * .006;
    float arch = exp(-pow((fract(ring) - .5) * 9., 2.)), flare = texture(uNoise, vec2(atan(g.y, g.x) * .64 + ring * .05, ring * .22)).b;
    // Rose rather than gold, so pale food still stands out in front of it.
    color += (uHigh * .45 + uAccent * .75) * arch * (.1 + flare * flare * .9) * grown.w;
  }
  return color * (.7 + .5 * fine.a);
}

// Dust lanes: grey grain dragged into a slow spiral, dark where it is thickest.
vec3 lanes(vec2 g, vec2 far, vec4 grown) {
  vec4 slow = texture(uNoise, far * .27 + vec2(uTime * .0012, -uTime * .0007));
  float r = length(g) + .14, turn = 1.5 * log(r) - uTime * .003;
  mat2 wind = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  vec2 p = wind * g * .34 + (slow.rg - .5) * .5;
  vec4 body = texture(uNoise, p), fine = texture(uNoise, p * 3.3 + (body.rg - .5) * .2);
  float mass = smoothstep(.36, .76, body.r * .6 + slow.r * .5), lane = smoothstep(.42, .95, body.b);
  vec3 color = uDeep * (.5 + 1.5 * slow.r) * (.45 + .55 * grown.x);
  color += uMid * mass * mix(.7, .25 + 1.1 * fine.a, grown.y) * grown.x;
  color += uHigh * .22 * mass * pow(clamp(fine.b, 0., 1.), 4.) * grown.y;
  color *= 1. - .62 * lane * grown.y;
  color += uAccent * smoothstep(.47, .74, slow.g) * (.1 + .9 * mass * fine.a) * .75 * grown.z;
  // Level 5: the lanes turn out to be the arms of a young galaxy.
  if (grown.w > 0.) {
    float arm = .5 + .5 * cos(2. * (atan(g.y, g.x) - 2.3 * log(r)) + (slow.g - .5) * 5. + uTime * .012);
    color += (uHigh * .55 + uAccent * .6) * pow(arm, 3.) * exp(-r * 1.5) * (.12 + fine.a * fine.a * 1.3 + pow(clamp(fine.b, 0., 1.), 6.)) * grown.w;
  }
  return color * (.72 + .5 * fine.a);
}

// Strata: dark plates with light in the cracks, and at last the bands inside the stone.
vec3 strata(vec2 g, vec2 far, vec4 grown) {
  vec4 slow = texture(uNoise, far * .29 + vec2(-uTime * .0008, uTime * .0006));
  vec2 p = g * .38 + (slow.rg - .5) * .34;
  vec4 body = texture(uNoise, p), fine = texture(uNoise, p * 2.1 + (body.gr - .5) * .3);
  float mass = smoothstep(.35, .72, body.r * .55 + slow.g * .55);
  float crack = pow(clamp(body.b * 1.03, 0., 1.), 6.), hair = pow(clamp(fine.b, 0., 1.), 9.);
  float breath = .7 + .3 * sin(uTime * .35 + slow.r * 18.);
  vec3 color = uDeep * (.5 + 1.5 * slow.r) * (.45 + .55 * grown.x);
  color += uMid * mass * mix(.75, .3 + .8 * fine.r, grown.y) * grown.x;
  color += uHigh * crack * (.15 + .9 * mass) * breath * .75 * grown.y;
  color += uAccent * smoothstep(.45, .72, slow.g) * (.2 + .9 * fine.g * mass) * grown.z;
  color += mix(uHigh, uAccent * 1.6, slow.r) * hair * .7 * grown.z;
  // Level 5: the realm is cut open and polished, band after band.
  if (grown.w > 0.) {
    float depth = (body.r * .7 + slow.r * .9 + length(g) * .35) * 9. - uTime * .012, band = abs(fract(depth) - .5) * 2.;
    vec3 tint = mix(mix(uMid * 1.6, uHigh * .7, .5 + .5 * sin(floor(depth) * 2.4)), uAccent * 1.1, .5 + .5 * sin(floor(depth) * 1.7 + 2.));
    color = mix(color, color * .6 + tint * (.1 + .5 * band * band + .5 * pow(band, 14.)), .62 * grown.w * smoothstep(.3, .6, body.g * .5 + slow.g * .5));
  }
  return color * (.7 + .5 * fine.a);
}

// Thunderheads: heaped cloud, then charge that creeps through it. It brightens and dims slowly and never flashes.
vec3 thunder(vec2 g, vec2 far, vec4 grown) {
  vec4 slow = texture(uNoise, far * .3 + vec2(uTime * .002, uTime * .0012));
  vec2 p = g * .37 + (slow.gr - .5) * .46;
  vec4 body = texture(uNoise, p + uTime * .0012), fine = texture(uNoise, p * 2.4 + (body.rg - .5) * .34 - uTime * .0016);
  float heap = 1. - abs(body.r * 2. - 1.) * 1.7, crown = pow(clamp(heap, 0., 1.), 3.), mass = smoothstep(.33, .74, body.g * .55 + slow.r * .5);
  float charge = .35 + .65 * pow(.5 + .5 * sin(uTime * .42 + slow.g * 26.), 2.);
  vec3 color = uDeep * (.5 + 1.5 * slow.r) * (.45 + .55 * grown.x);
  color += uMid * mass * mix(.8, .25 + 1.1 * crown, grown.y) * grown.x;
  color += uAccent * crown * mass * (.06 + .8 * fine.r * fine.r) * .62 * grown.y;
  color += uHigh * pow(clamp(fine.b * 1.02, 0., 1.), 9.) * (.2 + mass) * charge * 1.2 * grown.z;
  color += uAccent * smoothstep(.5, .78, slow.g) * .16 * fine.a * grown.z;
  // Level 5: the veins join into one tree of light above the clouds.
  if (grown.w > 0.) {
    vec2 q = g * .19 + (texture(uNoise, g * .8).rg - .5) * .09;
    float tree = texture(uNoise, q + .17).b, trunk = pow(clamp(tree * 1.04, 0., 1.), 16.), glow = pow(clamp(tree, 0., 1.), 4.);
    color += (uHigh * (trunk * 1.5 + glow * .3) + uAccent * glow * .12) * (.35 + .65 * charge) * grown.w;
  }
  // Deep gaps between the heads, so the charge has darkness to cross.
  return color * mix(1., .3 + 1.1 * crown, .75 * grown.z) * (.72 + .5 * fine.a);
}

// Drapery: folds of cloth in stage light, and at last a window of glass around the core.
vec3 drapery(vec2 g, vec2 far, vec4 grown) {
  vec4 slow = texture(uNoise, far * .28 + vec2(uTime * .0012, uTime * .0005));
  vec2 p = g + (slow.rg - .5) * .42;
  vec4 body = texture(uNoise, p * .33);
  float hang = p.x * 19. + p.y * 2.2 + (body.r - .5) * 9., fold = .5 + .5 * sin(hang + .5 * sin(hang * .53 + uTime * .05));
  float mass = smoothstep(.34, .74, body.r * .55 + slow.g * .55), crest = pow(fold, 6.), weave = texture(uNoise, vec2(p.x * 3.1, p.y * .35)).b;
  vec3 color = uDeep * (.5 + 1.4 * slow.r) * (.45 + .55 * grown.x);
  color += uMid * mass * mix(.75, .12 + 1.05 * fold * fold, grown.y) * grown.x;
  color += uHigh * crest * mass * (.12 + .5 * weave * weave) * .8 * grown.y;
  // Colored light from the wings: every realm so far, thrown on the same cloth.
  vec3 gel = .5 + .5 * cos(6.2831853 * (slow.g * 1.7 + g.y * .35 + uTime * .004 + vec3(0., .33, .67)));
  color += mix(uAccent, gel, .5) * (.1 + .8 * fold) * smoothstep(.4, .75, slow.r * .6 + body.g * .5) * .55 * grown.z;
  if (grown.w > 0.) {
    float r = length(g), a = atan(g.y, g.x) / 6.2831853 + uTime * .0006;
    float row = r * 8.5, tier = floor(row), panes = 8. + 4. * min(tier, 6.), slot = a * panes + .5 * mod(tier, 2.);
    vec2 cell = vec2(abs(fract(slot) - .5) * 2., abs(fract(row) - .5) * 2.);
    float glass = smoothstep(.94, .78, length(vec2(cell.x, cell.y * .92))), id = mod(floor(slot), panes) * 1.7 + tier * 2.3;
    vec3 stain = mix(.5 + .5 * cos(6.2831853 * (fract(id * .381) + vec3(0., .33, .67))), uHigh, .25);
    float lamp = .55 + .45 * sin(uTime * .4 + id * 2.);
    color += stain * glass * (.14 + .6 * weave * weave) * lamp * smoothstep(1.15, .25, r) * smoothstep(.1, .22, r) * .85 * grown.w;
  }
  return color * (.74 + .45 * body.a);
}

// Haze: wide breaths of color with nothing in them to look for.
vec3 haze(vec2 g, vec2 far, vec4 grown) {
  vec4 slow = texture(uNoise, far * .2 + vec2(uTime * .0009, -uTime * .0006)), body = texture(uNoise, g * .17 + (slow.rg - .5) * .4 + uTime * .0006);
  float mass = smoothstep(.25, .8, body.r * .5 + slow.r * .55), tide = .5 + .5 * sin(g.y * 5. + (slow.g - .5) * 8. + uTime * .03);
  vec3 color = uDeep * (.6 + 1.3 * slow.r) * (.5 + .5 * grown.x);
  // Rose and aqua keep to their own sides; where they overlap they would only make grey.
  float side = smoothstep(.36, .62, slow.b * .25 + slow.g * .75);
  color += uMid * mass * (1.15 - .95 * side * grown.y) * grown.x;
  color += uHigh * side * (.1 + .42 * mass) * (.5 + .5 * tide) * grown.y;
  color += uAccent * smoothstep(.5, .8, body.r * .6 + slow.r * .4) * tide * .4 * grown.z;
  // Level 5: still water, and the rings of something that passed.
  if (grown.w > 0.) {
    float ring = length(g) * 13. - uTime * .22 + (slow.r - .5) * 3.;
    color += mix(uHigh, uAccent, .5 + .5 * sin(ring * .37)) * pow(.5 + .5 * sin(ring), 4.) * exp(-length(g) * 1.3) * .3 * grown.w;
  }
  // Dark hollows keep the smallest traveller and its food in sight.
  return color * mix(.3, .82, smoothstep(.3, .72, slow.b * .5 + body.g * .6)) * (1. - .42 * grown.w);
}

void main() {
  vec2 span = (vUv - .5) * vec2(uAspect, 1.) * uView;
  vec2 world = uCamera + span;
  // Deep layers keep more of their own scale, so growth reads as distance.
  vec2 g = (uCamera * .8 + span * .9) / uWorld, far = (uCamera * .4 + span * .55 + uView * .05) / uWorld;
  // The front is torn by the same noise that shapes the clouds.
  float ragged = texture(uNoise, world * .012).r - .5, passed = behind(world, ragged * 1.4);
  float fed = texture(uLight, world / (uWorld * 2.6) + .5).r;
  float core = exp(-dot(world, world) / (uWorld * uWorld) * 9.);
  // Places where the player has eaten run half a level ahead, as torn cloud rather than a disc.
  float patches = texture(uNoise, world * .021 + .23).r * .65 + texture(uNoise, world * .053).g * .35;
  fed *= smoothstep(.3, .72, patches * .75 + fed * .25);
  float stage = min(5., mix(uStage.x, uStage.y, passed) + fed * .5);
  vec4 grown = smoothstep(vec4(1, 2, 3, 4), vec4(2, 3, 4, 5), vec4(stage));
  vec3 color = uForm < .5 ? veils(g, far, grown) : uForm < 1.5 ? filaments(g, far, grown) : uForm < 2.5 ? lanes(g, far, grown)
    : uForm < 3.5 ? strata(g, far, grown) : uForm < 4.5 ? thunder(g, far, grown) : uForm < 5.5 ? drapery(g, far, grown) : haze(g, far, grown);
  float lit = (stage - 1.) * .25;
  color *= .3 + .85 * lit * lit + .7 * fed * (1. - .5 * lit) + core * .45 + uBloom * .3;
  color += uHigh * core * core * .22;
  // A bright backdrop would hide the creatures, so it is compressed here.
  color = color / (1. + .5 * max(color.r, max(color.g, color.b)));
  // While one realm replaces another, the new one wells up through the thin places of its own clouds.
  float thin = texture(uNoise, far * .55 + .37).r * .6 + texture(uNoise, g * .5 + .11).g * .4;
  float cover = smoothstep(thin - .45, thin + .45, mix(-.35, 1.35, uShow));
  outColor = vec4(color * cover, cover);
}`
