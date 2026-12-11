import { DataTexture, LinearFilter, RedFormat, RepeatWrapping } from 'three'

export const fieldWidth = 414 // units in the staff roll's 640 × 360 layout
export const bandCount = 5

function noise(index: number) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

function ramp(time: number, duration: number) {
  return Math.max(0, Math.min(1, time / duration))
}

// A repeating soft matte. Large patches blur part of a name, smaller pockets let strokes through.
function lattice(x: number, y: number, columns: number, rows: number) {
  const cx = x * columns, cy = y * rows
  const ix = Math.floor(cx), iy = Math.floor(cy)
  const tx = cx - ix, ty = cy - iy
  const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty)
  const at = (i: number, j: number) => noise((i % columns) + 79 * (j % rows) + 183 * rows)
  const top = at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx
  const bottom = at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx
  return top * (1 - sy) + bottom * sy
}

export function createBlurMatte() {
  const width = 128, height = 96
  const values = new Uint8Array(width * height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width, v = y / height
      values[y * width + x] = Math.round(255 * (
        .64 * lattice(u, v, 4, 5) + .28 * lattice(u, v, 9, 12) + .08 * lattice(u, v, 18, 25)))
    }
  }
  const texture = new DataTexture(values, width, height, RedFormat)
  texture.minFilter = texture.magFilter = LinearFilter
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.needsUpdate = true
  return texture
}

export function updateSignal(frame: number, height: number, signal: Float32Array, drift: Float32Array, bands: Float32Array) {
  const seconds = frame / 30
  const growth = ramp(seconds, 3.8)
  const sustained = ramp(seconds - 10, 5)
  const pulse = frame % 2 && noise(Math.floor(frame / 2) + 83) < .32 ? frame - 1 : frame
  const burst = noise(pulse + 27)
  // Spacing changes from a few letters to several names, sometimes in consecutive frames.
  signal[0] = 1.5 + noise(pulse + 9) ** 1.2 * (8 + 58 * growth + 21 * sustained)
  signal[1] = .005 + .025 * noise(pulse + 45)
  signal[2] = growth * (.1 + .81 * burst + .15 * sustained)
  signal[3] = growth * (.09 + .54 * burst + .16 * sustained)
  const patch = Math.floor(frame / 4)
  drift[0] = .21 * Math.sin(seconds * 2.3) + .28 * noise(patch + 37)
  drift[1] = .28 * Math.sin(seconds * 1.7) + .33 * noise(patch + 61)

  // Broad bands catch adjacent rows for two to four frames. The last two can split one glyph.
  const movement = ramp(seconds - 2.7, 4) * (.55 + .45 * sustained)
  for (let i = 0; i < bandCount; i++) {
    const seed = Math.floor((frame + i) / (2 + i % 3)) + 197 * (i + 1)
    const h = i < 3 ? 29 + 79 * noise(seed + 13) : .7 + 2.3 * noise(seed + 13)
    const top = (height + h) * noise(seed + 31) - h
    const enabled = movement && noise(seed) > .32
    const direction = noise(seed + 19) < .15 ? -.45 : 1
    bands[i * 4] = top
    bands[i * 4 + 1] = enabled ? top + h : top
    bands[i * 4 + 2] = direction * movement * (.6 + 13 * noise(seed + 47) ** 2)
    bands[i * 4 + 3] = movement * Math.max(0, noise(seed + 67) - .4) * (noise(seed + 79) > .5 ? 6 : -6)
  }
}

export const creditVertexShader = `
uniform vec4 view;
uniform float rollTop;
varying vec2 screenUv;
void main() {
  screenUv = vec2(position.x, position.y - rollTop) / view.xy;
  gl_Position = vec4(screenUv * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`

export const creditFragmentShader = `
uniform sampler2D letters;
uniform sampler2D matte;
uniform vec4 view;   // field width, height, screen-space left edge, cached text height
uniform float scroll;
uniform vec4 signal; // cell interval, residual slope, mask coverage, trail gain
uniform vec2 drift;
uniform vec4 bands[${bandCount}];
uniform vec3 paper;
uniform vec3 inkColor;
varying vec2 screenUv;

float ink(float x, float y) {
  if (x < 0.0 || x >= view.x) return 0.0;
  return texture2D(letters, vec2(x / view.x, y)).a;
}

void main() {
  vec2 p = screenUv * view.xy;
  float y = 1.0 - (p.y + scroll) / view.w;
  float jump = 0.0, split = 0.0, palette = 0.0;
  for (int i = 0; i < ${bandCount}; i++) {
    if (p.y >= bands[i].x && p.y < bands[i].y) {
      jump = bands[i].z;
      split = bands[i].w;
      palette = mod(float(i), 3.0);
    }
  }
  float x = p.x + jump;
  float sharp = ink(x, y);
  float grain = texture2D(matte, p / vec2(163.0, 107.0) + drift).r;
  float matteLevel = smoothstep(.22, .78, grain);
  float coverage = clamp(signal.z * (.09 + .83 * matteLevel), 0.0, .91);
  float radius = .6 + 2.9 * matteLevel;
  float blur = .28 * sharp + .22 * (ink(x - radius * .5, y) + ink(x + radius * .5, y))
    + .14 * (ink(x - radius, y) + ink(x + radius, y));
  float body = mix(sharp, blur * .61, coverage);

  // Extend a cross-section of the real strokes about its centre. A stem produces a bar,
  // a curved glyph produces several separated highlights. Neighbouring rows share its ends.
  float cell = floor((x + view.z) / signal.x + .5) * signal.x - view.z;
  float sampleX = mix(cell, x, signal.y);
  float distanceToEdge = signal.x * .5 - abs(x - cell);
  float edge = smoothstep(0.0, .35 + .014 * signal.x, distanceToEdge);
  float crossSection = .7 * ink(sampleX, y) + .3 * ink(sampleX + .42, y);
  float trail = crossSection * signal.w * (.25 + .75 * matteLevel) * edge;
  float shadow = ink(sampleX, y + .58 / view.w) * signal.w * matteLevel * edge;
  vec3 light = vec3(body + (1.0 - body) * trail);
  if (abs(split) > .05) {
    vec3 fringe = vec3(ink(x + split, y), sharp, ink(x - split, y)) - sharp;
    if (palette == 1.0) fringe = fringe.gbr;
    if (palette == 2.0) fringe = fringe.brg;
    light += fringe * (.49 - .21 * coverage);
  }
  gl_FragColor = vec4(mix(paper * (1.0 - .34 * shadow), inkColor, clamp(light, 0.0, 1.0)), 1.0);
}`
