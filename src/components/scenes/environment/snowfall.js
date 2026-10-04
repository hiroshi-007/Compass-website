import * as THREE from 'three';
import { GROUND_Y } from './landscape.js';

// Soft round sprite for flakes, generated on a canvas (no image asset needed).
function makeFlakeTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// Two layers of drifting snow: a few large, near flakes that read as depth,
// and many small ones that read as a fine, continuous fall. A light wind
// pushes both sideways so the fall isn't a straight curtain.
export function makeSnowfall(tier = 'mid') {
  const counts = { low: [180, 260], mid: [320, 620], high: [460, 900] }[tier] || [320, 620];
  const tex = makeFlakeTexture();
  const bounds = { x: 18, yTop: 12, yBottom: GROUND_Y, zNear: 16, zFar: -36 };

  function layer(count, size, opacity, fall) {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * bounds.x * 2;
      positions[i * 3 + 1] = Math.random() * (bounds.yTop - bounds.yBottom) + bounds.yBottom;
      positions[i * 3 + 2] = bounds.zFar + Math.random() * (bounds.zNear - bounds.zFar);
      speeds[i] = fall * (0.6 + Math.random() * 0.8);
      phase[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      size,
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
      sizeAttenuation: true,
      color: 0xdfeaff
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    return { points, geo, mat, speeds, phase, count };
  }

  const near = layer(counts[0], 0.075, 0.9, 0.55);
  const fine = layer(counts[1], 0.035, 0.75, 0.38);
  const layers = [near, fine];

  const group = new THREE.Group();
  group.name = 'snowfall';
  layers.forEach((l) => group.add(l.points));

  function update(elapsed, delta) {
    const wind = 0.32;
    layers.forEach((l) => {
      const arr = l.geo.attributes.position.array;
      for (let i = 0; i < l.count; i++) {
        let y = arr[i * 3 + 1] - l.speeds[i] * delta;
        let x = arr[i * 3] + (wind + Math.sin(elapsed * 0.7 + l.phase[i]) * 0.18) * delta;
        if (y < bounds.yBottom) {
          y = bounds.yTop;
          x = (Math.random() - 0.5) * bounds.x * 2;
        }
        if (x > bounds.x) x -= bounds.x * 2;
        arr[i * 3] = x;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] += Math.cos(elapsed * 0.5 + l.phase[i]) * 0.05 * delta;
      }
      l.geo.attributes.position.needsUpdate = true;
    });
  }

  function dispose() {
    layers.forEach((l) => { l.geo.dispose(); l.mat.dispose(); });
    tex.dispose();
  }

  return { group, update, dispose };
}
