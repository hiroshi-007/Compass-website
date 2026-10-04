import React from 'react';
import { FEATURES } from '../../data/features.js';

const TIER_LABEL = { implemented: 'Available now', partial: 'Partially available', planned: 'Planned' };

export default function WhyCompass() {
  return (
    <section className="section why" id="features">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Why Compass?</span>
          <h2>One interface for every way Linux installs software.</h2>
          <p>Every capability below is labeled honestly — nothing here is marketed as finished before it is.</p>
        </div>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <article className="feature-card" key={f.id}>
              <span className={`tier-badge ${f.tier}`}>{TIER_LABEL[f.tier]}</span>
              <h3>{f.title}</h3>
              <p>{f.description}</p>
            </article>
          ))}
        </div>
      </div>
      <style>{`
        .feature-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1px;
          background: var(--line);
          border: 1px solid var(--line);
        }
        .feature-card {
          background: var(--charcoal);
          padding: 28px 26px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .feature-card h3 { font-size: 17px; margin-top: 4px; }
        .feature-card p { font-size: 14px; }
        @media (max-width: 900px) {
          .feature-grid { grid-template-columns: 1fr 1fr; }
        }
        @media (max-width: 620px) {
          .feature-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </section>
  );
}
