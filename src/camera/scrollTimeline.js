import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Mutable, read every frame by CameraRig/Lighting — avoids React re-renders
// on scroll (the whole cinematic runs off this single object).
export const cinematicState = {
  progress: 0, // 0 -> 1 across the whole pinned hero
  stage: 'lost' // lost | discovery | compass | reveal
};

// Camera keyframes matching CLAUDE.md's phase 11 progression.
// Each: t (0-1), position, lookAt, fov.
const KEYFRAMES = [
  { t: 0.0, pos: [0, 2.2, 14], look: [0, 3.0, 0], fov: 42 },   // distant tracking shot
  { t: 0.12, pos: [-2.5, 1.8, 9], look: [0, 1.7, 0], fov: 40 }, // closer follow
  { t: 0.24, pos: [-1.2, 1.6, 6], look: [0.5, 1, 0], fov: 38 }, // discovery
  { t: 0.36, pos: [0.5, 1.4, 4], look: [0.8, 0.9, 0], fov: 36 }, // approach
  { t: 0.48, pos: [1.8, 1.9, 2.6], look: [0.8, 0.9, 0], fov: 34 }, // orbit
  { t: 0.58, pos: [0.9, 1.3, 1.6], look: [0.85, 0.95, 0], fov: 30 }, // compass reveal
  { t: 0.68, pos: [0.3, 1.15, 0.9], look: [0.85, 0.95, 0], fov: 26 }, // close-up
  { t: 0.78, pos: [-0.4, 1.35, 0.75], look: [0.85, 0.95, 0], fov: 24 }, // compass orbit
  { t: 0.87, pos: [0.85, 2.1, 0.55], look: [0.85, 0.95, 0], fov: 22 }, // top-down
  { t: 0.95, pos: [0.85, 0.98, 0.28], look: [0.85, 0.95, 0], fov: 16 }, // zoom into compass
  { t: 1.0, pos: [0.85, 0.95, 0.02], look: [0.85, 0.95, -1], fov: 12 }  // application reveal / inside
];

const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

export function getCameraTransform(progress) {
  const p = THREE.MathUtils.clamp(progress, 0, 1);
  let a = KEYFRAMES[0];
  let b = KEYFRAMES[KEYFRAMES.length - 1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (p >= KEYFRAMES[i].t && p <= KEYFRAMES[i + 1].t) {
      a = KEYFRAMES[i];
      b = KEYFRAMES[i + 1];
      break;
    }
  }
  const span = b.t - a.t || 1;
  const local = THREE.MathUtils.clamp((p - a.t) / span, 0, 1);
  const eased = local * local * (3 - 2 * local); // smoothstep

  const pos = v3(a.pos).lerp(v3(b.pos), eased);
  const look = v3(a.look).lerp(v3(b.look), eased);
  const fov = THREE.MathUtils.lerp(a.fov, b.fov, eased);

  return { position: pos, lookAt: look, fov };
}

export function stageForProgress(p) {
  if (p < 0.24) return 'lost';
  if (p < 0.58) return 'discovery';
  if (p < 0.87) return 'compass';
  return 'reveal';
}

// Wires a pinned ScrollTrigger to the given trigger element. Calls
// onProgress(p) every update (cheap — callers should avoid setState here
// for continuous values; mutate refs/DOM directly instead).
export function initScrollTimeline(triggerEl, { onProgress, onStageChange, reducedMotion }) {
  if (reducedMotion) {
    // Static fallback: skip pinning entirely, jump straight to the reveal
    // framing so the non-animated path still shows something coherent.
    cinematicState.progress = 1;
    cinematicState.stage = 'reveal';
    onProgress?.(1);
    onStageChange?.('reveal');
    return { kill: () => {} };
  }

  const st = ScrollTrigger.create({
    trigger: triggerEl,
    start: 'top top',
    end: 'bottom bottom',
    scrub: 0.015, // essentially direct tracking; Lenis supplies the light final smoothing
    onUpdate: (self) => {
      cinematicState.progress = self.progress;
      const stage = stageForProgress(self.progress);
      if (stage !== cinematicState.stage) {
        cinematicState.stage = stage;
        onStageChange?.(stage);
      }
      onProgress?.(self.progress);
    }
  });

  return { kill: () => st.kill() };
}
