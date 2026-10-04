import React from 'react';
import { LINKS } from '../data/features.js';
import compassIcon from '../assets/compass-icon-transparent.png';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <a className="footer-brand" href="#top">
          <img src={compassIcon} alt="" width="22" height="22" />
          <span>Compass</span>
        </a>
        <p>© 2026 Compass. Open source under the MIT License.</p>
        <a href={LINKS.repo} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
      </div>
      <style>{`
        .site-footer {
          border-top: 1px solid var(--line);
          padding: 40px 0;
        }
        .footer-inner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
          font-size: 13.5px;
          color: var(--bone-dim);
        }
        .footer-brand {
          display: flex; align-items: center; gap: 8px;
          font-family: var(--font-display); font-weight: 600; color: var(--bone);
        }
      `}</style>
    </footer>
  );
}
