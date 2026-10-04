import React from 'react';
import { LINKS } from '../../data/features.js';
import compassIcon from '../../assets/compass-icon-transparent.png';

export default function DownloadSection() {
  return (
    <section className="section cta">
      <div className="container cta-inner">
        <img src={compassIcon} alt="" width="56" height="56" />
        <div>
          <span className="eyebrow">Ready to try it?</span>
          <h2>Start exploring Linux with Compass.</h2>
          <p>Simple enough for newcomers. Powerful enough to grow with you.</p>
        </div>
        <a className="btn" href={LINKS.releases}>Download Compass</a>
      </div>
      <style>{`
        .cta-inner {
          display: flex; align-items: center; gap: 28px; flex-wrap: wrap;
          justify-content: space-between;
        }
        .cta-inner > div { flex: 1; min-width: 260px; }
        .cta-inner h2 { font-size: clamp(22px, 3vw, 30px); margin: 6px 0 4px; }
      `}</style>
    </section>
  );
}
