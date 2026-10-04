import React from 'react';
import { PACKAGE_MANAGERS } from '../../data/features.js';

// Deliberate radial composition, not a random scatter of logos.
export default function PackageUniverse() {
  const n = PACKAGE_MANAGERS.length;
  return (
    <section className="section universe">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Package ecosystem</span>
          <h2>Different systems. One path in.</h2>
          <p>Each Linux distribution ships its own package manager. Compass detects which one you have and speaks its language.</p>
        </div>
      </div>
      <div className="orbit-field" role="img" aria-label="Diagram of package managers converging toward Compass at the center">
        <div className="orbit-center">
          <span>Compass</span>
        </div>
        {PACKAGE_MANAGERS.map((pm, i) => {
          const angle = (i / n) * 360;
          return (
            <div
              className="orbit-node"
              key={pm.id}
              style={{ '--angle': `${angle}deg` }}
            >
              <div className="orbit-node-inner">
                <span className="orbit-label">{pm.label}</span>
                <span className={`tier-badge ${pm.tier}`}>{pm.tier === 'implemented' ? 'Supported' : 'Partial'}</span>
              </div>
            </div>
          );
        })}
      </div>
      <style>{`
        .orbit-field {
          position: relative;
          width: min(640px, 90vw);
          height: min(640px, 90vw);
          margin: 0 auto;
        }
        .orbit-center {
          position: absolute; top: 50%; left: 50%;
          transform: translate(-50%, -50%);
          width: 120px; height: 120px; border-radius: 50%;
          background: radial-gradient(circle at 35% 30%, #e8c579, #a07c33 70%);
          display: flex; align-items: center; justify-content: center;
          font-family: var(--font-display); font-weight: 600; color: #1a1408;
          box-shadow: 0 0 60px rgba(201,162,75,0.35);
        }
        .orbit-node {
          position: absolute; top: 50%; left: 50%;
          width: 2px; height: 46%;
          transform: rotate(var(--angle)) translateY(-100%);
          transform-origin: bottom center;
        }
        .orbit-node::before {
          content: '';
          position: absolute; bottom: 0; left: -0.5px;
          width: 1px; height: 100%;
          background: linear-gradient(to top, rgba(201,162,75,0.5), transparent);
        }
        .orbit-node-inner {
          position: absolute; top: -34px; left: 50%;
          transform: translateX(-50%) rotate(calc(-1 * var(--angle)));
          display: flex; flex-direction: column; align-items: center; gap: 6px;
          background: var(--charcoal-2); border: 1px solid var(--line);
          padding: 8px 12px; border-radius: 4px; white-space: nowrap;
        }
        .orbit-label { font-size: 13px; font-weight: 600; }
        @media (max-width: 700px) {
          .orbit-field { height: 520px; }
        }
      `}</style>
    </section>
  );
}
