import * as THREE from 'three';
import { fbm, perlin, ridged, smoothstep, makeRng } from './noise.js';

// World layout: the penguin stands at the origin, the camera starts at +z and
// looks toward -z. Everything below is one continuous heightfield — clearing,
// dunes, foothills and mountains — so there is no floor edge, no wall of
// props and no visible "stage".

// Height of the snow the penguin stands on. Feet bottom sits at -0.34 in the
// penguin rig, so this is a hair above that (feet sink slightly into snow).
export const GROUND_Y = -0.31;

// Massifs are deliberately different sizes and shapes, and placed off-centre,
// so the skyline is asymmetrical: one dominant peak left of centre, a long
// stepping ridge to the right, a lower shoulder between them.
const MASSIFS = [
  { x: -38, z: -108, rx: 50, rz: 30, h: 46 },  // dominant peak, left of centre
  { x: 36, z: -132, rx: 70, rz: 34, h: 38 },   // long ridge, right of centre
  { x: 124, z: -84, rx: 44, rz: 50, h: 34 },   // right flank, nearer
  { x: -132, z: -74, rx: 48, rz: 46, h: 36 },  // left flank, nearer
  { x: -4, z: -196, rx: 96, rz: 42, h: 66 },   // far backdrop, mostly lost in haze
  { x: 6, z: -78, rx: 30, rz: 16, h: 13 },     // low shoulder between the ranges
  { x: -70, z: -52, rx: 26, rz: 18, h: 9 },    // near foothill, left
  { x: 62, z: -46, rx: 30, rz: 16, h: 8 }      // near foothill, right
];

function mountainHeight(x, z) {
  // domain warp so ridges wander instead of following the massif ellipses
  const wx = x + 36 * fbm(x * 0.007 + 3.3, z * 0.007 + 9.1, 3);
  const wz = z + 36 * fbm(x * 0.007 - 5.2, z * 0.007 + 1.7, 3);
  const rid = ridged(wx * 0.011, wz * 0.011, 6);
  const rid2 = ridged(wx * 0.028 + 7.3, wz * 0.028 - 3.9, 4);
  const shape = 0.16 + 0.84 * (0.62 * rid + 0.38 * rid2);

  let total = 0;
  for (let i = 0; i < MASSIFS.length; i++) {
    const m = MASSIFS[i];
    const dx = (x - m.x) / m.rx;
    const dz = (z - m.z) / m.rz;
    total += m.h * Math.exp(-(dx * dx + dz * dz) * 1.05);
  }
  return total * shape * 0.78;
}

export function terrainHeight(x, z) {
  const r = Math.hypot(x, z);

  // Wind-packed dunes. Fully flat right under the penguin so its feet always
  // touch snow, easing into undulation a few metres out.
  const clearing = smoothstep(1.3, 8.5, Math.hypot(x * 0.85, z + 0.8));
  let h = (fbm(x * 0.05 + 4.1, z * 0.05 - 2.7, 4) * 1.5 + fbm(x * 0.19, z * 0.19, 3) * 0.2) * clearing;

  if (r > 22) {
    const foot = smoothstep(22, 95, r);
    h += (fbm(x * 0.013 + 8, z * 0.013 + 2, 5) * 0.5 + 0.5) * 16 * foot * foot;
    h += mountainHeight(x, z);
  }
  return GROUND_Y + h;
}

// ---------------------------------------------------------------------------
// Snow / rock material. A standard PBR material, patched so that snow cover,
// wind ripples, crag detail and sparkle are computed procedurally in world
// space — no textures, no tiling, and it works identically on the terrain
// and on the rocks that sit in it.
// ---------------------------------------------------------------------------

const SNOW_COMMON = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  uniform float uTime;
  uniform vec3 uMoonDir;

  float sHash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float sNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), u.x),
               mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float sFbm(vec2 p) {
    float a = 0.5;
    float s = 0.0;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 4; i++) { s += a * sNoise(p); p = m * p; a *= 0.5; }
    return s;
  }

  // wind-carved ripples: long sastrugi ridges with fine ripples on top
  float snowMicro(vec2 p) {
    vec2 w = vec2(p.x * 0.93 + p.y * 0.37, -p.x * 0.37 + p.y * 0.93);
    float sas = sFbm(vec2(w.x * 0.55, w.y * 3.2));
    float rip = sNoise(vec2(w.x * 1.6 + sas * 3.0, w.y * 6.0));
    return sas * 0.6 + rip * 0.12;
  }
  vec2 snowGrad(vec2 p, float e) {
    float c = snowMicro(p);
    return vec2(snowMicro(p + vec2(e, 0.0)) - c, snowMicro(p + vec2(0.0, e)) - c) / e;
  }

  // planar-projected erosion detail: on steep faces this stretches into
  // vertical gullies and couloirs, exactly what rock faces look like
  float cragH(vec2 p) { return sFbm(p * 0.05); }
  vec2 cragGrad(vec2 p) {
    float e = 0.9;
    float c = cragH(p);
    return vec2(cragH(p + vec2(e, 0.0)) - c, cragH(p + vec2(0.0, e)) - c) / e;
  }
