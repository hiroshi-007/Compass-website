import React from 'react';
import { LINKS } from '../../data/features.js';

export default function PracticalInfo() {
  return (
    <section className="section install" id="install">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Get started</span>
          <h2>Install Compass in a few steps.</h2>
          <p>No complicated setup flow — download, extract and launch the installer.</p>
        </div>
        <div className="steps">
          <article className="step">
            <div className="step-number">01</div>
            <h3>Download</h3>
            <p>Grab the latest Linux release from GitHub.</p>
            <a href={LINKS.releases}>Open latest release →</a>
          </article>
          <article className="step">
            <div className="step-number">02</div>
            <h3>Extract</h3>
            <p>Extract the downloaded archive into a folder you can access.</p>
          </article>
          <article className="step">
            <div className="step-number">03</div>
            <h3>Launch</h3>
            <p>Run the included installer and follow the on-screen instructions.</p>
            <code>./install.sh</code>
          </article>
        </div>
        <div className="tip">
          <strong>Tip</strong>
          <span>If Linux blocks a script because it isn't executable, open a terminal in the extracted folder and run <code>chmod +x install-gui.sh install.sh</code> first.</span>
        </div>
      </div>
      <style>{`
        .steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; margin-bottom: 40px; }
        .step-number { font-family: var(--font-display); color: var(--brass); font-size: 22px; margin-bottom: 10px; }
        .step h3 { font-size: 16px; margin-bottom: 6px; }
        .step p { font-size: 14px; margin-bottom: 10px; }
        .step a { color: var(--brass-bright); font-size: 13.5px; }
        .step code { background: var(--charcoal-2); padding: 4px 8px; border-radius: 4px; font-size: 13px; }
        .tip {
          display: flex; gap: 10px; padding: 16px 20px;
          background: var(--charcoal-2); border: 1px solid var(--line); border-radius: 6px;
          font-size: 13.5px; max-width: 640px;
        }
        .tip strong { color: var(--brass); flex-shrink: 0; }
        .tip code { background: rgba(255,255,255,0.06); padding: 2px 6px; border-radius: 3px; }
        @media (max-width: 780px) { .steps { grid-template-columns: 1fr; } }
      `}</style>
    </section>
  );
}
