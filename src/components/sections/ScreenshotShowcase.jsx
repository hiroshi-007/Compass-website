import React from 'react';
import home from '../../assets/compass-home-icons.png';
import search from '../../assets/compass-search-icons.png';
import installed from '../../assets/compass-installed-icons.png';

const SHOTS = [
  { src: home, alt: 'Compass home screen showing discoverable apps and categories', caption: 'Home — discover apps and browse categories' },
  { src: search, alt: 'Compass unified search results across multiple package sources', caption: 'Search — one query, every source' },
  { src: installed, alt: 'Compass installed applications and libraries view', caption: 'Installed — manage what you already have' }
];

export default function ScreenshotShowcase() {
  return (
    <section className="section screenshots" id="screenshots">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Screenshots</span>
          <h2>The real interface.</h2>
          <p>What you'll actually see — no invented UI.</p>
        </div>
        <div className="shot-strip">
          {SHOTS.map((s, i) => (
            <figure className={`shot shot-${i}`} key={s.alt}>
              <img src={s.src} alt={s.alt} loading="lazy" />
              <figcaption>{s.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <style>{`
        .shot-strip { display: flex; flex-direction: column; gap: 72px; }
        .shot { margin: 0; max-width: 880px; }
        .shot img {
          width: 100%; border-radius: 8px; border: 1px solid var(--line);
          box-shadow: 0 40px 90px rgba(0,0,0,0.55);
        }
        .shot-1 { align-self: flex-end; }
        .shot figcaption { margin-top: 14px; font-size: 14px; color: var(--bone-dim); }
      `}</style>
    </section>
  );
}