`;

const SNOW_ALBEDO = /* glsl */ `
  vec3 sWn = normalize(vWorldNormal);
  float sDist = length(cameraPosition - vWorldPos);
  float sN1 = sFbm(vWorldPos.xz * 0.09);
  float sN2 = sFbm(vWorldPos.xz * 0.55 + 3.1);
  float sAlt = smoothstep(0.0, 60.0, vWorldPos.y) * 0.10;
  float sCover = smoothstep(0.52, 0.74, sWn.y + (sN1 - 0.5) * 0.55 + (sN2 - 0.5) * 0.22 + sAlt);
  vec3 sRock = mix(vec3(0.055, 0.064, 0.080), vec3(0.16, 0.17, 0.19), sN2);
  vec3 sSnow = mix(vec3(0.70, 0.78, 0.92), vec3(0.88, 0.93, 1.00), sN2);
  diffuseColor.rgb = mix(sRock, sSnow, sCover);
`;

const SNOW_NORMAL = /* glsl */ `
  {
    vec3 wn = normalize(vWorldNormal);
    float lodNear = 1.0 - smoothstep(7.0, 38.0, sDist);
    float flatness = smoothstep(0.7, 0.95, wn.y);
    vec2 g = snowGrad(vWorldPos.xz, 0.07 + sDist * 0.004);
    wn = normalize(wn + vec3(-g.x, 0.0, -g.y) * 0.15 * lodNear * flatness);

    float steep = 1.0 - smoothstep(0.55, 0.9, wn.y);
    float lodMid = 1.0 - smoothstep(120.0, 320.0, sDist);
    vec2 cg = cragGrad(vWorldPos.xz);
    wn = normalize(wn + vec3(-cg.x, 0.0, -cg.y) * 4.5 * steep * lodMid);

    normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
  }
`;

const SNOW_EMISSIVE = /* glsl */ `
  {
    // faint cold glow so shadowed snow reads as snow, never as black
    totalEmissiveRadiance += sSnow * sCover * vec3(0.020, 0.036, 0.062);

    // tiny ice facets catching the moon — only up close, only on snow
    float near = 1.0 - smoothstep(3.0, 14.0, sDist);
    vec2 sp = vWorldPos.xz * 38.0;
    vec2 id = floor(sp);
    float r1 = sHash(id);
    float r2 = sHash(id + 17.0);
    float r3 = sHash(id + 41.0);
    vec3 fn = normalize(vec3((r1 - 0.5) * 1.7, 1.0, (r2 - 0.5) * 1.7));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 H = normalize(normalize(uMoonDir) + V);
    float spot = 1.0 - smoothstep(0.08, 0.28, length(fract(sp) - vec2(0.3 + r1 * 0.4, 0.3 + r2 * 0.4)));
    float glint = smoothstep(0.991, 0.9995, dot(fn, H)) * step(0.5, r3) * near * sCover * spot;
    float twinkle = 0.65 + 0.35 * sin(uTime * 1.7 + r1 * 40.0);
    totalEmissiveRadiance += vec3(0.75, 0.90, 1.00) * glint * twinkle * 1.6;
  }
`;

export function makeSnowMaterial(uniforms) {
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uMoonDir = uniforms.uMoonDir;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vWorldPos;\nvarying vec3 vWorldNormal;'
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SNOW_COMMON}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${SNOW_ALBEDO}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${SNOW_NORMAL}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${SNOW_EMISSIVE}`);
  };
  material.customProgramCacheKey = () => 'compass-snow-v1';
  return material;
}

// ---------------------------------------------------------------------------
// Terrain mesh: log-polar grid. Dense around the penguin, progressively
// coarser toward the horizon, so a few tens of thousands of vertices cover
// both a footprint-scale clearing and mountains 300 m away.
// ---------------------------------------------------------------------------

