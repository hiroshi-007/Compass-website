export function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isSmallViewport() {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 820;
}

export function supportsWebGL() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

// Very rough device tier: mobile viewport or low core count -> 'low'.
export function getDeviceTier() {
  if (typeof navigator === 'undefined') return 'high';
  const cores = navigator.hardwareConcurrency || 4;
  if (isSmallViewport() || cores <= 4) return 'low';
  if (cores <= 8) return 'mid';
  return 'high';
}

export const QUALITY_PRESETS = {
  low: { particles: 120, shadows: false, dpr: [1, 1.3], compassSegments: 24 },
  mid: { particles: 350, shadows: true, dpr: [1, 1.6], compassSegments: 48 },
  high: { particles: 700, shadows: true, dpr: [1, 2], compassSegments: 64 }
};
