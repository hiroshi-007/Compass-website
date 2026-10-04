import React, { Component, useEffect, useRef, useState } from 'react';
import NativeCinematic from './NativeCinematic.jsx';
import { initScrollTimeline } from '../../camera/scrollTimeline.js';
import { prefersReducedMotion, supportsWebGL } from '../../utils/deviceTier.js';
import compassHome from '../../assets/compass-home-icons.png';
import { LINKS, TAGLINE } from '../../data/features.js';


class Hero3DErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('[Compass 3D] WebGL scene crashed:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="hero-3d-fallback" role="status">
          <div className="hero-3d-fallback-penguin" aria-hidden="true">🐧</div>
          <strong>Compass</strong>
          <span>The 3D preview could not start, so the site is using its lightweight view.</span>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function Hero() {
  const wrapperRef = useRef(null);
  const textLostRef = useRef(null);
  const textDiscoveryRef = useRef(null);
  const revealRef = useRef(null);
  const [reduced, setReduced] = useState(false);
  const [webgl, setWebgl] = useState(true);

  useEffect(() => {
    const rm = prefersReducedMotion();
    const gl = supportsWebGL();
    setReduced(rm);
    setWebgl(gl);
    if (!wrapperRef.current || rm || !gl) return;

    const controller = initScrollTimeline(wrapperRef.current, {
      reducedMotion: rm,
      onProgress: (p) => {
        if (textLostRef.current) {
          textLostRef.current.style.opacity = String(1 - Math.min(p / 0.12, 1));
        }
        if (textDiscoveryRef.current) {
          const inRange = p > 0.18 && p < 0.4;
          const local = inRange ? Math.min((p - 0.18) / 0.06, 1) * (1 - Math.max((p - 0.34) / 0.06, 0)) : 0;
          textDiscoveryRef.current.style.opacity = String(Math.max(0, Math.min(1, local)));
        }
        if (revealRef.current) {
          const t = Math.max(0, Math.min(1, (p - 0.84) / 0.16));
          revealRef.current.style.opacity = String(t);
          revealRef.current.style.pointerEvents = t > 0.6 ? 'auto' : 'none';
        }
      }
    });

    return () => controller.kill();
  }, []);

  if (reduced || !webgl) {
    return (
      <section className="hero-static" id="top" aria-label="Compass — find your apps, wherever Linux takes you">
        <div className="hero-static-inner">
          <span className="eyebrow">Open Source · Beginner Friendly</span>
          <h1>Compass</h1>
          <p className="lead">{TAGLINE}</p>
          <div className="actions">
            <a className="btn" href={LINKS.releases}>Download Compass</a>
            <a className="btn ghost" href={LINKS.repo} target="_blank" rel="noopener noreferrer">View on GitHub</a>
          </div>
          {!webgl && (
            <p className="fallback-note">
              Your browser doesn't support the 3D experience — showing the standard view instead.
            </p>
          )}
        </div>
        <style>{`
          .hero-static { min-height: 100vh; display: flex; align-items: center; padding: 140px 28px 80px; background: radial-gradient(ellipse at 30% 20%, #1c1712 0%, #0a0908 70%); }
          .hero-static-inner { max-width: 640px; }
          .hero-static h1 { font-size: clamp(48px, 8vw, 96px); margin: 10px 0 18px; }
          .lead { font-size: 18px; max-width: 480px; margin-bottom: 32px; }
          .actions { display: flex; gap: 14px; flex-wrap: wrap; }
          .fallback-note { margin-top: 24px; font-size: 13px; color: var(--steel-dim); }
        `}</style>
      </section>
    );
  }

  return (
    <section id="top" className="hero-wrapper" ref={wrapperRef} aria-label="Compass cinematic introduction">
      <div className="hero-sticky">
        <Hero3DErrorBoundary>
          <NativeCinematic
            onError={() => {
              document.documentElement.dataset.compass3d = 'error';
            }}
          />
        </Hero3DErrorBoundary>

        <div className="hero-text hero-text-lost" ref={textLostRef} aria-hidden="false">
          <p className="beat-eyebrow">Lost?</p>
          <h1>Finding the right app shouldn't be.</h1>
        </div>

        <div className="hero-text hero-text-discovery" ref={textDiscoveryRef} aria-hidden="true">
          <p className="beat-line">A direction, at last.</p>
        </div>

        <div className="app-reveal" ref={revealRef}>
          <div className="app-reveal-panel">
            <span className="eyebrow">Compass</span>
            <h2>{TAGLINE}</h2>
            <img src={compassHome} alt="Compass application home screen showing categorized apps" />
            <div className="actions">
              <a className="btn" href={LINKS.releases}>Download Compass</a>
              <a className="btn ghost" href={LINKS.repo} target="_blank" rel="noopener noreferrer">View on GitHub</a>
            </div>
          </div>
        </div>

        <a className="scroll-hint" href="#features">
          <span className="visually-hidden">Scroll to explore</span>
          <span aria-hidden="true">↓ scroll</span>
        </a>
      </div>

      <style>{`
        .hero-wrapper { position: relative; height: 550vh; }
        .hero-sticky {
          position: sticky; top: 0; height: 100vh; width: 100%;
          overflow: hidden; background: #0a0908;
        }
        .native-cinematic { position: absolute; inset: 0; z-index: 0; }
        .hero-sticky canvas { position: absolute; inset: 0; display: block; }
        .hero-3d-fallback {
          position: absolute; inset: 0; display: flex; flex-direction: column;
          align-items: center; justify-content: center; gap: 10px;
          color: var(--bone); background: radial-gradient(circle at center, #171512, #0a0908 70%);
          text-align: center; padding: 32px;
        }
        .hero-3d-fallback-penguin { font-size: 84px; line-height: 1; }
        .hero-3d-fallback span { max-width: 420px; color: var(--steel); font-size: 14px; }
        .hero-text {
          position: absolute; left: 6%; top: 50%; transform: translateY(-50%);
          max-width: 460px; pointer-events: none;
        }
        .beat-eyebrow { color: var(--brass); font-size: 13px; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 14px; }
        .hero-text-lost h1 { font-size: clamp(32px, 5vw, 56px); color: var(--bone); }
        .hero-text-discovery { opacity: 0; }
        .beat-line { font-family: var(--font-display); font-size: clamp(22px, 3vw, 32px); color: var(--bone); font-style: italic; }
        .app-reveal {
          position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
          opacity: 0; pointer-events: none;
          background: radial-gradient(ellipse at center, rgba(10,9,8,0.4), rgba(10,9,8,0.92));
        }
        .app-reveal-panel { max-width: 560px; text-align: center; padding: 32px; }
        .app-reveal-panel h2 { font-size: clamp(20px, 3vw, 30px); margin: 10px 0 24px; }
        .app-reveal-panel img {
          width: 100%; border-radius: 6px; border: 1px solid var(--line);
          box-shadow: 0 30px 80px rgba(0,0,0,0.6);
          margin-bottom: 24px;
        }
        .app-reveal-panel .actions { display: flex; gap: 14px; justify-content: center; flex-wrap: wrap; }
        .scroll-hint {
          position: absolute; bottom: 28px; left: 50%; transform: translateX(-50%);
          font-size: 11px; letter-spacing: 0.1em; color: var(--steel);
          animation: bob 2.4s ease-in-out infinite;
        }
        @keyframes bob { 0%, 100% { transform: translate(-50%, 0); } 50% { transform: translate(-50%, 6px); } }
        @media (max-width: 780px) {
          .hero-wrapper { height: 380vh; }
          .hero-text { left: 6%; right: 6%; max-width: none; }
        }
      `}</style>
    </section>
  );
}
