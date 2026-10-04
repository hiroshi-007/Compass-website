// CPU-side noise used to build the landscape heightfield. Deterministic
// (integer-hashed gradient noise), so the mountains look the same on every
// load and on every machine.

export function hash2i(ix, iy) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

const GRAD = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071]
];

function gradDot(ix, iy, fx, fy) {
  const g = GRAD[Math.floor(hash2i(ix, iy) * 8) & 7];
  return g[0] * fx + g[1] * fy;
}

const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);

// Gradient (Perlin-style) noise, roughly -1..1.
export function perlin(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = fade(xf);
  const v = fade(yf);
  const n00 = gradDot(xi, yi, xf, yf);
  const n10 = gradDot(xi + 1, yi, xf - 1, yf);
  const n01 = gradDot(xi, yi + 1, xf, yf - 1);
  const n11 = gradDot(xi + 1, yi + 1, xf - 1, yf - 1);
  const a = n00 + (n10 - n00) * u;
  const b = n01 + (n11 - n01) * u;
  return (a + (b - a) * v) * 1.41;
}

// Fractal sum, roughly -1..1.
export function fbm(x, y, octaves = 5, lacunarity = 2.03, gain = 0.5) {
  let amp = 0.5;
  let sum = 0;
  let norm = 0;
  let fx = x;
  let fy = y;
  for (let i = 0; i < octaves; i++) {
    sum += perlin(fx, fy) * amp;
    norm += amp;
    fx = fx * lacunarity + 17.3;
    fy = fy * lacunarity - 9.1;
    amp *= gain;
  }
  return sum / norm;
}

// Ridged multifractal, 0..1. Sharp crests with detail concentrated near the
// ridge lines — what makes mountains read as eroded rock rather than blobs.
export function ridged(x, y, octaves = 6) {
  let amp = 0.5;
  let sum = 0;
  let norm = 0;
  let weight = 1;
  let fx = x;
  let fy = y;
  for (let i = 0; i < octaves; i++) {
    let n = 1 - Math.abs(perlin(fx, fy));
    n *= n;
    n *= weight;
    weight = Math.min(1, Math.max(0, n * 1.6));
    sum += n * amp;
    norm += amp;
    fx = fx * 2.07 + 31.7;
    fy = fy * 2.07 - 12.9;
    amp *= 0.5;
  }
  return sum / norm;
}

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a + (b - a) * t;

// Tiny seeded PRNG for prop placement.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