function buildTerrainGeometry({ nAng, nRad, r0, rMax }) {
  const count = nAng * nRad + 1;
  const positions = new Float32Array(count * 3);

  positions[1] = terrainHeight(0, 0);
  for (let i = 0; i < nRad; i++) {
    const r = r0 * Math.pow(rMax / r0, i / (nRad - 1));
    for (let a = 0; a < nAng; a++) {
      const ang = (a / nAng) * Math.PI * 2;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      const idx = (1 + i * nAng + a) * 3;
      positions[idx] = x;
      positions[idx + 1] = terrainHeight(x, z);
      positions[idx + 2] = z;
    }
  }

  const indices = new Uint32Array(nAng * 3 + (nRad - 1) * nAng * 6);
  let k = 0;
  for (let a = 0; a < nAng; a++) {
    const a1 = (a + 1) % nAng;
    indices[k++] = 0;
    indices[k++] = 1 + a1;
    indices[k++] = 1 + a;
  }
  for (let i = 0; i < nRad - 1; i++) {
    for (let a = 0; a < nAng; a++) {
      const a1 = (a + 1) % nAng;
      const p00 = 1 + i * nAng + a;
      const p01 = 1 + i * nAng + a1;
      const p10 = 1 + (i + 1) * nAng + a;
      const p11 = 1 + (i + 1) * nAng + a1;
      indices[k++] = p00; indices[k++] = p01; indices[k++] = p10;
      indices[k++] = p01; indices[k++] = p11; indices[k++] = p10;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------------------
// Rocks and boulders half-sunk in the snow. Faceted on purpose — they should
// read as broken stone, not as smooth blobs.
// ---------------------------------------------------------------------------

function makeRockGeometry(seed) {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n1 = perlin(v.x * 1.5 + seed, v.y * 1.5 + v.z * 1.3 - seed);
    const n2 = perlin(v.x * 4.1 - seed, v.z * 4.1 + v.y * 3.7 + seed);
    v.multiplyScalar(1 + 0.30 * n1 + 0.09 * n2);
    if (v.y < -0.25) v.y = -0.25 + (v.y + 0.25) * 0.25; // flat, buried underside
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeRocks(material) {
  const group = new THREE.Group();
  group.name = 'rocks';
  const rand = makeRng(7);

  // [distance min, distance max, size min, size max, count]
  const bands = [
    [4.5, 9, 0.28, 0.7, 5],
    [9, 26, 0.6, 1.8, 9],
    [26, 70, 2.5, 7, 9]
  ];

  bands.forEach(([d0, d1, s0, s1, n]) => {
    for (let i = 0; i < n; i++) {
      // keep the forward camera corridor and the penguin itself clear
      let x = 0;
      let z = 0;
      for (let tries = 0; tries < 12; tries++) {
        const ang = rand() * Math.PI * 2;
        const d = d0 + rand() * (d1 - d0);
        x = Math.cos(ang) * d;
        z = Math.sin(ang) * d;
        if (!(Math.abs(x) < 2.4 && z > -3 && z < 16)) break;
      }
      const s = s0 + rand() * (s1 - s0);
      const mesh = new THREE.Mesh(makeRockGeometry(rand() * 50), material);
      mesh.scale.set(s * (0.8 + rand() * 0.6), s * (0.5 + rand() * 0.4), s * (0.8 + rand() * 0.6));
      mesh.rotation.set((rand() - 0.5) * 0.3, rand() * Math.PI * 2, (rand() - 0.5) * 0.3);
      mesh.position.set(x, terrainHeight(x, z) + s * 0.12, z);
      mesh.castShadow = Math.hypot(x, z) < 8;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  });
  return group;
}

export function makeLandscape({ tier = 'mid' } = {}) {
  const dims = {
    low: { nAng: 360, nRad: 110 },
    mid: { nAng: 560, nRad: 140 },
    high: { nAng: 720, nRad: 160 }
  }[tier] || { nAng: 560, nRad: 140 };

  const uniforms = {
    uTime: { value: 0 },
    uMoonDir: { value: new THREE.Vector3(-0.455, 0.242, -0.857) }
  };
  const material = makeSnowMaterial(uniforms);

  const geo = buildTerrainGeometry({ ...dims, r0: 0.4, rMax: 330 });
  const terrain = new THREE.Mesh(geo, material);
  terrain.name = 'terrain';
  terrain.receiveShadow = true;
  terrain.frustumCulled = false;

  const rocks = makeRocks(material);

  const group = new THREE.Group();
  group.add(terrain);
  group.add(rocks);

  return {
    group,
    material,
    setMoonDir(dir) { uniforms.uMoonDir.value.copy(dir).normalize(); },
    update(elapsed) { uniforms.uTime.value = elapsed; }
  };
}
