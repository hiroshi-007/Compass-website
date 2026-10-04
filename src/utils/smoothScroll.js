import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from './deviceTier.js';

gsap.registerPlugin(ScrollTrigger);

// Inertial ("buttery") scrolling driven by GSAP's ticker, so the pinned
// cinematic camera and the scroll position advance on the same clock.
// Skipped entirely for people who prefer reduced motion.
export function initSmoothScroll() {
  if (prefersReducedMotion()) return () => {};

  const lenis = new Lenis({
    duration: 0.38,
    easing: (t) => 1 - Math.pow(1 - t, 2.1), // quick settle without the floaty after-feel
    smoothWheel: true,
    wheelMultiplier: 1.0,
    touchMultiplier: 1.15
  });

  lenis.on('scroll', ScrollTrigger.update);
  const tick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  // in-page links glide instead of jumping
  const onClick = (e) => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    lenis.resize(); // page height can change after images load; measure fresh
    lenis.scrollTo(target, {
      duration: 0.72,
      offset: 0,
      // if late layout shifts moved the target while we glided, settle onto it
      onComplete: () => {
        lenis.resize();
        if (Math.abs(target.getBoundingClientRect().top) > 4) {
          lenis.scrollTo(target, { duration: 0.32, offset: 0 });
        }
      }
    });
  };
  window.addEventListener('load', () => lenis.resize());
  document.addEventListener('click', onClick);

  return () => {
    document.removeEventListener('click', onClick);
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
}
